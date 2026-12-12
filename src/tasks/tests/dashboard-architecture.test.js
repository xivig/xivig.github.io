import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { computeDateFilterContext } from '../../assets/js/core/dashboard-engine.js';

test('Dashboard Separation: v1 Executive Overview vs v2 Advanced Analytics have distinct scopes', () => {
    const v1Html = fs.readFileSync(path.resolve('src/index.html'), 'utf8');
    const v2Html = fs.readFileSync(path.resolve('src/pages/dashboard/dashboard-v2.html'), 'utf8');

    // Dashboard v1 required executive widgets
    for (const id of [
        'revenue-orders',
        'system-health',
        'project-stats',
        'activity-timeline',
        'quick-actions',
        'recent-transactions',
        'notifications-alerts',
    ]) {
        assert.match(v1Html, new RegExp(`data-widget-id=["']${id}["']`), `Dashboard v1 missing widget ${id}`);
    }

    // Dashboard v2 required advanced analytics widgets
    for (const id of [
        'customer-segmentation',
        'traffic-sources',
        'acquisition-trend',
        'regional-distribution',
        'programming-languages',
        'device-analytics',
        'model-comparisons',
    ]) {
        assert.match(v2Html, new RegExp(`data-widget-id=["']${id}["']`), `Dashboard v2 missing widget ${id}`);
    }

    // Both include shared toolbar
    assert.match(v1Html, /\{\{>\s*dashboard-toolbar\s*\}\}/);
    assert.match(v2Html, /\{\{>\s*dashboard-toolbar\s*\}\}/);
});

test('Dashboard Data Feeds: external JSON feeds exist and avoid hardcoded JS chart series', () => {
    const v1Data = JSON.parse(fs.readFileSync(path.resolve('src/public/data/dashboard-v1.json'), 'utf8'));
    const v2Data = JSON.parse(fs.readFileSync(path.resolve('src/public/data/dashboard-v2.json'), 'utf8'));

    assert.ok(v1Data.kpis?.revenue && v1Data.kpis?.users && v1Data.kpis?.orders && v1Data.kpis?.projects);
    assert.ok(Array.isArray(v1Data.activityTimeline) && v1Data.activityTimeline.length >= 3);
    assert.ok(Array.isArray(v1Data.recentTransactions) && v1Data.recentTransactions.length >= 3);
    assert.ok(Array.isArray(v1Data.notifications) && v1Data.notifications.length >= 3);

    assert.ok(Array.isArray(v2Data.customerSegmentation) && v2Data.customerSegmentation.length >= 3);
    assert.ok(Array.isArray(v2Data.trafficSources?.labels) && v2Data.trafficSources.labels.length >= 4);
    assert.ok(Array.isArray(v2Data.regionalDistribution?.countries) && v2Data.regionalDistribution.countries.length >= 5);
    assert.ok(Array.isArray(v2Data.programmingLanguages?.labels) && v2Data.programmingLanguages.labels.length >= 5);
    assert.ok(Array.isArray(v2Data.deviceAnalytics?.labels) && v2Data.deviceAnalytics.labels.length >= 3);
    assert.ok(Array.isArray(v2Data.modelComparisons?.models) && v2Data.modelComparisons.models.length >= 2);

    const v1Js = fs.readFileSync(path.resolve('src/assets/js/pages/dashboard.js'), 'utf8');
    const v2Js = fs.readFileSync(path.resolve('src/assets/js/pages/dashboard-v2.js'), 'utf8');
    assert.match(v1Js, /DashboardDataProvider\.load\(['"]dashboard-v1['"]/);
    assert.match(v2Js, /DashboardDataProvider\.load\(['"]dashboard-v2['"]/);
});

test('Dashboard Date Filtering: computeDateFilterContext scales and slices accurately for presets and custom dates', () => {
    const ctx7 = computeDateFilterContext({ range: '7d' });
    const ctx90 = computeDateFilterContext({ range: '90d' });
    const ctxCustom = computeDateFilterContext({ range: 'custom', startDate: '2026-11-01', endDate: '2026-11-15' });

    assert.ok(ctx7.scaleFactor < ctx90.scaleFactor);
    assert.ok(ctx7.sliceCount < ctx90.sliceCount);
    assert.equal(ctxCustom.days, 15);
    assert.equal(ctxCustom.label, '2026-11-01 to 2026-11-15');
});
