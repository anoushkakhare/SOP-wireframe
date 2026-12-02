import { request } from './apiClient';
import { CycleActionName, CycleState, DataReviewReadinessResponse } from '../types';

export const cycleService = {
  getState(): Promise<CycleState> {
    return request<CycleState>('/cycle');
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
        return {
          totalSteps: 6,
          completedSteps: 6,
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

