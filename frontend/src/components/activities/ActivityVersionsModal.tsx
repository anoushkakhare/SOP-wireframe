import React, { useEffect, useState } from 'react';
import { History, X } from 'lucide-react';
import { Activity, ActivityVersionSnapshot } from '../../types';
import { labels } from '../../constants/labels';
import { formatRelativeTime } from '../../utils/relativeTime';

interface ActivityVersionsModalProps {
  activity: Activity | null;
  onClose: () => void;
  fetchVersions: (id: string) => Promise<ActivityVersionSnapshot[]>;
  onOpenVersion: (activity: Activity, snapshot: ActivityVersionSnapshot) => void;
  readOnly?: boolean;
  readOnlyTooltip?: string;
}

export const ActivityVersionsModal: React.FC<ActivityVersionsModalProps> = ({
  activity,
  onClose,
  fetchVersions,
  onOpenVersion,
  readOnly = false,
  readOnlyTooltip,
}) => {
  const [versions, setVersions] = useState<ActivityVersionSnapshot[]>([]);
  const [loading, setLoading] = useState(false);
  const { versionsModal: l } = labels.activity;

  useEffect(() => {
    if (!activity) return;
    let cancelled = false;
    setLoading(true);
    fetchVersions(activity.id)
      .then((list) => {
        if (!cancelled) setVersions(list);
      })
      .catch(() => {
        if (!cancelled) setVersions([...(activity.versions || [])].sort((a, b) => b.version - a.version));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activity, fetchVersions]);

  if (!activity) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-surface border border-border rounded-card shadow-lg w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
          <div className="flex items-center gap-2 min-w-0">
            <History className="w-4 h-4 text-primary-700 shrink-0" />
            <h2 className="text-base font-semibold text-text-primary truncate">
              {l.title(activity.name)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-text-secondary hover:text-text-primary p-1 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-96 overflow-y-auto space-y-2.5">
          {loading ? (
            <p className="text-xs text-text-secondary py-4 text-center">{l.loading}</p>
          ) : versions.length === 0 ? (
            <p className="text-xs text-text-secondary py-4 text-center">{l.empty}</p>
          ) : (
            versions.map((v) => {
              const isCurrent = v.version === activity.version;
              return (
                <div
                  key={v.version}
                  className="flex items-start justify-between gap-3 p-3 rounded-card border border-border bg-bg-subtle/40"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded bg-primary-100 text-primary-900">
                        v{v.version}
                      </span>
                      {isCurrent && (
                        <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-emerald-100 text-emerald-800">
                          {l.currentBadge}
                        </span>
                      )}
                      <span className="text-[11px] text-text-secondary">
                        {formatRelativeTime(v.savedAt)} · {new Date(v.savedAt).toLocaleString()}
                      </span>
                    </div>
                    <p className={`text-xs ${v.note ? 'text-text-primary' : 'text-text-secondary italic'}`}>
                      {v.note || l.noNote}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={readOnly}
                    title={readOnly ? readOnlyTooltip : undefined}
                    onClick={() => !readOnly && onOpenVersion(activity, v)}
                    className="shrink-0 px-2.5 py-1 text-xs font-semibold text-primary-700 bg-surface border border-primary-700/40 rounded-card hover:bg-primary-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {l.openVersion}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="flex justify-end px-5 py-3 border-t border-border bg-bg-subtle/40">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-sm font-medium text-text-secondary bg-surface border border-border rounded-card hover:bg-bg-subtle"
          >
            {l.close}
          </button>
        </div>
      </div>
    </div>
  );
};
