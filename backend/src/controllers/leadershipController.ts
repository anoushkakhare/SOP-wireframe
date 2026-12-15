import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { AdjustmentFilterParams, adjustmentRepository } from '../repositories/adjustmentRepository';

function extractFilters(req: AuthenticatedRequest): AdjustmentFilterParams {
  return {
    scope: req.query.scope as string | undefined,
    apg: req.query.apg as string | undefined,
    timeGrain: req.query.timeGrain as string | undefined,
    measure: (req.query.measure || req.query.uom) as string | undefined,
    currency: req.query.currency as string | undefined,
    from: req.query.from as string | undefined,
    to: req.query.to as string | undefined,
    planningCycle: req.query.planningCycle as string | undefined,
    snapshotId: req.query.snapshotId as string | undefined,
    activity: req.query.activity as string | undefined,
    plannerId: req.query.plannerId as string | undefined,
    // TODO: apply salesBasis & packView when backend data supports it
    salesBasis: req.query.salesBasis as string | undefined,
    packView: req.query.packView as string | undefined,
  };
}

export class LeadershipController {
  async listAdjustments(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const items = await adjustmentRepository.list(extractFilters(req));
      res.json(items);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error fetching adjustments' });
    }
  }

  async getWaterfall(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const waterfall = await adjustmentRepository.getWaterfall(extractFilters(req));
      res.json(waterfall);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error fetching adjustment waterfall' });
    }
  }

  async getAdjustmentById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const detail = await adjustmentRepository.getById(req.params.id);
      if (!detail) {
        res.status(404).json({ error: 'Adjustment not found' });
        return;
      }
      res.json(detail);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error fetching adjustment detail' });
    }
  }
}

export const leadershipController = new LeadershipController();
