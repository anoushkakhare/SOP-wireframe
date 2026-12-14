import React from 'react';
import { Scenario } from '../../types';
import { StatusBadge } from './StatusBadge';
import { formatRelativeTime } from '../../utils/relativeTime';
import { CloudUpload, Trash2 } from 'lucide-react';
import { labels } from '../../constants/labels';

interface ScenarioCardProps {
  scenario: Scenario;
  isActive?: boolean;
  hasUpdates?: boolean;
  isCycleFrozen?: boolean;
  onSelect: (scenario: Scenario) => void;
  onCommit?: (scenario: Scenario) => void;
  onDelete: (scenario: Scenario) => void;
}

export const ScenarioCard: React.FC<ScenarioCardProps> = ({
  scenario,
  isActive = false,
  hasUpdates = false,
  isCycleFrozen = false,
  onSelect,
  onCommit,
  onDelete,
}) => {
  const { card, actions } = labels.scenarioDrawer;

  return (
    <div
      onClick={() => onSelect(scenario)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(scenario);
        }
      }}
      className={`p-3.5 bg-surface border rounded-card shadow-card transition-all cursor-pointer ${
        isActive
          ? 'border-2 border-primary-700 bg-primary-50'
          : 'border-border hover:border-border-strong hover:shadow-md'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h4 className="text-xs font-semibold text-text-primary truncate" title={scenario.name}>
              {scenario.name}
            </h4>
            <StatusBadge status={scenario.status} />
            {hasUpdates && (
              <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-amber-100 text-amber-900">
                Update available
              </span>
            )}
          </div>
          <div className="text-[11px] text-text-secondary">
            {scenario.items?.length || 0} {(scenario.items?.length || 0) === 1 ? 'item' : 'items'} ·{' '}
            {card.modifiedAgo(formatRelativeTime(scenario.lastModified))}
          </div>
        </div>

        {/* Actions */}
        <div
          className="flex items-center gap-1.5 shrink-0 pt-0.5"
          onClick={(e) => e.stopPropagation()}
        >
          {scenario.status !== 'committed' && onCommit && (
            <button
              type="button"
              disabled={isCycleFrozen}
              onClick={() => onCommit(scenario)}
              title={isCycleFrozen ? 'Planning cycle is frozen or locked' : 'Commit scenario'}
              aria-label={`Commit scenario: ${scenario.name}`}
              className="w-7 h-7 flex items-center justify-center rounded-card border border-border hover:border-primary-700 hover:bg-primary-50 text-text-secondary hover:text-primary-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <CloudUpload className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(scenario)}
            title={actions.delete}
            aria-label={`${actions.delete}: ${scenario.name}`}
            className="w-7 h-7 flex items-center justify-center rounded-card border border-border hover:border-negative hover:bg-negative-bg text-text-secondary hover:text-negative transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
