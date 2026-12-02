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

  demoCompleteSignoff(): Promise<DataReviewReadinessResponse> {
    return request<DataReviewReadinessResponse>('/demo/complete-signoff', {
      method: 'POST',
    });
  },
};

