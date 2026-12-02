import { Router } from 'express';
import { authController } from '../controllers/authController';
import { authenticateJwt } from '../middleware/auth';

const router = Router();
router.post('/login', authController.login.bind(authController));
router.get('/users', authenticateJwt, authController.listUsers.bind(authController));

export default router;

