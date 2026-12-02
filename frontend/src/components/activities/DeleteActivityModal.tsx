import React from 'react';
import { Trash2 } from 'lucide-react';
import { labels } from '../../constants/labels';

interface DeleteActivityModalProps {
  target: { id: string; name: string } | null;
  isDeleting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const DeleteActivityModal: React.FC<DeleteActivityModalProps> = ({
  target,
  isDeleting = false,
  onCancel,
  onConfirm,
}) => {
  if (!target) return null;
  const { deleteModal: l } = labels.activity;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-surface border border-border rounded-card shadow-lg w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center gap-2.5 px-5 py-3.5 border-b border-border">
          <Trash2 className="w-4 h-4 text-negative shrink-0" />
          <h2 className="text-base font-semibold text-text-primary">{l.title}</h2>
        </div>

        <div className="p-5">
          <p className="text-xs text-text-secondary leading-relaxed">{l.body(target.name)}</p>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-border bg-bg-subtle/40">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="px-3.5 py-1.5 text-sm font-medium text-text-secondary bg-surface border border-border rounded-card hover:bg-bg-subtle disabled:opacity-50"
          >
            {l.cancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="px-4 py-1.5 text-sm font-semibold text-white bg-negative rounded-card hover:opacity-90 disabled:opacity-50"
          >
            {l.confirm}
          </button>
        </div>
      </div>
    </div>
  );
};
