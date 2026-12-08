import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Eye } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { CycleFrozenBanner } from '../components/layout/CycleFrozenBanner';
import { SelectionKpiRow, KpiNumbersRow } from '../components/kpi/KpiCardRow';
import { ChartCard } from '../components/charts/ChartCard';
import { FullscreenChartFrame } from '../components/charts/FullscreenChartFrame';
import {
  ForecastLineChart,
  ForecastLineSeriesPopover,
  useForecastLineVisibility,
} from '../components/charts/ForecastLineChart';
import { StackedBarChart } from '../components/charts/StackedBarChart';
import { BuildupChart, BuildupSeriesPopover, useBuildupVisibility } from '../components/charts/BuildupChart';
import { DrillToolbar } from '../components/charts/DrillToolbar';
import { WaterfallChart } from '../components/charts/WaterfallChart';
import { TreemapChart } from '../components/charts/TreemapChart';
import { BottomDock } from '../components/table/BottomDock';
import { BottomDockInline } from '../components/table/BottomDockInline';

import { useAuthStore } from '../store/authStore';
import { useViewStore } from '../store/viewStore';
import { useFilterStore } from '../store/filterStore';
import { useScenarioStore } from '../store/scenarioStore';
import { useTableStore } from '../store/tableStore';
import { useUiStore } from '../store/uiStore';

import { useKpis } from '../hooks/useKpis';
import { useChartData } from '../hooks/useChartData';
import { useTableData } from '../hooks/useTableData';
import { useScenarios } from '../hooks/useScenarios';
import { usePresets, useApplyPreset } from '../hooks/usePresets';
import { DEFAULT_APPLIED_SESSION_KEY } from '../store/presetStore';
import { SavePresetModal } from '../components/presets/SavePresetModal';
import { ActivityDetailsModal } from '../components/activities/ActivityDetailsModal';
import { ExportReportModal } from '../components/exports/ExportReportModal';
import { ChartExportConfig } from '../components/charts/ChartDownloadMenu';
import {
  buildBuildupExportData,
  buildForecastTrendExportData,
  buildStackedBarExportData,
  buildTreemapExportData,
  buildWaterfallExportData,
} from '../exports/chartExport';
import { useFullscreen } from '../hooks/useFullscreen';
import { useCycle } from '../hooks/useCycle';
import { metaService } from '../services/metaService';
import { leadershipService } from '../services/leadershipService';
import { labels } from '../constants/labels';
import { allowedLevels } from '../utils/allowedLevels';
import { setDataRange, formatAppliedRange } from '../utils/dateRange';
import { LEVELS, LEVEL_MAP } from '../constants/hierarchy';
import { ROW_DEFS } from '../constants/tableRows';
import { ProductLevelNum } from '../types';

export const DemandPlannerPage: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const reviewId = searchParams.get('review');
  const isReviewMode = Boolean(reviewId);

  React.useEffect(() => {
    if (!isReviewMode) {
      localStorage.setItem('unilever_last_page', '/dashboard');
    }
  }, [isReviewMode]);
  const {
    productLevel,
    scope,
    customerView,
    measure,
    timeGrain,
    apg,
    compare,
    setProductLevel,
    setCustomerView,
    setMeasure,
    setTimeGrain,
    setApg,
    setScope,
    drillDown,
    drillUp,
    drillHistory,
    resetHeaderOnly,
    confirmActivityScope,
    resetActivity,
    tableVisible,
    setTableVisible,
  } = useViewStore();

  const [isActivityDetailsOpen, setIsActivityDetailsOpen] = React.useState(false);

  const [barDrillOn, setBarDrillOn] = React.useState(false);
  const [treemapDrillOn, setTreemapDrillOn] = React.useState(false);

  const { appliedFilters, applyFilters, resetAll, syncWithGrain } = useFilterStore();
  const { activeScenario } = useScenarioStore();
  const {
    setDesegregated,
    discardEdits,
    mode,
    setMode,
    hiddenRows,
    hasUnsavedEdits,
  } = useTableStore();

  const {
    isFilterDrawerOpen,
    setFilterDrawerOpen,
    isScenarioDrawerOpen,
    setScenarioDrawerOpen,
    isSaveScenarioModalOpen,
    setSaveScenarioModalOpen,
    isCommitModalOpen,
    setCommitModalOpen,
    isDiscardConfirmModalOpen,
    setDiscardConfirmModalOpen,
    isExportReportModalOpen,
    setExportReportModalOpen,
    deleteScenarioTarget,
    setDeleteScenarioTarget,
    setFullscreenChartId,
    addToast,
  } = useUiStore();

  const { cycle } = useCycle();
  const isCycleFrozen = cycle?.status === 'frozen' || cycle?.status === 'locked';
  const canEditTable = !isReviewMode && !isCycleFrozen && !compare.on && (timeGrain === 'month' || timeGrain === 'week');

  const chartsSectionRef = React.useRef<HTMLElement>(null);
  const prevScrollYRef = React.useRef<number>(0);
  const prevFullscreenIdRef = React.useRef<string | null>(null);
  const prevTableVisibleRef = React.useRef<boolean>(tableVisible);
  const pendingCloseFullscreenRef = React.useRef<boolean>(false);
  const pendingHideTableRef = React.useRef<boolean>(false);

  const handleRequestCloseFullscreen = React.useCallback(() => {
    if (hasUnsavedEdits()) {
      pendingCloseFullscreenRef.current = true;
      setDiscardConfirmModalOpen(true);
      return;
    }
    setFullscreenChartId(null);
    setTableVisible(false);
  }, [hasUnsavedEdits, setDiscardConfirmModalOpen, setFullscreenChartId, setTableVisible]);

  const handleRequestHideTable = React.useCallback(() => {
    if (hasUnsavedEdits()) {
      pendingHideTableRef.current = true;
      setDiscardConfirmModalOpen(true);
      return;
    }
    setTableVisible(false);
  }, [hasUnsavedEdits, setDiscardConfirmModalOpen, setTableVisible]);

  const handleShowFullscreenTable = React.useCallback(() => {
    setTableVisible(true);
  }, [setTableVisible]);

  const handleToggleTable = React.useCallback(() => {
    if (tableVisible) {
      handleRequestHideTable();
    } else {
      setTableVisible(true);
    }
  }, [tableVisible, handleRequestHideTable, setTableVisible]);

  const { fullscreenChartId, openFullscreen } = useFullscreen(handleRequestCloseFullscreen);

  React.useEffect(() => {
    const prev = prevFullscreenIdRef.current;
    const prevTableVisible = prevTableVisibleRef.current;
    prevFullscreenIdRef.current = fullscreenChartId;
    prevTableVisibleRef.current = tableVisible;

    if (!prev && fullscreenChartId) {
      prevScrollYRef.current = window.scrollY;
      setTableVisible(true);
      if (canEditTable) {
        setMode('edit');
      } else if (mode === 'edit') {
        setMode('view');
      }
      requestAnimationFrame(() => {
        const sectionEl = chartsSectionRef.current;
        if (!sectionEl) return;
        const headerH = document.querySelector('header')?.getBoundingClientRect().height ?? 96;
        const targetY = Math.max(0, sectionEl.getBoundingClientRect().top + window.scrollY - headerH - 8);
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      });
    } else if (prev && fullscreenChartId && !prevTableVisible && tableVisible) {
      if (canEditTable) {
        setMode('edit');
      } else if (mode === 'edit') {
        setMode('view');
      }
      requestAnimationFrame(() => {
        document.querySelector('[data-fullscreen-table]')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } else if (prev && !fullscreenChartId) {
      setTableVisible(false);
      if (mode === 'edit' && !hasUnsavedEdits()) {
        setMode('view');
      }
      const savedY = prevScrollYRef.current;
      requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, behavior: 'smooth' });
      });
    }
  }, [fullscreenChartId, tableVisible, setTableVisible, canEditTable, mode, setMode, hasUnsavedEdits]);

  // Data fetching
  const metaQuery = useQuery({
    queryKey: ['meta-options'],
    queryFn: () => metaService.getOptions(),
  });

  const reviewQuery = useQuery({
    queryKey: ['leadership', 'adjustment', reviewId],
    queryFn: () => leadershipService.getAdjustmentById(reviewId!),
    enabled: !!reviewId,
  });

  React.useEffect(() => {
    if (!reviewQuery.data) return;
    discardEdits();
    resetActivity();
    const { productNodes, apgs } = reviewQuery.data.scope;
    if (productNodes && productNodes.length > 0) setScope(productNodes);
    if (apgs && apgs.length > 0) setApg(apgs);
  }, [reviewQuery.data, discardEdits, resetActivity, setScope, setApg]);

  React.useEffect(() => {
    if (metaQuery.data?.dataRange) {
      setDataRange(metaQuery.data.dataRange);
    }
  }, [metaQuery.data?.dataRange]);

  const hierarchyQuery = useQuery({
    queryKey: ['hierarchy'],
    queryFn: () => metaService.getHierarchy(),
  });

  const hierarchyNodes = hierarchyQuery.data || [];

  const { data: kpis, isLoading: isKpisLoading, isError: isKpisError, error: kpisError, refetch: refetchKpis } = useKpis();
  const chartData = useChartData();
  const { data: tableData, isLoading: isTableLoading } = useTableData();
  const { createScenario, commitScenario, deleteScenario } = useScenarios();
  const { presets, isLoading: isPresetsLoading } = usePresets();
  const { applyPreset } = useApplyPreset(hierarchyNodes);

  // Apply user's default preset once per session after login
  React.useEffect(() => {
    if (!user || isPresetsLoading || hierarchyNodes.length === 0) return;
    try {
      if (sessionStorage.getItem(DEFAULT_APPLIED_SESSION_KEY)) return;
      sessionStorage.setItem(DEFAULT_APPLIED_SESSION_KEY, '1');
      const defaultPreset = presets.find((p) => p.isDefault);
      if (defaultPreset) {
        applyPreset(defaultPreset, {
          toastMessage: `Applied your default view: ${defaultPreset.name}`,
        });
      }
    } catch {}
  }, [user, isPresetsLoading, presets, hierarchyNodes.length, applyPreset]);

  // Allowed product levels given current scope
  const allowed = allowedLevels(scope, hierarchyNodes);
  // If current level is below min allowed, auto-snap
  React.useEffect(() => {
    if (allowed.length > 0 && !allowed.includes(productLevel)) {
      setProductLevel(allowed[0]);
    }
  }, [allowed, productLevel, setProductLevel]);

  // Drill down: go to clicked bar/tile's nodeId at level+1
  const handleDrillDown = (barNodeIdOrLabel: string) => {
    const matchById = hierarchyNodes.find(n => n.id === barNodeIdOrLabel);
    if (matchById) {
      drillDown(matchById.id);
      setDesegregated(true, matchById.id);
      return;
    }
    const matchNode = hierarchyNodes.find(
      n => n.name === barNodeIdOrLabel && n.level === productLevel
    ) || hierarchyNodes.find(n => n.name === barNodeIdOrLabel);

    if (matchNode) {
      drillDown(matchNode.id);
      setDesegregated(true, matchNode.id);
    }
  };

  const handleDrillUp = () => {
    drillUp(hierarchyNodes);
    setDesegregated(false, undefined);
  };

  const handleTimeGrainChange = (grain: any) => {
    setTimeGrain(grain);
    syncWithGrain(grain);
  };

  const handleResetHeader = () => {
    resetHeaderOnly();
    syncWithGrain('month');
  };

  const handleConfirmActivityScope = () => {
    const nodeIds =
      scope.length > 0
        ? scope
        : hierarchyNodes.filter((n) => n.level === productLevel).map((n) => n.id);
    confirmActivityScope(
      {
        productLevel,
        nodeIds,
        apgs: apg,
        monthRange: {
          from: appliedFilters.startDate,
          to: appliedFilters.endDate,
        },
      },
      productLevel
    );
    setTableVisible(true);
  };

  const handleCancelActivity = () => {
    resetActivity();
  };

  // Scenario operations
  const handleSaveScenario = async (name: string) => {
    try { await createScenario(name); addToast(labels.toasts.saveSuccess, 'success'); }
    catch { addToast(labels.toasts.saveError, 'error'); }
  };

  const handleCommitScenario = async () => {
    if (activeScenario) {
      try {
        await commitScenario(activeScenario.id);
        addToast(labels.toasts.commitSuccess, 'success');
      } catch (err: any) {
        if (err?.data?.code === 'CYCLE_FROZEN' || err?.message?.includes('CYCLE_FROZEN')) {
          addToast(labels.leadership.plannerFrozenBanner.commitBlocked, 'error');
        } else {
          addToast(labels.toasts.commitError, 'error');
        }
      }
    }
  };

  const handleDeleteScenario = async () => {
    if (deleteScenarioTarget) {
      try { await deleteScenario(deleteScenarioTarget.id); addToast(labels.toasts.deleteSuccess, 'success'); }
      catch { addToast(labels.toasts.deleteError, 'error'); }
      finally { setDeleteScenarioTarget(null); }
    }
  };

  const handleConfirmDiscard = () => {
    discardEdits();
    setDiscardConfirmModalOpen(false);
    if (pendingCloseFullscreenRef.current) {
      pendingCloseFullscreenRef.current = false;
      setFullscreenChartId(null);
      setTableVisible(false);
    }
    if (pendingHideTableRef.current) {
      pendingHideTableRef.current = false;
      setTableVisible(false);
    }
  };

  // Filter badge = scope nodes count + apg filters + non-default planning cycle / activity
  const isPlanningCycleActive = appliedFilters.planningCycle && appliedFilters.planningCycle !== 'Current cycle';
  const isActivityActive = appliedFilters.activity && appliedFilters.activity !== 'Demand driver';
  const activeFilterCount =
    scope.length +
    (apg.length > 0 ? 1 : 0) +
    (isPlanningCycleActive ? 1 : 0) +
    (isActivityActive ? 1 : 0);

  const { charts: cl } = labels;
  const levelLabel = LEVEL_MAP[productLevel]?.label || 'Brand';
  const isCompareActive = compare.on && Boolean(compare.b);
  const [barChartMode, setBarChartMode] = React.useState<'buildup' | 'byLevel'>(() =>
    isCompareActive ? 'byLevel' : 'buildup',
  );
  const prevCompareActiveRef = React.useRef<boolean>(isCompareActive);
  const prevBarChartModeRef = React.useRef<'buildup' | 'byLevel' | null>(
    isCompareActive ? 'buildup' : null,
  );

  React.useEffect(() => {
    const wasCompareActive = prevCompareActiveRef.current;
    if (!wasCompareActive && isCompareActive) {
      prevBarChartModeRef.current = barChartMode;
      setBarChartMode('byLevel');
    } else if (wasCompareActive && !isCompareActive) {
      setBarChartMode(prevBarChartModeRef.current ?? 'buildup');
      prevBarChartModeRef.current = null;
    }
    prevCompareActiveRef.current = isCompareActive;
  }, [isCompareActive, barChartMode]);

  const effectiveBarChartMode = isCompareActive ? 'byLevel' : barChartMode;
  const stackedBarTitle =
    effectiveBarChartMode === 'buildup' ? cl.forecastBuildup : cl.forecastBy(levelLabel);
  const { totalText: totalRangeText } = formatAppliedRange(
    appliedFilters.startDate,
    appliedFilters.endDate,
    timeGrain,
  );
  const stackedBarSubtitle = effectiveBarChartMode === 'byLevel' ? totalRangeText : undefined;
  const buildupVisibility = useBuildupVisibility(chartData.buildup.data);

  // Map numeric level to legacy 'brand'|'product' for chart components
  const legacyLevel = productLevel >= 4 ? 'product' : 'brand';

  const drillToolbar = (
    <DrillToolbar
      level={productLevel}
      minLevel={allowed[0] ?? 1}
      maxLevel={5}
      drillOn={barDrillOn}
      onUp={handleDrillUp}
      onToggleDown={() => setBarDrillOn((v) => !v)}
      drillHistoryEmpty={drillHistory.length === 0}
      disabled={effectiveBarChartMode === 'buildup'}
      disabledTooltip={`Drill is available in the By ${levelLabel} view`}
    />
  );

  const renderBarHeaderAction = (includeSeriesPopover: boolean) => (
    <div className="flex items-center gap-1.5">
      <div
        role="group"
        aria-label={cl.barChartViewAria}
        className="inline-flex items-center rounded-card border border-border bg-primary-50/40 p-0.5 text-[11px]"
      >
        <button
          type="button"
          disabled={isCompareActive}
          title={isCompareActive ? cl.buildupDisabledInCompare : undefined}
          onClick={() => {
            if (!isCompareActive) setBarChartMode('buildup');
          }}
          className={`px-2 py-0.5 rounded-[4px] font-medium transition-colors ${
            isCompareActive
              ? 'opacity-40 cursor-not-allowed text-text-secondary'
              : effectiveBarChartMode === 'buildup'
                ? 'bg-surface text-primary-700 shadow-sm border border-border/60 cursor-pointer'
                : 'text-text-secondary hover:text-text-primary cursor-pointer'
          }`}
        >
          {cl.buildupToggle}
        </button>
        <button
          type="button"
          onClick={() => setBarChartMode('byLevel')}
          className={`px-2 py-0.5 rounded-[4px] font-medium transition-colors cursor-pointer ${
            effectiveBarChartMode === 'byLevel'
              ? 'bg-surface text-primary-700 shadow-sm border border-border/60'
              : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          {cl.byLevelToggle(levelLabel)}
        </button>
      </div>
      {effectiveBarChartMode === 'buildup' && includeSeriesPopover && (
        <BuildupSeriesPopover data={chartData.buildup.data} visibility={buildupVisibility} />
      )}
      {drillToolbar}
    </div>
  );

  const treemapDrillToolbar = (
    <DrillToolbar
      level={productLevel}
      minLevel={allowed[0] ?? 1}
      maxLevel={5}
      drillOn={treemapDrillOn}
      onUp={handleDrillUp}
      onToggleDown={() => setTreemapDrillOn((v) => !v)}
      drillHistoryEmpty={drillHistory.length === 0}
    />
  );

  const lineSeries = chartData.forecastLines.data?.series ?? [];
  const lineVisibility = useForecastLineVisibility(lineSeries);
  const hasLineBandData = (chartData.forecastLine.data?.points?.length ?? 0) > 0;
  const lineHeaderAction = !(compare.on && Boolean(compare.b)) ? (
    <ForecastLineSeriesPopover
      apiSeries={lineSeries}
      hasBandData={hasLineBandData}
      visibility={lineVisibility}
      overlayMode={chartData.forecastLines.data?.overlayMode}
      anchorYear={chartData.forecastLines.data?.anchorYear}
    />
  ) : undefined;

  const lineExportConfig: ChartExportConfig = {
    chartId: 'chart-line',
    area: 'ForecastTrend',
    title: cl.forecastTrend,
    compareACycle: chartData.forecastLine.data?.cycleA,
    getSheetModel: () =>
      buildForecastTrendExportData({
        points: chartData.forecastLine.data?.points,
        forecastLines: chartData.forecastLines.data,
        compare,
        isSeriesVisible: lineVisibility.isSeriesVisible,
      }),
  };

  const stackedExportConfig: ChartExportConfig = {
    chartId: 'chart-stacked',
    area: effectiveBarChartMode === 'buildup' ? 'ForecastBuildup' : 'ForecastByLevel',
    title: stackedBarTitle,
    compareACycle: chartData.stackedBar.data?.cycleA,
    getSheetModel: () =>
      effectiveBarChartMode === 'buildup'
        ? buildBuildupExportData({
            data: chartData.buildup.data,
            isVisible: buildupVisibility.isVisible,
          })
        : buildStackedBarExportData({
            items: chartData.stackedBar.data?.items,
            compare,
            cycleA: chartData.stackedBar.data?.cycleA,
          }),
  };

  const waterfallExportConfig: ChartExportConfig = {
    chartId: 'chart-waterfall',
    area: 'ForecastBridge',
    title: cl.forecastBridge,
    getSheetModel: () => buildWaterfallExportData(chartData.waterfall.data?.steps),
  };

  const treemapExportConfig: ChartExportConfig = {
    chartId: 'chart-treemap',
    area: 'ProductMix',
    title: cl.productMix,
    getSheetModel: () => buildTreemapExportData(chartData.treemap.data?.data),
  };

  return (
    <AppShell
      roleTitle={user?.roleTitle || labels.header.avatarRole}
      userName={user?.name || 'Nishtha Agarwal'}
      metaOptions={metaQuery.data || null}
      hierarchyNodes={hierarchyNodes}
      productLevel={productLevel}
      allowedLevels={allowed}
      onCreateActivity={isReviewMode ? undefined : () => setIsActivityDetailsOpen(true)}
      onConfirmActivityScope={handleConfirmActivityScope}
      onCancelActivity={handleCancelActivity}
      isReviewMode={isReviewMode}
      reviewAdjustmentId={reviewId}
      customerView={customerView}
      measure={measure}
      timeGrain={timeGrain}
      apg={apg}
      onProductLevelChange={setProductLevel}
      onCustomerViewChange={setCustomerView}
      onMeasureChange={setMeasure}
      onTimeGrainChange={handleTimeGrainChange}
      onApgChange={setApg}
      onResetHeaderOnly={handleResetHeader}
      isTableActive={tableVisible}
      onToggleTable={handleToggleTable}
      activeFilterCount={activeFilterCount}
      isFilterOpen={isFilterDrawerOpen}
      onCloseFilter={() => setFilterDrawerOpen(!isFilterDrawerOpen)}
      onApplyFilter={() => { applyFilters(); }}
      onResetFilter={() => { resetAll(); }}
      isScenarioOpen={isScenarioDrawerOpen}
      onCloseScenario={() => setScenarioDrawerOpen(!isScenarioDrawerOpen)}
      isSaveModalOpen={isSaveScenarioModalOpen}
      onCloseSaveModal={() => setSaveScenarioModalOpen(!isSaveScenarioModalOpen)}
      onSaveScenario={handleSaveScenario}
      isCommitModalOpen={isCommitModalOpen}
      onCloseCommitModal={() => setCommitModalOpen(!isCommitModalOpen)}
      onConfirmCommit={handleCommitScenario}
      deleteTarget={deleteScenarioTarget}
      onCloseDeleteModal={() => setDeleteScenarioTarget(null)}
      onConfirmDelete={handleDeleteScenario}
      isDiscardModalOpen={isDiscardConfirmModalOpen}
      onCloseDiscardModal={() => {
        pendingCloseFullscreenRef.current = false;
        pendingHideTableRef.current = false;
        setDiscardConfirmModalOpen(false);
      }}
      onConfirmDiscard={handleConfirmDiscard}
      selectionRow={<SelectionKpiRow hierarchyNodes={hierarchyNodes} />}
    >
      {isReviewMode && (
        <div className="mb-4 px-4 py-2.5 rounded-card bg-primary-50 border border-primary-200 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-xs text-primary-900">
            <Eye className="w-4 h-4 text-primary-700 shrink-0" />
            <span>
              <strong className="font-semibold">
                Reviewing: {reviewQuery.data?.name || reviewId}
              </strong>
              {reviewQuery.data?.plannerName ? ` by ${reviewQuery.data.plannerName}` : ''}
              <span className="ml-2 px-1.5 py-0.5 rounded bg-surface border border-primary-200 text-[10px] font-medium text-primary-700">
                Read-only
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/leadership')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-card bg-surface border border-border text-xs font-medium text-text-primary hover:bg-bg-subtle transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Leadership</span>
          </button>
        </div>
      )}

      <CycleFrozenBanner className="mb-4" />

      {/* 1. Numbers row */}
      <section aria-label="Key performance indicators">
        <KpiNumbersRow
          kpis={kpis}
          isLoading={isKpisLoading}
          isError={isKpisError}
          error={kpisError as Error}
          onRetry={refetchKpis}
        />
      </section>

      {/* 2. Charts */}
      <section ref={chartsSectionRef} aria-label="Forecast visualisations">
        {fullscreenChartId ? (
          (() => {
            const visibleRowCount = Math.max(1, ROW_DEFS.length - hiddenRows.length);
            const fullscreenTableSlot = tableVisible ? (
              <BottomDockInline
                tableData={tableData}
                level={legacyLevel}
                productLevelNum={productLevel}
                isLoading={isTableLoading}
                isReviewMode={isReviewMode}
                isFullscreen={true}
                onClose={handleRequestHideTable}
              />
            ) : undefined;
            const showTableHandler = !tableVisible ? handleShowFullscreenTable : undefined;
            return (
          <div className="w-full">
            {fullscreenChartId === 'chart-line' && (
              <FullscreenChartFrame
                title={cl.forecastTrend}
                onClose={handleRequestCloseFullscreen}
                headerAction={lineHeaderAction}
                exportConfig={lineExportConfig}
                tableSlot={fullscreenTableSlot}
                visibleRowCount={visibleRowCount}
                onShowTable={showTableHandler}
              >
                <ForecastLineChart
                  data={chartData.forecastLine.data?.points}
                  forecastLines={chartData.forecastLines.data}
                  isLoading={chartData.forecastLine.isLoading || chartData.forecastLines.isLoading}
                  isError={chartData.forecastLine.isError}
                  isFullscreen
                  visibility={lineVisibility}
                  onRetry={() => {
                    chartData.forecastLine.refetch();
                    chartData.forecastLines.refetch();
                  }}
                />
              </FullscreenChartFrame>
            )}
            {fullscreenChartId === 'chart-stacked' && (
              <FullscreenChartFrame
                title={stackedBarTitle}
                subtitle={stackedBarSubtitle}
                onClose={handleRequestCloseFullscreen}
                headerAction={renderBarHeaderAction(false)}
                exportConfig={stackedExportConfig}
                tableSlot={fullscreenTableSlot}
                visibleRowCount={visibleRowCount}
                onShowTable={showTableHandler}
              >
                {effectiveBarChartMode === 'buildup' ? (
                  <BuildupChart
                    data={chartData.buildup.data}
                    isLoading={chartData.buildup.isLoading}
                    isError={chartData.buildup.isError}
                    isFullscreen
                    visibility={buildupVisibility}
                    onRetry={chartData.buildup.refetch}
                  />
                ) : (
                  <StackedBarChart
                    data={chartData.stackedBar.data?.items}
                    drillOn={barDrillOn}
                    onToggleDrillOn={setBarDrillOn}
                    onDrillDown={handleDrillDown}
                    isLoading={chartData.stackedBar.isLoading}
                    isError={chartData.stackedBar.isError}
                    onRetry={chartData.stackedBar.refetch}
                    isFullscreen
                  />
                )}
              </FullscreenChartFrame>
            )}
            {fullscreenChartId === 'chart-waterfall' && (
              <FullscreenChartFrame
                title={cl.forecastBridge}
                subtitle={totalRangeText}
                onClose={handleRequestCloseFullscreen}
                exportConfig={waterfallExportConfig}
                tableSlot={fullscreenTableSlot}
                visibleRowCount={visibleRowCount}
                onShowTable={showTableHandler}
              >
                <WaterfallChart
                  data={chartData.waterfall.data?.steps}
                  isLoading={chartData.waterfall.isLoading}
                  isError={chartData.waterfall.isError}
                  onRetry={chartData.waterfall.refetch}
                  isFullscreen={true}
                />
              </FullscreenChartFrame>
            )}
            {fullscreenChartId === 'chart-treemap' && (
              <FullscreenChartFrame
                title={cl.productMix}
                subtitle={totalRangeText}
                onClose={handleRequestCloseFullscreen}
                headerAction={treemapDrillToolbar}
                exportConfig={treemapExportConfig}
                tableSlot={fullscreenTableSlot}
                visibleRowCount={visibleRowCount}
                onShowTable={showTableHandler}
              >
                <TreemapChart
                  data={chartData.treemap.data?.data}
                  level={legacyLevel}
                  productLevelNum={productLevel}
                  isLoading={chartData.treemap.isLoading}
                  isError={chartData.treemap.isError}
                  onRetry={chartData.treemap.refetch}
                  drillOn={treemapDrillOn}
                  onDrillDown={handleDrillDown}
                  isFullscreen={true}
                />
              </FullscreenChartFrame>
            )}
          </div>
            );
          })()
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ChartCard
              title={cl.forecastTrend}
              onToggleFullscreen={() => openFullscreen('chart-line')}
              headerAction={lineHeaderAction}
              exportConfig={lineExportConfig}
            >
              <ForecastLineChart
                data={chartData.forecastLine.data?.points}
                forecastLines={chartData.forecastLines.data}
                isLoading={chartData.forecastLine.isLoading || chartData.forecastLines.isLoading}
                isError={chartData.forecastLine.isError}
                visibility={lineVisibility}
                onRetry={() => {
                  chartData.forecastLine.refetch();
                  chartData.forecastLines.refetch();
                }}
              />
            </ChartCard>

            <ChartCard
              title={stackedBarTitle}
              subtitle={stackedBarSubtitle}
              onToggleFullscreen={() => openFullscreen('chart-stacked')}
              headerAction={renderBarHeaderAction(true)}
              exportConfig={stackedExportConfig}
            >
              {effectiveBarChartMode === 'buildup' ? (
                <BuildupChart
                  data={chartData.buildup.data}
                  isLoading={chartData.buildup.isLoading}
                  isError={chartData.buildup.isError}
                  visibility={buildupVisibility}
                  onRetry={chartData.buildup.refetch}
                />
              ) : (
                <StackedBarChart
                  data={chartData.stackedBar.data?.items}
                  drillOn={barDrillOn}
                  onToggleDrillOn={setBarDrillOn}
                  onDrillDown={handleDrillDown}
                  isLoading={chartData.stackedBar.isLoading}
                  isError={chartData.stackedBar.isError}
                  onRetry={chartData.stackedBar.refetch}
                />
              )}
            </ChartCard>

            <ChartCard
              title={cl.forecastBridge}
              subtitle={totalRangeText}
              onToggleFullscreen={() => openFullscreen('chart-waterfall')}
              exportConfig={waterfallExportConfig}
            >
              <WaterfallChart
                data={chartData.waterfall.data?.steps}
                isLoading={chartData.waterfall.isLoading}
                isError={chartData.waterfall.isError}
                onRetry={chartData.waterfall.refetch}
              />
            </ChartCard>

            <ChartCard
              title={cl.productMix}
              subtitle={totalRangeText}
              onToggleFullscreen={() => openFullscreen('chart-treemap')}
              headerAction={treemapDrillToolbar}
              exportConfig={treemapExportConfig}
            >
              <TreemapChart
                data={chartData.treemap.data?.data}
                level={legacyLevel}
                productLevelNum={productLevel}
                isLoading={chartData.treemap.isLoading}
                isError={chartData.treemap.isError}
                onRetry={chartData.treemap.refetch}
                drillOn={treemapDrillOn}
                onDrillDown={handleDrillDown}
              />
            </ChartCard>
          </div>
        )}
      </section>

      {/* 3. Bottom table dock */}
      {!fullscreenChartId && (
        <BottomDock
          tableData={tableData}
          level={legacyLevel}
          productLevelNum={productLevel}
          isLoading={isTableLoading}
          isReviewMode={isReviewMode}
        />
      )}

      {!isReviewMode && <SavePresetModal hierarchyNodes={hierarchyNodes} />}
      {!isReviewMode && (
        <ActivityDetailsModal
          isOpen={isActivityDetailsOpen}
          onClose={() => setIsActivityDetailsOpen(false)}
        />
      )}
      <ExportReportModal
        isOpen={isExportReportModalOpen}
        onClose={() => setExportReportModalOpen(false)}
        kpis={kpis}
        chartTitles={{
          forecastTrend: cl.forecastTrend,
          buildupOrByLevel: stackedBarTitle,
          forecastBridge: cl.forecastBridge,
          productMix: cl.productMix,
        }}
        compareACycle={tableData?.cycleA}
      />
    </AppShell>
  );
};
