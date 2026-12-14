import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { masterDataPresetService } from '../services/masterDataPresetService';

export class MasterDataPresetController {
  async list(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const presets = await masterDataPresetService.listPresets(req.user.id);
      res.json(presets);
    } catch (err: any) {
      res.status(err.statusCode || 500).json({ error: err.message || 'Error listing presets' });
    }
  }

  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const created = await masterDataPresetService.createPreset(req.user.id, req.body);
      res.status(201).json(created);
    } catch (err: any) {
      res.status(err.statusCode || 400).json({ error: err.message || 'Error creating preset' });
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const updated = await masterDataPresetService.updatePreset(
        req.params.id,
        req.user.id,
        req.body
      );
      res.json(updated);
    } catch (err: any) {
      res.status(err.statusCode || 400).json({ error: err.message || 'Error updating preset' });
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      await masterDataPresetService.deletePreset(req.params.id, req.user.id);
      res.json({ success: true, message: 'Preset deleted successfully' });
    } catch (err: any) {
      res.status(err.statusCode || 400).json({ error: err.message || 'Error deleting preset' });
    }
  }
}

export const masterDataPresetController = new MasterDataPresetController();
