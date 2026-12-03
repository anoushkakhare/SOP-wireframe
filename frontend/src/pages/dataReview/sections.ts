import {
  Database,
  BarChart2,
  ShieldCheck,
  Sparkles,
  Package,
  CheckSquare,
  LucideIcon,
} from 'lucide-react';
import { create } from 'zustand';
import { useDataReviewReadiness } from '../../hooks/useDataReview';
import type { StepStatusValue } from '@shared/readiness';

export interface DataReviewSection {
  id: 'pipeline' | 'review' | 'validation' | 'innovation' | 'packs' | 'signoff' | string;
  n: number;
  label: string;
  short: string;
  icon: LucideIcon;
}

export const SECTIONS: DataReviewSection[] = [
  { id: 'pipeline', n: 1, label: 'Integration pipeline', short: 'Pipeline', icon: Database },
  { id: 'review', n: 2, label: 'Data review', short: 'Review', icon: BarChart2 },
  { id: 'validation', n: 3, label: 'Data validation', short: 'Validation', icon: ShieldCheck },
  { id: 'innovation', n: 4, label: 'Innovation', short: 'Innovation', icon: Sparkles },
  { id: 'packs', n: 5, label: 'Special packs', short: 'Packs', icon: Package },
  { id: 'signoff', n: 6, label: 'Sign-off', short: 'Sign-off', icon: CheckSquare },
];

export type SectionStatusType = 'done' | 'attention' | 'blocked' | 'not_started';

export interface SectionStatus {
  status: SectionStatusType;
  detail: string;
  isLocked?: boolean;
}

export const statusDotColor = (status: SectionStatusType): string => {
  switch (status) {
    case 'done':
      return 'bg-emerald-500';
    case 'attention':
      return 'bg-amber-500';
    case 'blocked':
      return 'bg-rose-500';
    case 'not_started':
    default:
      return 'bg-gray-400';
  }
};

interface NavStore {
  activeSectionId: string;
  setActiveSectionId: (id: string) => void;
}

export const useDataReviewNavStore = create<NavStore>((set) => ({
  activeSectionId: (typeof window !== 'undefined' && window.location.hash.slice(1)) || 'pipeline',
  setActiveSectionId: (id) => set({ activeSectionId: id }),
}));

export const scrollToSection = (sectionId: string) => {
  window.dispatchEvent(new CustomEvent('sop-data-review-nav-click', { detail: sectionId }));
  const el = document.getElementById(sectionId);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  useDataReviewNavStore.getState().setActiveSectionId(sectionId);
  if (typeof window !== 'undefined') {
    window.history.replaceState(null, '', `#${sectionId}`);
  }
};

const mapStepStatus = (status: StepStatusValue): SectionStatusType => {
  switch (status) {
    case 'complete':
      return 'done';
    case 'partial':
      return 'attention';
    case 'blocked':
      return 'blocked';
  }
};

export function useSectionStatus(): {
  statuses: Record<string, SectionStatus>;
  getStatus: (id: string) => SectionStatus;
  hasBlockers: boolean;
  isLoading: boolean;
} {
  const { data: readiness, isLoading: isReadinessLoading } = useDataReviewReadiness();
  const blockingItems = readiness?.blockingItems || [];
  const hasBlockers = blockingItems.length > 0;

  const statuses: Record<string, SectionStatus> = {};
  for (const step of readiness?.steps ?? []) {
    statuses[step.id] = {
      status: mapStepStatus(step.status),
      detail: step.reason,
      ...(step.id === 'signoff' ? { isLocked: step.status === 'blocked' } : {}),
    };
  }

  const getStatus = (id: string): SectionStatus =>
    statuses[id] || { status: 'not_started', detail: '' };

  return {
    statuses,
    getStatus,
    hasBlockers,
    isLoading: isReadinessLoading,
  };
}
