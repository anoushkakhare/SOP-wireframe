import { Router, Request, Response } from 'express';
import { dataReviewRepository } from '../repositories/dataReviewRepository';
import { userRepository } from '../repositories/userRepository';

const router = Router();

// DEMO ONLY: completes all data readiness checks and signs off; only active when DEMO_MODE is enabled.
router.post('/complete-signoff', async (_req: Request, res: Response) => {
  const demoMode = process.env.DEMO_MODE !== 'false' && process.env.DEMO_MODE !== '0';
  if (!demoMode) {
    res.status(403).json({ error: 'Demo endpoint disabled when DEMO_MODE is off' });
    return;
  }

  try {
    const planner = await userRepository.findByRole('demand_planner');
    const readiness = dataReviewRepository.completeAndSignoffForDemo(planner?.name || 'Demand Planner');
    res.json(readiness);
  } catch (err: any) {
    res.status(err.statusCode || 500).json({ error: err.message || 'Demo signoff failed' });
  }
});

export default router;
