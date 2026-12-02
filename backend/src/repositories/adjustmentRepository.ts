import masterData from '../data/masterData.json';
import {
  AdjustmentScopeSummary,
  AdjustmentType,
  CommentThread,
  DataQueryParams,
  LeadershipAdjustment,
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

const SCENARIO_PROFILES: Record<
  string,
  { productNodes: string[]; apgs: string[]; from: string; to: string; deltaUnits: number; deltaPct: number; notes: string }
> = {
  scen_1: {
    productNodes: ['cat_bw'],
    apgs: ['Modern Trade', 'E-commerce'],
    from: 'Oct 26',
    to: 'Dec 26',
    deltaUnits: 145000,
    deltaPct: 4.8,
    notes: 'Festive season promotional uplift across Beauty & Wellbeing in Modern Trade & E-commerce.',
  },
  scen_2: {
    productNodes: ['sop_hc'],
    apgs: ['General Trade', 'Modern Trade'],
    from: 'Nov 26',
    to: 'Mar 27',
    deltaUnits: 92000,
    deltaPct: 2.9,
    notes: 'Statistical baseline refresh incorporating Q3 sell-out run rate.',
  },
  scen_3: {
    productNodes: ['br_dove'],
    apgs: ['Modern Trade', 'General Trade', 'E-commerce', 'Quick Commerce'],
    from: 'Jul 26',
    to: 'Sep 26',
    deltaUnits: 168000,
    deltaPct: 5.4,
    notes: 'Q3 committed demand plan approved for Dove portfolio.',
  },
  scen_4: {
    productNodes: ['cat_bw'],
    apgs: ['General Trade', 'Quick Commerce'],
    from: 'Dec 26',
    to: 'Feb 27',
    deltaUnits: -47903,
    deltaPct: -1.6,
    notes: 'Downside risk from packaging material lead-time extension.',
  },
};

const FALLBACK_DUMMY_SEEDS: Array<{
  id: string;
  name: string;
  type: AdjustmentType;
  productNodes: string[];
  apgs: string[];
  from: string;
  to: string;
  deltaUnits: number;
  deltaPct: number;
  status: string;
  notes: string;
}> = [
  {
    id: 'adj_seed_1',
    name: 'Festive Season Upside',
    type: 'scenario',
    productNodes: ['cat_bw'],
    apgs: ['Modern Trade', 'E-commerce'],
    from: 'Oct 26',
    to: 'Dec 26',
    deltaUnits: 112000,
    deltaPct: 3.9,
    status: 'committed',
    notes: 'Festive promotional lift across Modern Trade and E-commerce.',
  },
  {
    id: 'adj_seed_2',
    name: 'Dove Hair Care Media Blitz',
    type: 'activity',
    productNodes: ['br_dove'],
    apgs: ['E-commerce', 'Quick Commerce'],
    from: 'Nov 26',
    to: 'Jan 27',
    deltaUnits: 74000,
    deltaPct: 4.2,
    status: 'committed',
    notes: 'Digital campaign acceleration for Dove Hair Care.',
  },
  {
    id: 'adj_seed_3',
    name: 'General Trade Distribution Expansion',
    type: 'activity',
    productNodes: ['sop_hc'],
    apgs: ['General Trade'],
    from: 'Dec 26',
    to: 'Mar 27',
    deltaUnits: 63000,
    deltaPct: 2.5,
    status: 'saved',
    notes: 'Rural and semi-urban outlet coverage expansion.',
  },
  {
    id: 'adj_seed_4',
    name: 'Raw Material Delay Risk',
    type: 'scenario',
    productNodes: ['cat_bw'],
    apgs: ['General Trade'],
    from: 'Dec 26',
    to: 'Feb 27',
    deltaUnits: -42000,
    deltaPct: -1.8,
    status: 'saved',
    notes: 'Supply constraint risk on selected SKUs.',
  },
  {
    id: 'adj_seed_5',
    name: 'Quick Commerce Pack Mix Override',
    type: 'edit',
    productNodes: ['fg_dove_sh'],
    apgs: ['Quick Commerce'],
    from: 'Nov 26',
    to: 'Dec 26',
    deltaUnits: 38500,
    deltaPct: 3.1,
    status: 'committed',
    notes: 'Manual override for 200ml & 340ml packs on Q-commerce.',
  },
  {
    id: 'adj_seed_6',
    name: 'Base Forecast Refresh',
    type: 'scenario',
    productNodes: ['sop_hc'],
    apgs: ['Modern Trade', 'General Trade'],
    from: 'Jan 27',
    to: 'Mar 27',
    deltaUnits: 58000,
    deltaPct: 2.1,
    status: 'saved',
    notes: 'Updated statistical baseline post Q3 actuals.',
  },
  {
    id: 'adj_seed_7',
    name: 'Post-Promo Dip Adjustment',
    type: 'edit',
    productNodes: ['br_dove'],
    apgs: ['Modern Trade'],
    from: 'Jan 27',
    to: 'Feb 27',
    deltaUnits: -26500,
    deltaPct: -1.2,
    status: 'saved',
    notes: 'Expected pantry loading dip following festive promos.',
  },
  {
    id: 'adj_seed_8',
    name: 'New Launch Phase-In Uplift',
    type: 'activity',
    productNodes: ['cat_bw'],
    apgs: ['Modern Trade', 'E-commerce', 'Quick Commerce'],
    from: 'Dec 26',
    to: 'Apr 27',
    deltaUnits: 80097,
    deltaPct: 3.4,
    status: 'committed',
    notes: 'NPD phase-in volume across priority channels.',
  },
];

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

export class AdjustmentRepository {
  private async buildAll(): Promise<AdjustmentDetail[]> {
    const users = await userRepository.getAll();
    const userById = new Map(users.map((u) => [u.id, u]));
    const defaultPlanner = await userRepository.findByRole('demand_planner');
    const commentCounts = await commentRepository.countByAdjustmentId();

    const scenarios = await scenarioRepository.listAll();
    const activities = activityRepository.getAllSync();

    const items: AdjustmentDetail[] = [];

    for (const s of scenarios) {
      const profile = SCENARIO_PROFILES[s.id] || {
        productNodes: ['cat_bw'],
        apgs: ['Modern Trade', 'General Trade'],
        from: 'Nov 26',
        to: 'Jan 27',
        deltaUnits: 50000,
        deltaPct: 2.0,
        notes: `Scenario '${s.name}' forecast adjustment.`,
      };
      const planner = userById.get(s.userId) || defaultPlanner;
      const plannerId = planner?.id || s.userId;
      const plannerName = planner?.name || s.userName;
      const deltaUnits = profile.deltaUnits;
      const deltaValue = Math.round(deltaUnits * VALUE_PER_UNIT);
      const scope: AdjustmentScopeSummary = {
        productNodes: profile.productNodes,
        apgs: profile.apgs,
        period: { from: profile.from, to: profile.to },
        text: buildScopeText(profile.productNodes, profile.apgs, profile.from, profile.to),
      };

      items.push({
        id: s.id,
        name: s.name,
        type: 'scenario',
        plannerId,
        plannerName,
        createdAt: s.lastModified,
        scope,
        deltaUnits,
        deltaPct: profile.deltaPct,
        deltaValue,
        direction: deltaUnits > 0 ? 'up' : deltaUnits < 0 ? 'down' : 'neutral',
        status: s.status,
        commentCount: commentCounts[s.id] || 0,
        readOnly: true,
        comments: [],
        notes: profile.notes,
        baselineUnits: 1200000,
        adjustedUnits: 1200000 + deltaUnits,
      });
    }

    for (const act of activities) {
      const planner = userById.get(act.ownerUserId) || defaultPlanner;
      const plannerId = planner?.id || act.ownerUserId;
      const plannerName = planner?.name || 'Demand Planner';
      const deltaUnits = Math.round(act.totalUpliftUnits || 0);
      const deltaPct = Number((act.totalUpliftPct || 0).toFixed(2));
      const deltaValue = Math.round(deltaUnits * VALUE_PER_UNIT);
      const productNodes = act.scope?.nodeIds || [];
      const apgs = act.scope?.apgs || [];
      const from = act.scope?.monthRange?.from || 'Nov 26';
      const to = act.scope?.monthRange?.to || 'Dec 26';

      items.push({
        id: act.id,
        name: act.name,
        type: 'activity',
        plannerId,
        plannerName,
        createdAt: act.createdAt,
        scope: {
          productNodes,
          apgs,
          period: { from, to },
          text: buildScopeText(productNodes, apgs, from, to),
        },
        deltaUnits,
        deltaPct,
        deltaValue,
        direction: deltaUnits > 0 ? 'up' : deltaUnits < 0 ? 'down' : 'neutral',
        status: act.status || (act.enabled ? 'committed' : 'saved'),
        commentCount: commentCounts[act.id] || 0,
        readOnly: true,
        comments: [],
        notes: act.notes,
        driverIds: act.driverIds,
        baselineUnits: 1000000,
        adjustedUnits: 1000000 + deltaUnits,
      });
    }

    if (items.length === 0 && defaultPlanner) {
      for (const seed of FALLBACK_DUMMY_SEEDS) {
        const deltaValue = Math.round(seed.deltaUnits * VALUE_PER_UNIT);
        items.push({
          id: seed.id,
          name: seed.name,
          type: seed.type,
          plannerId: defaultPlanner.id,
          plannerName: defaultPlanner.name,
          createdAt: new Date(Date.now() - 86400000).toISOString(),
          scope: {
            productNodes: seed.productNodes,
            apgs: seed.apgs,
            period: { from: seed.from, to: seed.to },
            text: buildScopeText(seed.productNodes, seed.apgs, seed.from, seed.to),
          },
          deltaUnits: seed.deltaUnits,
          deltaPct: seed.deltaPct,
          deltaValue,
          direction: seed.deltaUnits > 0 ? 'up' : seed.deltaUnits < 0 ? 'down' : 'neutral',
          status: seed.status,
          commentCount: commentCounts[seed.id] || 0,
          readOnly: true,
          comments: [],
          notes: seed.notes,
          baselineUnits: 1200000,
          adjustedUnits: 1200000 + seed.deltaUnits,
        });
      }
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
    const found = all.find((a) => a.id === id);
    if (!found) return undefined;
    const comments = await commentRepository.list({ adjustmentId: id });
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
      from: filters.from,
      to: filters.to,
      activity: filters.activity,
    };

    const mrfGroups = aggregate({ ...baseParams, level: 1, planningCycle: 'MRF' });
    const currentGroups = aggregate({ ...baseParams, level: 1, planningCycle: 'Current cycle' });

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
