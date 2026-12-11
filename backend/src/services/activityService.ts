import { DATA_RANGE } from '../config';
import {
  Activity,
  ActivityFlag,
  ActivityFuLine,
  ActivityOverride,
  ActivityPreviewRequest,
  ActivityPreviewResponse,
  ActivityValidationIssue,
  ActivityVersionSnapshot,
  CreateActivityDto,
  ProductLevelNum,
  UpdateActivityDto,
  User,
} from '../types';
import {
  ActivityUpliftSummary,
  applyActivityVersion,
  createVersionedActivity,
  duplicateActivity as duplicateVersionedActivity,
  getActivityVersions,
} from '../utils/activityVersioning';
import {
  aggregate,
  descendantFuIds,
  getPeriodsForGrain,
  getWeekWeightsForGrain,
  levelField,
  masterData,
  normalizeMeasure,
} from '../utils/aggregate';
import { ActivityFuDeltaEntry, activityRepository, StoredActivity } from '../repositories/activityRepository';

const MO_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

function parseMonthToYmAndLabel(raw: string): { ym: string; label: string } | null {
  if (!raw || typeof raw !== 'string') return null;
  const s = raw.trim();

  // YYYY-MM
  const ymMatch = s.match(/^(\d{4})-(\d{2})$/);
  if (ymMatch) {
    const yr = parseInt(ymMatch[1], 10);
    const mo = parseInt(ymMatch[2], 10);
    if (mo < 1 || mo > 12) return null;
    const yr2 = String(yr).slice(-2);
    return { ym: `${yr}-${String(mo).padStart(2, '0')}`, label: `${MO_NAMES[mo - 1]} ${yr2}` };
  }

  // MMM YY or MMM YYYY
  const lblMatch = s.match(/^([A-Za-z]{3})\s+(\d{2}|\d{4})$/);
  if (lblMatch) {
    const monIdx = MO_NAMES.findIndex((m) => m.toLowerCase() === lblMatch[1].toLowerCase());
    if (monIdx === -1) return null;
    const yrNum = lblMatch[2].length === 2 ? 2000 + parseInt(lblMatch[2], 10) : parseInt(lblMatch[2], 10);
    const yr2 = String(yrNum).slice(-2);
    return {
      ym: `${yrNum}-${String(monIdx + 1).padStart(2, '0')}`,
      label: `${MO_NAMES[monIdx]} ${yr2}`,
    };
  }

  return null;
}

function isYmWithinDataRange(ym: string): boolean {
  return ym >= DATA_RANGE.start && ym <= DATA_RANGE.end;
}

function levelIdField(level: number): keyof Pick<ActivityFuLine, 'categoryId' | 'sopId' | 'brandId' | 'fgId' | 'fuId'> {
  switch (level) {
    case 1: return 'categoryId';
    case 2: return 'sopId';
    case 3: return 'brandId';
    case 4: return 'fgId';
    case 5:
    default:
      return 'fuId';
  }
}

export class ActivityService {
  private computePreviewInternal(req: ActivityPreviewRequest): {
    preview: ActivityPreviewResponse;
    fuDeltas: ActivityFuDeltaEntry[];
    summary: ActivityUpliftSummary;
    errors: ActivityValidationIssue[];
    warnings: ActivityValidationIssue[];
  } {
    const errors: ActivityValidationIssue[] = [];
    const warnings: ActivityValidationIssue[] = [];
    const flags: ActivityFlag[] = [];

    const scope = req.scope;
    const measure = normalizeMeasure(req.measure as string);
    const planningCycle = req.planningCycle || 'Current cycle';
    const normCycle = planningCycle.toLowerCase().trim();

    if (!scope || !Array.isArray(scope.nodeIds) || scope.nodeIds.length === 0 || !scope.monthRange?.from || !scope.monthRange?.to) {
      errors.push({
        code: 'EMPTY_SCOPE',
        severity: 'error',
        message: 'Activity scope must include at least one nodeId and a monthRange (from, to).',
      });
    }

    const fromParsed = scope?.monthRange?.from ? parseMonthToYmAndLabel(scope.monthRange.from) : null;
    const toParsed = scope?.monthRange?.to ? parseMonthToYmAndLabel(scope.monthRange.to) : null;

    if (scope?.monthRange?.from && scope?.monthRange?.to) {
      if (!fromParsed || !toParsed) {
        errors.push({
          code: 'INVALID_MONTH_FORMAT',
          severity: 'error',
          message: 'monthRange must use YYYY-MM or MMM YY format.',
        });
      } else if (!isYmWithinDataRange(fromParsed.ym) || !isYmWithinDataRange(toParsed.ym) || fromParsed.ym > toParsed.ym) {
        errors.push({
          code: 'OUTSIDE_DATA_RANGE',
          severity: 'error',
          message: `monthRange (${fromParsed.ym} to ${toParsed.ym}) is outside DATA_RANGE (${DATA_RANGE.start} to ${DATA_RANGE.end}).`,
        });
      }
    }

    // Validate uplift.byPeriod and overrides periods against DATA_RANGE
    const normalizedByPeriod: Record<string, number> = {};
    if (req.uplift?.byPeriod) {
      for (const [rawP, val] of Object.entries(req.uplift.byPeriod)) {
        const parsed = parseMonthToYmAndLabel(rawP);
        if (!parsed || !isYmWithinDataRange(parsed.ym)) {
          errors.push({
            code: 'OUTSIDE_DATA_RANGE',
            severity: 'error',
            period: rawP,
            message: `Uplift period "${rawP}" is outside DATA_RANGE (${DATA_RANGE.start} to ${DATA_RANGE.end}).`,
          });
        } else {
          normalizedByPeriod[parsed.label] = Number(val) || 0;
        }
      }
    }

    const normalizedOverrides: Array<ActivityOverride & { periodLabel: string }> = [];
    for (const ov of req.overrides || []) {
      const parsed = parseMonthToYmAndLabel(ov.period);
      if (!parsed || !isYmWithinDataRange(parsed.ym)) {
        errors.push({
          code: 'OUTSIDE_DATA_RANGE',
          severity: 'error',
          period: ov.period,
          message: `Override period "${ov.period}" is outside DATA_RANGE (${DATA_RANGE.start} to ${DATA_RANGE.end}).`,
        });
      } else {
        normalizedOverrides.push({ ...ov, periodLabel: parsed.label });
      }
    }

    // Resolve matching items in masterData
    const scopeIds = new Set((scope?.nodeIds || []).map((s) => String(s).trim()).filter(Boolean));
    const fuIds = descendantFuIds(scopeIds);
    const apgFilter = scope?.apgs && scope.apgs.length > 0 ? new Set(scope.apgs.map((a) => a.trim())) : null;

    const matchingItems = (masterData.items as any[]).filter(
      (it) => fuIds.has(it.fuId) && (!apgFilter || apgFilter.has(it.apg))
    );

    if (errors.length === 0 && matchingItems.length === 0) {
      errors.push({
        code: 'EMPTY_SCOPE',
        severity: 'error',
        message: 'No forecast units match the specified scope and APGs.',
      });
    }

    if (errors.length > 0 || !fromParsed || !toParsed) {
      return {
        preview: {
          fuLines: [],
          rollupsByLevel: {},
          delta: { total: 0, byPeriod: {} },
          flags,
          errors,
          warnings,
        },
        fuDeltas: [],
        summary: { totalUpliftUnits: 0, totalUpliftPct: 0 },
        errors,
        warnings,
      };
    }

    const { allPeriods } = getPeriodsForGrain('month', 'Jan 25', 'Dec 27');
    const { activePeriods } = getPeriodsForGrain('month', fromParsed.label, toParsed.label);
    const periodWeights = getWeekWeightsForGrain('month');
    const last6ActualMonths = allPeriods.filter((p) => p.isActual).slice(-6);

    const convert = (baseUnits: number, it: any): number => {
      const unitsPerCase = it.unitsPerCase || 12;
      const price = it.price || 100;
      if (measure === 'cases') return baseUnits / unitsPerCase;
      if (measure === 'value') return baseUnits * price;
      return baseUnits;
    };

    const toBaseUnits = (measVal: number, it: any): number => {
      const unitsPerCase = it.unitsPerCase || 12;
      const price = it.price || 100;
      if (measure === 'cases') return measVal * unitsPerCase;
      if (measure === 'value') return measVal / price;
      return measVal;
    };

    // Match aggregate()'s default cycle & activity factor
    const cycleKey = normCycle.includes('mrf')
      ? 'MRF'
      : normCycle.includes('prior')
        ? 'Prior cycle snapshot'
        : 'Current cycle';
    const isActualsCycle = normCycle.includes('actual');
    const activityFactor = 1.04; // default 'Demand driver' in aggregate()

    // Precompute 6-month actuals history & monthly base forecast per item
    const itemHist6m = new Map<any, number>();
    const itemBaseByPeriod = new Map<any, Record<string, number>>();

    for (const it of matchingItems) {
      let histUnits = 0;
      for (const hp of last6ActualMonths) {
        for (const { week: w, weight } of periodWeights[hp.label] || []) {
          histUnits += (it.weeklyActuals?.[w.wLabel] ?? 0) * weight;
        }
      }
      itemHist6m.set(it, convert(histUnits, it));

      const baseMap: Record<string, number> = {};
      for (const p of activePeriods) {
        let pUnits = 0;
        for (const { week: w, weight } of periodWeights[p.label] || []) {
          if (w.isActual) {
            const u = isActualsCycle
              ? (it.weeklyActuals?.[w.wLabel] ?? 0)
              : (it.weeklyActuals?.[w.wLabel] ?? it.weeklyForecast?.[w.wLabel] ?? 0);
            pUnits += u * weight;
          } else {
            const u = it.weeklyForecastByCycle?.[cycleKey]?.[w.wLabel] ?? it.weeklyForecast?.[w.wLabel] ?? 0;
            pUnits += u * weight;
          }
        }
        pUnits *= activityFactor;
        baseMap[p.label] = convert(pUnits, it);
      }
      itemBaseByPeriod.set(it, baseMap);
    }

    // Compute top-down shares from inputLevel -> level 5 -> APG
    const effInputLevel: ProductLevelNum = req.inputLevel || scope.productLevel || 3;
    const inputField = levelField(effInputLevel);

    const itemsByInputNode = new Map<string, any[]>();
    for (const it of matchingItems) {
      const key = it[inputField];
      if (!itemsByInputNode.has(key)) itemsByInputNode.set(key, []);
      itemsByInputNode.get(key)!.push(it);
    }

    const itemShareWithinInput = new Map<any, number>();

    const computeSharesRecursive = (items: any[], level: number, parentId: string, parentShare: number) => {
      if (level >= 5) {
        // Split across APGs under this FU
        const sumHist = items.reduce((s, it) => s + (itemHist6m.get(it) || 0), 0);
        if (sumHist > 0) {
          for (const it of items) {
            itemShareWithinInput.set(it, parentShare * ((itemHist6m.get(it) || 0) / sumHist));
          }
        } else {
          const eq = parentShare / items.length;
          for (const it of items) {
            itemShareWithinInput.set(it, eq);
          }
          if (items.length > 1) {
            flags.push({
              type: 'zero_history_equal_split',
              level: 5,
              parentId,
              message: `Zero 6-month actuals history under ${parentId}; split equally across ${items.length} APGs.`,
            });
          }
        }
        return;
      }

      const nextField = levelField(level + 1);
      const byChild = new Map<string, any[]>();
      for (const it of items) {
        const cId = it[nextField];
        if (!byChild.has(cId)) byChild.set(cId, []);
        byChild.get(cId)!.push(it);
      }

      const childHistMap = new Map<string, number>();
      let totalHist = 0;
      for (const [cId, cItems] of byChild.entries()) {
        const h = cItems.reduce((s, it) => s + (itemHist6m.get(it) || 0), 0);
        childHistMap.set(cId, h);
        totalHist += h;
      }

      const childCount = byChild.size;
      if (totalHist <= 0 && childCount > 1) {
        flags.push({
          type: 'zero_history_equal_split',
          level: level + 1,
          parentId,
          message: `Zero 6-month actuals history under ${parentId}; split equally across ${childCount} children.`,
        });
      }

      for (const [cId, cItems] of byChild.entries()) {
        const share = totalHist > 0 ? (childHistMap.get(cId)! / totalHist) : (1 / childCount);
        computeSharesRecursive(cItems, level + 1, cId, parentShare * share);
      }
    };

    const inputNodeHist = new Map<string, number>();
    let totalAllHist = 0;
    for (const [nodeId, nodeItems] of itemsByInputNode.entries()) {
      computeSharesRecursive(nodeItems, effInputLevel, nodeId, 1.0);
      const h = nodeItems.reduce((s, it) => s + (itemHist6m.get(it) || 0), 0);
      inputNodeHist.set(nodeId, h);
      totalAllHist += h;
    }

    const inputNodeShare = new Map<string, number>();
    const inputNodeCount = itemsByInputNode.size;
    if (totalAllHist <= 0 && inputNodeCount > 1) {
      flags.push({
        type: 'zero_history_equal_split',
        level: effInputLevel,
        message: `Zero 6-month actuals history across input nodes; split equally across ${inputNodeCount} nodes.`,
      });
    }
    for (const nodeId of itemsByInputNode.keys()) {
      inputNodeShare.set(
        nodeId,
        totalAllHist > 0 ? (inputNodeHist.get(nodeId)! / totalAllHist) : (1 / inputNodeCount)
      );
    }

    // Build fuLines
    const fuLines: ActivityFuLine[] = [];
    const lineByKey = new Map<string, { line: ActivityFuLine; item: any }>();
    const mode = req.uplift?.mode || 'pct';

    for (const p of activePeriods) {
      const upliftVal = normalizedByPeriod[p.label] ?? 0;

      for (const [nodeId, nodeItems] of itemsByInputNode.entries()) {
        const nodeBase = nodeItems.reduce((s, it) => s + (itemBaseByPeriod.get(it)![p.label] || 0), 0);
        const nodeDelta =
          mode === 'pct'
            ? nodeBase * (upliftVal / 100)
            : upliftVal * (inputNodeShare.get(nodeId) || 0);

        for (const it of nodeItems) {
          const share = itemShareWithinInput.get(it) || 0;
          const base = itemBaseByPeriod.get(it)![p.label] || 0;
          const delta = nodeDelta * share;
          const line: ActivityFuLine = {
            fuId: it.fuId,
            forecastUnit: it.forecastUnit,
            fgId: it.fgId,
            forecastGroup: it.forecastGroup,
            brandId: it.brandId,
            brand: it.brand,
            sopId: it.sopId,
            sop: it.sop,
            categoryId: it.categoryId,
            category: it.category,
            apg: it.apg,
            period: p.label,
            share,
            base,
            delta,
            result: base + delta,
          };
          fuLines.push(line);
          lineByKey.set(`${it.fuId}__${it.apg}__${p.label}`, { line, item: it });
        }
      }
    }

    // Apply overrides: higher levels first (<5), then FU level (5) as source of truth
    const sortedOverrides = [...normalizedOverrides].sort((a, b) => a.level - b.level);
    for (const ov of sortedOverrides) {
      const idKey = levelIdField(ov.level);
      const matchingEntries = Array.from(lineByKey.values()).filter(
        ({ line }) => line.period === ov.periodLabel && line[idKey] === ov.nodeId
      );
      if (matchingEntries.length === 0) continue;

      const sumHist = matchingEntries.reduce((s, e) => s + (itemHist6m.get(e.item) || 0), 0);
      for (const entry of matchingEntries) {
        const localShare =
          sumHist > 0
            ? (itemHist6m.get(entry.item) || 0) / sumHist
            : 1 / matchingEntries.length;
        entry.line.delta = ov.value * localShare;
        entry.line.result = entry.line.base + entry.line.delta;
      }
    }

    // Validate hard errors & soft warnings on resulting fuLines
    let totalBase = 0;
    let totalDelta = 0;
    const deltaByPeriod: Record<string, number> = {};

    for (const entry of lineByKey.values()) {
      const { line, item } = entry;
      totalBase += line.base;
      totalDelta += line.delta;
      deltaByPeriod[line.period] = (deltaByPeriod[line.period] || 0) + line.delta;

      if (line.result < -1e-6) {
        errors.push({
          code: 'NEGATIVE_RESULT',
          severity: 'error',
          period: line.period,
          fuId: line.fuId,
          message: `Negative forecast result (${line.result.toFixed(2)}) for ${line.fuId} (${line.apg}) in ${line.period}.`,
        });
      }

      const histAvg = (itemHist6m.get(item) || 0) / 6;
      if (histAvg > 0 && line.delta !== 0) {
        if (line.result > histAvg * 3 || line.result < histAvg * 0.2) {
          warnings.push({
            code: 'FAR_OUTSIDE_HISTORY',
            severity: 'warning',
            period: line.period,
            fuId: line.fuId,
            message: `Result (${line.result.toFixed(1)}) for ${line.fuId} in ${line.period} is far outside 6-month actuals average (${histAvg.toFixed(1)}).`,
          });
        }
      }
    }

    if ((totalBase > 0 && Math.abs(totalDelta) > totalBase) || (mode === 'pct' && Object.values(normalizedByPeriod).some((v) => Math.abs(v) > 100))) {
      warnings.push({
        code: 'UPLIFT_OVER_100_PCT',
        severity: 'warning',
        message: 'Uplift exceeds +/-100% of base forecast.',
      });
    }

    // Build fuDeltas in base units and roll up via aggregate() for levels 1..5
    const fuDeltas: ActivityFuDeltaEntry[] = Array.from(lineByKey.values()).map(({ line, item }) => ({
      fuId: line.fuId,
      apg: line.apg,
      period: line.period,
      deltaUnits: toBaseUnits(line.delta, item),
    }));

    const rollupsByLevel: Record<number, any[]> = {};
    const scopeStr = scope.nodeIds.join(',');
    const apgStr = scope.apgs && scope.apgs.length > 0 ? scope.apgs.join(',') : undefined;

    for (const lvl of [1, 2, 3, 4, 5] as ProductLevelNum[]) {
      rollupsByLevel[lvl] = aggregate({
        scope: scopeStr,
        apg: apgStr,
        level: lvl,
        timeGrain: req.timeGrain || 'month',
        measure,
        from: fromParsed.label,
        to: toParsed.label,
        planningCycle,
        includeActivities: false,
        activityOverlay: fuDeltas,
      });
    }

    const totalUpliftUnits = fuDeltas.reduce((sum, d) => sum + d.deltaUnits, 0);
    const totalUpliftPct = totalBase > 0 ? (totalDelta / totalBase) * 100 : 0;

    return {
      preview: {
        fuLines,
        rollupsByLevel,
        delta: {
          total: totalDelta,
          byPeriod: deltaByPeriod,
        },
        flags,
        errors,
        warnings,
      },
      fuDeltas,
      summary: { totalUpliftUnits, totalUpliftPct },
      errors,
      warnings,
    };
  }

  private validateAndComputeDeltas(dto: CreateActivityDto | UpdateActivityDto): {
    trimmedName: string;
    fuDeltas: ActivityFuDeltaEntry[];
    summary: ActivityUpliftSummary;
  } {
    const trimmedName = (dto.name || '').trim();
    if (!trimmedName) {
      const err: any = new Error('Activity name cannot be empty');
      err.statusCode = 400;
      throw err;
    }

    const { fuDeltas, summary, errors, warnings } = this.computePreviewInternal({
      scope: dto.scope,
      inputLevel: dto.inputLevel,
      uplift: dto.uplift,
      overrides: dto.overrides,
      measure: dto.measure,
    });

    if (errors.length > 0) {
      const err: any = new Error(errors[0].message);
      err.statusCode = 400;
      err.errors = errors;
      err.warnings = warnings;
      throw err;
    }

    if (warnings.length > 0 && !dto.acknowledgeWarnings) {
      const err: any = new Error('Activity has warnings that require acknowledgement (acknowledgeWarnings=true).');
      err.statusCode = 400;
      err.requiresAcknowledgement = true;
      err.warnings = warnings;
      throw err;
    }

    return { trimmedName, fuDeltas, summary };
  }

  async previewActivity(req: ActivityPreviewRequest): Promise<ActivityPreviewResponse> {
    const { preview } = this.computePreviewInternal(req);
    return preview;
  }

  async listActivities(userId: string): Promise<Activity[]> {
    return activityRepository.listByUser(userId);
  }

  async createActivity(user: User, dto: CreateActivityDto): Promise<Activity> {
    const { trimmedName, fuDeltas, summary } = this.validateAndComputeDeltas(dto);
    const now = new Date().toISOString();
    const id = `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const base = createVersionedActivity<StoredActivity>(
      id,
      { ...dto, name: trimmedName },
      user.id,
      user.name || user.id,
      now,
      summary
    );
    return activityRepository.create({ ...base, fuDeltas });
  }

  async updateActivity(id: string, user: User, dto: UpdateActivityDto): Promise<Activity> {
    const existing = await activityRepository.findById(id);
    if (!existing || existing.ownerUserId !== user.id) {
      const err: any = new Error('Activity not found');
      err.statusCode = 404;
      throw err;
    }

    const { trimmedName, fuDeltas, summary } = this.validateAndComputeDeltas(dto);
    const now = new Date().toISOString();
    const next = applyActivityVersion<StoredActivity>(
      existing,
      { ...dto, name: trimmedName },
      user.name || user.id,
      now,
      summary
    );
    const updated = await activityRepository.replace(id, user.id, { ...next, fuDeltas });
    if (!updated) {
      const err: any = new Error('Activity not found');
      err.statusCode = 404;
      throw err;
    }
    return updated;
  }

  async getVersions(id: string, userId: string): Promise<ActivityVersionSnapshot[]> {
    const existing = await activityRepository.findById(id);
    if (!existing || existing.ownerUserId !== userId) {
      const err: any = new Error('Activity not found');
      err.statusCode = 404;
      throw err;
    }
    return getActivityVersions(existing) as ActivityVersionSnapshot[];
  }

  async duplicateActivity(id: string, user: User): Promise<Activity> {
    const existing = await activityRepository.findById(id);
    if (!existing || existing.ownerUserId !== user.id) {
      const err: any = new Error('Activity not found');
      err.statusCode = 404;
      throw err;
    }
    const now = new Date().toISOString();
    const newId = `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const copy = duplicateVersionedActivity<StoredActivity>(
      existing,
      newId,
      user.name || user.id,
      now
    );
    return activityRepository.create({
      ...copy,
      fuDeltas: existing.fuDeltas ? existing.fuDeltas.map((d) => ({ ...d })) : [],
    });
  }

  async updateEnabled(id: string, userId: string, enabled: boolean): Promise<Activity> {
    const updated = await activityRepository.update(id, userId, { enabled: Boolean(enabled) });
    if (!updated) {
      const err: any = new Error('Activity not found');
      err.statusCode = 404;
      throw err;
    }
    return updated;
  }

  async deleteActivity(id: string, userId: string): Promise<boolean> {
    const deleted = await activityRepository.delete(id, userId);
    if (!deleted) {
      const err: any = new Error('Activity not found');
      err.statusCode = 404;
      throw err;
    }
    return true;
  }
}

export const activityService = new ActivityService();

