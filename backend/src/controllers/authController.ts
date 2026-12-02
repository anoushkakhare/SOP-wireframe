import { Request, Response } from 'express';
import { authService } from '../services/authService';
import { userRepository } from '../repositories/userRepository';
import { Role } from '../types';

export class AuthController {
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { role } = req.body as { role?: Role };
      const result = await authService.login(role || 'demand_planner');
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Login failed' });
    }
  }

  async listUsers(_req: Request, res: Response): Promise<void> {
    try {
      const users = await userRepository.getAll();
      res.json(users.map(({ id, name, role, roleTitle }) => ({ id, name, role, roleTitle })));
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to list users' });
    }
  }
}

export const authController = new AuthController();

