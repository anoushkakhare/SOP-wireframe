import { Router } from 'express';
import { authenticateJwt } from '../middleware/auth';
import { masterDataPresetController } from '../controllers/masterDataPresetController';

const router = Router();

router.get('/', authenticateJwt, masterDataPresetController.list.bind(masterDataPresetController));
router.post('/', authenticateJwt, masterDataPresetController.create.bind(masterDataPresetController));
router.put('/:id', authenticateJwt, masterDataPresetController.update.bind(masterDataPresetController));
router.delete('/:id', authenticateJwt, masterDataPresetController.delete.bind(masterDataPresetController));

export default router;
