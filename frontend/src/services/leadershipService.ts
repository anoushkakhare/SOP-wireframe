import { request } from './apiClient';
import { LeadershipAdjustment, LeadershipWaterfallResponse, PackView, SalesBasis } from '../types';

export interface LeadershipQueryParams {
  scope?: string;
  apg?: string;
  timeGrain?: string;
  measure?: string;
  currency?: string;
  from?: string;
  to?: string;
  planningCycle?: string;
  snapshotId?: string;
  activity?: string;
  plannerId?: string;
  salesBasis?: SalesBasis;
  packView?: PackView;
}

function buildQs(params: LeadershipQueryParams): string {
  const p = new URLSearchParams();
  if (params.scope) p.set('scope', params.scope);
  if (params.apg) p.set('apg', params.apg);
  if (params.timeGrain) p.set('timeGrain', params.timeGrain);
  if (params.measure) p.set('measure', params.measure);
  if (params.currency) p.set('currency', params.currency);
  if (params.from) p.set('from', params.from);
  if (params.to) p.set('to', params.to);
  if (params.planningCycle) p.set('planningCycle', params.planningCycle);
  if (params.snapshotId) p.set('snapshotId', params.snapshotId);
  if (params.activity) p.set('activity', params.activity);
  if (params.plannerId) p.set('plannerId', params.plannerId);
  if (params.salesBasis) p.set('salesBasis', params.salesBasis);
  if (params.packView) p.set('packView', params.packView);
  const s = p.toString();
  return s ? `?${s}` : '';
}

export const leadershipService = {
  listAdjustments(params: LeadershipQueryParams = {}): Promise<LeadershipAdjustment[]> {
    return request<LeadershipAdjustment[]>(`/leadership/adjustments${buildQs(params)}`);
  },

  getWaterfall(params: LeadershipQueryParams = {}): Promise<LeadershipWaterfallResponse> {
    return request<LeadershipWaterfallResponse>(`/leadership/adjustments/waterfall${buildQs(params)}`);
  },

  getAdjustmentById(id: string): Promise<import('../types').AdjustmentDetail> {
    return request<import('../types').AdjustmentDetail>(`/leadership/adjustments/${encodeURIComponent(id)}`);
  },
};

