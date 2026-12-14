import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { commentService } from '../services/commentService';
import { authService } from '../services/authService';
import { leadershipService } from '../services/leadershipService';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';
import { CommentThreadLink, CommentThreadStatus } from '../types';

export const COMMENTS_QUERY_KEY = ['comments'] as const;

export function useComments() {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { addToast } = useUiStore();

  const threadsQuery = useQuery({
    queryKey: COMMENTS_QUERY_KEY,
    queryFn: () => commentService.list(),
    enabled: isAuthenticated,
    staleTime: 15_000,
  });

  const usersQuery = useQuery({
    queryKey: ['auth-users'],
    queryFn: () => authService.listUsers(),
    enabled: isAuthenticated,
    staleTime: 5 * 60_000,
  });

  const adjustmentsQuery = useQuery({
    queryKey: ['leadership-adjustments-all'],
    queryFn: () => leadershipService.listAdjustments(),
    enabled: isAuthenticated,
    staleTime: 30_000,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: COMMENTS_QUERY_KEY });
    queryClient.invalidateQueries({ queryKey: ['leadership', 'adjustments'] });
  };

  const createThread = useMutation({
    mutationFn: (input: { link?: CommentThreadLink | null; assigneeId?: string; text: string }) =>
      commentService.createThread(input),
    onSuccess: () => {
      invalidate();
      addToast('Comment thread created', 'success');
    },
    onError: (err: Error) => addToast(err.message || 'Failed to create comment', 'error'),
  });

  const addReply = useMutation({
    mutationFn: ({ threadId, text }: { threadId: string; text: string }) =>
      commentService.addReply(threadId, text),
    onSuccess: invalidate,
    onError: (err: Error) => addToast(err.message || 'Failed to add reply', 'error'),
  });

  const updateComment = useMutation({
    mutationFn: ({ threadId, commentId, text }: { threadId: string; commentId: string; text: string }) =>
      commentService.updateComment(threadId, commentId, text),
    onSuccess: invalidate,
    onError: (err: Error) => addToast(err.message || 'Failed to update comment', 'error'),
  });

  const deleteComment = useMutation({
    mutationFn: ({ threadId, commentId }: { threadId: string; commentId: string }) =>
      commentService.deleteComment(threadId, commentId),
    onSuccess: invalidate,
    onError: (err: Error) => addToast(err.message || 'Failed to delete comment', 'error'),
  });

  const updateThreadStatus = useMutation({
    mutationFn: ({ threadId, status }: { threadId: string; status: CommentThreadStatus }) =>
      commentService.updateThreadStatus(threadId, status),
    onSuccess: (_data, vars) => {
      invalidate();
      addToast(vars.status === 'resolved' ? 'Thread resolved' : 'Thread reopened', 'success');
    },
    onError: (err: Error) => addToast(err.message || 'Failed to update thread status', 'error'),
  });

  const deleteThread = useMutation({
    mutationFn: (threadId: string) => commentService.deleteThread(threadId),
    onSuccess: () => {
      invalidate();
      addToast('Thread deleted', 'success');
    },
    onError: (err: Error) => addToast(err.message || 'Failed to delete thread', 'error'),
  });

  const threads = threadsQuery.data || [];
  const openCount = threads.filter((t) => t.status === 'open').length;

  return {
    threads,
    openCount,
    isLoading: threadsQuery.isLoading,
    users: usersQuery.data || [],
    adjustments: adjustmentsQuery.data || [],
    createThread,
    addReply,
    updateComment,
    deleteComment,
    updateThreadStatus,
    deleteThread,
  };
}

