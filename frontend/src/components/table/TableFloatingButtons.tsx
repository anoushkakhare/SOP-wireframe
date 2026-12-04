import React from 'react';
import { SquarePen, Triangle, PanelBottomClose, X, Check } from 'lucide-react';
import { TableMode } from '../../store/tableStore';
import { labels } from '../../constants/labels';

interface TableFloatingButtonsProps {
    mode: TableMode;
    onToggleEdit: () => void;
    onToggleDelta: () => void;
    onCloseOrSave: () => void;
    onHideTable?: () => void;
    canEdit?: boolean;
    disabledTooltip?: string;
}

/**
 * TableFloatingButtons – 32px, 8px-radius toolbar action controls:
 * - Segmented mode pair: Edit (SquarePen) | Delta view (Triangle)
 * - In Edit mode: Save (solid primary Check) and Discard (ghost X)
 * - Hide table (ghost PanelBottomClose)
 */
export const TableFloatingButtons: React.FC<TableFloatingButtonsProps> = ({
    mode,
    onToggleEdit,
    onToggleDelta,
    onCloseOrSave,
    onHideTable,
    canEdit = true,
    disabledTooltip,
}) => {
    const isEditing = mode === 'edit';
    const isDelta = mode === 'delta';
    const { floatingButtons: l, disabledReasons } = labels.table;

    const editTooltip = !canEdit
        ? (disabledTooltip || disabledReasons.timeGrain)
        : l.editMode;

    const handleHide = onHideTable ?? (!isEditing ? onCloseOrSave : undefined);

    return (
        <div className="flex items-center gap-2">
            {/* Mode pair: Edit | Delta view */}
            <div className="inline-flex items-center h-8 rounded-card shadow-sm" role="group" aria-label="Table mode">
                <button
                    type="button"
                    onClick={canEdit ? onToggleEdit : undefined}
                    disabled={!canEdit}
                    title={editTooltip}
                    aria-label={editTooltip}
                    aria-pressed={isEditing}
                    className={`w-8 h-8 rounded-l-card border flex items-center justify-center transition-colors ${
                        !canEdit
                            ? 'opacity-40 cursor-not-allowed bg-surface text-text-disabled border-border'
                            : isEditing
                            ? 'z-10 bg-primary-100 text-primary-700 border-primary-300'
                            : 'bg-surface text-text-secondary border-border hover:border-primary-700 hover:text-primary-700 hover:bg-primary-50'
                    }`}
                >
                    <SquarePen className="w-4 h-4" />
                </button>

                <button
                    type="button"
                    onClick={onToggleDelta}
                    title={l.deltaView}
                    aria-label={l.deltaView}
                    aria-pressed={isDelta}
                    className={`w-8 h-8 rounded-r-card -ml-px border flex items-center justify-center transition-colors ${
                        isDelta
                            ? 'z-10 bg-primary-100 text-primary-700 border-primary-300'
                            : 'bg-surface text-text-secondary border-border hover:border-primary-700 hover:text-primary-700 hover:bg-primary-50'
                    }`}
                >
                    <Triangle className="w-4 h-4" strokeWidth={1.75} />
                </button>
            </div>

            {/* Edit mode actions: Save (solid primary) + Discard (ghost) */}
            {isEditing && (
                <>
                    <button
                        type="button"
                        onClick={onCloseOrSave}
                        title={l.saveChanges}
                        aria-label={l.saveChanges}
                        className="w-8 h-8 rounded-card bg-primary-700 text-white hover:bg-primary-900 flex items-center justify-center shadow-sm transition-colors"
                    >
                        <Check className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={onToggleEdit}
                        title={l.discardChanges}
                        aria-label={l.discardChanges}
                        className="w-8 h-8 rounded-card text-text-secondary hover:bg-negative-bg hover:text-negative flex items-center justify-center transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </>
            )}

            {/* Hide table (ghost) */}
            {handleHide && (
                <button
                    type="button"
                    onClick={handleHide}
                    title={l.hideTable}
                    aria-label={l.hideTable}
                    className="w-8 h-8 rounded-card text-text-secondary hover:bg-primary-100/60 hover:text-text-primary flex items-center justify-center transition-colors"
                >
                    <PanelBottomClose className="w-4 h-4" />
                </button>
            )}
        </div>
    );
};
