import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { ActivityValidationIssue } from '../../types';
import { labels } from '../../constants/labels';

interface ActivityWarningsDialogProps {
  isOpen: boolean;
  warnings: ActivityValidationIssue[];
  isSaving?: boolean;
  onCancel: () => void;
  onAcknowledge: () => void;
}

export const ActivityWarningsDialog: React.FC<ActivityWarningsDialogProps> = ({
  isOpen,
  warnings,
  isSaving = false,
  onCancel,
  onAcknowledge,
}) => {
  if (!isOpen) return null;
  const { warningsDialog: l } = labels.activity;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-surface border border-border rounded-card shadow-lg w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center gap-2.5 px-5 py-3.5 border-b border-border bg-warning-bg/40">
          <AlertTriangle className="w-5 h-5 text-warning shrink-0" />
          <h2 className="text-base font-semibold text-text-primary">{l.title}</h2>
        </div>

        <div className="p-5 space-y-3">
          <p className="text-xs text-text-secondary">{l.subtitle}</p>
          <ul className="space-y-1.5 max-h-48 overflow-y-auto">
            {warnings.map((w, idx) => (
              <li
                key={idx}
                className="text-xs text-text-primary bg-warning-bg/50 border border-warning/30 rounded px-2.5 py-1.5"
              >
                {w.message}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-border bg-bg-subtle/40">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="px-3.5 py-1.5 text-sm font-medium text-text-secondary bg-surface border border-border rounded-card hover:bg-bg-subtle disabled:opacity-50"
          >
            {l.cancel}
          </button>
          <button
            type="button"
            onClick={onAcknowledge}
            disabled={isSaving}
            className="px-4 py-1.5 text-sm font-semibold text-white bg-primary-700 rounded-card hover:bg-primary-900 disabled:opacity-50"
          >
            {l.acknowledgeAndSave}
          </button>
        </div>
      </div>
    </div>
  );
};

