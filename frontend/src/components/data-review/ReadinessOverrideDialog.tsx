import React, { useEffect, useState } from 'react';
import { MIN_OVERRIDE_REASON_LENGTH, ReadinessOverrideCheckId } from '@shared/readiness';
import { Modal } from '../layout/Modal';
import { labels } from '../../constants/labels';

interface ReadinessOverrideDialogProps {
  isOpen: boolean;
  checkId: ReadinessOverrideCheckId | null;
  systemResult: string;
  isSubmitting?: boolean;
  onConfirm: (checkId: ReadinessOverrideCheckId, reason: string) => Promise<void> | void;
  onClose: () => void;
}

export const ReadinessOverrideDialog: React.FC<ReadinessOverrideDialogProps> = ({
  isOpen,
  checkId,
  systemResult,
  isSubmitting = false,
  onConfirm,
  onClose,
}) => {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const l = labels.readinessOverride;

  useEffect(() => {
    if (isOpen) {
      setReason('');
      setError(null);
    }
  }, [isOpen, checkId]);

  const trimmedLength = reason.trim().length;
  const isValid = trimmedLength >= MIN_OVERRIDE_REASON_LENGTH;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkId || !isValid || isSubmitting) return;
    setError(null);
    try {
      await onConfirm(checkId, reason.trim());
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save override');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={l.dialogTitle} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-lg bg-bg-page border border-border px-3 py-2 text-xs text-text-secondary">
          <span className="font-semibold text-text-primary">System: </span>
          {systemResult}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="readiness-override-reason"
            className="block text-xs font-semibold text-text-primary"
          >
            {l.reasonLabel}
          </label>
          <textarea
            id="readiness-override-reason"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={l.reasonPlaceholder}
            className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs text-text-primary placeholder:text-text-disabled focus:outline-none focus:ring-2 focus:ring-primary-500"
            autoFocus
          />
          <div className="flex items-center justify-between text-[11px]">
            <span className={isValid ? 'text-emerald-700 font-medium' : 'text-text-secondary'}>
              {l.minCharsHint(MIN_OVERRIDE_REASON_LENGTH, trimmedLength)}
            </span>
            {error && <span className="text-negative font-medium">{error}</span>}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-md border border-border-strong bg-surface text-text-primary hover:bg-bg-page transition-colors cursor-pointer"
          >
            {l.cancelButton}
          </button>
          <button
            type="submit"
            disabled={!isValid || isSubmitting}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-primary-700 text-white border border-primary-800 hover:bg-primary-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {l.confirmButton}
          </button>
        </div>
      </form>
    </Modal>
  );
};

