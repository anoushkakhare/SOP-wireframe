import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { activityService } from '../services/activityService';

export class ActivityController {
  async preview(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const result = await activityService.previewActivity(req.body || {});
      res.json(result);
    } catch (err: any) {
      res.status(err.statusCode || 400).json({ error: err.message || 'Error previewing activity' });
    }
  }

  async list(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const activities = await activityService.listActivities(req.user.id);
      res.json(activities);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error listing activities' });
    }
  }

  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const created = await activityService.createActivity(req.user, req.body || {});
      res.status(201).json(created);
    } catch (err: any) {
      res.status(err.statusCode || 400).json({
        error: err.message || 'Error creating activity',
        errors: err.errors,
        warnings: err.warnings,
        requiresAcknowledgement: err.requiresAcknowledgement,
      });
    }
  }

  async patch(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const { id } = req.params;
      if (typeof req.body?.enabled !== 'boolean') {
        res.status(400).json({ error: 'enabled (boolean) is required' });
        return;
      }
      const updated = await activityService.updateEnabled(id, req.user.id, req.body.enabled);
      res.json(updated);
    } catch (err: any) {
      res.status(err.statusCode || 400).json({ error: err.message || 'Error updating activity' });
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const { id } = req.params;
      await activityService.deleteActivity(id, req.user.id);
      res.json({ success: true, message: 'Activity deleted successfully' });
    } catch (err: any) {
      res.status(err.statusCode || 400).json({ error: err.message || 'Error deleting activity' });
    }
  }
}

export const activityController = new ActivityController();
