import React, { useEffect, useState } from 'react';
import { Modal } from '../layout/Modal';
import { Bookmark, X } from 'lucide-react';
import { HierarchyNode } from '../../types';
import { usePresets } from '../../hooks/usePresets';
import { usePresetStore } from '../../store/presetStore';
import { useViewStore } from '../../store/viewStore';
import { useFilterStore } from '../../store/filterStore';
import { useUiStore } from '../../store/uiStore';
import {
  PRESET_MAX_NAME_LENGTH,
  serializePresetData,
  suggestPresetName,
} from '../../utils/presetUtils';

interface SavePresetModalProps {
  hierarchyNodes: HierarchyNode[];
}

export const SavePresetModal: React.FC<SavePresetModalProps> = ({ hierarchyNodes }) => {
  const { presets, createPreset, isCreating } = usePresets();
  const { saveModalPayload, closeSavePresetModal } = usePresetStore();
  const { scope, apg, productLevel, timeGrain, measure, currency, customerView, salesBasis, packView } = useViewStore();
  const { appliedFilters } = useFilterStore();
  const { addToast } = useUiStore();

  const isOpen = saveModalPayload !== null;

  const [name, setName] = useState('');
  const [includeView, setIncludeView] = useState(true);
  const [includeTimeRange, setIncludeTimeRange] = useState(false);
  const [isDefault, setIsDefault] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && saveModalPayload) {
      const suggested = suggestPresetName({
        scope: saveModalPayload.filters.scope,
        apg: saveModalPayload.filters.apg,
        planningCycle: saveModalPayload.filters.planningCycle,
        timeGrain: saveModalPayload.view.timeGrain,
        hierarchyNodes,
      });
      setName(suggested);
      setIncludeView(true);
      setIncludeTimeRange(false);
      setIsDefault(presets.length === 0);
      setErrorMsg(null);
    }
  }, [isOpen, saveModalPayload, hierarchyNodes, presets.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg('Preset name is required.');
      return;
    }
    if (trimmed.length > PRESET_MAX_NAME_LENGTH) {
      setErrorMsg(`Preset name must be ${PRESET_MAX_NAME_LENGTH} characters or less.`);
      return;
    }
    if (presets.some((p) => p.name.trim().toLowerCase() === trimmed.toLowerCase())) {
      setErrorMsg(`A preset named "${trimmed}" already exists.`);
      return;
    }

    const sourceFilters = saveModalPayload?.filters;
    const sourceView = saveModalPayload?.view;
    const tr = sourceFilters?.timeRange;

    const { filters, view } = serializePresetData({
      scope: sourceFilters ? sourceFilters.scope : scope,
      apg: sourceFilters ? sourceFilters.apg : apg,
      planningCycle: sourceFilters?.planningCycle || appliedFilters.planningCycle || 'Current cycle',
      activity: sourceFilters?.activity || appliedFilters.activity || 'Demand driver',
      timeRange: tr ? tr.timeRange : appliedFilters.timeRange,
      startDate: tr ? tr.startDate : appliedFilters.startDate,
      endDate: tr ? tr.endDate : appliedFilters.endDate,
      productLevel: sourceView ? sourceView.productLevel : productLevel,
      timeGrain: sourceView ? sourceView.timeGrain : timeGrain,
      measure: sourceView ? sourceView.measure : measure,
      currency: sourceView ? sourceView.currency : currency,
      customerView: sourceView ? sourceView.customerView : customerView,
      salesBasis: sourceView ? sourceView.salesBasis : salesBasis,
      packView: sourceView ? sourceView.packView : packView,
      includeView,
      includeTimeRange,
    });

    try {
      const created = await createPreset({
        name: trimmed,
        isDefault,
        filters,
        view,
      });
      saveModalPayload?.onAfterSave?.();
      addToast(`Saved preset '${created.name}'`, 'success');
      closeSavePresetModal();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save preset.');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={closeSavePresetModal} title="Save filter preset">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="preset-name-input"
            className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5"
          >
            Preset name
          </label>
          <input
            id="preset-name-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setErrorMsg(null);
            }}
            maxLength={PRESET_MAX_NAME_LENGTH}
            placeholder="e.g. Beauty & Wellbeing · Month"
            autoFocus
            aria-invalid={Boolean(errorMsg)}
            aria-describedby={errorMsg ? 'preset-name-error' : undefined}
            className="w-full px-3 py-2 text-sm text-text-primary bg-surface border border-border rounded-input focus:outline-none focus:border-primary-700"
          />
          <div className="flex items-center justify-between mt-1">
            <span className="text-[11px] text-text-disabled">
              {name.trim().length}/{PRESET_MAX_NAME_LENGTH}
            </span>
          </div>
          {errorMsg && (
            <p id="preset-name-error" role="alert" className="mt-1 text-xs text-negative font-medium">
              {errorMsg}
            </p>
          )}
        </div>

        <div className="space-y-2.5 pt-1">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeView}
              onChange={(e) => setIncludeView(e.target.checked)}
              className="mt-0.5 rounded border-border text-primary-700 focus:ring-primary-700"
            />
            <span className="text-xs text-text-primary font-medium">
              Include view settings (Product view, Time view, Measure)
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeTimeRange}
              onChange={(e) => setIncludeTimeRange(e.target.checked)}
              className="mt-0.5 rounded border-border text-primary-700 focus:ring-primary-700"
            />
            <div>
              <span className="block text-xs text-text-primary font-medium">
                Include time range
              </span>
              <span className="block text-[11px] text-text-secondary">
                Off keeps the preset up to date when the year changes
              </span>
            </div>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="mt-0.5 rounded border-border text-primary-700 focus:ring-primary-700"
            />
            <span className="text-xs text-text-primary font-medium">
              Use as my default
            </span>
          </label>
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
          <button
            type="button"
            onClick={closeSavePresetModal}
            disabled={isCreating}
            className="px-4 py-2 text-xs font-semibold text-text-secondary border border-border rounded-card hover:bg-primary-50 hover:border-border-strong flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Cancel
          </button>
          <button
            type="submit"
            disabled={isCreating || !name.trim()}
            className="px-4 py-2 text-xs font-semibold text-white bg-primary-700 hover:bg-primary-900 rounded-card flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5" />
            {isCreating ? 'Saving…' : 'Save preset'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

