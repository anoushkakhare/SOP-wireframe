import { Router } from 'express';
import { presetController } from '../controllers/presetController';
import { authenticateJwt } from '../middleware/auth';

const router = Router();
router.get('/', authenticateJwt, presetController.list.bind(presetController));
router.post('/', authenticateJwt, presetController.create.bind(presetController));
router.put('/:id', authenticateJwt, presetController.update.bind(presetController));
router.delete('/:id', authenticateJwt, presetController.delete.bind(presetController));

export default router;

