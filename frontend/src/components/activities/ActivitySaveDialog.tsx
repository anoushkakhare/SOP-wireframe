import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { labels } from '../../constants/labels';

interface ActivitySaveDialogProps {
  isOpen: boolean;
  activityName: string;
  nextVersion?: number;
  isSaving?: boolean;
  onCancel: () => void;
  onConfirm: (note: string) => void;
}

export const ActivitySaveDialog: React.FC<ActivitySaveDialogProps> = ({
  isOpen,
  activityName,
  nextVersion,
  isSaving = false,
  onCancel,
  onConfirm,
}) => {
  const [note, setNote] = useState('');
  const { saveDialog: l } = labels.activity;

  useEffect(() => {
    if (isOpen) setNote('');
  }, [isOpen]);

  if (!isOpen) return null;

  const title = nextVersion ? l.editTitle(activityName, nextVersion) : l.createTitle;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-surface border border-border rounded-card shadow-lg w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
          <h2 className="text-base font-semibold text-text-primary truncate">{title}</h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="text-text-secondary hover:text-text-primary p-1 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onConfirm(note.trim());
          }}
          className="p-5 space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-text-primary mb-1.5">
              {l.noteLabel}
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={l.notePlaceholder}
              rows={3}
              autoFocus
              className="w-full px-3 py-2 text-sm bg-surface border border-border rounded-card focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSaving}
              className="px-3.5 py-1.5 text-sm font-medium text-text-secondary bg-surface border border-border rounded-card hover:bg-bg-subtle disabled:opacity-50"
            >
              {l.cancel}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-1.5 text-sm font-semibold text-white bg-primary-700 rounded-card hover:bg-primary-900 disabled:opacity-50"
            >
              {isSaving ? l.saving : l.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
