import { request } from './apiClient';
import { CycleActionName, CycleState, DataReviewReadinessResponse } from '../types';
import { getCompletedStepsCount, getStepStatuses } from '@shared/readiness';
import { getSnapshots, SnapshotSummary } from '@shared/snapshots';

export const cycleService = {
  getState(): Promise<CycleState> {
    return request<CycleState>('/cycle');
  },

  async getSnapshots(): Promise<SnapshotSummary[]> {
    try {
      return await request<SnapshotSummary[]>('/cycle/snapshots');
    } catch (err) {
      if (import.meta.env.VITE_DEMO_MODE !== 'false') {
        return getSnapshots();
      }
      throw err;
    }
  },

  freeze(note?: string): Promise<CycleState> {
    return request<CycleState>('/cycle/freeze', {
      method: 'POST',
      body: JSON.stringify({ note: note || undefined }),
    });
  },

  unfreeze(note?: string): Promise<CycleState> {
    return request<CycleState>('/cycle/unfreeze', {
      method: 'POST',
      body: JSON.stringify({ note: note || undefined }),
    });
  },

  lock(note?: string): Promise<CycleState> {
    return request<CycleState>('/cycle/lock', {
      method: 'POST',
      body: JSON.stringify({ note: note || undefined }),
    });
  },

  runAction(name: CycleActionName): Promise<CycleState> {
    return request<CycleState>(`/cycle/actions/${name}/run`, {
      method: 'POST',
    });
  },

  async demoCompleteSignoff(): Promise<DataReviewReadinessResponse> {
    try {
      return await request<DataReviewReadinessResponse>('/demo/complete-signoff', {
        method: 'POST',
      });
    } catch (err) {
      if (import.meta.env.VITE_DEMO_MODE !== 'false') {
        const steps = getStepStatuses({
          feeds: [{ name: 'All feeds', status: 'loaded' }],
          mappingGapsCount: 0,
          nullValuesCount: 0,
          missingItemsCount: 0,
          innovationReviewed: true,
          comboPacksReviewed: true,
          signedOff: true,
          signedBy: 'Demand Planner',
        });
        return {
          totalSteps: steps.length,
          completedSteps: getCompletedStepsCount(steps),
          steps,
          signedOff: true,
          signoff: {
            signedBy: 'Demand Planner',
            signedAt: new Date().toISOString(),
            cycle: 'Current cycle',
          },
          checklist: [],
          blockingItems: [],
        };
      }
      throw err;
    }
  },
};

