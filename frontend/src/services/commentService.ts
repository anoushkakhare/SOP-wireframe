import { request } from './apiClient';
import { CommentLinkType, CommentThread, CommentThreadLink, CommentThreadStatus } from '../types';

export interface CommentListParams {
  linkType?: CommentLinkType;
  linkId?: string;
  assigneeId?: string;
  status?: CommentThreadStatus;
}

export const commentService = {
  list(params: CommentListParams = {}): Promise<CommentThread[]> {
    const qs = new URLSearchParams();
    if (params.linkType) qs.set('linkType', params.linkType);
    if (params.linkId !== undefined) qs.set('linkId', params.linkId);
    if (params.assigneeId) qs.set('assigneeId', params.assigneeId);
    if (params.status) qs.set('status', params.status);
    const s = qs.toString();
    return request<CommentThread[]>(`/comments${s ? `?${s}` : ''}`);
  },

  createThread(input: { link?: CommentThreadLink | null; assigneeId?: string; text: string }): Promise<CommentThread> {
    return request<CommentThread>('/comments', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  addReply(threadId: string, text: string): Promise<CommentThread> {
    return request<CommentThread>(`/comments/${encodeURIComponent(threadId)}/replies`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  },

  updateComment(threadId: string, commentId: string, text: string): Promise<CommentThread> {
    return request<CommentThread>(
      `/comments/${encodeURIComponent(threadId)}/comments/${encodeURIComponent(commentId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ text }),
      }
    );
  },

  deleteComment(threadId: string, commentId: string): Promise<CommentThread> {
    return request<CommentThread>(
      `/comments/${encodeURIComponent(threadId)}/comments/${encodeURIComponent(commentId)}`,
      { method: 'DELETE' }
    );
  },

  updateThreadStatus(threadId: string, status: CommentThreadStatus): Promise<CommentThread> {
    return request<CommentThread>(`/comments/${encodeURIComponent(threadId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  deleteThread(threadId: string): Promise<{ deleted: boolean; id: string }> {
    return request<{ deleted: boolean; id: string }>(`/comments/${encodeURIComponent(threadId)}`, {
      method: 'DELETE',
    });
  },
};

