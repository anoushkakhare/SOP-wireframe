import React, { useState } from 'react';
import { FileDown } from 'lucide-react';
import { Drawer } from '../layout/Drawer';
import { ScenarioCard } from './ScenarioCard';
import { ActivityCard } from './ActivityCard';
import { ActivityVersionsModal } from '../activities/ActivityVersionsModal';
import { DeleteActivityModal } from '../activities/DeleteActivityModal';
import { Activity, ActivityVersionSnapshot, Scenario } from '../../types';
import { useScenarios } from '../../hooks/useScenarios';
import { useActivities } from '../../hooks/useActivities';
import { useScenarioStore } from '../../store/scenarioStore';
import { useUiStore } from '../../store/uiStore';
import { loadActivityIntoEditor } from '../../utils/activityEditor';
import { labels } from '../../constants/labels';

interface ScenarioSelectorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ScenarioSelectorDrawer: React.FC<ScenarioSelectorDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const { scenarios, isLoading } = useScenarios();
  const {
    activities,
    drivers,
    isLoadingActivities,
    toggleActivity,
    duplicateActivity,
    deleteActivity,
    isDeleting,
    getActivityVersions,
  } = useActivities();
  const { activeScenario, setActiveScenario } = useScenarioStore();
  const { setDeleteScenarioTarget, setExportReportModalOpen, addToast } = useUiStore();

  const [versionsTarget, setVersionsTarget] = useState<Activity | null>(null);
  const [deleteActivityTarget, setDeleteActivityTarget] = useState<{ id: string; name: string } | null>(null);

  const { scenarioDrawer: l } = labels;
  const { drawerSection: actL, toasts: actToasts } = labels.activity;

  const handleSelect = (scenario: Scenario) => {
    setActiveScenario(scenario);
    onClose();
  };

  const handleDelete = (scenario: Scenario) => {
    setDeleteScenarioTarget({ id: scenario.id, name: scenario.name });
  };

  const handleEditActivity = (activity: Activity) => {
    loadActivityIntoEditor(activity, undefined, onClose);
  };

  const handleOpenVersion = (activity: Activity, snapshot: ActivityVersionSnapshot) => {
    setVersionsTarget(null);
    loadActivityIntoEditor(activity, snapshot, onClose);
  };

  const handleToggleActivity = async (activity: Activity) => {
    try {
      await toggleActivity({ id: activity.id, enabled: !activity.enabled });
    } catch {
      addToast(actToasts.createError, 'error');
    }
  };

  const handleDuplicateActivity = async (activity: Activity) => {
    try {
      await duplicateActivity(activity.id);
      addToast(actToasts.duplicated, 'success');
    } catch {
      addToast(actToasts.duplicateError, 'error');
    }
  };

  const handleConfirmDeleteActivity = async () => {
    if (!deleteActivityTarget) return;
    try {
      await deleteActivity(deleteActivityTarget.id);
      addToast(actToasts.deleted, 'success');
    } catch {
      addToast(actToasts.deleteError, 'error');
    } finally {
      setDeleteActivityTarget(null);
    }
  };

  return (
    <>
      <Drawer isOpen={isOpen} onClose={onClose} title={l.title}>
        <div className="space-y-6">
          {/* Export report action */}
          <button
            type="button"
            onClick={() => {
              onClose();
              setExportReportModalOpen(true);
            }}
            className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-card border border-primary-200 bg-primary-50/70 hover:bg-primary-100/70 text-left transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <FileDown className="w-4 h-4 text-primary-700 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-primary-900">
                  {labels.exports.reportMenu.button}
                </div>
                <div className="text-[11px] text-text-secondary truncate">
                  {labels.exports.reportMenu.subtitle}
                </div>
              </div>
            </div>
          </button>

          {/* Scenarios section */}
          <div className="space-y-3">
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-20 bg-surface border border-border rounded-card p-3 animate-pulse"
                  />
                ))}
              </div>
            ) : scenarios.length === 0 ? (
              <div className="p-6 text-center text-xs text-text-secondary bg-primary-50 border border-border rounded-card">
                {l.emptyState}
              </div>
            ) : (
              scenarios.map((scen) => (
                <ScenarioCard
                  key={scen.id}
                  scenario={scen}
                  isActive={activeScenario?.id === scen.id}
                  onSelect={handleSelect}
                  onDelete={handleDelete}
                />
              ))
            )}
          </div>

          {/* Activities section */}
          <div className="pt-4 border-t border-border space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                {actL.title}
              </h3>
              {activities.length > 0 && (
                <span className="text-[11px] font-medium text-text-secondary">
                  {activities.length}
                </span>
              )}
            </div>

            {isLoadingActivities ? (
              <div className="space-y-2.5">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-20 bg-surface border border-border rounded-card p-3 animate-pulse"
                  />
                ))}
              </div>
            ) : activities.length === 0 ? (
              <div className="p-4 text-center text-xs text-text-secondary bg-bg-subtle border border-border rounded-card">
                {actL.emptyState}
              </div>
            ) : (
              <div className="space-y-2.5">
                {activities.map((act) => (
                  <ActivityCard
                    key={act.id}
                    activity={act}
                    drivers={drivers}
                    onToggleEnabled={handleToggleActivity}
                    onEdit={handleEditActivity}
                    onVersions={setVersionsTarget}
                    onDuplicate={handleDuplicateActivity}
                    onDelete={(a) => setDeleteActivityTarget({ id: a.id, name: a.name })}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </Drawer>

      <ActivityVersionsModal
        activity={versionsTarget}
        onClose={() => setVersionsTarget(null)}
        fetchVersions={getActivityVersions}
        onOpenVersion={handleOpenVersion}
      />

      <DeleteActivityModal
        target={deleteActivityTarget}
        isDeleting={isDeleting}
        onCancel={() => setDeleteActivityTarget(null)}
        onConfirm={handleConfirmDeleteActivity}
      />
    </>
  );
};
