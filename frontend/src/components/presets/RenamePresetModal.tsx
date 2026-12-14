import React, { useEffect, useState } from 'react';
import { Modal } from '../layout/Modal';
import { Check, X } from 'lucide-react';
import { PRESET_MAX_NAME_LENGTH } from '../../utils/presetUtils';

interface RenameablePreset {
  id: string;
  name: string;
}

interface RenamePresetModalProps {
  preset: RenameablePreset | null;
  existingPresets: RenameablePreset[];
  onClose: () => void;
  onRename: (id: string, newName: string) => Promise<void>;
  isLoading?: boolean;
}

export const RenamePresetModal: React.FC<RenamePresetModalProps> = ({
  preset,
  existingPresets,
  onClose,
  onRename,
  isLoading = false,
}) => {
  const [name, setName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (preset) {
      setName(preset.name);
      setErrorMsg(null);
    }
  }, [preset]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!preset) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg('Preset name is required.');
      return;
    }
    if (trimmed.length > PRESET_MAX_NAME_LENGTH) {
      setErrorMsg(`Preset name must be ${PRESET_MAX_NAME_LENGTH} characters or less.`);
      return;
    }
    if (
      existingPresets.some(
        (p) => p.id !== preset.id && p.name.trim().toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setErrorMsg(`A preset named "${trimmed}" already exists.`);
      return;
    }
    try {
      await onRename(preset.id, trimmed);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to rename preset.');
    }
  };

  return (
    <Modal isOpen={preset !== null} onClose={onClose} title="Rename preset">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="rename-preset-input"
            className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5"
          >
            Preset name
          </label>
          <input
            id="rename-preset-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setErrorMsg(null);
            }}
            maxLength={PRESET_MAX_NAME_LENGTH}
            autoFocus
            aria-invalid={Boolean(errorMsg)}
            aria-describedby={errorMsg ? 'rename-preset-error' : undefined}
            className="w-full px-3 py-2 text-sm text-text-primary bg-surface border border-border rounded-input focus:outline-none focus:border-primary-700"
          />
          {errorMsg && (
            <p id="rename-preset-error" role="alert" className="mt-1 text-xs text-negative font-medium">
              {errorMsg}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 text-xs font-semibold text-text-secondary border border-border rounded-card hover:bg-primary-50 hover:border-border-strong flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading || !name.trim()}
            className="px-4 py-2 text-xs font-semibold text-white bg-primary-700 hover:bg-primary-900 rounded-card flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            {isLoading ? 'Saving…' : 'Rename'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

