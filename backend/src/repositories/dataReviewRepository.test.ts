import { dataReviewRepository } from './dataReviewRepository';

console.log('Testing DataReviewRepository...');

// 1. Pipeline has 5 feeds
const pipeline = dataReviewRepository.getPipeline();
if (pipeline.length !== 5) {
  throw new Error(`Expected 5 feeds, got ${pipeline.length}`);
}
console.log('✓ Pipeline has 5 feeds');

const feedNames = pipeline.map(f => f.name);
const expectedNames = [
  'Product master',
  'Customer master',
  'Price master',
  'Actuals (SAP/BW)',
  'Forecast & Planning',
];
expectedNames.forEach(n => {
  if (!feedNames.includes(n)) {
    throw new Error(`Missing expected feed: ${n}`);
  }
});
console.log('✓ All 5 required feed names exist');

// 2. History has 20 items
const history = dataReviewRepository.getHistory();
if (history.length !== 20) {
  throw new Error(`Expected 20 history items, got ${history.length}`);
}
console.log('✓ History has 20 items');

// 3. Initial readiness is 0/6 steps
const readiness = dataReviewRepository.getReadiness();
if (readiness.totalSteps !== 6) {
  throw new Error(`Expected totalSteps 6, got ${readiness.totalSteps}`);
}
if (readiness.completedSteps !== 0) {
  throw new Error(`Expected completedSteps 0, got ${readiness.completedSteps}`);
}
if (readiness.steps.length !== 6) {
  throw new Error(`Expected 6 steps, got ${readiness.steps.length}`);
}
if (readiness.signedOff !== false) {
  throw new Error('Expected signedOff false initially');
}
if (readiness.blockingItems.length === 0) {
  throw new Error('Expected blocking items initially');
}
console.log(`✓ Initial readiness: ${readiness.completedSteps}/${readiness.totalSteps} steps, blocked as expected`);

// 4. Try signing off while blocked - should throw
try {
  dataReviewRepository.signoff({ signedBy: 'Test User' });
  throw new Error('Signoff should have thrown when blocked');
} catch (err: any) {
  if (!err.message.includes('Cannot sign off')) {
    throw err;
  }
  console.log('✓ Premature sign-off properly rejected');
}

// 5. Complete manual checks, fix validation gaps, and load remaining feeds
dataReviewRepository.updateReadiness({
  innovationReviewed: true,
  comboPacksReviewed: true,
});

const uncompleted = dataReviewRepository.getPipeline().filter(f => f.status !== 'loaded');
uncompleted.forEach(f => {
  dataReviewRepository.loadFeed(f.id);
});

// Fix mapping gaps and null values
const valBefore = dataReviewRepository.getValidationData();
if (valBefore.mappingGaps.count !== 25) {
  throw new Error(`Expected initial mapping gaps 25, got ${valBefore.mappingGaps.count}`);
}
dataReviewRepository.fixMappingGap('mg-1', 'master');
const valAfterOne = dataReviewRepository.getValidationData();
if (valAfterOne.mappingGaps.count !== 20) {
  throw new Error(`Expected 20 after fixing one mapping gap, got ${valAfterOne.mappingGaps.count}`);
}
dataReviewRepository.fixAllMappingGaps();

// Test median null value replacement
dataReviewRepository.replaceNullValue('nv-1', 'median');
const valAfterNull = dataReviewRepository.getValidationData();
const nv1 = valAfterNull.nullValues.rows.find(r => r.id === 'nv-1');
if (!nv1?.fixed || nv1.replacedWith !== 'median') {
  throw new Error(`Expected nv-1 fixed with median, got ${JSON.stringify(nv1)}`);
}
dataReviewRepository.fixAllNullValues('zero');

// Fix missing items via bulkFixValidation
const bulkFixedOne = dataReviewRepository.bulkFixValidation('missing', [
  { id: 'mi-2', correctedValue: 'Backfilled 4,200 units' },
]);
if (bulkFixedOne.missingItems.count !== 1) {
  throw new Error(`Expected missingItems count 1 after bulk fix, got ${bulkFixedOne.missingItems.count}`);
}
const mi2 = bulkFixedOne.missingItems.rows.find(r => r.id === 'mi-2');
if (!mi2?.fixed || mi2.correctedValue !== 'Backfilled 4,200 units') {
  throw new Error(`Expected mi-2 to be fixed by bulk fix, got ${JSON.stringify(mi2)}`);
}
dataReviewRepository.bulkFixValidation('missing', [
  { id: 'mi-1', correctedValue: 'Defaulted channel_discount_pct to 0' },
]);

const readyState = dataReviewRepository.getReadiness();
if (readyState.completedSteps !== 5) {
  throw new Error(`Expected completedSteps 5, got ${readyState.completedSteps}`);
}
if (readyState.blockingItems.length !== 0) {
  throw new Error(`Expected 0 blocking items, got ${readyState.blockingItems.length}`);
}
console.log('✓ When all feeds, validation fixes, and manual ticks completed: 5/6 steps and 0 blocking');

// 6. Sign off -> 6/6
const signed = dataReviewRepository.signoff({ signedBy: 'Nishta', cycle: '2026-11' });
if (!signed.signedOff || signed.signoff?.signedBy !== 'Nishta' || signed.completedSteps !== 6) {
  throw new Error('Signoff state failed');
}
console.log('✓ Successfully signed off (6/6)');

// 7. Reopen -> 5/6
const reopened = dataReviewRepository.reopen();
if (reopened.signedOff !== false || reopened.signoff !== null || reopened.completedSteps !== 5) {
  throw new Error('Reopen failed');
}
console.log('✓ Successfully reopened (5/6)');

// 8. Transactions review
const txDefault = dataReviewRepository.getTransactions();
if (!txDefault.items || txDefault.items.length === 0) {
  throw new Error('Expected transaction items');
}
if (!txDefault.groups.includes('Beauty & Wellbeing') || !txDefault.groups.includes('Home Care')) {
  throw new Error('Expected default category groups');
}
if (txDefault.summary.gapCount < 1 || txDefault.summary.spikeCount < 1) {
  throw new Error(`Expected at least 1 gap and 1 spike, got gap=${txDefault.summary.gapCount}, spike=${txDefault.summary.spikeCount}`);
}

const gapItem = txDefault.items.find(i => i.isAnomaly === 'gap');
if (!gapItem || gapItem.value !== 0 || gapItem.rowCount !== 0) {
  throw new Error('Seeded gap item invalid');
}

const spikeItem = txDefault.items.find(i => i.isAnomaly === 'spike');
if (!spikeItem || spikeItem.value <= 0) {
  throw new Error('Seeded spike item invalid');
}

const txSop = dataReviewRepository.getTransactions({ groupBy: 'sop', measure: 'cases' });
if (txSop.groupBy !== 'sop' || txSop.measure !== 'cases' || txSop.groups.length < 5) {
  throw new Error('S&OP grouping with cases measure failed');
}
console.log('✓ Successfully tested getTransactions with seeded anomalies and groupings');

console.log('All DataReviewRepository tests passed successfully!');


