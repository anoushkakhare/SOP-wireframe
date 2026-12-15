import assert from 'node:assert';
import { getSnapshotById, getSnapshots } from './snapshots';
import { aggregate } from '../utils/aggregate';
import { kpiRepository } from '../repositories/kpiRepository';
import { chartRepository } from '../repositories/chartRepository';
import { tableRepository } from '../repositories/tableRepository';

async function runTests() {
  console.log('--- Testing Monthly Forecast Snapshots ---');

  // 1. List shows 12 snapshots with exact model fields
  const list = getSnapshots();
  assert.strictEqual(list.length, 12, 'Must seed 12 snapshots (MRF 0126 to MRF 1226)');
  assert.strictEqual(list[0].id, 'MRF 0126');
  assert.strictEqual(list[0].horizon, '2026-01 to 2026-12');
  assert.strictEqual(list[0].monthCount, 12);
  assert.strictEqual(list[0].frozen, true);

  const may = list.find(s => s.id === 'MRF 0526')!;
  assert.strictEqual(may.horizonEnd, '2026-12');
  assert.strictEqual(may.monthCount, 8);
  assert.strictEqual(may.actualsCutoff, '2026-04');

  const sep = list.find(s => s.id === 'MRF 0926')!;
  assert.strictEqual(sep.snapshotMonth, '2026-09');
  assert.strictEqual(sep.horizonStart, '2026-09');
  assert.strictEqual(sep.horizonEnd, '2027-12');
  assert.strictEqual(sep.actualsCutoff, '2026-08');
  assert.strictEqual(sep.monthCount, 16);
  assert.strictEqual(sep.frozen, true);

  const nov = list.find(s => s.id === 'MRF 1126')!;
  assert.strictEqual(nov.monthCount, 14);
  assert.strictEqual(nov.frozen, true);

  const dec = list.find(s => s.id === 'MRF 1226')!;
  assert.strictEqual(dec.monthCount, 13);
  assert.strictEqual(dec.actualsCutoff, '2026-11');
  assert.strictEqual(dec.frozen, false);
  console.log('✓ Snapshot list has 12 snapshots with expected horizons, cutoffs, counts, and frozen flags');

  // 2. aggregate() with snapshotId returns only horizon months + matching actuals before cutoff
  const liveGroups = aggregate({ timeGrain: 'month', level: 1 });
  for (const [id, expectedCount, firstMonth, lastMonth] of [
    ['MRF 0326', 10, 'Mar 26', 'Dec 26'],
    ['MRF 0926', 16, 'Sep 26', 'Dec 27'],
    ['MRF 1126', 14, 'Nov 26', 'Dec 27'],
    ['MRF 1226', 13, 'Dec 26', 'Dec 27'],
  ] as const) {
    const groups = aggregate({ timeGrain: 'month', level: 1, snapshotId: id });
    assert.ok(groups.length > 0, `aggregate(${id}) should return groups`);
    const keys = Object.keys(groups[0].periodForecast);
    assert.strictEqual(keys.length, expectedCount, `${id} should return ${expectedCount} horizon months, got ${keys.length}`);
    assert.strictEqual(keys[0], firstMonth, `${id} first horizon month must be ${firstMonth}`);
    assert.strictEqual(keys[keys.length - 1], lastMonth, `${id} last horizon month must be ${lastMonth}`);

    // totalHeaderForecast rule holds for every horizon month
    for (const g of groups) {
      for (const m of keys) {
        const sum4 =
          (g.periodSelectedForecast[m] || 0) +
          (g.periodTotalAssumptions[m] || 0) +
          (g.periodSpecialPack[m] || 0) +
          (g.periodMixedBrand[m] || 0);
        assert.strictEqual(g.periodTotalAhead[m], sum4, `${id} ${g.name} ${m} totalAhead must equal sum of 4 components`);
      }
    }
  }

  // Actuals before cutoff equal live actuals (e.g. Jan 26..Aug 26 for MRF 0926)
  const sepGroups = aggregate({ timeGrain: 'month', level: 1, snapshotId: 'MRF 0926' });
  for (const m of ['Jan 26', 'Feb 26', 'Mar 26', 'Apr 26', 'May 26', 'Jun 26', 'Jul 26', 'Aug 26']) {
    const liveAct = liveGroups.reduce((s, g) => s + (g.periodActuals[m] || 0), 0);
    const snapAct = sepGroups.reduce((s, g) => s + (g.periodActuals[m] || 0), 0);
    assert.strictEqual(snapAct, liveAct, `MRF 0926 actuals for ${m} must equal live actuals`);
    assert.strictEqual(sepGroups[0].periodForecast[m], undefined, `MRF 0926 must have no forecast outside horizon (${m})`);
  }
  console.log('✓ aggregate() returns only horizon months, respects totalAhead rule, and matches live actuals before cutoff');

  // 3. Frozen snapshots ignore edits; live MRF 1226 accepts edits inside horizon
  const editOverlay = [{ forecastUnit: liveGroups[0].items[0].forecastUnit, apg: liveGroups[0].items[0].apg, period: 'Dec 26', forecast: 5000 }];
  const frozenBase = aggregate({ timeGrain: 'month', level: 1, snapshotId: 'MRF 0926' }).reduce((s, g) => s + g.totalForecast, 0);
  const frozenEdited = aggregate({ timeGrain: 'month', level: 1, snapshotId: 'MRF 0926', edits: editOverlay }).reduce((s, g) => s + g.totalForecast, 0);
  assert.strictEqual(frozenEdited, frozenBase, 'Frozen snapshot must ignore edits');

  const liveSnapBase = aggregate({ timeGrain: 'month', level: 1, snapshotId: 'MRF 1226' }).reduce((s, g) => s + g.totalForecast, 0);
  const liveSnapEdited = aggregate({ timeGrain: 'month', level: 1, snapshotId: 'MRF 1226', edits: editOverlay }).reduce((s, g) => s + g.totalForecast, 0);
  assert.strictEqual(liveSnapEdited - liveSnapBase, 5000, 'Live MRF 1226 snapshot must apply edits');
  console.log('✓ Frozen snapshots are read-only while MRF 1226 is editable');

  // 4. KPI, charts, treemap, and table totals match for snapshots
  for (const id of ['MRF 0326', 'MRF 0926', 'MRF 1226']) {
    const [kpis, tbl, bar, tm, wf, fls] = await Promise.all([
      kpiRepository.getKpis({ timeGrain: 'month', snapshotId: id }),
      tableRepository.getTable({ timeGrain: 'month', snapshotId: id }),
      chartRepository.getStackedBar({ timeGrain: 'month', snapshotId: id }),
      chartRepository.getTreemap({ timeGrain: 'month', snapshotId: id }),
      chartRepository.getWaterfall({ timeGrain: 'month', snapshotId: id }),
      chartRepository.getForecastLines({ timeGrain: 'month', snapshotId: id }),
    ]);

    const kpiTotal = kpis.find(k => k.key === 'total_forecast')!.value!;
    const barTotal = bar.items.reduce((s, i) => s + i.total, 0);
    const tmTotal = tm.data.reduce((s, p) => s + (p.children || []).reduce((cs, c) => cs + (c.value || 0), 0), 0);
    const wfTotal = wf.steps[wf.steps.length - 1]!.value;
    const tblSelTotal = tbl.rows.reduce((s, r) => s + Object.values(r.definitions.actualFcst).reduce((a, b) => a + b, 0), 0);

    assert.strictEqual(barTotal, kpiTotal, `${id}: stacked bar total must equal KPI total`);
    assert.strictEqual(tmTotal, kpiTotal, `${id}: treemap total must equal KPI total`);
    assert.ok(Math.abs(wfTotal - kpiTotal) / kpiTotal < 0.0001, `${id}: waterfall total (${wfTotal}) matches KPI (${kpiTotal})`);
    assert.ok(Math.abs(tblSelTotal - kpiTotal) / kpiTotal < 0.0001, `${id}: table total (${tblSelTotal}) matches KPI (${kpiTotal})`);

    const selSeries = fls.series.find(s => s.id === 'selected')!;
    const flsSelTotal = selSeries.values.reduce((s: number, v) => s + (v || 0), 0);
    assert.ok(Math.abs(flsSelTotal - kpiTotal) / kpiTotal < 0.0001, `${id}: forecast-lines selected total (${flsSelTotal}) matches KPI (${kpiTotal})`);

    // Outside horizon months have null in table lines.selected
    const snap = getSnapshotById(id)!;
    if (snap.horizonStart > '2026-01') {
      assert.strictEqual(tbl.rows[0].lines!.selected['Jan 26'], null, `${id}: Jan 26 outside horizon must be null in table lines`);
    }
  }
  console.log('✓ KPI, stacked bar, treemap, waterfall, forecast-lines, and table totals match for snapshots');

  // 5. Compare mode between snapshots
  const cmpKpi = await kpiRepository.getKpis({ snapshotId: 'MRF 1226', compareTo: 'MRF 0926', from: 'Jan 26', to: 'Dec 26' });
  const cmpTf = cmpKpi.find(k => k.key === 'total_forecast')!;
  assert.ok(cmpTf.compareValue !== null && cmpTf.value !== null && cmpTf.compareValue !== cmpTf.value, 'Compare MRF 1226 vs MRF 0926 should produce distinct values');
  console.log('✓ Compare mode works across snapshots');
}

runTests().catch(err => {
  console.error('Snapshot test failed:', err);
  process.exit(1);
});
