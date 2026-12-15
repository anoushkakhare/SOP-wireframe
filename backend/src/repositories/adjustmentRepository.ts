import masterData from '../data/masterData.json';
import {
  AdjustmentScopeSummary,
  CommentThread,
  DataQueryParams,
  DEMAND_DRIVERS,
  LeadershipAdjustment,
  ScenarioReviewItem,
  WaterfallResponse,
  WaterfallStep,
} from '../types';
import { aggregate, descendantFuIds, normalizeMeasure } from '../utils/aggregate';
import { activityRepository } from './activityRepository';
import { commentRepository } from './commentRepository';
import { scenarioRepository } from './scenarioRepository';
import { userRepository } from './userRepository';

export interface AdjustmentFilterParams extends DataQueryParams {
  plannerId?: string;
}

export interface AdjustmentDetail extends LeadershipAdjustment {
  readOnly: true;
  comments: CommentThread[];
  notes?: string;
  driverIds?: string[];
  baselineUnits: number;
  adjustedUnits: number;
}

const VALUE_PER_UNIT = 4.2;

function monthIndex(label: string): number {
  const months = (masterData.months as string[]) || [];
  return months.indexOf(label);
}

function buildScopeText(productNodes: string[], apgs: string[], from: string, to: string): string {
  const nodes = masterData.nodes as Array<{ id: string; name: string }>;
  const nodeNameById = new Map(nodes.map((n) => [n.id, n.name]));
  const nodeNames = productNodes.map((id) => nodeNameById.get(id) || id);
  const prodPart = nodeNames.length > 0 ? nodeNames.join(', ') : 'All Products';
  const apgPart = apgs.length > 0 ? apgs.join(', ') : 'All Channels';
  return `${prodPart} · ${apgPart} · ${from} – ${to}`;
}

function computeBaselineUnits(productNodes: string[], apgs: string[], from: string, to: string): number {
  const groups = aggregate({
    scope: productNodes.length > 0 ? productNodes.join(',') : undefined,
    apg: apgs.length > 0 ? apgs.join(',') : undefined,
    from,
    to,
    level: 1,
    includeActivities: false,
  });
  return groups.reduce((sum, g) => sum + g.totalForecast, 0);
}

export class AdjustmentRepository {
  private async buildAll(): Promise<AdjustmentDetail[]> {
    const users = await userRepository.getAll();
    const userById = new Map(users.map((u) => [u.id, u]));
    const defaultPlanner = await userRepository.findByRole('demand_planner');
    const commentCounts = await commentRepository.countByAdjustmentId();

    const scenarios = await scenarioRepository.listAll();
    const driverLabelById = new Map(DEMAND_DRIVERS.map((d) => [d.id, d.label]));

    const items: AdjustmentDetail[] = [];

    for (const s of scenarios) {
      const planner = userById.get(s.userId) || defaultPlanner;
      const plannerId = planner?.id || s.userId;
      const plannerName = planner?.name || s.userName;

      const reviewItems: ScenarioReviewItem[] = [];
      const nodeSet = new Set<string>();
      const apgSet = new Set<string>();
      let minFromIdx = Infinity;
      let maxToIdx = -Infinity;
      let earliestFrom = 'Nov 26';
      let latestTo = 'Dec 26';

      for (const ref of s.items || []) {
        const act = activityRepository.findByIdSync(ref.activityId);
        if (!act) continue;
        const fuDeltas = activityRepository.getVersionFuDeltasSync(ref.activityId, ref.version) || [];
        const itemDeltaUnits = fuDeltas.length > 0
          ? Math.round(fuDeltas.reduce((sum, d) => sum + (d.deltaUnits || 0), 0))
          : Math.round(act.totalUpliftUnits || 0);
        const itemDeltaValue = Math.round(itemDeltaUnits * VALUE_PER_UNIT);
        const productNodes = act.scope?.nodeIds || [];
        const apgs = act.scope?.apgs || [];
        const from = act.scope?.monthRange?.from || 'Nov 26';
        const to = act.scope?.monthRange?.to || 'Dec 26';

        productNodes.forEach((n) => nodeSet.add(n));
        apgs.forEach((g) => apgSet.add(g));
        const fIdx = monthIndex(from);
        const tIdx = monthIndex(to);
        if (fIdx !== -1 && fIdx < minFromIdx) {
          minFromIdx = fIdx;
          earliestFrom = from;
        }
        if (tIdx !== -1 && tIdx > maxToIdx) {
          maxToIdx = tIdx;
          latestTo = to;
        }

        let itemDeltaPct = act.version === ref.version && act.totalUpliftPct
          ? Number(act.totalUpliftPct.toFixed(1))
          : 0;
        if (!itemDeltaPct && itemDeltaUnits !== 0) {
          const itemBase = computeBaselineUnits(productNodes, apgs, from, to);
          itemDeltaPct = itemBase > 0 ? Number(((itemDeltaUnits / itemBase) * 100).toFixed(1)) : 0;
        }

        const driverId = act.driverIds?.[0];
        reviewItems.push({
          id: act.id,
          version: ref.version,
          kind: act.kind === 'adjustment' ? 'adjustment' : 'activity',
          name: act.name,
          driverId,
          driverLabel: driverId ? driverLabelById.get(driverId) : undefined,
          scope: {
            productNodes,
            apgs,
            period: { from, to },
            text: buildScopeText(productNodes, apgs, from, to),
          },
          deltaUnits: itemDeltaUnits,
          deltaPct: itemDeltaPct,
          deltaValue: itemDeltaValue,
          direction: itemDeltaUnits > 0 ? 'up' : itemDeltaUnits < 0 ? 'down' : 'neutral',
          commentCount: commentCounts[act.id] || 0,
        });
      }

      const productNodes = Array.from(nodeSet);
      const apgs = Array.from(apgSet);
      const deltaUnits = reviewItems.reduce((sum, it) => sum + it.deltaUnits, 0);
      const deltaValue = reviewItems.reduce((sum, it) => sum + it.deltaValue, 0);
      const baseUnits = computeBaselineUnits(productNodes, apgs, earliestFrom, latestTo);
      const deltaPct = baseUnits > 0 ? Number(((deltaUnits / baseUnits) * 100).toFixed(1)) : 0;

      const scope: AdjustmentScopeSummary = {
        productNodes,
        apgs,
        period: { from: earliestFrom, to: latestTo },
        text: buildScopeText(productNodes, apgs, earliestFrom, latestTo),
      };

      const itemCommentCount = reviewItems.reduce((sum, it) => sum + it.commentCount, 0);

      items.push({
        id: s.id,
        name: s.name,
        type: 'scenario',
        plannerId,
        plannerName,
        createdAt: s.lastModified,
        scope,
        deltaUnits,
        deltaPct,
        deltaValue,
        direction: deltaUnits > 0 ? 'up' : deltaUnits < 0 ? 'down' : 'neutral',
        status: s.status,
        commentCount: (commentCounts[s.id] || 0) + itemCommentCount,
        items: reviewItems,
        readOnly: true,
        comments: [],
        notes: `Scenario '${s.name}' (${reviewItems.length} pinned ${reviewItems.length === 1 ? 'item' : 'items'}).`,
        baselineUnits: Math.round(baseUnits),
        adjustedUnits: Math.round(baseUnits) + deltaUnits,
      });
    }

    return items;
  }

  private applyFilters(items: AdjustmentDetail[], filters: AdjustmentFilterParams): AdjustmentDetail[] {
    let result = items;

    if (filters.plannerId) {
      result = result.filter((a) => a.plannerId === filters.plannerId);
    }

    if (filters.apg) {
      const apgList = Array.isArray(filters.apg)
        ? filters.apg
        : String(filters.apg).split(',').map((s) => s.trim()).filter(Boolean);
      if (apgList.length > 0) {
        const apgSet = new Set(apgList);
        result = result.filter(
          (a) => a.scope.apgs.length === 0 || a.scope.apgs.some((g) => apgSet.has(g))
        );
      }
    }

    if (filters.scope) {
      const scopeList = Array.isArray(filters.scope)
        ? filters.scope
        : String(filters.scope).split(',').map((s) => s.trim()).filter(Boolean);
      if (scopeList.length > 0) {
        const filterFus = descendantFuIds(new Set(scopeList));
        result = result.filter((a) => {
          if (a.scope.productNodes.some((n) => scopeList.includes(n))) return true;
          const adjFus = descendantFuIds(new Set(a.scope.productNodes));
          for (const fu of adjFus) {
            if (filterFus.has(fu)) return true;
          }
          return false;
        });
      }
    }

    if (filters.from || filters.to) {
      const fIdx = filters.from ? monthIndex(filters.from) : -1;
      const tIdx = filters.to ? monthIndex(filters.to) : -1;
      if (fIdx !== -1 || tIdx !== -1) {
        result = result.filter((a) => {
          const aStart = monthIndex(a.scope.period.from);
          const aEnd = monthIndex(a.scope.period.to);
          if (aStart === -1 || aEnd === -1) return true;
          if (fIdx !== -1 && aEnd < fIdx) return false;
          if (tIdx !== -1 && aStart > tIdx) return false;
          return true;
        });
      }
    }

    return result;
  }

  async list(filters: AdjustmentFilterParams = {}): Promise<LeadershipAdjustment[]> {
    const all = await this.buildAll();
    const filtered = this.applyFilters(all, filters);
    return filtered.map(({ readOnly: _r, comments: _c, notes: _n, driverIds: _d, baselineUnits: _b, adjustedUnits: _a, ...summary }) => summary);
  }

  async getById(id: string): Promise<AdjustmentDetail | undefined> {
    const all = await this.buildAll();
    let found = all.find((a) => a.id === id);
    if (!found) {
      const act = activityRepository.findByIdSync(id);
      if (!act) return undefined;
      const productNodes = act.scope?.nodeIds || [];
      const apgs = act.scope?.apgs || [];
      const from = act.scope?.monthRange?.from || 'Nov 26';
      const to = act.scope?.monthRange?.to || 'Dec 26';
      const deltaUnits = Math.round(act.totalUpliftUnits || 0);
      const deltaPct = Number((act.totalUpliftPct || 0).toFixed(1));
      const deltaValue = Math.round(deltaUnits * VALUE_PER_UNIT);
      const driverId = act.driverIds?.[0];
      const driverLabel = DEMAND_DRIVERS.find((d) => d.id === driverId)?.label;
      const scope: AdjustmentScopeSummary = {
        productNodes,
        apgs,
        period: { from, to },
        text: buildScopeText(productNodes, apgs, from, to),
      };
      found = {
        id: act.id,
        name: act.name,
        type: 'activity',
        plannerId: act.ownerUserId,
        plannerName: 'Demand Planner',
        createdAt: act.createdAt,
        scope,
        deltaUnits,
        deltaPct,
        deltaValue,
        direction: deltaUnits > 0 ? 'up' : deltaUnits < 0 ? 'down' : 'neutral',
        status: act.status || 'saved',
        commentCount: 0,
        items: [
          {
            id: act.id,
            version: act.version || 1,
            kind: act.kind === 'adjustment' ? 'adjustment' : 'activity',
            name: act.name,
            driverId,
            driverLabel,
            scope,
            deltaUnits,
            deltaPct,
            deltaValue,
            direction: deltaUnits > 0 ? 'up' : deltaUnits < 0 ? 'down' : 'neutral',
            commentCount: 0,
          },
        ],
        readOnly: true,
        comments: [],
        notes: act.notes,
        driverIds: act.driverIds,
        baselineUnits: Math.round(computeBaselineUnits(productNodes, apgs, from, to)),
        adjustedUnits: Math.round(computeBaselineUnits(productNodes, apgs, from, to)) + deltaUnits,
      };
    }
    const itemIds = new Set((found.items || []).map((it) => it.id));
    const allThreads = await commentRepository.list();
    const comments = allThreads.filter(
      (t) => t.link.id === id || (t.link.id !== null && itemIds.has(t.link.id))
    );
    return {
      ...found,
      commentCount: comments.reduce((s, t) => s + t.comments.length, 0),
      comments,
    };
  }

  async getWaterfall(filters: AdjustmentFilterParams = {}): Promise<WaterfallResponse & { mrfTotal: number; currentTotal: number; netDelta: number }> {
    const baseParams: DataQueryParams = {
      scope: filters.scope,
      apg: filters.apg,
      timeGrain: filters.timeGrain,
      measure: filters.measure,
      currency: filters.currency,
      from: filters.from,
      to: filters.to,
      activity: filters.activity,
    };

    const mrfGroups = aggregate({ ...baseParams, level: 1, planningCycle: 'MRF' });
    const currentGroups = aggregate({ ...baseParams, level: 1, planningCycle: 'Current cycle', snapshotId: filters.snapshotId });

    const mrfTotal = Math.round(mrfGroups.reduce((s, g) => s + g.totalForecast, 0));
    const currentTotal = Math.round(currentGroups.reduce((s, g) => s + g.totalForecast, 0));
    const targetDelta = currentTotal - mrfTotal;

    const adjustments = await this.list(filters);
    const normMeas = normalizeMeasure(filters.measure as string);
    const rawDeltas = adjustments.map((a) => (normMeas === 'value' ? a.deltaValue : a.deltaUnits));
    const rawSum = rawDeltas.reduce((s, v) => s + v, 0);

    const steps: WaterfallStep[] = [
      {
        name: 'MRF',
        value: mrfTotal,
        type: 'total',
      },
    ];

    if (adjustments.length > 0) {
      let runningSum = 0;
      for (let i = 0; i < adjustments.length; i++) {
        const adj = adjustments[i];
        let stepVal: number;
        if (i === adjustments.length - 1) {
          stepVal = targetDelta - runningSum;
        } else if (rawSum !== 0) {
          stepVal = Math.round((rawDeltas[i] / rawSum) * targetDelta);
        } else {
          stepVal = Math.round(targetDelta / adjustments.length);
        }
        runningSum += stepVal;
        steps.push({
          name: adj.name,
          value: stepVal,
          type: stepVal >= 0 ? 'increase' : 'decrease',
        });
      }
    } else if (targetDelta !== 0) {
      steps.push({
        name: 'Cycle adjustments',
        value: targetDelta,
        type: targetDelta >= 0 ? 'increase' : 'decrease',
      });
    }

    steps.push({
      name: 'Current',
      value: currentTotal,
      type: 'total',
    });

    return {
      steps,
      mrfTotal,
      currentTotal,
      netDelta: targetDelta,
      cycleA: 'MRF',
      compareTo: 'Current cycle',
    };
  }
}

export const adjustmentRepository = new AdjustmentRepository();
