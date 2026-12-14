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
  X,
} from 'lucide-react';
import { labels } from '../../constants/labels';
import {
  isMasterDataPresetModified,
  suggestMasterDataPresetName,
  useApplyMasterDataPreset,
  useMasterDataPresets,
} from '../../hooks/useMasterDataPresets';
import { useMasterDataNavStore } from '../../pages/masterData/sections';
import { useMasterDataPresetStore } from '../../store/masterDataPresetStore';
import { useUiStore } from '../../store/uiStore';
import { MasterDataPreset } from '../../types';
import { PRESET_MAX_NAME_LENGTH } from '../../utils/presetUtils';
import { ConfirmDialog } from '../layout/ConfirmDialog';
import { Modal } from '../layout/Modal';
import { RenamePresetModal } from '../presets/RenamePresetModal';

interface MasterDataPresetsMenuProps {
  disabled?: boolean;
  fullWidth?: boolean;
}

export const MasterDataPresetsMenu: React.FC<MasterDataPresetsMenuProps> = ({
  disabled = false,
  fullWidth = false,
}) => {
  const {
    presets,
    activePreset,
    createPreset,
    updatePreset,
    deletePreset,
    isCreating,
    isUpdating,
    isDeleting,
  } = useMasterDataPresets();
  const { applyPreset, resetToAllData } = useApplyMasterDataPreset();
  const { isSaveModalOpen, openSaveModal, closeSaveModal } = useMasterDataPresetStore();
  const categories = useMasterDataNavStore((s) => s.categories);
  const brands = useMasterDataNavStore((s) => s.brands);
  const { addToast } = useUiStore();

  const [isOpen, setIsOpen] = useState(false);
  const [openKebabId, setOpenKebabId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<MasterDataPreset | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MasterDataPreset | null>(null);

  // Save modal state
  const [saveName, setSaveName] = useState('');
  const [saveAsDefault, setSaveAsDefault] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const t = labels.masterData.presets;
  const modified = useMemo(
    () => isMasterDataPresetModified(activePreset, categories, brands),
    [activePreset, categories, brands]
  );

  useEffect(() => {
    if (disabled) {
      setIsOpen(false);
      setOpenKebabId(null);
    }
  }, [disabled]);

  useEffect(() => {
    if (isSaveModalOpen) {
      setSaveName(suggestMasterDataPresetName(categories, brands));
      setSaveAsDefault(presets.length === 0);
      setSaveError(null);
    }
  }, [isSaveModalOpen, categories, brands, presets.length]);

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

  const handleUpdateWithCurrent = async (preset: MasterDataPreset) => {
    try {
      await updatePreset({
        id: preset.id,
        dto: { categories: [...categories], brands: [...brands] },
      });
      addToast(t.toastUpdated(preset.name), 'success');
      setOpenKebabId(null);
      setIsOpen(false);
    } catch (err: any) {
      addToast(err?.message || t.updateError, 'error');
    }
  };

  const handleToggleDefault = async (preset: MasterDataPreset) => {
    try {
      await updatePreset({ id: preset.id, dto: { isDefault: !preset.isDefault } });
      addToast(
        !preset.isDefault ? t.toastSetDefault(preset.name) : t.toastRemovedDefault(preset.name),
        'success'
      );
      setOpenKebabId(null);
    } catch (err: any) {
      addToast(err?.message || t.defaultError, 'error');
    }
  };

  const handleSaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = saveName.trim();
    if (!trimmed) {
      setSaveError(t.nameRequired);
      return;
    }
    if (trimmed.length > PRESET_MAX_NAME_LENGTH) {
      setSaveError(t.nameTooLong(PRESET_MAX_NAME_LENGTH));
      return;
    }
    if (presets.some((p) => p.name.trim().toLowerCase() === trimmed.toLowerCase())) {
      setSaveError(t.nameDuplicate(trimmed));
      return;
    }
    try {
      const created = await createPreset({
        name: trimmed,
        isDefault: saveAsDefault,
        categories: [...categories],
        brands: [...brands],
      });
      addToast(t.toastSaved(created.name), 'success');
      closeSaveModal();
    } catch (err: any) {
      setSaveError(err?.message || t.saveError);
    }
  };

  const summaryText = activePreset ? activePreset.name : t.triggerLabel;

  return (
    <div ref={containerRef} className={`relative ${fullWidth ? 'w-full' : ''}`}>
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={activePreset ? `${t.triggerLabel}: ${activePreset.name}` : t.triggerLabel}
        title={activePreset ? activePreset.name : t.triggerLabel}
        className={`relative inline-flex flex-col justify-center text-left px-2 min-[1500px]:px-2.5 py-1.5 bg-white/12 border border-white/25 rounded-card transition-colors ${
          fullWidth
            ? 'w-full'
            : 'min-w-[108px] min-[1500px]:min-w-[148px] max-w-[175px] min-[1500px]:max-w-[205px]'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-white/20 cursor-pointer'}`}
      >
        <span className="flex items-center gap-1 text-[10px] font-medium text-white/70 uppercase tracking-wider leading-none mb-0.5 truncate w-full">
          <Bookmark className="w-2.5 h-2.5 shrink-0" />
          <span className="truncate">{t.triggerLabel}</span>
          {activePreset && modified && (
            <span className="ml-auto inline-flex items-center px-1 py-px rounded-full text-[9px] font-semibold bg-warning-bg text-warning border border-warning/30 normal-case tracking-normal shrink-0">
              {t.modified}
            </span>
          )}
        </span>
        <span className="flex items-center justify-between gap-1 min-w-0 w-full">
          <span className="text-xs min-[1500px]:text-sm font-semibold text-white truncate">
            {summaryText}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-white/70 shrink-0 transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {isOpen && !disabled && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={t.menuAriaLabel}
          onKeyDown={handleMenuKeyDown}
          className={
            fullWidth
              ? 'absolute left-0 right-0 top-full mt-1 bg-surface border border-border-strong rounded-card shadow-xl z-50 py-1.5'
              : 'absolute right-0 top-full mt-1.5 bg-surface border border-border-strong rounded-card shadow-xl z-50 py-1.5 w-72 sm:w-80'
          }
        >
          <button
            type="button"
            role="menuitem"
            data-menu-item="true"
            onClick={() => {
              resetToAllData();
              setIsOpen(false);
            }}
            className="w-full px-3 py-2 text-left text-xs flex items-center gap-2 hover:bg-primary-50 transition-colors cursor-pointer"
          >
            <span className="w-4 flex items-center justify-center shrink-0">
              {!activePreset && <Check className="w-3.5 h-3.5 text-primary-700" />}
            </span>
            <span className={!activePreset ? 'font-semibold text-primary-900' : 'text-text-primary'}>
              {t.allData}
            </span>
          </button>

          <div className="my-1 border-t border-border" />

          <div className="max-h-64 overflow-y-auto divide-y divide-border/40">
            {presets.map((preset) => {
              const isActive = activePreset?.id === preset.id;
              const isKebabOpen = openKebabId === preset.id;
              return (
                <div key={preset.id} className="relative">
                  <div className="flex items-center justify-between px-2 py-1.5 hover:bg-primary-50/70 transition-colors">
                    <button
                      type="button"
                      role="menuitem"
                      data-menu-item="true"
                      onClick={() => {
                        applyPreset(preset);
                        setIsOpen(false);
                      }}
                      className="flex-1 min-w-0 flex items-center gap-2 text-left px-1 py-0.5 cursor-pointer"
                    >
                      <span className="w-4 flex items-center justify-center shrink-0">
                        {isActive ? (
                          <Check className="w-3.5 h-3.5 text-primary-700" />
                        ) : preset.isDefault ? (
                          <Star className="w-3.5 h-3.5 text-warning fill-warning" />
                        ) : null}
                      </span>
                      <span
                        className={`text-xs truncate ${
                          isActive ? 'font-semibold text-primary-900' : 'text-text-primary'
                        }`}
                        title={preset.name}
                      >
                        {preset.name}
                      </span>
                      {isActive && preset.isDefault && (
                        <Star
                          className="w-3 h-3 text-warning fill-warning shrink-0"
                          aria-label={t.defaultPresetAria}
                        />
                      )}
                    </button>

                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={isKebabOpen}
                      aria-label={t.actionsForPreset(preset.name)}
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
                        {t.updatePreset}
                      </button>
                      <span className="text-border">·</span>
                      <button
                        type="button"
                        onClick={() => {
                          applyPreset(preset);
                          setIsOpen(false);
                        }}
                        className="text-text-secondary hover:text-text-primary font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        {t.revert}
                      </button>
                    </div>
                  )}

                  {isKebabOpen && (
                    <div
                      role="menu"
                      aria-label={t.actionsForPreset(preset.name)}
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
                        {t.rename}
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleUpdateWithCurrent(preset)}
                        className="w-full px-3 py-1.5 text-left text-xs text-text-primary hover:bg-primary-50 flex items-center gap-2 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-text-secondary" />
                        {t.updateWithCurrent}
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleToggleDefault(preset)}
                        className="w-full px-3 py-1.5 text-left text-xs text-text-primary hover:bg-primary-50 flex items-center gap-2 cursor-pointer"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            preset.isDefault
                              ? 'text-warning fill-warning'
                              : 'text-text-secondary'
                          }`}
                        />
                        {preset.isDefault ? t.removeDefault : t.setAsDefault}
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
                        {t.delete}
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
            onClick={() => {
              setIsOpen(false);
              openSaveModal();
            }}
            className="w-full px-3 py-2 text-left text-xs font-semibold text-primary-700 hover:bg-primary-50 flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.saveCurrent}
          </button>
        </div>
      )}

      <Modal isOpen={isSaveModalOpen} onClose={closeSaveModal} title={t.saveTitle}>
        <form onSubmit={handleSaveSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="md-preset-name-input"
              className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5"
            >
              {t.nameLabel}
            </label>
            <input
              id="md-preset-name-input"
              type="text"
              value={saveName}
              onChange={(e) => {
                setSaveName(e.target.value);
                setSaveError(null);
              }}
              placeholder={t.namePlaceholder}
              maxLength={PRESET_MAX_NAME_LENGTH}
              autoFocus
              aria-invalid={Boolean(saveError)}
              aria-describedby={saveError ? 'md-save-preset-error' : undefined}
              className="w-full px-3 py-2 text-sm text-text-primary bg-surface border border-border rounded-input focus:outline-none focus:border-primary-700"
            />
            {saveError && (
              <p id="md-save-preset-error" role="alert" className="mt-1 text-xs text-negative font-medium">
                {saveError}
              </p>
            )}
          </div>

          <div className="bg-background rounded-card p-3 border border-border space-y-1 text-xs text-text-secondary">
            <div className="font-semibold text-text-primary">{t.includedFilters}</div>
            <div>
              {labels.masterData.filters.category}:{' '}
              <span className="font-medium text-text-primary">
                {categories.length > 0 ? categories.join(', ') : labels.masterData.filters.allCategories}
              </span>
            </div>
            <div>
              {labels.masterData.filters.brand}:{' '}
              <span className="font-medium text-text-primary">
                {brands.length > 0 ? brands.join(', ') : labels.masterData.filters.allBrands}
              </span>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-text-primary cursor-pointer select-none">
            <input
              type="checkbox"
              checked={saveAsDefault}
              onChange={(e) => setSaveAsDefault(e.target.checked)}
              className="rounded border-border-strong text-primary-700 focus:ring-primary-500"
            />
            <span>{t.setDefaultCheckbox}</span>
          </label>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <button
              type="button"
              onClick={closeSaveModal}
              disabled={isCreating}
              className="px-4 py-2 text-xs font-semibold text-text-secondary border border-border rounded-card hover:bg-primary-50 hover:border-border-strong flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={isCreating || !saveName.trim()}
              className="px-4 py-2 text-xs font-semibold text-white bg-primary-700 hover:bg-primary-900 rounded-card flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5" />
              {isCreating ? t.saving : t.saveSubmit}
            </button>
          </div>
        </form>
      </Modal>

      <RenamePresetModal
        preset={renameTarget}
        existingPresets={presets}
        onClose={() => setRenameTarget(null)}
        isLoading={isUpdating}
        onRename={async (id, newName) => {
          await updatePreset({ id, dto: { name: newName } });
          addToast(t.toastRenamed(newName), 'success');
        }}
      />

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title={t.deleteTitle}
        message={deleteTarget ? t.deleteConfirm(deleteTarget.name) : ''}
        confirmLabel={t.delete}
        isDestructive
        isLoading={isDeleting}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deletePreset(deleteTarget.id);
            addToast(t.toastDeleted(deleteTarget.name), 'success');
            setDeleteTarget(null);
          } catch (err: any) {
            addToast(err?.message || t.deleteError, 'error');
          }
        }}
      />
    </div>
  );
};
