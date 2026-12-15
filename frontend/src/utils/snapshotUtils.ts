import { getSnapshotById, SnapshotSummary } from '@shared/snapshots';
import { labels } from '../constants/labels';
import { TimeGrain } from '../types';

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/** Format 'YYYY-MM' -> 'Sep 2026' */
export function formatYmLabel(ym: string): string {
  const [yStr, mStr] = ym.split('-');
  const mIdx = parseInt(mStr, 10) - 1;
  const mon = SHORT_MONTHS[mIdx] || mStr;
  return `${mon} ${yStr}`;
}

/** Format 'YYYY-MM' -> 'Aug 26' */
export function formatYmShort(ym: string): string {
  const [yStr, mStr] = ym.split('-');
  const mIdx = parseInt(mStr, 10) - 1;
  const mon = SHORT_MONTHS[mIdx] || mStr;
  return `${mon} ${yStr.slice(2)}`;
}

/** Format snapshot horizon '2026-09', '2027-12' -> 'Sep 2026-Dec 2027' */
export function formatSnapshotHorizon(horizonStart: string, horizonEnd: string): string {
  return `${formatYmLabel(horizonStart)}-${formatYmLabel(horizonEnd)}`;
}

/** Parse URL/raw snapshot param ('MRF0926' or 'MRF 0926') -> frozen snapshot ID or null for live cycle. */
export function parseSnapshotParam(raw?: string | null): string | null {
  if (!raw) return null;
  const snap = getSnapshotById(raw);
  if (!snap || !snap.frozen) return null;
  return snap.id;
}

/** Format snapshotId ('MRF 0926') -> compact URL token ('MRF0926'). */
export function toSnapshotUrlParam(snapshotId?: string | null): string | null {
  if (!snapshotId) return null;
  const snap = getSnapshotById(snapshotId);
  if (!snap || !snap.frozen) return null;
  return snap.id.replace(/\s+/g, '');
}

export interface SnapshotPickerOption {
  value: string;
  label: string;
  isCurrent: boolean;
  snapshot?: SnapshotSummary;
}

export interface PreSnapshotTimeFilter {
  timeGrain: TimeGrain;
  timeRange: [number, number];
  startDate: string;
  endDate: string;
}

/**
 * Build the ordered snapshot picker list:
 * "MRF 1226 · Current" first, then frozen snapshots newest first,
 * each formatted as "MRF 0926 · Sep 2026-Dec 2027 · 16 months".
 */
export function buildSnapshotPickerOptions(snapshots: SnapshotSummary[]): SnapshotPickerOption[] {
  const live = snapshots.find((s) => !s.frozen);
  const frozenSorted = snapshots
    .filter((s) => s.frozen)
    .slice()
    .sort((a, b) => b.snapshotMonth.localeCompare(a.snapshotMonth));

  const options: SnapshotPickerOption[] = [
    {
      value: '',
      label: labels.snapshot.currentOption(live?.label || labels.snapshot.currentName),
      isCurrent: true,
      snapshot: live,
    },
    ...frozenSorted.map((s) => ({
      value: s.id,
      label: labels.snapshot.optionLabel(
        s.label,
        formatSnapshotHorizon(s.horizonStart, s.horizonEnd),
        s.monthCount
      ),
      isCurrent: false,
      snapshot: s,
    })),
  ];

  return options;
}

