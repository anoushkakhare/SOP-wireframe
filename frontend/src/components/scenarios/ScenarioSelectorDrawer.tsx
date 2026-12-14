import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { Drawer } from '../layout/Drawer';
import { ConfirmDialog } from '../layout/ConfirmDialog';
import { ScenarioCard } from './ScenarioCard';
import { ActivityCard } from './ActivityCard';
import { CreateScenarioView } from './CreateScenarioView';
import { ScenarioDetailView } from './ScenarioDetailView';
import {
  DEFAULT_SECTION_FILTERS,
  matchesDateFilter,
  SectionFilterBar,
  SectionFilters,
} from './SectionFilterBar';
import { ActivityVersionsModal } from '../activities/ActivityVersionsModal';
import { DeleteActivityModal } from '../activities/DeleteActivityModal';
import {
  Activity,
  ActivityVersionSnapshot,
  CreateScenarioDto,
  Scenario,
  UpdateScenarioDto,
} from '../../types';
import { useScenarios } from '../../hooks/useScenarios';
import { useActivities } from '../../hooks/useActivities';
import { useCycle } from '../../hooks/useCycle';
import { useScenarioStore } from '../../store/scenarioStore';
import { useUiStore } from '../../store/uiStore';
import { loadActivityIntoEditor } from '../../utils/activityEditor';
import { labels } from '../../constants/labels';

interface ScenarioSelectorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

type DrawerMode = 'list' | 'create' | 'detail';

export const ScenarioSelectorDrawer: React.FC<ScenarioSelectorDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    scenarios,
    isLoading,
    createScenario,
    isCreating,
    updateScenario,
    isUpdating,
    commitScenario,
    isCommitting,
  } = useScenarios();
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
  const { cycle } = useCycle();
  const { activeScenario } = useScenarioStore();
  const { setDeleteScenarioTarget, addToast } = useUiStore();

  const [mode, setMode] = useState<DrawerMode>('list');
  const [detailScenarioId, setDetailScenarioId] = useState<string | null>(null);
  const [commitReplaceTarget, setCommitReplaceTarget] = useState<Scenario | null>(null);

  const [scenFilters, setScenFilters] = useState<SectionFilters>(DEFAULT_SECTION_FILTERS);
  const [actFilters, setActFilters] = useState<SectionFilters>(DEFAULT_SECTION_FILTERS);
  const [adjFilters, setAdjFilters] = useState<SectionFilters>(DEFAULT_SECTION_FILTERS);

  const [versionsTarget, setVersionsTarget] = useState<Activity | null>(null);
  const [deleteActivityTarget, setDeleteActivityTarget] = useState<{ id: string; name: string } | null>(null);

  const { scenarioDrawer: l } = labels;
  const { toasts: actToasts } = labels.activity;
  const isCycleFrozen = cycle?.status === 'frozen' || cycle?.status === 'locked';

  const committedScenario = useMemo(
    () => scenarios.find((s) => s.status === 'committed'),
    [scenarios]
  );

  const activityById = useMemo(
    () => new Map(activities.map((a) => [a.id, a])),
    [activities]
  );

  const detailScenario = useMemo(
    () => scenarios.find((s) => s.id === detailScenarioId) || null,
    [scenarios, detailScenarioId]
  );

  const onlyActivities = useMemo(
    () => activities.filter((a) => a.kind !== 'adjustment'),
    [activities]
  );
  const onlyAdjustments = useMemo(
    () => activities.filter((a) => a.kind === 'adjustment'),
    [activities]
  );

  const filteredScenarios = useMemo(() => {
    const q = scenFilters.search.trim().toLowerCase();
    return scenarios.filter((s) => {
      if (q && !s.name.toLowerCase().includes(q)) return false;
      if (scenFilters.status !== 'all' && s.status !== scenFilters.status) return false;
      if (!matchesDateFilter(s.lastModified, scenFilters.date)) return false;
      if (scenFilters.kind !== 'all') {
        const hasKind = (s.items || []).some((ref) => {
          const item = activityById.get(ref.activityId);
          return item && item.kind === scenFilters.kind;
        });
        if (!hasKind) return false;
      }
      if (scenFilters.driverId !== 'all') {
        const hasDriver = (s.items || []).some((ref) => {
          const item = activityById.get(ref.activityId);
          return item && item.driverIds.includes(scenFilters.driverId as any);
        });
        if (!hasDriver) return false;
      }
      return true;
    });
  }, [scenarios, scenFilters, activityById]);

  const filterItems = (list: Activity[], f: SectionFilters) => {
    const q = f.search.trim().toLowerCase();
    return list.filter((a) => {
      if (q && !a.name.toLowerCase().includes(q)) return false;
      if (f.driverId !== 'all' && !a.driverIds.includes(f.driverId as any)) return false;
      if (f.status === 'enabled' && !a.enabled) return false;
      if (f.status === 'disabled' && a.enabled) return false;
      if (!matchesDateFilter(a.updatedAt, f.date)) return false;
      return true;
    });
  };

  const filteredActivities = useMemo(
    () => filterItems(onlyActivities, actFilters),
    [onlyActivities, actFilters]
  );
  const filteredAdjustments = useMemo(
    () => filterItems(onlyAdjustments, adjFilters),
    [onlyAdjustments, adjFilters]
  );

  const scenarioHasUpdates = (scen: Scenario) =>
    (scen.items || []).some((ref) => {
      const act = activityById.get(ref.activityId);
      return Boolean(act && act.version > ref.version);
    });

  const handleClose = () => {
    setMode('list');
    setDetailScenarioId(null);
    onClose();
  };

  const handleCreateScenario = async (dto: CreateScenarioDto) => {
    await createScenario(dto);
    addToast(dto.commit ? labels.toasts.commitSuccess : labels.toasts.saveSuccess, 'success');
    setMode('list');
  };

  const handleUpdateScenario = async (id: string, dto: UpdateScenarioDto) => {
    await updateScenario({ id, dto });
    addToast(labels.toasts.saveSuccess, 'success');
  };

  const runCommit = async (id: string) => {
    try {
      await commitScenario(id);
      addToast(labels.toasts.commitSuccess, 'success');
    } catch (err: any) {
      addToast(err?.message || labels.toasts.commitError, 'error');
    }
  };

  const handleCommitFromCard = (scen: Scenario) => {
    if (isCycleFrozen) return;
    if (committedScenario && committedScenario.id !== scen.id) {
      setCommitReplaceTarget(scen);
      return;
    }
    void runCommit(scen.id);
  };

  const handleDeleteScenario = (scenario: Scenario) => {
    setDeleteScenarioTarget({ id: scenario.id, name: scenario.name });
  };

  const handleEditActivity = (activity: Activity) => {
    loadActivityIntoEditor(activity, undefined, handleClose);
  };

  const handleOpenVersion = (activity: Activity, snapshot: ActivityVersionSnapshot) => {
    setVersionsTarget(null);
    loadActivityIntoEditor(activity, snapshot, handleClose);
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

  const handleRequestDeleteActivity = (item: Activity) => {
    const usedBy = scenarios.filter((s) => (s.items || []).some((ref) => ref.activityId === item.id));
    if (usedBy.length > 0) {
      const names = usedBy.map((s) => `"${s.name}"`).join(', ');
      addToast(`Cannot delete "${item.name}": used by scenario(s) ${names}.`, 'error');
      return;
    }
    setDeleteActivityTarget({ id: item.id, name: item.name });
  };

  const handleConfirmDeleteActivity = async () => {
    if (!deleteActivityTarget) return;
    try {
      await deleteActivity(deleteActivityTarget.id);
      addToast(actToasts.deleted, 'success');
    } catch (err: any) {
      addToast(err?.message || actToasts.deleteError, 'error');
    } finally {
      setDeleteActivityTarget(null);
    }
  };

  return (
    <>
      <Drawer isOpen={isOpen} onClose={handleClose} title={l.title}>
        {mode === 'create' ? (
          <CreateScenarioView
            activities={activities}
            drivers={drivers}
            committedScenario={committedScenario}
            isCycleFrozen={isCycleFrozen}
            isSubmitting={isCreating}
            onCancel={() => setMode('list')}
            onCreate={handleCreateScenario}
          />
        ) : mode === 'detail' && detailScenario ? (
          <ScenarioDetailView
            scenario={detailScenario}
            activities={activities}
            committedScenario={committedScenario}
            isCycleFrozen={isCycleFrozen}
            isUpdating={isUpdating}
            isCommitting={isCommitting}
            onBack={() => {
              setDetailScenarioId(null);
              setMode('list');
            }}
            onUpdate={handleUpdateScenario}
            onCommit={runCommit}
          />
        ) : (
          <div className="space-y-6">
            {/* 1. Scenarios section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                  Scenarios ({filteredScenarios.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setMode('create')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-card bg-primary-700 text-white hover:bg-primary-800 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create scenario
                </button>
              </div>

              <SectionFilterBar
                filters={scenFilters}
                onChange={setScenFilters}
                drivers={drivers}
                showKindFilter
                placeholder="Search scenarios…"
                statusOptions={[
                  { value: 'all', label: 'All statuses' },
                  { value: 'committed', label: 'Committed' },
                  { value: 'saved', label: 'Saved' },
                ]}
              />

              {isLoading ? (
                <div className="space-y-2.5">
                  {Array.from({ length: 2 }).map((_, i) => (
                    <div key={i} className="h-20 bg-surface border border-border rounded-card p-3 animate-pulse" />
                  ))}
                </div>
              ) : filteredScenarios.length === 0 ? (
                <div className="p-4 text-center text-xs text-text-secondary bg-bg-subtle border border-border rounded-card">
                  {l.emptyState}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredScenarios.map((scen) => (
                    <ScenarioCard
                      key={scen.id}
                      scenario={scen}
                      isActive={activeScenario?.id === scen.id}
                      hasUpdates={scenarioHasUpdates(scen)}
                      isCycleFrozen={isCycleFrozen}
                      onSelect={(s) => {
                        setDetailScenarioId(s.id);
                        setMode('detail');
                      }}
                      onCommit={handleCommitFromCard}
                      onDelete={handleDeleteScenario}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* 2. Activities section */}
            <div className="pt-4 border-t border-border space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                Activities ({filteredActivities.length})
              </h3>

              <SectionFilterBar
                filters={actFilters}
                onChange={setActFilters}
                drivers={drivers}
                placeholder="Search activities…"
                statusOptions={[
                  { value: 'all', label: 'All statuses' },
                  { value: 'enabled', label: 'Enabled' },
                  { value: 'disabled', label: 'Disabled' },
                ]}
              />

              {isLoadingActivities ? (
                <div className="h-20 bg-surface border border-border rounded-card p-3 animate-pulse" />
              ) : filteredActivities.length === 0 ? (
                <div className="p-4 text-center text-xs text-text-secondary bg-bg-subtle border border-border rounded-card">
                  No activities match filters.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredActivities.map((act) => (
                    <ActivityCard
                      key={act.id}
                      activity={act}
                      drivers={drivers}
                      onToggleEnabled={handleToggleActivity}
                      onEdit={handleEditActivity}
                      onVersions={setVersionsTarget}
                      onDuplicate={handleDuplicateActivity}
                      onDelete={handleRequestDeleteActivity}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* 3. Adjustments section */}
            <div className="pt-4 border-t border-border space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                Adjustments ({filteredAdjustments.length})
              </h3>

              <SectionFilterBar
                filters={adjFilters}
                onChange={setAdjFilters}
                drivers={drivers}
                placeholder="Search adjustments…"
                statusOptions={[
                  { value: 'all', label: 'All statuses' },
                  { value: 'enabled', label: 'Enabled' },
                  { value: 'disabled', label: 'Disabled' },
                ]}
              />

              {isLoadingActivities ? (
                <div className="h-20 bg-surface border border-border rounded-card p-3 animate-pulse" />
              ) : filteredAdjustments.length === 0 ? (
                <div className="p-4 text-center text-xs text-text-secondary bg-bg-subtle border border-border rounded-card">
                  No adjustments match filters.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredAdjustments.map((adj) => (
                    <ActivityCard
                      key={adj.id}
                      activity={adj}
                      drivers={drivers}
                      onToggleEnabled={handleToggleActivity}
                      onEdit={handleEditActivity}
                      onVersions={setVersionsTarget}
                      onDuplicate={handleDuplicateActivity}
                      onDelete={handleRequestDeleteActivity}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        isOpen={!!commitReplaceTarget}
        onClose={() => setCommitReplaceTarget(null)}
        onConfirm={() => {
          if (commitReplaceTarget) {
            const targetId = commitReplaceTarget.id;
            setCommitReplaceTarget(null);
            void runCommit(targetId);
          }
        }}
        title="Replace committed scenario?"
        message={
          commitReplaceTarget && committedScenario
            ? `Committing "${commitReplaceTarget.name}" will replace currently committed scenario "${committedScenario.name}".`
            : ''
        }
        confirmLabel="Commit"
      />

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
