import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  MoreVertical,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Star,
  Trash2,
} from 'lucide-react';
import { HierarchyNode, Preset } from '../../types';
import { usePresets, useApplyPreset } from '../../hooks/usePresets';
import { usePresetStore } from '../../store/presetStore';
import { useViewStore } from '../../store/viewStore';
import { useFilterStore } from '../../store/filterStore';
import { useUiStore } from '../../store/uiStore';
import { isPresetModified, serializePresetData } from '../../utils/presetUtils';
import { RenamePresetModal } from './RenamePresetModal';
import { ConfirmDialog } from '../layout/ConfirmDialog';

interface PresetsMenuProps {
  hierarchyNodes: HierarchyNode[];
  variant?: 'pill' | 'select';
  selectedPresetId?: string | null;
  isModifiedOverride?: boolean;
  onSelectPreset?: (preset: Preset | null) => void;
}

export const PresetsMenu: React.FC<PresetsMenuProps> = ({
  hierarchyNodes,
  variant = 'pill',
  selectedPresetId,
  isModifiedOverride,
  onSelectPreset,
}) => {
  const { presets, activePreset, updatePreset, deletePreset, isUpdating, isDeleting } =
    usePresets();
  const { applyPreset, resetToAllData } = useApplyPreset(hierarchyNodes);
  const { openSavePresetModal } = usePresetStore();
  const { scope, apg, productLevel, timeGrain, measure, currency, customerView, salesBasis, packView } = useViewStore();
  const { appliedFilters } = useFilterStore();
  const { addToast } = useUiStore();

  const [isOpen, setIsOpen] = useState(false);
  const [openKebabId, setOpenKebabId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<Preset | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Preset | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const effectivePreset =
    selectedPresetId !== undefined
      ? presets.find((p) => p.id === selectedPresetId) || null
      : activePreset;

  const computedModified = useMemo(
    () =>
      isPresetModified(effectivePreset, {
        scope,
        apg,
        appliedFilters,
        productLevel,
        timeGrain,
        measure,
        currency,
        customerView,
        salesBasis,
        packView,
      }),
    [effectivePreset, scope, apg, appliedFilters, productLevel, timeGrain, measure, currency, customerView, salesBasis, packView]
  );

  const modified = isModifiedOverride !== undefined ? isModifiedOverride : computedModified;

  useEffect(() => {
    if (!isOpen) {
      setOpenKebabId(null);
      return;
    }
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (openKebabId) {
          setOpenKebabId(null);
        } else {
          setIsOpen(false);
          buttonRef.current?.focus();
        }
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, openKebabId]);

  const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!menuRef.current) return;
    const items = Array.from(
      menuRef.current.querySelectorAll<HTMLElement>('[data-menu-item="true"]')
    );
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(currentIndex + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

  const handleUpdateWithCurrent = async (preset: Preset) => {
    const { filters, view } = serializePresetData({
      scope,
      apg,
      planningCycle: appliedFilters.planningCycle || 'Current cycle',
      activity: appliedFilters.activity || 'Demand driver',
      timeRange: appliedFilters.timeRange,
      startDate: appliedFilters.startDate,
      endDate: appliedFilters.endDate,
      productLevel,
      timeGrain,
      measure,
      currency,
      customerView,
      salesBasis,
      packView,
      includeView: preset.view !== null,
      includeTimeRange: preset.filters.timeRange !== null,
    });
    try {
      await updatePreset({ id: preset.id, dto: { filters, view } });
      addToast(`Updated '${preset.name}'`, 'success');
      setOpenKebabId(null);
      setIsOpen(false);
    } catch (err: any) {
      addToast(err?.message || 'Failed to update preset', 'error');
    }
  };

  const handleToggleDefault = async (preset: Preset) => {
    try {
      await updatePreset({ id: preset.id, dto: { isDefault: !preset.isDefault } });
      addToast(
        !preset.isDefault
          ? `Set '${preset.name}' as default`
          : `Removed default from '${preset.name}'`,
        'success'
      );
      setOpenKebabId(null);
    } catch (err: any) {
      addToast(err?.message || 'Failed to update default preset', 'error');
    }
  };

  const handleOpenSaveModal = () => {
    setIsOpen(false);
    openSavePresetModal({
      filters: {
        scope: [...scope],
        apg: [...apg],
        planningCycle: appliedFilters.planningCycle || 'Current cycle',
        activity: appliedFilters.activity || 'Demand driver',
        timeRange: {
          timeRange: appliedFilters.timeRange,
          startDate: appliedFilters.startDate,
          endDate: appliedFilters.endDate,
        },
      },
      view: {
        productLevel,
        timeGrain,
        measure,
        currency,
        customerView,
        salesBasis,
        packView,
      },
    });
  };

  if (!presets || presets.length === 0) {
    return null;
  }

  return (
    <div ref={containerRef} className={variant === 'select' ? 'relative w-full' : 'relative shrink-0'}>
      {variant === 'select' ? (
        <div>
          <label className="block text-[11px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
            Preset
          </label>
          <button
            ref={buttonRef}
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={isOpen}
            aria-label={effectivePreset ? `Preset: ${effectivePreset.name}` : 'Preset: All data (no preset)'}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-surface border border-border rounded-card text-left text-xs font-medium text-text-primary hover:border-border-strong transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus:border-primary-700 cursor-pointer"
          >
            <span className="flex items-center gap-1.5 min-w-0">
              <Bookmark
                className={`w-3.5 h-3.5 shrink-0 ${effectivePreset ? 'text-primary-700 fill-primary-700/15' : 'text-text-secondary'
                  }`}
              />
              <span className="truncate">
                {effectivePreset ? effectivePreset.name : 'All data (no preset)'}
              </span>
              {effectivePreset && modified && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
                  Modified
                </span>
              )}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-text-secondary transition-transform shrink-0 ${isOpen ? 'rotate-180' : ''
                }`}
            />
          </button>
        </div>
      ) : (
        <button
          ref={buttonRef}
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          aria-label={effectivePreset ? `Filter preset: ${effectivePreset.name}` : 'Filter presets'}
          title={effectivePreset ? effectivePreset.name : 'Filter presets'}
          className={`h-14 md:h-16 md:max-w-[160px] px-2.5 md:px-3 bg-surface border rounded-card shadow-card hover:shadow-md transition-all flex items-center gap-1.5 cursor-pointer ${effectivePreset
              ? 'border-primary-300 bg-primary-50/40 text-primary-900 hover:border-primary-700'
              : 'border-border-strong text-text-secondary hover:text-text-primary hover:border-primary-300'
            }`}
        >
          <Bookmark
            className={`w-4 h-4 shrink-0 ${effectivePreset ? 'text-primary-700 fill-primary-700/15' : 'text-text-secondary'
              }`}
          />
          <span className="hidden md:inline truncate text-xs font-semibold">
            {effectivePreset ? effectivePreset.name : 'Presets'}
          </span>
          {effectivePreset && modified && (
            <span className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
              Modified
            </span>
          )}
          <ChevronDown
            className={`hidden md:block w-3.5 h-3.5 text-text-secondary transition-transform shrink-0 ${isOpen ? 'rotate-180' : ''
              }`}
          />
        </button>
      )}

      {isOpen && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Filter presets"
          onKeyDown={handleMenuKeyDown}
          className={
            variant === 'select'
              ? 'absolute left-0 right-0 top-full mt-1 bg-surface border border-border rounded-card shadow-lg overflow-hidden z-[60]'
              : 'absolute left-0 top-full mt-1.5 bg-surface border border-border-strong rounded-card shadow-xl z-40 py-1.5 w-72 sm:w-80'
          }
        >
          {/* All data (no preset) */}
          <button
            type="button"
            role="menuitem"
            data-menu-item="true"
            onClick={() => {
              if (onSelectPreset) {
                onSelectPreset(null);
              } else {
                resetToAllData();
              }
              setIsOpen(false);
            }}
            className="w-full px-3 py-2 text-left text-xs flex items-center gap-2 hover:bg-primary-50 transition-colors cursor-pointer"
          >
            <span className="w-4 flex items-center justify-center shrink-0">
              {!effectivePreset && <Check className="w-3.5 h-3.5 text-primary-700" />}
            </span>
            <span className={!effectivePreset ? 'font-semibold text-primary-900' : 'text-text-primary'}>
              All data (no preset)
            </span>
          </button>

          <div className="my-1 border-t border-border" />

          <div className="max-h-64 overflow-y-auto divide-y divide-border/40">
            {presets.map((preset) => {
              const isActive = effectivePreset?.id === preset.id;
              const isKebabOpen = openKebabId === preset.id;
              return (
                <div key={preset.id} className="relative">
                  <div className="flex items-center justify-between px-2 py-1.5 hover:bg-primary-50/70 transition-colors">
                    <button
                      type="button"
                      role="menuitem"
                      data-menu-item="true"
                      onClick={() => {
                        if (onSelectPreset) {
                          onSelectPreset(preset);
                        } else {
                          applyPreset(preset);
                        }
                        setIsOpen(false);
                      }}
                      className="flex-1 min-w-0 flex items-center gap-2 text-left px-1 py-0.5 cursor-pointer"
                    >
                      <span className="w-4 flex items-center justify-center shrink-0">
                        {isActive ? (
                          <Check className="w-3.5 h-3.5 text-primary-700" />
                        ) : preset.isDefault ? (
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                        ) : null}
                      </span>
                      <span
                        className={`text-xs truncate ${isActive ? 'font-semibold text-primary-900' : 'text-text-primary'
                          }`}
                        title={preset.name}
                      >
                        {preset.name}
                      </span>
                      {isActive && preset.isDefault && (
                        <Star
                          className="w-3 h-3 text-amber-500 fill-amber-400 shrink-0"
                          aria-label="Default preset"
                        />
                      )}
                    </button>

                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={isKebabOpen}
                      aria-label={`Actions for ${preset.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenKebabId((prev) => (prev === preset.id ? null : preset.id));
                      }}
                      className="p-1 rounded hover:bg-border/50 text-text-secondary hover:text-text-primary cursor-pointer shrink-0"
                    >
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {isActive && modified && (
                    <div className="flex items-center gap-2 px-8 pb-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => handleUpdateWithCurrent(preset)}
                        disabled={isUpdating}
                        className="text-primary-700 hover:text-primary-900 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Update preset
                      </button>
                      <span className="text-border">·</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (onSelectPreset) {
                            onSelectPreset(preset);
                          } else {
                            applyPreset(preset);
                          }
                          setIsOpen(false);
                        }}
                        className="text-text-secondary hover:text-text-primary font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Revert
                      </button>
                    </div>
                  )}

                  {isKebabOpen && (
                    <div
                      role="menu"
                      aria-label={`Actions for ${preset.name}`}
                      className="absolute right-2 top-8 w-48 bg-surface border border-border-strong rounded-card shadow-lg z-50 py-1"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpenKebabId(null);
                          setIsOpen(false);
                          setRenameTarget(preset);
                        }}
                        className="w-full px-3 py-1.5 text-left text-xs text-text-primary hover:bg-primary-50 flex items-center gap-2 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5 text-text-secondary" />
                        Rename
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleUpdateWithCurrent(preset)}
                        className="w-full px-3 py-1.5 text-left text-xs text-text-primary hover:bg-primary-50 flex items-center gap-2 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-text-secondary" />
                        Update with current filters
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleToggleDefault(preset)}
                        className="w-full px-3 py-1.5 text-left text-xs text-text-primary hover:bg-primary-50 flex items-center gap-2 cursor-pointer"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${preset.isDefault
                              ? 'text-amber-500 fill-amber-400'
                              : 'text-text-secondary'
                            }`}
                        />
                        {preset.isDefault ? 'Remove default' : 'Set as default'}
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpenKebabId(null);
                          setIsOpen(false);
                          setDeleteTarget(preset);
                        }}
                        className="w-full px-3 py-1.5 text-left text-xs text-negative hover:bg-negative-bg flex items-center gap-2 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="my-1 border-t border-border" />

          <button
            type="button"
            role="menuitem"
            data-menu-item="true"
            onClick={handleOpenSaveModal}
            className="w-full px-3 py-2 text-left text-xs font-semibold text-primary-700 hover:bg-primary-50 flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Save current filters as preset…
          </button>
        </div>
      )}

      <RenamePresetModal
        preset={renameTarget}
        existingPresets={presets}
        onClose={() => setRenameTarget(null)}
        isLoading={isUpdating}
        onRename={async (id, newName) => {
          await updatePreset({ id, dto: { name: newName } });
          addToast(`Renamed preset to '${newName}'`, 'success');
        }}
      />

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete preset"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        isDestructive
        isLoading={isDeleting}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deletePreset(deleteTarget.id);
            addToast(`Deleted preset '${deleteTarget.name}'`, 'success');
            setDeleteTarget(null);
          } catch (err: any) {
            addToast(err?.message || 'Failed to delete preset', 'error');
          }
        }}
      />
    </div>
  );
};
