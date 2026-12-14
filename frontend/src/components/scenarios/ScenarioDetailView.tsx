import React, { useState, useEffect } from 'react';
import { ArrowLeft, CloudUpload, RefreshCw } from 'lucide-react';
import { Activity, Scenario, UpdateScenarioDto } from '../../types';
import { StatusBadge } from './StatusBadge';

interface ScenarioDetailViewProps {
  scenario: Scenario;
  activities: Activity[];
  committedScenario?: Scenario;
  isCycleFrozen: boolean;
  isUpdating: boolean;
  isCommitting: boolean;
  onBack: () => void;
  onUpdate: (id: string, dto: UpdateScenarioDto) => Promise<void>;
  onCommit: (id: string) => Promise<void>;
}

export const ScenarioDetailView: React.FC<ScenarioDetailViewProps> = ({
  scenario,
  activities,
  committedScenario,
  isCycleFrozen,
  isUpdating,
  isCommitting,
  onBack,
  onUpdate,
  onCommit,
}) => {
  const [name, setName] = useState(scenario.name);
  const [nameError, setNameError] = useState('');
  const [confirmReplaceCommit, setConfirmReplaceCommit] = useState(false);

  useEffect(() => {
    setName(scenario.name);
    setNameError('');
    setConfirmReplaceCommit(false);
  }, [scenario.id, scenario.name]);

  const activityById = new Map(activities.map((a) => [a.id, a]));
  const nameChanged = name.trim() !== scenario.name;

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError('Enter a scenario name.');
      return;
    }
    try {
      await onUpdate(scenario.id, { name: trimmed });
      setNameError('');
    } catch (err: any) {
      setNameError(err?.message || 'Could not update scenario name.');
    }
  };

  const handleUpdateItemVersion = async (activityId: string, latestVersion: number) => {
    const nextItems = scenario.items.map((ref) =>
      ref.activityId === activityId ? { ...ref, version: latestVersion } : ref
    );
    await onUpdate(scenario.id, { items: nextItems });
  };

  const handleCommitClick = async () => {
    if (isCycleFrozen) return;
    if (committedScenario && committedScenario.id !== scenario.id && !confirmReplaceCommit) {
      setConfirmReplaceCommit(true);
      return;
    }
    setConfirmReplaceCommit(false);
    await onCommit(scenario.id);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-1.5 rounded-card border border-border hover:bg-bg-subtle text-text-secondary cursor-pointer shrink-0"
            aria-label="Back to scenarios"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-text-primary truncate">
            Scenario details
          </h3>
        </div>
        <StatusBadge status={scenario.status} />
      </div>

      {/* Editable name only */}
      <form onSubmit={handleSaveName} className="space-y-1.5">
        <label className="block text-xs font-semibold text-text-primary">Scenario name</label>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setNameError('');
            }}
            className="flex-1 px-3 py-1.5 text-xs bg-surface border border-border rounded-card focus:outline-none focus:border-primary-700"
          />
          <button
            type="submit"
            disabled={!nameChanged || isUpdating}
            className="px-3 py-1.5 text-xs font-semibold rounded-card bg-primary-700 text-white hover:bg-primary-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Save
          </button>
        </div>
        {nameError && <p className="text-xs text-negative">{nameError}</p>}
      </form>

      {/* Commit action */}
      {scenario.status !== 'committed' && (
        <div className="space-y-2">
          <button
            type="button"
            disabled={isCycleFrozen || isCommitting}
            onClick={handleCommitClick}
            title={isCycleFrozen ? 'Planning cycle is frozen or locked' : 'Commit this scenario'}
            className="w-full py-2 px-3 rounded-card text-xs font-semibold flex items-center justify-center gap-1.5 bg-primary-700 text-white hover:bg-primary-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <CloudUpload className="w-3.5 h-3.5" />
            {isCommitting
              ? 'Committing…'
              : confirmReplaceCommit
                ? 'Confirm replace committed scenario'
                : 'Commit scenario'}
          </button>
          {isCycleFrozen && (
            <p className="text-[11px] text-text-secondary">
              Commit is disabled while the planning cycle is frozen or locked.
            </p>
          )}
          {confirmReplaceCommit && committedScenario && (
            <div className="p-2.5 rounded-card bg-amber-50 border border-amber-200 text-xs text-amber-900">
              Replace currently committed scenario <strong>"{committedScenario.name}"</strong>? Click again to confirm.
            </div>
          )}
        </div>
      )}

      {/* Pinned items */}
      <div className="space-y-2 pt-2 border-t border-border">
        <div className="text-xs font-semibold text-text-primary">
          Pinned items ({scenario.items.length})
        </div>
        <div className="space-y-2">
          {scenario.items.map((ref) => {
            const act = activityById.get(ref.activityId);
            const hasNewer = Boolean(act && act.version > ref.version);
            return (
              <div
                key={ref.activityId}
                className="p-3 bg-surface border border-border rounded-card space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-semibold text-text-primary truncate">
                      {act?.name || ref.activityId}
                    </span>
                    {act && (
                      <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-bg-subtle text-text-secondary border border-border">
                        {act.kind === 'adjustment' ? 'Adjustment' : 'Activity'}
                      </span>
                    )}
                  </div>
                  <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-primary-100 text-primary-900 shrink-0">
                    Pinned v{ref.version}
                  </span>
                </div>

                {hasNewer && act && (
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60">
                    <span className="text-[11px] font-medium text-amber-800">
                      Newer version available (v{act.version})
                    </span>
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleUpdateItemVersion(ref.activityId, act.version)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-card bg-amber-100 text-amber-900 hover:bg-amber-200 disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Update
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
