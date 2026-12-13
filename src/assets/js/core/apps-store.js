/**
 * XIVIG Section F Unified Application State Store
 * Powers Calendar, Chat, Kanban, Tasks, File Manager, Mailbox, Projects, Users & Deployments
 * with LocalStorage persistence, BroadcastChannel sync, and XSS-safe input normalization.
 */

import { sanitizeUrl } from './security.js';
import { getAppStorageKey } from './navigation-state.js';

export const APPS_STORAGE_KEY = 'xivig_apps_modules_store_v1';
export const APPS_SYNC_CHANNEL = 'xivig-apps-sync-v1';

export const ROLE_PERMISSIONS = Object.freeze({
    admin: ['read', 'write', 'publish', 'deploy', 'billing', 'users'],
    editor: ['read', 'write', 'publish'],
    developer: ['read', 'write', 'deploy'],
    viewer: ['read'],
});

export const PERMISSION_LABELS = Object.freeze(['read', 'write', 'publish', 'deploy', 'billing', 'users']);

let uidCounter = 1;
const uid = (prefix) => `${prefix}-${Date.now()}-${uidCounter++}`;

function getStore(storage) {
    if (storage) return storage;
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    return null;
}

function broadcastChange(domain = 'all') {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('xivig:apps-change', { detail: { domain } }));
    try {
        if (typeof BroadcastChannel !== 'undefined') {
            const ch = new BroadcastChannel(getAppStorageKey(APPS_SYNC_CHANNEL));
            ch.postMessage({ domain, at: Date.now() });
            ch.close();
        }
    } catch {
        // Ignore broadcast errors
    }
}

function isoDateOffset(daysOffset, hour = 10, min = 0) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    d.setHours(hour, min, 0, 0);
    return d.toISOString();
}

function dateOnlyOffset(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    return d.toISOString().slice(0, 10);
}

function createInitialAppsState() {
    return {
        schemaVersion: 1,
        calendarEvents: [
            {
                id: 'cal-1',
                title: 'Architecture Weekly Sync',
                category: 'work',
                start: isoDateOffset(0, 10, 0),
                end: isoDateOffset(0, 11, 0),
                recurrence: 'weekly',
                occurrences: 6,
                description: 'Cross-team design system & bundle performance alignment.',
            },
            {
                id: 'cal-2',
                title: 'Enterprise Design Review',
                category: 'meeting',
                start: isoDateOffset(1, 14, 0),
                end: isoDateOffset(1, 15, 30),
                recurrence: 'none',
                occurrences: 1,
                description: 'Review Porcelain Light and Obsidian Dark contrast audits.',
            },
            {
                id: 'cal-3',
                title: 'v2.4 Canary Release Window',
                category: 'release',
                start: isoDateOffset(3, 9, 0),
                end: isoDateOffset(3, 12, 0),
                recurrence: 'monthly',
                occurrences: 3,
                description: 'Automated edge deployment and rollback verification window.',
            },
            {
                id: 'cal-4',
                title: 'TLS Cert Audit Reminder',
                category: 'urgent',
                start: isoDateOffset(2, 16, 0),
                end: isoDateOffset(2, 17, 0),
                recurrence: 'daily',
                occurrences: 3,
                description: 'Check multi-region cluster SSL certificates.',
            },
        ],
        chats: [
            {
                id: 'chat-1',
                name: 'Rachel Curtis',
                role: 'Principal Architect',
                avatar: 'images/avatar-01.jpg',
                status: 'online',
                unreadCount: 2,
                messages: [
                    { id: 'm-1', sender: 'peer', text: 'Have you verified the responsive sidebar Drawer breakpoint in Edge?', time: '09:42 AM', attachment: null },
                    { id: 'm-2', sender: 'self', text: 'Yes — confirmed zero horizontal overflow across 375px, 768px, and 1440px.', time: '09:45 AM', attachment: null },
                    { id: 'm-3', sender: 'peer', text: 'Attached the v2.4 telemetry snapshot for the Q4 release checklist.', time: '10:02 AM', attachment: { name: 'telemetry-v2.4.json', sizeKb: 18, mime: 'application/json', url: 'data:text/plain;base64,eyJzY2hlbWEiOiIyLjQifQ==' } },
                    { id: 'm-4', sender: 'peer', text: 'Let me know once production rollout is approved.', time: '10:04 AM', attachment: null },
                ],
            },
            {
                id: 'chat-2',
                name: 'Julian Vance',
                role: 'Lead Security Engineer',
                avatar: 'images/avatar-03.jpg',
                status: 'online',
                unreadCount: 1,
                messages: [
                    { id: 'm-5', sender: 'peer', text: 'All DOM sinks in Section E/F now run through escapeHtml and sanitizeUrl.', time: 'Yesterday', attachment: null },
                ],
            },
            {
                id: 'chat-3',
                name: 'Sarah Chen',
                role: 'Design Systems Lead',
                avatar: 'images/avatar-02.jpg',
                status: 'away',
                unreadCount: 0,
                messages: [
                    { id: 'm-6', sender: 'self', text: 'Updated Kanban swimlanes and button outlines to match Porsche/Porcelain contrast.', time: '2d ago', attachment: null },
                ],
            },
        ],
        kanbanTasks: [
            { id: 'kb-1', title: 'Audit Porcelain & Dark Surface Tokens', description: 'Verify WCAG 2.2 AA contrast across tables, forms, and overlays.', status: 'todo', swimlane: 'Design', priority: 'High', assignee: 'Sarah Chen', avatar: 'images/avatar-02.jpg', dueDate: dateOnlyOffset(2), tag: 'Design System' },
            { id: 'kb-2', title: 'Sanitize Custom Config Import Validator', description: 'Reject prototype keys and inline HTML payloads on Studio JSON import.', status: 'inprogress', swimlane: 'Security', priority: 'Urgent', assignee: 'Julian Vance', avatar: 'images/avatar-03.jpg', dueDate: dateOnlyOffset(1), tag: 'Security' },
            { id: 'kb-3', title: 'Automate Edge Multi-Viewport Matrix', description: 'Run 31-page responsive matrix on every release candidate.', status: 'review', swimlane: 'Operations', priority: 'Normal', assignee: 'Marcus Architect', avatar: 'images/avatar-01.jpg', dueDate: dateOnlyOffset(4), tag: 'CI / QA' },
            { id: 'kb-4', title: 'Migrate Legacy Charts to Theme Listener', description: 'Ensure Chart.js and ApexCharts re-theme live on theme toggle.', status: 'completed', swimlane: 'Engineering', priority: 'High', assignee: 'Elena Vance', avatar: 'images/avatar-jane.jpg', dueDate: dateOnlyOffset(-1), tag: 'Analytics' },
            { id: 'kb-5', title: 'Optimize Vite Asset Chunking', description: 'Lazy-mount section modules only when target DOM roots exist.', status: 'todo', swimlane: 'Engineering', priority: 'Normal', assignee: 'Alex Carter', avatar: 'images/avatar-05.jpg', dueDate: dateOnlyOffset(5), tag: 'Performance' },
        ],
        tasks: [
            {
                id: 'task-101',
                title: 'Finalize Semantic Token Mapping & Contrast Matrix',
                category: 'Design System',
                status: 'inprogress',
                priority: 'High',
                dueDate: dateOnlyOffset(0),
                reminderAt: isoDateOffset(0, 17, 0).slice(0, 16),
                assignee: { name: 'Alex Morgan', avatar: 'images/avatar-01.jpg', initials: 'AM' },
                subtasks: [
                    { id: 'st-1', text: 'Audit SCSS light surface elevation tokens', done: true },
                    { id: 'st-2', text: 'Verify Obsidian dark mode input borders', done: true },
                    { id: 'st-3', text: 'Run contrast ratio automated assertions', done: false },
                ],
            },
            {
                id: 'task-102',
                title: 'API Gateway TLS Certificate Rotation & Verification',
                category: 'Security',
                status: 'inprogress',
                priority: 'Urgent',
                dueDate: dateOnlyOffset(1),
                reminderAt: isoDateOffset(0, 11, 30).slice(0, 16),
                assignee: { name: 'David Kim', avatar: 'images/avatar-03.jpg', initials: 'DK' },
                subtasks: [
                    { id: 'st-4', text: 'Generate CSR on edge gateway nodes', done: true },
                    { id: 'st-5', text: 'Verify zero downtime health probe', done: false },
                ],
            },
            {
                id: 'task-103',
                title: 'Recurring Calendar Event Expansion Tests',
                category: 'Engineering',
                status: 'upcoming',
                priority: 'Normal',
                dueDate: dateOnlyOffset(3),
                reminderAt: isoDateOffset(2, 9, 0).slice(0, 16),
                assignee: { name: 'Sarah Chen', avatar: 'images/avatar-02.jpg', initials: 'SC' },
                subtasks: [
                    { id: 'st-6', text: 'Test daily, weekly, and monthly series bounds', done: false },
                ],
            },
            {
                id: 'task-104',
                title: 'Production Release v2.4.1 Rollback Drill',
                category: 'Operations',
                status: 'completed',
                priority: 'High',
                dueDate: dateOnlyOffset(-2),
                reminderAt: '',
                assignee: { name: 'Marcus Architect', avatar: 'images/avatar-01.jpg', initials: 'MA' },
                subtasks: [
                    { id: 'st-7', text: 'Verify instant snapshot restore in staging', done: true },
                ],
            },
        ],
        folders: ['Home', 'Design Tokens', 'Releases', 'Contracts'],
        files: [
            { id: 'f-1', name: 'brand-tokens-v3.json', folder: 'Design Tokens', type: 'code', sizeKb: 24, modifiedAt: dateOnlyOffset(-1), content: '{\n  "schemaVersion": 3,\n  "atmosphere": "light",\n  "accent": "#4059E8"\n}', url: '' },
            { id: 'f-2', name: 'dashboard-banner.png', folder: 'Home', type: 'image', sizeKb: 242, modifiedAt: dateOnlyOffset(-2), content: 'Primary workspace banner image', url: 'images/dashboard-banner.png' },
            { id: 'f-3', name: 'q4-release-notes.md', folder: 'Releases', type: 'document', sizeKb: 18, modifiedAt: dateOnlyOffset(0), content: '# XIVIG v2.4 Release Notes\n\n- Added Blog CMS & LMS Studio\n- Added Full Section F interactive modules', url: '' },
            { id: 'f-4', name: 'enterprise-sla-2026.pdf', folder: 'Contracts', type: 'document', sizeKb: 640, modifiedAt: dateOnlyOffset(-5), content: 'Enterprise SLA & Compliance Specification Summary (v2026.1)', url: '' },
            { id: 'f-5', name: 'hero-background.jpg', folder: 'Design Tokens', type: 'image', sizeKb: 184, modifiedAt: dateOnlyOffset(-3), content: 'Course & hero atmospheric background', url: 'images/hero-background.jpg' },
        ],
        emails: [
            {
                id: 'mail-1',
                folder: 'inbox',
                from: 'Rachel Curtis <rachel@xivig.dev>',
                to: 'architect@xivig.com',
                subject: 'v2.4 Release Gate — All 113 Views Passed',
                preview: 'Vite production bundling & link integrity passed cleanly across dist and docs...',
                body: 'Hello Team,\n\nAll 113 HTML views passed automated link integrity and headless Edge responsiveness across mobile, tablet, and desktop viewports.\n\nReady for final sign-off.',
                date: '10:18 AM',
                unread: true,
                starred: true,
                attachments: [{ name: 'qa-report-v2.4.txt', sizeKb: 12 }],
            },
            {
                id: 'mail-2',
                folder: 'inbox',
                from: 'Julian Vance <sec@xivig.dev>',
                to: 'architect@xivig.com',
                subject: 'Security Audit Sign-Off: XSS & URL Sanitization',
                preview: 'Confirmed safe escaping across CMS Markdown previews, search highlights, and JSON imports.',
                body: 'Security verification completed.\n\nNo dynamic code evaluation, unsanitized HTML injections, or unvalidated redirect vectors remain in interactive modules.',
                date: 'Yesterday',
                unread: true,
                starred: false,
                attachments: [],
            },
            {
                id: 'mail-3',
                folder: 'inbox',
                from: 'Sarah Chen <design@xivig.dev>',
                to: 'architect@xivig.com',
                subject: 'Porcelain Light & Obsidian Dark Palette Finalization',
                preview: 'Attached updated token table covering subtle pill outlines and crisp borders.',
                body: 'Hi Alex,\n\nAttached the finalized semantic border and button contrast values for all 9 application modules.',
                date: 'Dec 09',
                unread: false,
                starred: true,
                attachments: [{ name: 'tokens-audit.json', sizeKb: 8 }],
            },
            {
                id: 'mail-4',
                folder: 'sent',
                from: 'Alex Morgan <architect@xivig.com>',
                to: 'leadership@xivig.dev',
                subject: 'Q4 Platform Roadmap & Milestone Progress',
                preview: 'Sharing weekly velocity across Projects, Commerce, and Learning Studio.',
                body: 'Roadmap update attached. All milestones remain on schedule for Q4 launch.',
                date: 'Dec 08',
                unread: false,
                starred: false,
                attachments: [],
            },
        ],
        projects: [
            {
                id: 'prj-1',
                name: 'XIVIG Unified Design System v3',
                client: 'Internal Platform',
                category: 'Design Systems',
                priority: 'High',
                status: 'Active',
                startDate: dateOnlyOffset(-28),
                deadline: dateOnlyOffset(14),
                budget: '$48,000',
                spent: 36400,
                description: 'Standardize typography, semantic elevation tokens, buttons, and WCAG 2.2 AA accessibility across all modules.',
                risks: 'Final RTL contrast verification pending across interactive chart legends.',
                members: [
                    { name: 'Sarah Chen', role: 'Design Lead', avatar: 'images/avatar-02.jpg' },
                    { name: 'Marcus Architect', role: 'Systems Architect', avatar: 'images/avatar-01.jpg' },
                ],
                milestones: [
                    { id: 'ms-1', title: 'Semantic CSS Variable Tokens', dueDate: dateOnlyOffset(-18), done: true },
                    { id: 'ms-2', title: 'Custom Rounded Dropdown Enhancer', dueDate: dateOnlyOffset(-9), done: true },
                    { id: 'ms-3', title: 'Full Obsidian Dark Parity Sweep', dueDate: dateOnlyOffset(-2), done: true },
                    { id: 'ms-4', title: 'WCAG 2.2 Keyboard Audit Sign-off', dueDate: dateOnlyOffset(10), done: false },
                ],
                activity: [
                    { id: 'act-1', author: 'Sarah Chen', text: 'Completed Obsidian dark elevation border parity audit.', at: '2h ago' },
                    { id: 'act-2', author: 'Marcus Architect', text: 'Published design token spec v3.2 to engineering.', at: 'Yesterday' },
                ],
            },
            {
                id: 'prj-2',
                name: 'Enterprise Commerce Checkout & RMA Engine',
                client: 'Northwind Retail',
                category: 'E-Commerce',
                priority: 'Critical',
                status: 'Active',
                startDate: dateOnlyOffset(-21),
                deadline: dateOnlyOffset(21),
                budget: '$72,500',
                spent: 49200,
                description: 'Server-paginated inventory CRUD, coupon rule engine, tax matrix, and automated returns workflow.',
                risks: 'Webhook latency spikes observed during sandbox batch refund stress tests.',
                members: [
                    { name: 'Alex Carter', role: 'Principal Engineer', avatar: 'images/avatar-05.jpg' },
                    { name: 'Julian Vance', role: 'Security Lead', avatar: 'images/avatar-03.jpg' },
                ],
                milestones: [
                    { id: 'ms-5', title: 'Inventory & Stock Adjustment API', dueDate: dateOnlyOffset(-10), done: true },
                    { id: 'ms-6', title: 'Coupon & Tax Calculation Suite', dueDate: dateOnlyOffset(-1), done: true },
                    { id: 'ms-7', title: 'Automated E2E Regression Tests', dueDate: dateOnlyOffset(14), done: false },
                ],
                activity: [
                    { id: 'act-3', author: 'Alex Carter', text: 'Validated tiered discount rules across 14 SKU fixtures.', at: '4h ago' },
                ],
            },
            {
                id: 'prj-3',
                name: 'Zero-Trust Identity & Audit Federation',
                client: 'FinCore Global',
                category: 'Security',
                priority: 'High',
                status: 'Completed',
                startDate: dateOnlyOffset(-45),
                deadline: dateOnlyOffset(-3),
                budget: '$95,000',
                spent: 91200,
                description: 'RBAC role permission matrix, session lockscreen guards, MFA verification, and immutable audit logging.',
                risks: 'No open blockers; post-release monitoring active.',
                members: [
                    { name: 'Julian Vance', role: 'Security Lead', avatar: 'images/avatar-03.jpg' },
                    { name: 'Elena Vance', role: 'Product Analytics', avatar: 'images/avatar-jane.jpg' },
                ],
                milestones: [
                    { id: 'ms-8', title: 'Role & Permission Policy Schema', dueDate: dateOnlyOffset(-24), done: true },
                    { id: 'ms-9', title: 'Invite Workflow & Account Lifecycle', dueDate: dateOnlyOffset(-6), done: true },
                ],
                activity: [
                    { id: 'act-4', author: 'Julian Vance', text: 'Delivered final penetration audit report and sign-off.', at: '3d ago' },
                ],
            },
            {
                id: 'prj-4',
                name: 'Edge Telemetry & Multi-Region Rollback Mesh',
                client: 'CloudScale Ops',
                category: 'Infrastructure',
                priority: 'Critical',
                status: 'At Risk',
                startDate: dateOnlyOffset(-30),
                deadline: dateOnlyOffset(5),
                budget: '$62,000',
                spent: 58400,
                description: 'Real-time deployment pipeline observability, canary health probes, and sub-30s edge rollback orchestration.',
                risks: 'Burn rate at 94% with SLA load verification milestone remaining.',
                members: [
                    { name: 'Marcus Architect', role: 'Systems Architect', avatar: 'images/avatar-01.jpg' },
                    { name: 'Alex Carter', role: 'Principal Engineer', avatar: 'images/avatar-05.jpg' },
                ],
                milestones: [
                    { id: 'ms-10', title: 'Canary Probe Collector Agent', dueDate: dateOnlyOffset(-12), done: true },
                    { id: 'ms-11', title: 'Instant Snapshot Rollback Hook', dueDate: dateOnlyOffset(1), done: false },
                    { id: 'ms-12', title: 'Multi-Region Failover GameDay', dueDate: dateOnlyOffset(4), done: false },
                ],
                activity: [
                    { id: 'act-5', author: 'Marcus Architect', text: 'Flagged eu-central node failover latency during rehearsal.', at: '1h ago' },
                ],
            },
            {
                id: 'prj-5',
                name: 'Mobile Design Kit & Offline Sync Shell',
                client: 'Helios Ventures',
                category: 'Mobile UI',
                priority: 'Medium',
                status: 'Active',
                startDate: dateOnlyOffset(-14),
                deadline: dateOnlyOffset(28),
                budget: '$54,000',
                spent: 31500,
                description: 'Touch-optimized tablet/mobile layouts, Service Worker asset caching, and cross-tab BroadcastChannel sync.',
                risks: 'Awaiting client iOS Safari PWA install prompt sign-off.',
                members: [
                    { name: 'Sarah Chen', role: 'Design Lead', avatar: 'images/avatar-02.jpg' },
                    { name: 'Elena Vance', role: 'Product Analytics', avatar: 'images/avatar-jane.jpg' },
                ],
                milestones: [
                    { id: 'ms-13', title: 'Responsive Drawer & Header Spec', dueDate: dateOnlyOffset(-4), done: true },
                    { id: 'ms-14', title: 'Offline Cache Version Strategy', dueDate: dateOnlyOffset(12), done: false },
                ],
                activity: [
                    { id: 'act-6', author: 'Elena Vance', text: 'Measured 48% faster cold load on 3G throttling profile.', at: '6h ago' },
                ],
            },
            {
                id: 'prj-6',
                name: 'Executive Forecasting & Cohort BI Portal',
                client: 'Aurora Analytics',
                category: 'Analytics',
                priority: 'Low',
                status: 'Planned',
                startDate: dateOnlyOffset(4),
                deadline: dateOnlyOffset(45),
                budget: '$42,000',
                spent: 6500,
                description: 'Custom report builder exports, cohort retention matrices, and scheduled CSV executive digests.',
                risks: 'Scheduled kickoff pending Q1 warehouse schema freeze.',
                members: [
                    { name: 'Elena Vance', role: 'Product Analytics', avatar: 'images/avatar-jane.jpg' },
                ],
                milestones: [
                    { id: 'ms-15', title: 'Cohort Query Schema Draft', dueDate: dateOnlyOffset(15), done: false },
                    { id: 'ms-16', title: 'Custom CSV Export Templates', dueDate: dateOnlyOffset(32), done: false },
                ],
                activity: [
                    { id: 'act-7', author: 'Elena Vance', text: 'Prepared initial metric dictionary for stakeholder kickoff.', at: '2d ago' },
                ],
            },
        ],
        users: [
            { id: 'usr-1', name: 'Marcus Architect', email: 'marcus@xivig.dev', role: 'admin', status: 'Active', department: 'Platform Architecture', avatar: 'images/avatar-01.jpg', lastActive: 'Just now', permissions: [...ROLE_PERMISSIONS.admin] },
            { id: 'usr-2', name: 'Sarah Chen', email: 'sarah@xivig.dev', role: 'editor', status: 'Active', department: 'Design Systems', avatar: 'images/avatar-02.jpg', lastActive: '14 mins ago', permissions: [...ROLE_PERMISSIONS.editor] },
            { id: 'usr-3', name: 'Julian Vance', email: 'julian@xivig.dev', role: 'developer', status: 'Active', department: 'Security Engineering', avatar: 'images/avatar-03.jpg', lastActive: '1 hr ago', permissions: [...ROLE_PERMISSIONS.developer] },
            { id: 'usr-4', name: 'Elena Vance', email: 'elena@xivig.dev', role: 'viewer', status: 'Suspended', department: 'Product Analytics', avatar: 'images/avatar-jane.jpg', lastActive: '3 days ago', permissions: [...ROLE_PERMISSIONS.viewer] },
        ],
        invitations: [
            { id: 'inv-1', email: 'david.kim@partner.io', role: 'developer', invitedBy: 'Marcus Architect', sentAt: dateOnlyOffset(-1), status: 'Pending' },
            { id: 'inv-2', email: 'claire.ops@xivig.dev', role: 'editor', invitedBy: 'Sarah Chen', sentAt: dateOnlyOffset(0), status: 'Pending' },
        ],
        deployments: [
            {
                id: 'dep-240',
                version: 'v2.4.0',
                environment: 'production',
                branch: 'main',
                commit: 'a8f31c9',
                author: 'Marcus Architect',
                status: 'succeeded',
                duration: '24s',
                timestamp: isoDateOffset(0, 14, 10),
                logs: [
                    '[14:10:01] Cloning repository revision a8f31c9 (branch main)...',
                    '[14:10:06] Vite 8 bundling 113 multi-page admin targets...',
                    '[14:10:18] Running Quality Gate link & asset verification...',
                    '[14:10:24] ✔ Verified 0 broken links across dist & docs. Edge rollout complete.',
                ],
            },
            {
                id: 'dep-239',
                version: 'v2.3.9-rc2',
                environment: 'staging',
                branch: 'feature/cms-lms-studio',
                commit: '7c92e14',
                author: 'Sarah Chen',
                status: 'succeeded',
                duration: '28s',
                timestamp: isoDateOffset(-1, 18, 40),
                logs: [
                    '[18:40:02] Staging build started for feature/cms-lms-studio...',
                    '[18:40:19] Assets optimized and uploaded to staging CDN.',
                    '[18:40:30] ✔ Health check HTTP 200 OK.',
                ],
            },
            {
                id: 'dep-238',
                version: 'v2.3.8-hotfix',
                environment: 'production',
                branch: 'hotfix/popper-transform',
                commit: '41be0d2',
                author: 'Julian Vance',
                status: 'failed',
                duration: '19s',
                timestamp: isoDateOffset(-2, 11, 15),
                logs: [
                    '[11:15:01] Building hotfix/popper-transform...',
                    '[11:15:16] Running Playwright/Edge layout smoke check...',
                    '[11:15:19] ✖ Aborted: Legacy cache mismatch detected. Rolled back safely.',
                ],
            },
        ],
        releases: [
            { id: 'rel-1', version: 'v2.4.0', tag: 'Latest Production', notes: 'Blog CMS + LMS Studio, Vite asset resolver & dropdown positioning fix.', date: dateOnlyOffset(0), author: 'Marcus Architect', deploymentId: 'dep-240' },
            { id: 'rel-2', version: 'v2.3.9', tag: 'Staging Verified', notes: 'Design System contrast tokens & Plyr Media Studio integration.', date: dateOnlyOffset(-1), author: 'Sarah Chen', deploymentId: 'dep-239' },
        ],
    };
}

export function loadAppsState(storage) {
    const store = getStore(storage);
    const seed = createInitialAppsState();
    if (!store) return seed;
    const key = getAppStorageKey(APPS_STORAGE_KEY);
    try {
        const raw = store.getItem(key);
        if (!raw) {
            store.setItem(key, JSON.stringify(seed));
            return seed;
        }
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return seed;
        return { ...seed, ...parsed };
    } catch {
        return seed;
    }
}

export function saveAppsState(state, storage, domain = 'all') {
    const store = getStore(storage);
    if (store) {
        store.setItem(getAppStorageKey(APPS_STORAGE_KEY), JSON.stringify(state));
    }
    broadcastChange(domain);
}

export function resetAppsState(storage) {
    const seed = createInitialAppsState();
    saveAppsState(seed, storage, 'reset');
    return seed;
}

/* ============================================================================
 * 1. CALENDAR & RECURRENCE ENGINE
 * ========================================================================== */
export function expandRecurringEvents(events) {
    const out = [];
    for (const ev of events || []) {
        const count = ev.recurrence && ev.recurrence !== 'none'
            ? Math.min(12, Math.max(1, Number(ev.occurrences || 4)))
            : 1;
        const baseStart = new Date(ev.start);
        const baseEnd = ev.end ? new Date(ev.end) : new Date(baseStart.getTime() + 3_600_000);
        if (Number.isNaN(baseStart.getTime())) continue;
        const durMs = Math.max(1_800_000, baseEnd.getTime() - baseStart.getTime());

        for (let i = 0; i < count; i += 1) {
            const occStart = new Date(baseStart);
            if (i > 0) {
                if (ev.recurrence === 'daily') occStart.setDate(occStart.getDate() + i);
                else if (ev.recurrence === 'weekly') occStart.setDate(occStart.getDate() + i * 7);
                else if (ev.recurrence === 'monthly') occStart.setMonth(occStart.getMonth() + i);
            }
            const occEnd = new Date(occStart.getTime() + durMs);
            out.push({
                id: i === 0 ? ev.id : `${ev.id}__occ_${i}`,
                sourceId: ev.id,
                title: ev.title,
                category: ev.category || 'work',
                recurrence: ev.recurrence || 'none',
                start: occStart.toISOString(),
                end: occEnd.toISOString(),
                description: ev.description || '',
            });
        }
    }
    return out;
}

export function upsertCalendarEvent(payload, storage) {
    const state = loadAppsState(storage);
    const title = String(payload.title || '').trim();
    if (!title) throw new Error('Event title is required.');
    const startMs = Date.parse(payload.start);
    if (!Number.isFinite(startMs)) throw new Error('Valid event start date/time is required.');
    const endMs = payload.end ? Date.parse(payload.end) : startMs + 3_600_000;
    const recurrence = ['none', 'daily', 'weekly', 'monthly'].includes(payload.recurrence) ? payload.recurrence : 'none';

    const record = {
        id: payload.id || uid('cal'),
        title: title.slice(0, 120),
        category: String(payload.category || 'work'),
        start: new Date(startMs).toISOString(),
        end: new Date(Number.isFinite(endMs) && endMs > startMs ? endMs : startMs + 3_600_000).toISOString(),
        recurrence,
        occurrences: recurrence === 'none' ? 1 : Math.min(12, Math.max(2, Number(payload.occurrences || 4))),
        description: String(payload.description || '').slice(0, 300),
    };

    const idx = state.calendarEvents.findIndex((e) => e.id === record.id);
    if (idx >= 0) state.calendarEvents[idx] = record;
    else state.calendarEvents.unshift(record);
    saveAppsState(state, storage, 'calendar');
    return record;
}

export function deleteCalendarEvent(eventId, storage) {
    const state = loadAppsState(storage);
    const baseId = String(eventId || '').split('__occ_')[0];
    const before = state.calendarEvents.length;
    state.calendarEvents = state.calendarEvents.filter((e) => e.id !== baseId);
    saveAppsState(state, storage, 'calendar');
    return state.calendarEvents.length < before;
}

/* ============================================================================
 * 2. CHAT CONVERSATIONS, ATTACHMENTS & UNREAD STATE
 * ========================================================================== */
export function sendChatMessage(threadId, payload, storage) {
    const state = loadAppsState(storage);
    const thread = state.chats.find((c) => c.id === threadId);
    if (!thread) throw new Error('Conversation not found.');
    const text = String(payload.text || '').trim();
    if (!text && !payload.attachment) throw new Error('Message or attachment required.');

    const attachment = payload.attachment
        ? {
            name: String(payload.attachment.name || 'attachment').slice(0, 80),
            sizeKb: Math.max(1, Number(payload.attachment.sizeKb || 1)),
            mime: String(payload.attachment.mime || 'application/octet-stream'),
            url: sanitizeUrl(payload.attachment.url || '', { fallback: '', allowExternal: false, allowDataImage: true, allowHash: false }),
        }
        : null;

    const msg = {
        id: uid('msg'),
        sender: payload.sender === 'peer' ? 'peer' : 'self',
        text: text.slice(0, 1000),
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        attachment,
    };
    thread.messages.push(msg);
    thread.unreadCount = msg.sender === 'peer' ? (thread.unreadCount || 0) + 1 : 0;
    saveAppsState(state, storage, 'chat');
    return msg;
}

export function setChatUnreadCount(threadId, count, storage) {
    const state = loadAppsState(storage);
    const thread = state.chats.find((c) => c.id === threadId);
    if (!thread) return null;
    thread.unreadCount = Math.max(0, Number(count) || 0);
    saveAppsState(state, storage, 'chat');
    return thread;
}

export function createChatThread(name, role = 'Team Member', storage) {
    const state = loadAppsState(storage);
    const cleanName = String(name || '').trim();
    if (!cleanName) throw new Error('Participant name required.');
    const thread = {
        id: uid('chat'),
        name: cleanName.slice(0, 64),
        role: String(role || 'Collaborator').slice(0, 48),
        avatar: 'images/avatar-05.jpg',
        status: 'online',
        unreadCount: 0,
        messages: [{ id: uid('msg'), sender: 'peer', text: `Started a direct channel with ${cleanName}.`, time: 'Now', attachment: null }],
    };
    state.chats.unshift(thread);
    saveAppsState(state, storage, 'chat');
    return thread;
}

/* ============================================================================
 * 3. KANBAN BOARD (COLUMNS, SWIMLANES, ASSIGNMENTS)
 * ========================================================================== */
export function moveKanbanTask(taskId, toStatus, newSwimlane, storage) {
    const state = loadAppsState(storage);
    const task = state.kanbanTasks.find((t) => t.id === taskId);
    if (!task) return null;
    if (['todo', 'inprogress', 'review', 'completed'].includes(toStatus)) {
        task.status = toStatus;
    }
    if (newSwimlane) {
        task.swimlane = String(newSwimlane);
    }
    saveAppsState(state, storage, 'kanban');
    return task;
}

export function upsertKanbanTask(payload, storage) {
    const state = loadAppsState(storage);
    const title = String(payload.title || '').trim();
    if (!title) throw new Error('Kanban task title required.');
    const record = {
        id: payload.id || uid('kb'),
        title: title.slice(0, 120),
        description: String(payload.description || '').slice(0, 300),
        status: ['todo', 'inprogress', 'review', 'completed'].includes(payload.status) ? payload.status : 'todo',
        swimlane: String(payload.swimlane || 'Engineering'),
        priority: ['Urgent', 'High', 'Normal', 'Low'].includes(payload.priority) ? payload.priority : 'Normal',
        assignee: String(payload.assignee || 'Marcus Architect'),
        avatar: sanitizeUrl(payload.avatar || 'images/avatar-01.jpg', { fallback: 'images/avatar-01.jpg', allowExternal: false, allowDataImage: true, allowHash: false }),
        dueDate: String(payload.dueDate || dateOnlyOffset(3)),
        tag: String(payload.tag || 'Engineering').slice(0, 32),
    };
    const idx = state.kanbanTasks.findIndex((t) => t.id === record.id);
    if (idx >= 0) state.kanbanTasks[idx] = record;
    else state.kanbanTasks.unshift(record);
    saveAppsState(state, storage, 'kanban');
    return record;
}

export function deleteKanbanTask(taskId, storage) {
    const state = loadAppsState(storage);
    const before = state.kanbanTasks.length;
    state.kanbanTasks = state.kanbanTasks.filter((t) => t.id !== taskId);
    saveAppsState(state, storage, 'kanban');
    return state.kanbanTasks.length < before;
}

/* ============================================================================
 * 4. TASKS (PRIORITY, DUE DATES, REMINDERS & SUBTASKS)
 * ========================================================================== */
export function upsertTaskItem(payload, storage) {
    const state = loadAppsState(storage);
    const title = String(payload.title || '').trim();
    if (!title) throw new Error('Task title required.');
    const existing = payload.id ? state.tasks.find((t) => t.id === payload.id) : null;
    const assigneeName = String(payload.assigneeName || existing?.assignee?.name || 'Alex Morgan');
    const initials = assigneeName.split(/\s+/).map((w) => w[0] || '').join('').slice(0, 2).toUpperCase() || 'AM';

    const record = {
        id: existing ? existing.id : uid('task'),
        title: title.slice(0, 140),
        category: String(payload.category || existing?.category || 'Engineering'),
        status: ['inprogress', 'upcoming', 'completed'].includes(payload.status) ? payload.status : (existing?.status || 'upcoming'),
        priority: ['Urgent', 'High', 'Normal', 'Low'].includes(payload.priority) ? payload.priority : (existing?.priority || 'Normal'),
        dueDate: String(payload.dueDate || existing?.dueDate || dateOnlyOffset(2)),
        reminderAt: String(payload.reminderAt ?? existing?.reminderAt ?? ''),
        assignee: {
            name: assigneeName,
            avatar: existing?.assignee?.avatar || 'images/avatar-01.jpg',
            initials,
        },
        subtasks: Array.isArray(payload.subtasks) ? payload.subtasks : (existing?.subtasks || []),
    };
    if (existing) {
        const idx = state.tasks.findIndex((t) => t.id === existing.id);
        state.tasks[idx] = record;
    } else {
        state.tasks.unshift(record);
    }
    saveAppsState(state, storage, 'tasks');
    return record;
}

export function addSubtaskItem(taskId, text, storage) {
    const state = loadAppsState(storage);
    const task = state.tasks.find((t) => t.id === taskId);
    const clean = String(text || '').trim();
    if (!task || !clean) throw new Error('Valid task and subtask text required.');
    task.subtasks = task.subtasks || [];
    const st = { id: uid('st'), text: clean.slice(0, 140), done: false };
    task.subtasks.push(st);
    saveAppsState(state, storage, 'tasks');
    return task;
}

export function toggleSubtaskItem(taskId, subtaskId, storage) {
    const state = loadAppsState(storage);
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return null;
    const st = (task.subtasks || []).find((s) => s.id === subtaskId);
    if (st) st.done = !st.done;
    saveAppsState(state, storage, 'tasks');
    return task;
}

export function deleteTaskItem(taskId, storage) {
    const state = loadAppsState(storage);
    state.tasks = state.tasks.filter((t) => t.id !== taskId);
    saveAppsState(state, storage, 'tasks');
}

export function getDueTaskReminders(referenceDate = new Date(), storage) {
    const state = loadAppsState(storage);
    const refMs = referenceDate.getTime();
    return (state.tasks || []).filter((t) => {
        if (t.status === 'completed' || !t.reminderAt) return false;
        const rMs = Date.parse(t.reminderAt);
        return Number.isFinite(rMs) && rMs <= refMs;
    });
}

/* ============================================================================
 * 5. FILE MANAGER (UPLOAD, RENAME, MOVE, DELETE, PREVIEW)
 * ========================================================================== */
export function createFileFolder(name, storage) {
    const state = loadAppsState(storage);
    const clean = String(name || '').trim().slice(0, 48);
    if (!clean) throw new Error('Folder name required.');
    if (!state.folders.includes(clean)) {
        state.folders.push(clean);
        saveAppsState(state, storage, 'files');
    }
    return state.folders;
}

export function uploadFileAsset(payload, storage) {
    const state = loadAppsState(storage);
    const name = String(payload.name || '').trim();
    if (!name) throw new Error('File name required.');
    const folder = state.folders.includes(payload.folder) ? payload.folder : 'Home';
    const record = {
        id: uid('f'),
        name: name.slice(0, 120),
        folder,
        type: String(payload.type || 'document'),
        sizeKb: Math.max(1, Number(payload.sizeKb || 1)),
        modifiedAt: dateOnlyOffset(0),
        content: String(payload.content || ''),
        url: sanitizeUrl(payload.url || '', { fallback: '', allowExternal: false, allowDataImage: true, allowHash: false }),
    };
    state.files.unshift(record);
    saveAppsState(state, storage, 'files');
    return record;
}

export function renameFileAsset(fileId, newName, storage) {
    const state = loadAppsState(storage);
    const file = state.files.find((f) => f.id === fileId);
    const clean = String(newName || '').trim();
    if (!file || !clean) throw new Error('Valid file and new name required.');
    file.name = clean.slice(0, 120);
    file.modifiedAt = dateOnlyOffset(0);
    saveAppsState(state, storage, 'files');
    return file;
}

export function moveFileAsset(fileId, targetFolder, storage) {
    const state = loadAppsState(storage);
    const file = state.files.find((f) => f.id === fileId);
    if (!file || !state.folders.includes(targetFolder)) throw new Error('Target folder not found.');
    file.folder = targetFolder;
    file.modifiedAt = dateOnlyOffset(0);
    saveAppsState(state, storage, 'files');
    return file;
}

export function deleteFileAsset(fileId, storage) {
    const state = loadAppsState(storage);
    const before = state.files.length;
    state.files = state.files.filter((f) => f.id !== fileId);
    saveAppsState(state, storage, 'files');
    return state.files.length < before;
}

/* ============================================================================
 * 6. MAILBOX (FOLDERS, SEARCH, ATTACHMENTS, READ STATUS, COMPOSE)
 * ========================================================================== */
export function sendMailMessage(payload, storage) {
    const state = loadAppsState(storage);
    const to = String(payload.to || '').trim();
    const subject = String(payload.subject || '').trim() || '(No Subject)';
    if (!payload.isDraft && !to) throw new Error('Recipient email is required.');
    const body = String(payload.body || '');
    const record = {
        id: uid('mail'),
        folder: payload.isDraft ? 'drafts' : 'sent',
        from: 'Alex Morgan <architect@xivig.com>',
        to,
        subject: subject.slice(0, 160),
        preview: body.replace(/\s+/g, ' ').trim().slice(0, 110),
        body,
        date: 'Just now',
        unread: false,
        starred: false,
        attachments: Array.isArray(payload.attachments) ? payload.attachments : [],
    };
    state.emails.unshift(record);
    saveAppsState(state, storage, 'mail');
    return record;
}

export function toggleEmailRead(emailId, explicitUnread, storage) {
    const state = loadAppsState(storage);
    const email = state.emails.find((m) => m.id === emailId);
    if (!email) return null;
    email.unread = typeof explicitUnread === 'boolean' ? explicitUnread : !email.unread;
    saveAppsState(state, storage, 'mail');
    return email;
}

export function toggleEmailStar(emailId, storage) {
    const state = loadAppsState(storage);
    const email = state.emails.find((m) => m.id === emailId);
    if (!email) return null;
    email.starred = !email.starred;
    saveAppsState(state, storage, 'mail');
    return email;
}

export function moveEmailsToFolder(emailIds, folder, storage) {
    const state = loadAppsState(storage);
    const ids = new Set(emailIds || []);
    if (!['inbox', 'sent', 'drafts', 'archive', 'spam', 'trash'].includes(folder)) return 0;
    let moved = 0;
    state.emails.forEach((m) => {
        if (ids.has(m.id)) {
            m.folder = folder;
            moved += 1;
        }
    });
    saveAppsState(state, storage, 'mail');
    return moved;
}

/* ============================================================================
 * 7. PROJECTS (MILESTONES, MEMBERS, DEADLINES, PROGRESS)
 * ========================================================================== */
export function parseBudgetNumber(value) {
    if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, value);
    const num = Number(String(value || '').replace(/[^0-9.-]/g, ''));
    return Number.isFinite(num) && num > 0 ? num : 0;
}

export function formatBudgetCurrency(amount) {
    return `$${Math.round(parseBudgetNumber(amount)).toLocaleString('en-US')}`;
}

export function getProjectProgress(project) {
    const ms = project?.milestones || [];
    if (ms.length === 0) return { completed: 0, total: 0, percent: 0 };
    const completed = ms.filter((m) => m.done).length;
    return { completed, total: ms.length, percent: Math.round((completed / ms.length) * 100) };
}

export function upsertProjectRecord(payload, storage) {
    const state = loadAppsState(storage);
    const name = String(payload.name || '').trim();
    if (!name) throw new Error('Project name is required.');
    const existing = payload.id ? state.projects.find((p) => p.id === payload.id) : null;
    const rawBudget = payload.budget !== undefined ? payload.budget : existing?.budget;
    const budgetText = typeof rawBudget === 'number'
        ? formatBudgetCurrency(rawBudget)
        : String(rawBudget || '$25,000').trim().slice(0, 32);
    const spentVal = payload.spent !== undefined ? parseBudgetNumber(payload.spent) : parseBudgetNumber(existing?.spent);

    const normalizedMilestones = Array.isArray(payload.milestones)
        ? payload.milestones
            .map((m) => ({
                id: String(m?.id || uid('ms')),
                title: String(m?.title || '').trim().slice(0, 120),
                dueDate: String(m?.dueDate || ''),
                done: Boolean(m?.done),
            }))
            .filter((m) => m.title)
        : null;

    const record = {
        id: existing ? existing.id : uid('prj'),
        name: name.slice(0, 120),
        client: String(payload.client || existing?.client || 'Internal').slice(0, 80),
        category: String(payload.category || existing?.category || 'Engineering').slice(0, 60),
        priority: ['Low', 'Medium', 'High', 'Critical'].includes(payload.priority) ? payload.priority : (existing?.priority || 'Medium'),
        status: ['Active', 'At Risk', 'Completed', 'Planned'].includes(payload.status) ? payload.status : (existing?.status || 'Active'),
        startDate: String(payload.startDate || existing?.startDate || dateOnlyOffset(-7)),
        deadline: String(payload.deadline || existing?.deadline || dateOnlyOffset(14)),
        budget: budgetText || '$25,000',
        spent: spentVal,
        description: String(payload.description !== undefined ? payload.description : (existing?.description || '')).slice(0, 600),
        risks: String(payload.risks !== undefined ? payload.risks : (existing?.risks || '')).slice(0, 400),
        members: Array.isArray(payload.members) && payload.members.length
            ? payload.members
            : (existing?.members || [{ name: 'Marcus Architect', role: 'Lead', avatar: 'images/avatar-01.jpg' }]),
        milestones: normalizedMilestones && normalizedMilestones.length
            ? normalizedMilestones
            : (existing?.milestones || [{ id: uid('ms'), title: 'Initial Architecture Kickoff', dueDate: dateOnlyOffset(7), done: true }]),
        activity: Array.isArray(payload.activity)
            ? payload.activity
            : (existing?.activity || [{ id: uid('act'), author: 'Workspace Admin', text: existing ? 'Updated project configuration.' : 'Initialized project initiative.', at: 'Just now' }]),
    };
    if (existing) {
        const idx = state.projects.findIndex((p) => p.id === existing.id);
        state.projects[idx] = record;
    } else {
        state.projects.unshift(record);
    }
    saveAppsState(state, storage, 'projects');
    return record;
}

export function updateProjectStatus(projectId, nextStatus, storage) {
    if (!['Active', 'At Risk', 'Completed', 'Planned'].includes(nextStatus)) return null;
    const state = loadAppsState(storage);
    const prj = state.projects.find((p) => p.id === projectId);
    if (!prj) return null;
    prj.status = nextStatus;
    prj.activity = prj.activity || [];
    prj.activity.unshift({ id: uid('act'), author: 'Workspace Admin', text: `Changed status to ${nextStatus}.`, at: 'Just now' });
    saveAppsState(state, storage, 'projects');
    return prj;
}

export function toggleProjectMilestone(projectId, milestoneId, storage) {
    const state = loadAppsState(storage);
    const prj = state.projects.find((p) => p.id === projectId);
    if (!prj) return null;
    const ms = (prj.milestones || []).find((m) => m.id === milestoneId);
    if (ms) ms.done = !ms.done;
    const prog = getProjectProgress(prj);
    if (prog.percent === 100 && prog.total > 0) prj.status = 'Completed';
    saveAppsState(state, storage, 'projects');
    return { project: prj, progress: prog };
}

export function addProjectMilestone(projectId, title, dueDate = '', storage) {
    let targetStorage = storage;
    let targetDue = dueDate;
    if (dueDate && typeof dueDate === 'object') {
        targetStorage = dueDate;
        targetDue = '';
    }
    const state = loadAppsState(targetStorage);
    const prj = state.projects.find((p) => p.id === projectId);
    const clean = String(title || '').trim();
    if (!prj || !clean) throw new Error('Valid project and milestone title required.');
    prj.milestones.push({ id: uid('ms'), title: clean.slice(0, 120), dueDate: String(targetDue || prj.deadline || ''), done: false });
    if (prj.status === 'Completed') prj.status = 'Active';
    saveAppsState(state, targetStorage, 'projects');
    return prj;
}

export function deleteProjectMilestone(projectId, milestoneId, storage) {
    const state = loadAppsState(storage);
    const prj = state.projects.find((p) => p.id === projectId);
    if (!prj) return null;
    prj.milestones = (prj.milestones || []).filter((m) => m.id !== milestoneId);
    saveAppsState(state, storage, 'projects');
    return prj;
}

export function addProjectActivityNote(projectId, text, author = 'Workspace Admin', storage) {
    const state = loadAppsState(storage);
    const prj = state.projects.find((p) => p.id === projectId);
    const clean = String(text || '').trim();
    if (!prj || !clean) throw new Error('Note text is required.');
    prj.activity = prj.activity || [];
    prj.activity.unshift({ id: uid('act'), author: String(author || 'Workspace Admin').slice(0, 60), text: clean.slice(0, 300), at: 'Just now' });
    saveAppsState(state, storage, 'projects');
    return prj;
}

export function duplicateProjectRecord(projectId, storage) {
    const state = loadAppsState(storage);
    const src = state.projects.find((p) => p.id === projectId);
    if (!src) return null;
    const copy = {
        ...src,
        id: uid('prj'),
        name: `${src.name} (Copy)`.slice(0, 120),
        status: 'Planned',
        spent: 0,
        milestones: (src.milestones || []).map((m) => ({ ...m, id: uid('ms'), done: false })),
        activity: [{ id: uid('act'), author: 'Workspace Admin', text: `Cloned from "${src.name}".`, at: 'Just now' }],
    };
    state.projects.unshift(copy);
    saveAppsState(state, storage, 'projects');
    return copy;
}

export function deleteProjectRecord(projectId, storage) {
    const state = loadAppsState(storage);
    state.projects = state.projects.filter((p) => p.id !== projectId);
    saveAppsState(state, storage, 'projects');
}

/* ============================================================================
 * 8. USERS (ROLES, PERMISSIONS, INVITATIONS, ACCOUNT STATUS)
 * ========================================================================== */
export function upsertUserAccount(payload, storage) {
    const state = loadAppsState(storage);
    const name = String(payload.name || '').trim();
    const email = String(payload.email || '').trim().toLowerCase();
    if (!name || !email.includes('@')) throw new Error('Valid user name and email are required.');
    const role = ROLE_PERMISSIONS[payload.role] ? payload.role : 'viewer';
    const perms = Array.isArray(payload.permissions) && payload.permissions.length
        ? payload.permissions.filter((p) => PERMISSION_LABELS.includes(p))
        : [...ROLE_PERMISSIONS[role]];

    const existing = payload.id ? state.users.find((u) => u.id === payload.id) : null;
    const record = {
        id: existing ? existing.id : uid('usr'),
        name: name.slice(0, 80),
        email: email.slice(0, 120),
        role,
        status: ['Active', 'Suspended', 'Pending'].includes(payload.status) ? payload.status : (existing?.status || 'Active'),
        department: String(payload.department || existing?.department || 'Engineering').slice(0, 64),
        avatar: sanitizeUrl(payload.avatar || existing?.avatar || 'images/avatar-01.jpg', { fallback: 'images/avatar-01.jpg', allowExternal: false, allowDataImage: true, allowHash: false }),
        lastActive: existing?.lastActive || 'Just now',
        permissions: perms,
    };
    if (existing) {
        const idx = state.users.findIndex((u) => u.id === existing.id);
        state.users[idx] = record;
    } else {
        state.users.unshift(record);
    }
    saveAppsState(state, storage, 'users');
    return record;
}

export function toggleUserAccountStatus(userId, storage) {
    const state = loadAppsState(storage);
    const user = state.users.find((u) => u.id === userId);
    if (!user) return null;
    user.status = user.status === 'Active' ? 'Suspended' : 'Active';
    saveAppsState(state, storage, 'users');
    return user;
}

export function sendUserInvitation(email, role = 'viewer', storage) {
    const state = loadAppsState(storage);
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail.includes('@')) throw new Error('Valid invitee email required.');
    const validRole = ROLE_PERMISSIONS[role] ? role : 'viewer';
    const invite = {
        id: uid('inv'),
        email: cleanEmail.slice(0, 120),
        role: validRole,
        invitedBy: 'Marcus Architect',
        sentAt: dateOnlyOffset(0),
        status: 'Pending',
    };
    state.invitations.unshift(invite);
    saveAppsState(state, storage, 'users');
    return invite;
}

export function acceptUserInvitation(inviteId, storage) {
    const state = loadAppsState(storage);
    const idx = state.invitations.findIndex((i) => i.id === inviteId);
    if (idx < 0) return null;
    const inv = state.invitations[idx];
    state.invitations.splice(idx, 1);
    const localName = inv.email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    saveAppsState(state, storage, 'users');
    return upsertUserAccount({
        name: localName,
        email: inv.email,
        role: inv.role,
        status: 'Active',
        department: 'Invited Workspace Member',
    }, storage);
}

export function revokeUserInvitation(inviteId, storage) {
    const state = loadAppsState(storage);
    state.invitations = state.invitations.filter((i) => i.id !== inviteId);
    saveAppsState(state, storage, 'users');
}

/* ============================================================================
 * 9. DEPLOYMENTS (BUILD STATUS, LOGS, ROLLBACK, RELEASE HISTORY)
 * ========================================================================== */
export function triggerNewDeployment(payload, storage) {
    const state = loadAppsState(storage);
    const version = String(payload.version || '').trim() || `v2.${state.deployments.length + 1}.0`;
    const environment = ['production', 'staging', 'preview'].includes(payload.environment) ? payload.environment : 'staging';
    const branch = String(payload.branch || 'main').trim().slice(0, 64);
    const depId = uid('dep');
    const commitSha = Math.random().toString(16).slice(2, 9);
    const ts = new Date().toISOString();

    const record = {
        id: depId,
        version: version.slice(0, 32),
        environment,
        branch,
        commit: commitSha,
        author: String(payload.author || 'Marcus Architect'),
        status: payload.simulateFailure ? 'failed' : 'succeeded',
        duration: payload.simulateFailure ? '14s' : '22s',
        timestamp: ts,
        logs: payload.simulateFailure
            ? [
                `[${ts.slice(11, 19)}] Triggered ${environment} build (${version} @ ${branch})...`,
                `[${ts.slice(11, 19)}] Compiling Vite client chunks...`,
                `[${ts.slice(11, 19)}] ✖ Assertion failed in automated smoke gate. Build halted.`,
            ]
            : [
                `[${ts.slice(11, 19)}] Triggered ${environment} build (${version} @ ${branch})...`,
                `[${ts.slice(11, 19)}] Compiled Vite assets & validated 113 flattened routes.`,
                `[${ts.slice(11, 19)}] ✔ Deployed cleanly to ${environment} (${commitSha}).`,
            ],
    };

    state.deployments.unshift(record);
    if (record.status === 'succeeded') {
        state.releases.unshift({
            id: uid('rel'),
            version: record.version,
            tag: environment === 'production' ? 'Production Release' : 'Staging Build',
            notes: String(payload.notes || `Deployed branch ${branch} to ${environment}.`),
            date: dateOnlyOffset(0),
            author: record.author,
            deploymentId: depId,
        });
    }
    saveAppsState(state, storage, 'deployments');
    return record;
}

export function rollbackToDeployment(deploymentId, storage) {
    const state = loadAppsState(storage);
    const target = state.deployments.find((d) => d.id === deploymentId);
    if (!target) throw new Error('Target deployment not found.');

    state.deployments.forEach((d) => {
        if (d.environment === target.environment && d.id !== target.id && d.status === 'succeeded') {
            d.status = 'rolled_back';
        }
    });

    const ts = new Date().toISOString();
    const rollbackRecord = {
        id: uid('dep'),
        version: `${target.version} (Rollback)`,
        environment: target.environment,
        branch: target.branch,
        commit: target.commit,
        author: 'Rollback Controller',
        status: 'succeeded',
        duration: '6s',
        timestamp: ts,
        logs: [
            `[${ts.slice(11, 19)}] Initiating instant rollback to ${target.version} (${target.commit})...`,
            `[${ts.slice(11, 19)}] Re-pointing ${target.environment} edge routing table...`,
            `[${ts.slice(11, 19)}] ✔ Rollback active on ${target.environment}.`,
        ],
    };
    state.deployments.unshift(rollbackRecord);
    state.releases.unshift({
        id: uid('rel'),
        version: rollbackRecord.version,
        tag: 'Rollback Snapshot',
        notes: `Restored ${target.environment} runtime to ${target.version} (${target.commit}).`,
        date: dateOnlyOffset(0),
        author: 'Rollback Controller',
        deploymentId: rollbackRecord.id,
    });

    saveAppsState(state, storage, 'deployments');
    return rollbackRecord;
}
