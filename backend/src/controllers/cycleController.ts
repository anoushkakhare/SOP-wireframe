import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { cycleRepository } from '../repositories/cycleRepository';
import { getSnapshots } from '../shared/snapshots';

function sendCycleError(res: Response, err: any, fallback: string): void {
  const status = err.statusCode || 400;
  res.status(status).json({
    error: err.message || fallback,
    ...(err.reason ? { reason: err.reason } : {}),
    ...(err.blockingItems ? { blockingItems: err.blockingItems } : {}),
  });
}

export class CycleController {
  getState(_req: AuthenticatedRequest, res: Response): void {
    res.json(cycleRepository.getState());
  }

  listSnapshots(_req: AuthenticatedRequest, res: Response): void {
    res.json(getSnapshots());
  }

  freeze(req: AuthenticatedRequest, res: Response): void {
    try {
      const userId = req.user!.id;
      const { note } = req.body || {};
      res.json(cycleRepository.freeze(userId, note));
    } catch (err: any) {
      sendCycleError(res, err, 'Error freezing cycle');
    }
  }

  unfreeze(req: AuthenticatedRequest, res: Response): void {
    try {
      const userId = req.user!.id;
      const { note } = req.body || {};
      res.json(cycleRepository.unfreeze(userId, note));
    } catch (err: any) {
      sendCycleError(res, err, 'Error unfreezing cycle');
    }
  }

  lock(req: AuthenticatedRequest, res: Response): void {
    try {
      const userId = req.user!.id;
      const { note } = req.body || {};
      res.json(cycleRepository.lock(userId, note));
    } catch (err: any) {
      sendCycleError(res, err, 'Error locking cycle');
    }
  }

  runAction(req: AuthenticatedRequest, res: Response): void {
    try {
      const userId = req.user!.id;
      const { name } = req.params;
      res.json(cycleRepository.runAction(name, userId));
    } catch (err: any) {
      sendCycleError(res, err, 'Error running cycle action');
    }
  }
}

export const cycleController = new CycleController();
