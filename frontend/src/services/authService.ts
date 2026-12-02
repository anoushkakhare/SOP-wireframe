import { request } from './apiClient';
import { LoginResponse, Role, User } from '../types';

export const authService = {
  async login(role: Role = 'demand_planner'): Promise<LoginResponse> {
    return request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
  },

  async listUsers(): Promise<User[]> {
    return request<User[]>('/auth/users');
  },
};

