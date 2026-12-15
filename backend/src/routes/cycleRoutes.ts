import { Router } from 'express';
import { cycleController } from '../controllers/cycleController';
import { authenticateJwt, requireRole } from '../middleware/auth';

const router = Router();
const leadershipOnly = [authenticateJwt, requireRole(['leadership'])];

router.get('/', authenticateJwt, (req, res) => cycleController.getState(req, res));
router.get('/snapshots', authenticateJwt, (req, res) => cycleController.listSnapshots(req, res));
router.post('/freeze', ...leadershipOnly, (req, res) => cycleController.freeze(req, res));
router.post('/unfreeze', ...leadershipOnly, (req, res) => cycleController.unfreeze(req, res));
router.post('/lock', ...leadershipOnly, (req, res) => cycleController.lock(req, res));
router.post('/actions/:name/run', ...leadershipOnly, (req, res) => cycleController.runAction(req, res));

export default router;
