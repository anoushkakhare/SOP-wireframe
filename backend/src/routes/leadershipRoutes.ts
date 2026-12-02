import { Router } from 'express';
import { leadershipController } from '../controllers/leadershipController';
import { authenticateJwt } from '../middleware/auth';

const router = Router();

router.get('/adjustments', authenticateJwt, (req, res) => leadershipController.listAdjustments(req, res));
router.get('/adjustments/waterfall', authenticateJwt, (req, res) => leadershipController.getWaterfall(req, res));
router.get('/adjustments/:id', authenticateJwt, (req, res) => leadershipController.getAdjustmentById(req, res));

export default router;
