import { CommentEntry, CommentLinkType, CommentThread, CommentThreadLink, CommentThreadStatus } from '../types';
import { activityRepository } from './activityRepository';
import { scenarioRepository } from './scenarioRepository';
import { userRepository } from './userRepository';

function makeHttpError(message: string, statusCode: number): Error {
  const err: any = new Error(message);
  err.statusCode = statusCode;
  return err;
}

const VALID_LINK_TYPES: ReadonlySet<CommentLinkType> = new Set([
  'general',
  'scenario',
  'activity',
  'adjustment',
]);

export interface CommentFilters {
  linkType?: CommentLinkType;
  linkId?: string;
  adjustmentId?: string;
  assigneeId?: string;
  status?: CommentThreadStatus;
}

export class CommentRepository {
  private threads: CommentThread[] = [];
  private seeded = false;

  private resolveLink(
    link?: Partial<CommentThreadLink> | null,
    legacyAdjustmentId?: string | null
  ): CommentThreadLink {
    if (link && link.type && VALID_LINK_TYPES.has(link.type)) {
      return link.type === 'general' || !link.id
        ? { type: 'general', id: null }
        : { type: link.type, id: link.id };
    }
    if (legacyAdjustmentId) {
      if (scenarioRepository.findByIdSync(legacyAdjustmentId)) {
        return { type: 'scenario', id: legacyAdjustmentId };
      }
      const act = activityRepository.findByIdSync(legacyAdjustmentId);
      if (act) {
        return { type: act.kind === 'adjustment' ? 'adjustment' : 'activity', id: legacyAdjustmentId };
      }
      return { type: 'scenario', id: legacyAdjustmentId };
    }
    return { type: 'general', id: null };
  }

  private migrateThread(thread: CommentThread): CommentThread {
    if (!thread.link || thread.adjustmentId !== undefined) {
      thread.link = this.resolveLink(thread.link, thread.adjustmentId);
      delete thread.adjustmentId;
    }
    return thread;
  }

  private async ensureSeeded(): Promise<void> {
    if (this.seeded) return;
    this.seeded = true;

    const planner = await userRepository.findByRole('demand_planner');
    const leader = await userRepository.findByRole('leadership');
    if (!planner || !leader) return;

    const scenarios = scenarioRepository.listAllSync();
    const activities = activityRepository.getAllSync();
    const upsideScenario = scenarios.find((s) => s.name === 'Upside case') || scenarios[0];
    const delayRisk = activities.find((a) => a.name === 'Raw material delay risk') || activities[0];

    const t1 = new Date(Date.now() - 3600 * 1000 * 6).toISOString();
    const t2 = new Date(Date.now() - 3600 * 1000 * 4).toISOString();
    const t3 = new Date(Date.now() - 3600 * 1000 * 2).toISOString();

    if (upsideScenario) {
      this.threads.push({
        id: 'thr_1',
        link: { type: 'scenario', id: upsideScenario.id },
        status: 'open',
        assigneeId: planner.id,
        createdById: leader.id,
        comments: [
          {
            id: 'cmt_1',
            authorId: leader.id,
            text: `Can you confirm the Modern Trade uplift assumption in ${upsideScenario.name} before freeze?`,
            createdAt: t1,
            editedAt: null,
          },
          {
            id: 'cmt_2',
            authorId: planner.id,
            text: 'Confirmed — promo calendar and distributor stock build are aligned with key accounts.',
            createdAt: t2,
            editedAt: null,
          },
        ],
      });
    }

    if (delayRisk) {
      this.threads.push({
        id: 'thr_2',
        link: {
          type: delayRisk.kind === 'adjustment' ? 'adjustment' : 'activity',
          id: delayRisk.id,
        },
        status: 'open',
        assigneeId: planner.id,
        createdById: leader.id,
        comments: [
          {
            id: 'cmt_3',
            authorId: leader.id,
            text: `Should we keep the full supplier buffer on ${delayRisk.name} through Jan 27?`,
            createdAt: t3,
            editedAt: null,
          },
        ],
      });
    }

    this.threads.push({
      id: 'thr_3',
      link: { type: 'general', id: null },
      status: 'open',
      assigneeId: leader.id,
      createdById: planner.id,
      comments: [
        {
          id: 'cmt_4',
          authorId: planner.id,
          text: 'All cycle data readiness checks are complete ahead of Friday S&OP review.',
          createdAt: t2,
          editedAt: null,
        },
      ],
    });
  }

  private async enrichThread(thread: CommentThread): Promise<CommentThread> {
    this.migrateThread(thread);
    const users = await userRepository.getAll();
    const nameById = new Map(users.map((u) => [u.id, u.name]));

    return {
      ...thread,
      assigneeName: nameById.get(thread.assigneeId) || thread.assigneeId,
      createdByName: nameById.get(thread.createdById) || thread.createdById,
      comments: thread.comments.map((c) => ({
        ...c,
        authorName: nameById.get(c.authorId) || c.authorId,
      })),
    };
  }

  async list(filters: CommentFilters = {}): Promise<CommentThread[]> {
    await this.ensureSeeded();
    for (const t of this.threads) this.migrateThread(t);
    let result = this.threads;
    if (filters.linkType) {
      result = result.filter((t) => t.link.type === filters.linkType);
    }
    const targetId = filters.linkId ?? filters.adjustmentId;
    if (targetId !== undefined) {
      result = result.filter((t) => t.link.id === targetId);
    }
    if (filters.assigneeId) {
      result = result.filter((t) => t.assigneeId === filters.assigneeId);
    }
    if (filters.status) {
      result = result.filter((t) => t.status === filters.status);
    }
    return Promise.all(result.map((t) => this.enrichThread(t)));
  }

  async countByAdjustmentId(): Promise<Record<string, number>> {
    await this.ensureSeeded();
    const counts: Record<string, number> = {};
    for (const t of this.threads) {
      this.migrateThread(t);
      if (t.link.type !== 'general' && t.link.id) {
        counts[t.link.id] = (counts[t.link.id] || 0) + t.comments.length;
      }
    }
    return counts;
  }

  async createThread(
    input: {
      link?: Partial<CommentThreadLink> | null;
      adjustmentId?: string | null;
      assigneeId?: string;
      text: string;
    },
    authorId: string
  ): Promise<CommentThread> {
    await this.ensureSeeded();
    const text = (input.text || '').trim();
    if (!text) throw makeHttpError('Comment text is required', 400);

    let assigneeId = input.assigneeId;
    if (!assigneeId) {
      const planner = await userRepository.findByRole('demand_planner');
      assigneeId = planner?.id || authorId;
    }

    const now = new Date().toISOString();
    const thread: CommentThread = {
      id: `thr_${Date.now()}`,
      link: this.resolveLink(input.link, input.adjustmentId),
      status: 'open',
      assigneeId,
      createdById: authorId,
      comments: [
        {
          id: `cmt_${Date.now()}`,
          authorId,
          text,
          createdAt: now,
          editedAt: null,
        },
      ],
    };
    this.threads.unshift(thread);
    return this.enrichThread(thread);
  }

  async addReply(threadId: string, text: string, authorId: string): Promise<CommentThread> {
    await this.ensureSeeded();
    const thread = this.threads.find((t) => t.id === threadId);
    if (!thread) throw makeHttpError('Thread not found', 404);

    const trimmed = (text || '').trim();
    if (!trimmed) throw makeHttpError('Reply text is required', 400);

    const comment: CommentEntry = {
      id: `cmt_${Date.now()}`,
      authorId,
      text: trimmed,
      createdAt: new Date().toISOString(),
      editedAt: null,
    };
    thread.comments.push(comment);
    return this.enrichThread(thread);
  }

  async updateComment(threadId: string, commentId: string, text: string, userId: string): Promise<CommentThread> {
    await this.ensureSeeded();
    const thread = this.threads.find((t) => t.id === threadId);
    if (!thread) throw makeHttpError('Thread not found', 404);

    const comment = thread.comments.find((c) => c.id === commentId);
    if (!comment) throw makeHttpError('Comment not found', 404);
    if (comment.authorId !== userId) {
      throw makeHttpError('Only the comment author can edit this comment', 403);
    }

    const trimmed = (text || '').trim();
    if (!trimmed) throw makeHttpError('Comment text cannot be empty', 400);

    comment.text = trimmed;
    comment.editedAt = new Date().toISOString();
    return this.enrichThread(thread);
  }

  async deleteComment(threadId: string, commentId: string, userId: string): Promise<CommentThread> {
    await this.ensureSeeded();
    const thread = this.threads.find((t) => t.id === threadId);
    if (!thread) throw makeHttpError('Thread not found', 404);

    const idx = thread.comments.findIndex((c) => c.id === commentId);
    if (idx === -1) throw makeHttpError('Comment not found', 404);
    if (thread.comments[idx].authorId !== userId) {
      throw makeHttpError('Only the comment author can delete this comment', 403);
    }

    thread.comments.splice(idx, 1);
    return this.enrichThread(thread);
  }

  async updateThreadStatus(threadId: string, status: CommentThreadStatus): Promise<CommentThread> {
    await this.ensureSeeded();
    const thread = this.threads.find((t) => t.id === threadId);
    if (!thread) throw makeHttpError('Thread not found', 404);
    if (status !== 'open' && status !== 'resolved') {
      throw makeHttpError('Status must be open or resolved', 400);
    }
    thread.status = status;
    return this.enrichThread(thread);
  }

  async deleteThread(threadId: string, userId: string): Promise<boolean> {
    await this.ensureSeeded();
    const idx = this.threads.findIndex((t) => t.id === threadId);
    if (idx === -1) throw makeHttpError('Thread not found', 404);
    if (this.threads[idx].createdById !== userId) {
      throw makeHttpError('Only the thread creator can delete this thread', 403);
    }
    this.threads.splice(idx, 1);
    return true;
  }
}

export const commentRepository = new CommentRepository();
