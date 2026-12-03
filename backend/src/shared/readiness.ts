export type StepId = 'pipeline' | 'review' | 'validation' | 'innovation' | 'packs' | 'signoff';

export type StepStatusValue = 'complete' | 'partial' | 'blocked';

export interface StepStatus {
  id: StepId;
  status: StepStatusValue;
  reason: string;
}

export interface ReadinessInputFeed {
  id?: string;
  name: string;
  type?: 'master' | 'transactional';
  status: 'loaded' | 'delayed' | 'pending' | 'failed';
}

export type ReadinessOverrideCheckId =
  | 'feeds_loaded'
  | 'mapping_gaps'
  | 'null_values'
  | 'missing_items';

export const READINESS_OVERRIDE_CHECK_IDS: ReadinessOverrideCheckId[] = [
  'feeds_loaded',
  'mapping_gaps',
  'null_values',
  'missing_items',
];

export const MIN_OVERRIDE_REASON_LENGTH = 10;

export interface ReadinessOverride {
  checkId: ReadinessOverrideCheckId;
  byUserId: string;
  reason: string;
  at: string;
}

export interface ReadinessInputState {
  feeds: ReadinessInputFeed[];
  mappingGapsCount: number;
  nullValuesCount: number;
  missingItemsCount: number;
  innovationReviewed: boolean;
  comboPacksReviewed: boolean;
  signedOff: boolean;
  signedBy?: string | null;
  overrides?: ReadinessOverride[];
}

export const DATA_REVIEW_TOTAL_STEPS = 6;

export function getStepStatuses(state: ReadinessInputState): StepStatus[] {
  const overrideSet = new Set((state.overrides ?? []).map((o) => o.checkId));
  const feedsOverridden = overrideSet.has('feeds_loaded');
  const mappingOverridden = overrideSet.has('mapping_gaps');
  const nullsOverridden = overrideSet.has('null_values');
  const missingOverridden = overrideSet.has('missing_items');

  const totalFeeds = state.feeds.length;
  const loadedFeeds = state.feeds.filter((f) => f.status === 'loaded').length;
  const allFeedsLoaded = totalFeeds > 0 && loadedFeeds === totalFeeds;
  const hasDelayedOrFailed = state.feeds.some(
    (f) => f.status === 'delayed' || f.status === 'failed'
  );

  // 1. Integration pipeline: all feeds loaded (system) or overridden
  let pipelineStatus: StepStatusValue = 'partial';
  if (allFeedsLoaded || feedsOverridden) {
    pipelineStatus = 'complete';
  } else if (hasDelayedOrFailed) {
    pipelineStatus = 'blocked';
  }
  const pipelineReason = feedsOverridden && !allFeedsLoaded
    ? `${loadedFeeds} of ${totalFeeds} feeds loaded (overridden)`
    : `${loadedFeeds} of ${totalFeeds} feeds loaded`;

  // 2. Data review: all feeds loaded (aligned with existing DataReviewCard/sections rule) or overridden
  let reviewStatus: StepStatusValue = 'partial';
  let reviewReason = loadedFeeds > 0 ? 'Review in progress' : 'Pending review';
  if (allFeedsLoaded || feedsOverridden) {
    reviewStatus = 'complete';
    reviewReason = 'Review complete';
  } else if (pipelineStatus === 'blocked') {
    reviewStatus = 'blocked';
    reviewReason = 'Awaiting pipeline fix';
  }

  // 3. Data validation: 0 mapping gaps, 0 null values, 0 missing (system) or overridden
  const openIssues =
    (mappingOverridden ? 0 : Math.max(0, state.mappingGapsCount)) +
    (nullsOverridden ? 0 : Math.max(0, state.nullValuesCount)) +
    (missingOverridden ? 0 : Math.max(0, state.missingItemsCount));
  const validationStatus: StepStatusValue = openIssues === 0 ? 'complete' : 'partial';
  const validationReason =
    openIssues === 0
      ? '0 open issues'
      : `${openIssues} open ${openIssues === 1 ? 'issue' : 'issues'}`;

  // 4. Innovation: manual tick
  const innovationStatus: StepStatusValue = state.innovationReviewed ? 'complete' : 'partial';
  const innovationReason = state.innovationReviewed ? 'Reviewed' : 'Pending review';

  // 5. Special packs: manual "Marked Reviewed" (comboPacksReviewed)
  const packsStatus: StepStatusValue = state.comboPacksReviewed ? 'complete' : 'partial';
  const packsReason = state.comboPacksReviewed ? 'Reviewed' : 'Pending review';

  // 6. Sign-off: complete only when steps 1-5 are complete AND planner signs off
  const steps1to5Complete =
    pipelineStatus === 'complete' &&
    reviewStatus === 'complete' &&
    validationStatus === 'complete' &&
    innovationStatus === 'complete' &&
    packsStatus === 'complete';

  let signoffStatus: StepStatusValue = 'blocked';
  let signoffReason = 'Complete sections 1-5 first';
  if (steps1to5Complete && state.signedOff) {
    signoffStatus = 'complete';
    signoffReason = `Signed off by ${state.signedBy || 'Demand Planner'}`;
  } else if (steps1to5Complete) {
    signoffStatus = 'partial';
    signoffReason = 'Ready for sign-off';
  }

  return [
    { id: 'pipeline', status: pipelineStatus, reason: pipelineReason },
    { id: 'review', status: reviewStatus, reason: reviewReason },
    { id: 'validation', status: validationStatus, reason: validationReason },
    { id: 'innovation', status: innovationStatus, reason: innovationReason },
    { id: 'packs', status: packsStatus, reason: packsReason },
    { id: 'signoff', status: signoffStatus, reason: signoffReason },
  ];
}

export function getCompletedStepsCount(steps: StepStatus[]): number {
  return steps.filter((s) => s.status === 'complete').length;
}
