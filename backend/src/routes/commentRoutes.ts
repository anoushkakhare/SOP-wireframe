import { Router } from 'express';
import { commentController } from '../controllers/commentController';
import { authenticateJwt } from '../middleware/auth';

const router = Router();

router.get('/', authenticateJwt, (req, res) => commentController.list(req, res));
router.post('/', authenticateJwt, (req, res) => commentController.createThread(req, res));
router.post('/:threadId/replies', authenticateJwt, (req, res) => commentController.addReply(req, res));
router.patch('/:threadId/comments/:commentId', authenticateJwt, (req, res) => commentController.updateComment(req, res));
router.delete('/:threadId/comments/:commentId', authenticateJwt, (req, res) => commentController.deleteComment(req, res));
router.patch('/:threadId', authenticateJwt, (req, res) => commentController.updateThreadStatus(req, res));
router.delete('/:threadId', authenticateJwt, (req, res) => commentController.deleteThread(req, res));

export default router;
