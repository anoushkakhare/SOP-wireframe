import React, { useState, useEffect } from 'react';
import { X, Megaphone } from 'lucide-react';
import { labels } from '../../constants/labels';
import { DemandDriverId } from '../../types';
import { useActivities } from '../../hooks/useActivities';
import { useViewStore } from '../../store/viewStore';

interface ActivityDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ActivityDetailsModal: React.FC<ActivityDetailsModalProps> = ({ isOpen, onClose }) => {
  const { detailsModal: l } = labels.activity;
  const { drivers } = useActivities();
  const { setActivityDraft, setActivityMode } = useViewStore();

  const [name, setName] = useState('');
  const [driverIds, setDriverIds] = useState<DemandDriverId[]>([]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setDriverIds([]);
      setNotes('');
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const toggleDriver = (id: DemandDriverId) => {
    setDriverIds((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(l.nameRequired);
      return;
    }
    setActivityDraft({
      name: trimmed,
      driverIds,
      notes: notes.trim(),
      scope: null,
      inputLevel: null,
      uplift: { mode: 'pct', byPeriod: {} },
      overrides: [],
    });
    setActivityMode('scope');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-surface border border-border rounded-card shadow-lg w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-primary-700" />
            <h2 className="text-base font-semibold text-text-primary">{l.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-text-secondary hover:text-text-primary hover:bg-bg-subtle"
            aria-label={l.cancel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-primary mb-1">
              {l.nameLabel} <span className="text-negative">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder={l.namePlaceholder}
              autoFocus
              className="w-full px-3 py-2 text-sm border border-border rounded-card bg-surface text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            {error && <p className="text-xs text-negative mt-1">{error}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-primary mb-1.5">
              {l.driversLabel}
            </label>
            <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto p-2 border border-border rounded-card bg-bg-subtle/40">
              {drivers.map((d) => {
                const checked = driverIds.includes(d.id);
                return (
                  <label
                    key={d.id}
                    className="flex items-center gap-2 text-xs text-text-primary cursor-pointer py-1 px-1.5 rounded hover:bg-bg-subtle"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDriver(d.id)}
                      className="rounded border-border text-primary-700 focus:ring-primary-500"
                    />
                    <span className="truncate">{d.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-primary mb-1">
              {l.notesLabel}
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={l.notesPlaceholder}
              className="w-full px-3 py-2 text-sm border border-border rounded-card bg-surface text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-sm font-medium text-text-secondary bg-surface border border-border rounded-card hover:bg-bg-subtle"
            >
              {l.cancel}
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-sm font-semibold text-white bg-primary-700 rounded-card hover:bg-primary-900"
            >
              {l.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

