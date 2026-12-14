import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { commentRepository } from '../repositories/commentRepository';
import { CommentLinkType, CommentThreadStatus } from '../types';

export class CommentController {
  async list(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { linkType, linkId, adjustmentId, assigneeId, status } = req.query as {
        linkType?: CommentLinkType;
        linkId?: string;
        adjustmentId?: string;
        assigneeId?: string;
        status?: CommentThreadStatus;
      };
      const threads = await commentRepository.list({ linkType, linkId, adjustmentId, assigneeId, status });
      res.json(threads);
    } catch (err: any) {
      res.status(err.statusCode || 500).json({ error: err.message || 'Error listing comments' });
    }
  }

  async createThread(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { link, adjustmentId, assigneeId, text } = req.body || {};
      const created = await commentRepository.createThread(
        { link: link ?? null, adjustmentId: adjustmentId ?? null, assigneeId, text },
        req.user!.id
      );
      res.status(201).json(created);
    } catch (err: any) {
      res.status(err.statusCode || 400).json({ error: err.message || 'Error creating thread' });
    }
  }

  async addReply(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { threadId } = req.params;
      const { text } = req.body || {};
      const updated = await commentRepository.addReply(threadId, text, req.user!.id);
      res.status(201).json(updated);
    } catch (err: any) {
      res.status(err.statusCode || 400).json({ error: err.message || 'Error adding reply' });
    }
  }

  async updateComment(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { threadId, commentId } = req.params;
      const { text } = req.body || {};
      const updated = await commentRepository.updateComment(threadId, commentId, text, req.user!.id);
      res.json(updated);
    } catch (err: any) {
      res.status(err.statusCode || 400).json({ error: err.message || 'Error updating comment' });
    }
  }

  async deleteComment(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { threadId, commentId } = req.params;
      const updated = await commentRepository.deleteComment(threadId, commentId, req.user!.id);
      res.json(updated);
    } catch (err: any) {
      res.status(err.statusCode || 400).json({ error: err.message || 'Error deleting comment' });
    }
  }

  async updateThreadStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { threadId } = req.params;
      const { status } = req.body || {};
      const updated = await commentRepository.updateThreadStatus(threadId, status);
      res.json(updated);
    } catch (err: any) {
      res.status(err.statusCode || 400).json({ error: err.message || 'Error updating thread status' });
    }
  }

  async deleteThread(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { threadId } = req.params;
      await commentRepository.deleteThread(threadId, req.user!.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(err.statusCode || 400).json({ error: err.message || 'Error deleting thread' });
    }
  }
}

export const commentController = new CommentController();
