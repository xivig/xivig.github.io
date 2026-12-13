/**
 * XIVIG Standalone Dashboards Generator
 * Slices the compiled `dist/` bundle into 7 self-contained, portable, HTTP + file://
 * ready standalone dashboard applications under `standalone-dashboards/`.
 */

import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { validateDirectory } from '../verify/check-links.js';
import { getPackageMeta, resolveBuildTimestamp } from '../lib/build-meta.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../..');
const defaultDistDir = path.join(rootDir, 'dist');
const defaultOutDir = path.join(rootDir, 'standalone-dashboards');

const COMMON_SIDEBAR_GROUPS = [
    {
        label: 'Form',
        icon: 'bi bi-textarea-resize',
        path: 'form-basic.html',
        hasSubmenu: true,
        submenu: [
            { label: 'Form Basic', path: 'form-basic.html' },
            { label: 'Quill Editor', path: 'quill-editor.html' },
            { label: 'Advanced Components', path: 'advanced-components.html' },
            { label: 'Form Pickers', path: 'form-pickers.html' },
            { label: 'Form Extras', path: 'form-extras.html' },
            { label: 'Form Grid', path: 'form-grid.html' },
            { label: 'Form Wizard', path: 'form-wizard.html' },
            { label: 'Image Cropper', path: 'image-cropper.html' },
            { label: 'Image Dropzone', path: 'image-dropzone.html' },
            { label: 'Form Builder', path: 'form-builder.html' },
        ],
    },
    {
        label: 'Table',
        icon: 'bi bi-table',
        path: 'basic-table.html',
        hasSubmenu: true,
        submenu: [
            { label: 'Basic Table', path: 'basic-table.html' },
            { label: 'Datatables', path: 'datatable.html' },
            { label: 'Responsive Tables', path: 'responsive-table.html' },
            { label: 'Editable Tables', path: 'editable-table.html' },
        ],
    },
    {
        label: 'UI Elements',
        icon: 'bi bi-archive',
        path: 'ui-buttons.html',
        hasSubmenu: true,
        submenu: [
            { label: 'Design System', path: 'design-system.html' },
            { label: 'Component Playground', path: 'component-playground.html' },
            { label: 'Buttons', path: 'ui-buttons.html' },
            { label: 'Badges & Alerts', path: 'ui-badges-alerts.html' },
            { label: 'Cards', path: 'ui-cards.html' },
            { label: 'Cards Hover', path: 'ui-cards-hover.html' },
            { label: 'Modals', path: 'ui-modals.html' },
            { label: 'Tabs', path: 'ui-tabs.html' },
            { label: 'Sweet Alert', path: 'ui-sweet-alert.html' },
            { label: 'Notification', path: 'ui-notification.html' },
            { label: 'Timeline', path: 'ui-timeline.html' },
            { label: 'Progressbar', path: 'ui-progressbar.html' },
            { label: 'Typography', path: 'ui-typography.html' },
            { label: 'List group', path: 'ui-list-group.html' },
            { label: 'Range slider', path: 'ui-range-slider.html' },
            { label: 'Carousel', path: 'ui-carousel.html' },
            { label: 'Collapsible Toggle', path: 'ui-toggle.html' },
            { label: 'Tooltip & Popover', path: 'ui-tooltip-popover.html' },
            { label: 'Offcanvas', path: 'ui-offcanvas.html' },
        ],
    },
    {
        label: 'Icons',
        icon: 'bi bi-command',
        path: 'bootstrap-icon.html',
        hasSubmenu: true,
        submenu: [
            { label: 'Bootstrap Icons', path: 'bootstrap-icon.html' },
            { label: 'FontAwesome Icons', path: 'font-awesome.html' },
        ],
    },
    {
        label: 'Extras',
        icon: 'bi bi-file-earmark-text',
        path: 'sitemap.html',
        hasSubmenu: true,
        submenu: [
            { label: 'Sitemap', path: 'sitemap.html' },
            { label: 'Blank Page', path: 'blank.html' },
            { label: 'Search Result', path: 'search.html' },
        ],
    },
    {
        label: 'Errors',
        icon: 'bi bi-bug',
        path: '404.html',
        hasSubmenu: true,
        submenu: [
            { label: '400 Bad Request', path: '400.html' },
            { label: '403 Forbidden', path: '403.html' },
            { label: '404 Not Found', path: '404.html' },
            { label: '500 Internal Error', path: '500.html' },
            { label: '503 Service Unavailable', path: '503.html' },
        ],
    },
    {
        label: 'Additional Pages',
        icon: 'bi bi-file-earmark-plus',
        path: 'maintenance.html',
        hasSubmenu: true,
        submenu: [
            { label: 'Maintenance', path: 'maintenance.html' },
            { label: 'Account Onboarding', path: 'account-onboarding.html' },
            { label: 'Help & Support', path: 'help-support.html' },
            { label: 'Profile', path: 'profile.html' },
            { label: 'Account Settings', path: 'account-settings.html' },
            { label: 'Login', path: 'login.html' },
            { label: 'Register', path: 'register.html' },
            { label: 'Forgot Password', path: 'forgot-password.html' },
            { label: 'Reset Password', path: 'reset-password.html' },
            { label: '2FA Authentication', path: 'two-factor-authentication.html' },
            { label: 'Lock Screen', path: 'lockscreen.html' },
        ],
    },
    {
        label: 'Settings',
        icon: 'bi bi-gear',
        path: 'admin-settings.html',
        hasSubmenu: false,
        roles: ['admin'],
    },
    {
        label: 'Documentation',
        icon: 'bi bi-file-earmark-medical',
        path: 'documentation.html',
        hasSubmenu: false,
    },
];

function collectSidebarPages(items) {
    const pages = [];
    for (const item of items) {
        if (item.path && item.path.endsWith('.html')) pages.push(item.path);
        if (Array.isArray(item.submenu)) {
            pages.push(...collectSidebarPages(item.submenu));
        }
    }
    return pages;
}

const COMMON_SHELL_PAGES = Array.from(new Set([
    'notification.html',
    'multi-step-account-onboarding.html',
    ...collectSidebarPages(COMMON_SIDEBAR_GROUPS),
]));

export const STANDALONE_DASHBOARDS = [
    {
        id: 'general',
        folder: '01-general-dashboard',
        name: 'General Dashboard',
        brandTitle: 'XIVIG General',
        tagline: 'Executive overview, calendar, Kanban, tasks, inbox, chat, and file manager.',
        accent: '#4059E8',
        entrySource: 'index.html',
        pages: [
            'index.html',
            'dashboard-v2.html',
            'calendar.html',
            'kanban.html',
            'task-manager.html',
            'file-manager.html',
            'chat.html',
            'inbox.html',
            'compose.html',
            'read.html',
        ],
        sidebar: [
            {
                id: 1,
                label: 'Overview',
                icon: 'bi bi-house',
                path: 'index.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Executive Dashboard', path: 'index.html' },
                    { label: 'Workspace Metrics', path: 'dashboard-v2.html' },
                ],
            },
            {
                id: 2,
                label: 'Productivity Apps',
                icon: 'bi bi-grid',
                path: 'calendar.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Calendar', path: 'calendar.html' },
                    { label: 'Kanban Board', path: 'kanban.html' },
                    { label: 'Task Manager', path: 'task-manager.html' },
                    { label: 'File Manager', path: 'file-manager.html' },
                    { label: 'Team Chat', path: 'chat.html' },
                    { label: 'Mailbox', path: 'inbox.html' },
                    { label: 'Compose Mail', path: 'compose.html' },
                    { label: 'Read Mail', path: 'read.html' },
                ],
            },
        ],
    },
    {
        id: 'ecommerce',
        folder: '02-ecommerce-dashboard',
        name: 'E-Commerce Dashboard',
        brandTitle: 'XIVIG Commerce',
        tagline: 'Store analytics, catalog CRUD, order fulfillment, cart, checkout, customer directory, and invoices.',
        accent: '#0EA5E9',
        entrySource: 'ecommerce-dashboard.html',
        pages: [
            'ecommerce-dashboard.html',
            'ecommerce-products.html',
            'ecommerce-product-detail.html',
            'ecommerce-add-product.html',
            'ecommerce-edit-product.html',
            'ecommerce-product-show.html',
            'ecommerce-orders.html',
            'create-order.html',
            'edit-order.html',
            'ecommerce-order-details.html',
            'order-details.html',
            'ecommerce-cart.html',
            'checkout.html',
            'payment-success.html',
            'ecommerce-operations.html',
            'store-settings.html',
            'invoice.html',
            'contact-directory.html',
            'pricing-table.html',
            'file-manager.html',
            'faq.html',
        ],
        sidebar: [
            {
                id: 1,
                label: 'Commerce Overview',
                icon: 'bi bi-graph-up-arrow',
                path: 'index.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Revenue & Analytics', path: 'index.html' },
                    { label: 'Operations Hub', path: 'ecommerce-operations.html' },
                ],
            },
            {
                id: 2,
                label: 'Catalog',
                icon: 'bi bi-box-seam',
                path: 'ecommerce-products.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Product List', path: 'ecommerce-products.html' },
                    { label: 'Product Details', path: 'ecommerce-product-detail.html' },
                    { label: 'Add Product', path: 'ecommerce-add-product.html' },
                    { label: 'Edit Product', path: 'ecommerce-edit-product.html' },
                    { label: 'Product Showcase', path: 'ecommerce-product-show.html' },
                    { label: 'Product Media Vault', path: 'file-manager.html' },
                ],
            },
            {
                id: 3,
                label: 'Orders & Checkout',
                icon: 'bi bi-receipt',
                path: 'ecommerce-orders.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Order List', path: 'ecommerce-orders.html' },
                    { label: 'Create Order', path: 'create-order.html' },
                    { label: 'Edit Order', path: 'edit-order.html' },
                    { label: 'Order Details', path: 'ecommerce-order-details.html' },
                    { label: 'Shopping Cart', path: 'ecommerce-cart.html' },
                    { label: 'Checkout', path: 'checkout.html' },
                    { label: 'Payment Success', path: 'payment-success.html' },
                    { label: 'Invoice', path: 'invoice.html' },
                ],
            },
            {
                id: 4,
                label: 'Store & Customers',
                icon: 'bi bi-sliders',
                path: 'store-settings.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Customer Directory', path: 'contact-directory.html' },
                    { label: 'Pricing Plans', path: 'pricing-table.html' },
                    { label: 'Store FAQ', path: 'faq.html' },
                    { label: 'Store Settings', path: 'store-settings.html' },
                ],
            },
        ],
    },
    {
        id: 'blog',
        folder: '03-blog-dashboard',
        name: 'Blog CMS Dashboard',
        brandTitle: 'XIVIG Blog CMS',
        tagline: 'Editorial CMS, rich-text studio, Quill editor, media vault, authors directory, newsletter, and analytics.',
        accent: '#8B5CF6',
        entrySource: 'blog-dashboard.html',
        pages: [
            'blog-dashboard.html',
            'blog.html',
            'blog-list.html',
            'blog-detail.html',
            'blog-studio.html',
            'blog-calendar.html',
            'blog-categories.html',
            'blog-authors.html',
            'blog-comments.html',
            'blog-media.html',
            'blog-subscribers.html',
            'blog-campaigns.html',
            'blog-analytics.html',
            'blog-settings.html',
            'quill-editor.html',
            'image-cropper.html',
            'image-dropzone.html',
            'gallery.html',
            'file-manager.html',
            'calendar.html',
            'overview.html',
            'apexcharts.html',
            'user-list.html',
            'user-details.html',
            'user-add.html',
            'user-edit.html',
            'contact-directory.html',
            'inbox.html',
            'compose.html',
            'read.html',
            'pricing-table.html',
            'invoice.html',
            'faq.html',
        ],
        sidebar: [
            {
                id: 1,
                label: 'Editorial Home',
                icon: 'bi bi-journal-richtext',
                path: 'blog-dashboard.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Editorial Dashboard', path: 'blog-dashboard.html' },
                    { label: 'Editorial Feed', path: 'blog-list.html' },
                    { label: 'Public Journal', path: 'blog.html' },
                    { label: 'Readership Overview', path: 'overview.html' },
                    { label: 'Traffic Charts', path: 'apexcharts.html' },
                ],
            },
            {
                id: 2,
                label: 'Articles & Authoring',
                icon: 'bi bi-pencil-square',
                path: 'blog-studio.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Blog Posts', path: 'blog-list.html' },
                    { label: 'Blog Studio', path: 'blog-studio.html' },
                    { label: 'Categories & Tags', path: 'blog-categories.html' },
                    { label: 'Editorial Authors', path: 'blog-authors.html' },
                    { label: 'Comments & Moderation', path: 'blog-comments.html' },
                    { label: 'Editorial Calendar', path: 'blog-calendar.html' },
                    { label: 'Quill Editor', path: 'quill-editor.html' },
                    { label: 'Publishing Calendar', path: 'calendar.html' },
                ],
            },
            {
                id: 3,
                label: 'Media Library',
                icon: 'bi bi-images',
                path: 'blog-media.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Blog Media Library', path: 'blog-media.html' },
                    { label: 'Media Gallery', path: 'gallery.html' },
                    { label: 'Asset Vault', path: 'file-manager.html' },
                    { label: 'Image Cropper', path: 'image-cropper.html' },
                    { label: 'Upload Dropzone', path: 'image-dropzone.html' },
                ],
            },
            {
                id: 4,
                label: 'Audience & Newsletter',
                icon: 'bi bi-people',
                path: 'blog-subscribers.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Subscribers', path: 'blog-subscribers.html' },
                    { label: 'Newsletter Campaigns', path: 'blog-campaigns.html' },
                    { label: 'Subscriber Inbox', path: 'inbox.html' },
                    { label: 'Compose Newsletter', path: 'compose.html' },
                ],
            },
            {
                id: 5,
                label: 'Subscriptions & FAQ',
                icon: 'bi bi-credit-card',
                path: 'pricing-table.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Membership Tiers', path: 'pricing-table.html' },
                    { label: 'Creator Invoice', path: 'invoice.html' },
                    { label: 'Editorial FAQ', path: 'faq.html' },
                ],
            },
            {
                id: 6,
                label: 'Publication Settings',
                icon: 'bi bi-gear',
                path: 'blog-settings.html',
                hasSubmenu: false,
            },
        ],
    },
    {
        id: 'course',
        folder: '04-course-dashboard',
        name: 'Course LMS Dashboard',
        brandTitle: 'XIVIG Academy',
        tagline: 'Learning management hub, course player, curriculum studio, cohorts calendar, assignments, and billing.',
        accent: '#10B981',
        entrySource: 'course-dashboard.html',
        pages: [
            'course-dashboard.html',
            'course-catalog.html',
            'course-interface.html',
            'course-studio.html',
            'course-students.html',
            'course-instructors.html',
            'academy.html',
            'academy-course.html',
            'video-player.html',
            'quill-editor.html',
            'file-manager.html',
            'calendar.html',
            'task-manager.html',
            'kanban.html',
            'user-list.html',
            'user-details.html',
            'user-add.html',
            'user-edit.html',
            'contact-directory.html',
            'chat.html',
            'inbox.html',
            'compose.html',
            'read.html',
            'pricing-table.html',
            'checkout.html',
            'payment-success.html',
            'invoice.html',
            'faq.html',
        ],
        sidebar: [
            {
                id: 1,
                label: 'Academy Overview',
                icon: 'bi bi-mortarboard',
                path: 'index.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Course Dashboard', path: 'index.html' },
                    { label: 'Cohort Calendar', path: 'calendar.html' },
                ],
            },
            {
                id: 2,
                label: 'Learning & Studio',
                icon: 'bi bi-book-half',
                path: 'course-interface.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Course Catalog', path: 'course-catalog.html' },
                    { label: 'Public Academy', path: 'academy.html' },
                    { label: 'Course Interface', path: 'course-interface.html' },
                    { label: 'Course Studio', path: 'course-studio.html' },
                    { label: 'Learners & Enrollments', path: 'course-students.html' },
                    { label: 'Instructors', path: 'course-instructors.html' },
                    { label: 'Video Player', path: 'video-player.html' },
                    { label: 'Course Resources', path: 'file-manager.html' },
                    { label: 'Assignments', path: 'task-manager.html' },
                    { label: 'Study Board', path: 'kanban.html' },
                ],
            },
            {
                id: 3,
                label: 'Students & Faculty',
                icon: 'bi bi-people',
                path: 'user-list.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Learners & Faculty', path: 'user-list.html' },
                    { label: 'Enroll Member', path: 'user-add.html' },
                    { label: 'Faculty Directory', path: 'contact-directory.html' },
                    { label: 'Study Group Chat', path: 'chat.html' },
                    { label: 'Campus Mailbox', path: 'inbox.html' },
                    { label: 'Compose Message', path: 'compose.html' },
                    { label: 'Read Message', path: 'read.html' },
                ],
            },
            {
                id: 4,
                label: 'Tuition & Support',
                icon: 'bi bi-award',
                path: 'pricing-table.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Academy Plans', path: 'pricing-table.html' },
                    { label: 'Course Checkout', path: 'checkout.html' },
                    { label: 'Enrollment Confirmed', path: 'payment-success.html' },
                    { label: 'Tuition Invoice', path: 'invoice.html' },
                    { label: 'Student FAQ', path: 'faq.html' },
                ],
            },
        ],
    },
    {
        id: 'projects',
        folder: '05-projects-dashboard',
        name: 'Projects Dashboard',
        brandTitle: 'XIVIG Projects',
        tagline: 'Project milestones, Kanban boards, sprint tasks, file deliverables, team chat, and client billing.',
        accent: '#F59E0B',
        entrySource: 'project-list.html',
        pages: [
            'project-list.html',
            'project-details.html',
            'project-add.html',
            'project-edit.html',
            'project-timeline.html',
            'project-reports.html',
            'kanban.html',
            'task-manager.html',
            'calendar.html',
            'file-manager.html',
            'overview.html',
            'user-list.html',
            'user-details.html',
            'user-add.html',
            'user-edit.html',
            'user-roles.html',
            'user-activity.html',
            'contact-directory.html',
            'chat.html',
            'inbox.html',
            'compose.html',
            'read.html',
            'invoice.html',
            'pricing-table.html',
            'faq.html',
        ],
        sidebar: [
            {
                id: 1,
                label: 'Projects Home',
                icon: 'bi bi-briefcase',
                path: 'index.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Portfolio List', path: 'index.html' },
                    { label: 'Delivery Overview', path: 'overview.html' },
                ],
            },
            {
                id: 2,
                label: 'Project Delivery',
                icon: 'bi bi-kanban',
                path: 'project-list.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Project List', path: 'project-list.html' },
                    { label: 'Project Details', path: 'project-details.html' },
                    { label: 'Create Project', path: 'project-add.html' },
                    { label: 'Edit Project', path: 'project-edit.html' },
                    { label: 'Project Timeline', path: 'project-timeline.html' },
                    { label: 'Budget & Reports', path: 'project-reports.html' },
                    { label: 'Kanban Board', path: 'kanban.html' },
                    { label: 'Task Manager', path: 'task-manager.html' },
                    { label: 'Schedule Calendar', path: 'calendar.html' },
                    { label: 'Deliverables Vault', path: 'file-manager.html' },
                ],
            },
            {
                id: 3,
                label: 'Team & Comms',
                icon: 'bi bi-people',
                path: 'user-list.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'User Directory', path: 'user-list.html' },
                    { label: 'Member Details', path: 'user-details.html' },
                    { label: 'Invite Member', path: 'user-add.html' },
                    { label: 'Roles & Permissions', path: 'user-roles.html' },
                    { label: 'Security & Audit', path: 'user-activity.html' },
                    { label: 'Contact Directory', path: 'contact-directory.html' },
                    { label: 'Team Chat', path: 'chat.html' },
                    { label: 'Project Mailbox', path: 'inbox.html' },
                    { label: 'Compose Mail', path: 'compose.html' },
                    { label: 'Read Mail', path: 'read.html' },
                ],
            },
            {
                id: 4,
                label: 'Billing & Support',
                icon: 'bi bi-receipt',
                path: 'invoice.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Client Invoice', path: 'invoice.html' },
                    { label: 'Retainer Plans', path: 'pricing-table.html' },
                    { label: 'Workspace FAQ', path: 'faq.html' },
                ],
            },
        ],
    },
    {
        id: 'pipeline',
        folder: '06-pipeline-dashboard',
        name: 'Pipeline & Deployments',
        brandTitle: 'XIVIG Pipeline',
        tagline: 'CI/CD deployment runs, live build logs, release history, rollbacks, artifacts, and system telemetry.',
        accent: '#EC4899',
        entrySource: 'deployment-list.html',
        pages: [
            'deployment-list.html',
            'deployment-details.html',
            'deployment-add.html',
            'build-history.html',
            'releases.html',
            'environments.html',
            'pipeline-webhooks.html',
            'system-metrics.html',
            'overview.html',
            'dashboard-v2.html',
            'apexcharts.html',
            'e-chart.html',
            'jtvector-map.html',
            'file-manager.html',
            'kanban.html',
            'task-manager.html',
            'calendar.html',
            'user-list.html',
            'user-details.html',
            'user-add.html',
            'user-edit.html',
            'user-roles.html',
            'user-activity.html',
            'chat.html',
            'pricing-table.html',
            'invoice.html',
            'faq.html',
        ],
        sidebar: [
            {
                id: 1,
                label: 'Pipeline Overview',
                icon: 'bi bi-rocket-takeoff',
                path: 'index.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Deployments Queue', path: 'index.html' },
                    { label: 'Cluster Overview', path: 'overview.html' },
                    { label: 'Executive Telemetry', path: 'dashboard-v2.html' },
                ],
            },
            {
                id: 2,
                label: 'Deployments & Releases',
                icon: 'bi bi-terminal',
                path: 'deployment-list.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Deployment List', path: 'deployment-list.html' },
                    { label: 'New Deployment', path: 'deployment-add.html' },
                    { label: 'Deployment Logs', path: 'deployment-details.html' },
                    { label: 'Build History', path: 'build-history.html' },
                    { label: 'Release Notes', path: 'releases.html' },
                    { label: 'Environments & Secrets', path: 'environments.html' },
                    { label: 'CI/CD Webhooks', path: 'pipeline-webhooks.html' },
                    { label: 'Artifacts Vault', path: 'file-manager.html' },
                ],
            },
            {
                id: 3,
                label: 'Infrastructure SLA',
                icon: 'bi bi-cpu',
                path: 'system-metrics.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'System Metrics', path: 'system-metrics.html' },
                    { label: 'Apex Telemetry', path: 'apexcharts.html' },
                    { label: 'ECharts Nodes', path: 'e-chart.html' },
                    { label: 'Edge Regions Map', path: 'jtvector-map.html' },
                ],
            },
            {
                id: 4,
                label: 'Ops & Governance',
                icon: 'bi bi-shield-check',
                path: 'kanban.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Incident Board', path: 'kanban.html' },
                    { label: 'Runbook Tasks', path: 'task-manager.html' },
                    { label: 'Deploy Windows', path: 'calendar.html' },
                    { label: 'Engineers & RBAC', path: 'user-list.html' },
                    { label: 'Incident War Room', path: 'chat.html' },
                    { label: 'Infra Plans', path: 'pricing-table.html' },
                    { label: 'Cloud Invoice', path: 'invoice.html' },
                    { label: 'DevOps FAQ', path: 'faq.html' },
                ],
            },
        ],
    },
    {
        id: 'analytics',
        folder: '07-analytics-dashboard',
        name: 'Analytics Dashboard',
        brandTitle: 'XIVIG Analytics',
        tagline: 'Segmentation analytics, product funnel telemetry, system metrics, 5 visualization engines, and exported reports.',
        accent: '#06B6D4',
        entrySource: 'dashboard-v2.html',
        pages: [
            'dashboard-v2.html',
            'overview.html',
            'system-metrics.html',
            'audience-analytics.html',
            'conversion-funnel.html',
            'realtime-monitor.html',
            'report-builder.html',
            'apexcharts.html',
            'chartjs.html',
            'e-chart.html',
            'highchart.html',
            'jtvector-map.html',
            'datatable.html',
            'basic-table.html',
            'responsive-table.html',
            'editable-table.html',
            'file-manager.html',
            'pricing-table.html',
            'invoice.html',
            'faq.html',
        ],
        sidebar: [
            {
                id: 1,
                label: 'Analytics Dashboard',
                icon: 'bi bi-bar-chart-line',
                path: 'index.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Analytics Hub v2', path: 'index.html' },
                ],
            },
            {
                id: 2,
                label: 'Telemetry & Insights',
                icon: 'bi bi-speedometer2',
                path: 'overview.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Traffic Overview', path: 'overview.html' },
                    { label: 'Audience & Acquisition', path: 'audience-analytics.html' },
                    { label: 'Conversion Funnel', path: 'conversion-funnel.html' },
                    { label: 'Realtime Monitor', path: 'realtime-monitor.html' },
                    { label: 'Report Builder', path: 'report-builder.html' },
                    { label: 'System Metrics', path: 'system-metrics.html' },
                    { label: 'Data Tables', path: 'datatable.html' },
                    { label: 'Basic Tables', path: 'basic-table.html' },
                    { label: 'Reports Vault', path: 'file-manager.html' },
                ],
            },
            {
                id: 3,
                label: 'Chart Engines',
                icon: 'bi bi-pie-chart',
                path: 'apexcharts.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'ApexCharts', path: 'apexcharts.html' },
                    { label: 'Chart.js', path: 'chartjs.html' },
                    { label: 'ECharts', path: 'e-chart.html' },
                    { label: 'Highcharts', path: 'highchart.html' },
                    { label: 'Vector Maps', path: 'jtvector-map.html' },
                ],
            },
            {
                id: 4,
                label: 'Plans & Billing',
                icon: 'bi bi-credit-card',
                path: 'pricing-table.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Telemetry Tiers', path: 'pricing-table.html' },
                    { label: 'Usage Invoice', path: 'invoice.html' },
                    { label: 'Analytics FAQ', path: 'faq.html' },
                ],
            },
        ],
    },
];

function appendCommonSidebarGroup(sidebarItems) {
    let nextId = Math.max(0, ...sidebarItems.map((item) => item.id || 0)) + 1;
    return [
        ...sidebarItems,
        ...COMMON_SIDEBAR_GROUPS.map((group) => ({
            id: nextId++,
            ...group,
        })),
    ];
}

function renderFallbackSidebarHtml(sidebarItems) {
    const itemsHtml = sidebarItems.map((item) => {
        const rolesAttr = Array.isArray(item.roles) && item.roles.length > 0
            ? ` data-roles="${item.roles.join(',')}"`
            : '';
        const hasChildren = Array.isArray(item.submenu) && item.submenu.length > 0;
        if (!hasChildren) {
            return `
            <li class="sidebar__item"${rolesAttr}>
                <a href="${item.path}" class="sidebar__link">
                    <span class="sidebar__icon ${item.icon || 'bi bi-circle'}" aria-hidden="true"></span>
                    <span class="sidebar__text">${item.label}</span>
                </a>
            </li>`;
        }
        const subItems = item.submenu.map((sub) => {
            const subRolesAttr = Array.isArray(sub.roles) && sub.roles.length > 0
                ? ` data-roles="${sub.roles.join(',')}"`
                : '';
            return `
                    <li class="sidebar__sub-item"${subRolesAttr}><a href="${sub.path}" class="sidebar__sub-link">${sub.label}</a></li>`;
        }).join('');
        return `
            <li class="sidebar__item sidebar__item--has-dropdown"${rolesAttr}>
                <a href="#" class="sidebar__link" role="button" aria-expanded="false">
                    <span class="sidebar__icon ${item.icon || 'bi bi-folder'}" aria-hidden="true"></span>
                    <span class="sidebar__text">${item.label}</span>
                </a>
                <div class="sidebar__submenu-wrapper">
                    <ul class="sidebar__submenu">${subItems}
                    </ul>
                </div>
            </li>`;
    }).join('');

    return `${itemsHtml}
            <li class="sidebar__item mt-auto">
                <a href="login.html" class="sidebar__link sidebar__link--logout text-danger">
                    <span class="sidebar__icon bi bi-box-arrow-right" aria-hidden="true"></span>
                    <span class="sidebar__text">Logout</span>
                </a>
            </li>`;
}

/**
 * Replaces the balanced `<ul ... id="accordion-menu">...</ul>` block cleanly,
 * avoiding nested `</ul>` mismatches.
 */
function replaceAccordionMenu(html, innerHtml) {
    const match = html.match(/<ul\b[^>]*id=["']accordion-menu["'][^>]*>/i);
    if (!match || match.index === undefined) return html;
    const openEnd = match.index + match[0].length;
    const ulTagRegex = /<\/?ul\b[^>]*>/gi;
    ulTagRegex.lastIndex = openEnd;
    let depth = 1;
    let tagMatch;
    while ((tagMatch = ulTagRegex.exec(html)) !== null) {
        if (tagMatch[0].startsWith('</')) {
            depth -= 1;
            if (depth === 0) {
                return `${html.slice(0, openEnd)}\n${innerHtml}\n        ${html.slice(tagMatch.index)}`;
            }
        } else {
            depth += 1;
        }
    }
    return html;
}

/**
 * Rewrites HTML anchors outside the package to `index.html`, injects `XIVIG_APP_ID`,
 * brands `.sidebar__title`, and scopes the static sidebar menu.
 */
function adaptHtmlForStandalone(rawHtml, spec, allowedPagesSet, fallbackMenuHtml) {
    let html = replaceAccordionMenu(rawHtml, fallbackMenuHtml);

    // Scope storage per standalone dashboard so recents, favorites, and sidebar caches stay isolated
    const scopeScript = `<script>window.XIVIG_ROOT = "./"; window.XIVIG_APP_ID = ${JSON.stringify(`standalone-${spec.id}`)};</script>`;
    if (/<script>window\.XIVIG_ROOT\s*=\s*["']\.\/["'];<\/script>/i.test(html)) {
        html = html.replace(/<script>window\.XIVIG_ROOT\s*=\s*["']\.\/["'];<\/script>/i, scopeScript);
    } else {
        html = html.replace(/<head>/i, `<head>\n    ${scopeScript}`);
    }

    // Update sidebar brand title
    html = html.replace(
        /(<(?:h4|span)\b[^>]*class=["'][^"']*sidebar__title[^"']*["'][^>]*>)([^<]*)(<\/(?:h4|span)>)/i,
        `$1${spec.brandTitle}$3`
    );

    // Ensure every HTML href stays inside this standalone folder
    html = html.replace(/href=(["'])([^"']+)\1/gi, (full, quote, href) => {
        const clean = href.trim();
        if (
            !clean ||
            clean.startsWith('#') ||
            clean.startsWith('javascript:') ||
            clean.startsWith('mailto:') ||
            clean.startsWith('tel:') ||
            /^[a-z]+:/i.test(clean)
        ) {
            return full;
        }

        const [pathPart, hashPart = ''] = clean.split('#');
        const [pathname, queryPart = ''] = pathPart.split('?');
        const normalized = pathname.replace(/^\.\//, '');

        if (
            normalized.startsWith('standalone-dashboards')
            || normalized.startsWith('documentation')
            || normalized.startsWith('../')
            || normalized.startsWith('/')
        ) {
            return `href=${quote}index.html${quote}`;
        }

        if (!normalized.toLowerCase().endsWith('.html')) {
            return full;
        }
        if (allowedPagesSet.has(normalized)) {
            const suffix = `${queryPart ? `?${queryPart}` : ''}${hashPart ? `#${hashPart}` : ''}`;
            return `href=${quote}${normalized}${suffix}${quote}`;
        }

        // Route out-of-scope links (e.g. Showcase / Docs / cross-domain buttons) safely to dashboard home
        return `href=${quote}index.html${quote}`;
    });

    return html;
}

async function copyStaticAssets(distDir, targetDir, spec) {
    for (const sub of ['assets', 'images']) {
        const srcSub = path.join(distDir, sub);
        const destSub = path.join(targetDir, sub);
        if (fs.existsSync(srcSub)) {
            await fsp.cp(srcSub, destSub, { recursive: true, force: true });
        }
    }

    const srcManifest = path.join(distDir, 'manifest.webmanifest');
    if (fs.existsSync(srcManifest)) {
        const parsed = JSON.parse(await fsp.readFile(srcManifest, 'utf8'));
        const scopedManifest = {
            ...parsed,
            id: './',
            start_url: './index.html',
            scope: './',
            name: `${spec.name} — XIVIG Standalone`,
            short_name: spec.brandTitle,
            description: spec.tagline,
            theme_color: spec.accent || parsed.theme_color || '#4059E8',
        };
        await fsp.writeFile(
            path.join(targetDir, 'manifest.webmanifest'),
            JSON.stringify(scopedManifest, null, 2) + '\n',
            'utf8'
        );
    }

    const srcSw = path.join(distDir, 'sw.js');
    if (fs.existsSync(srcSw)) {
        const cachePrefix = `xivig-standalone-${spec.id}-shell-`;
        const cacheName = `${cachePrefix}v1.1.2`;
        let swCode = await fsp.readFile(srcSw, 'utf8');
        swCode = swCode.replace(/const CACHE_PREFIX\s*=\s*['"][^'"]+['"];/, `const CACHE_PREFIX = '${cachePrefix}';`);
        swCode = swCode.replace(/const CACHE_VERSION\s*=\s*['"][^'"]+['"];/, `const CACHE_VERSION = 'v1.1.2';`);
        swCode = swCode.replace(/const CACHE_NAME\s*=\s*[^;]+;/, `const CACHE_NAME = '${cacheName}';`);
        swCode = swCode.replace(
            /\.filter\(\(key\)\s*=>\s*key\s*!==\s*CACHE_NAME\)/,
            `.filter((key) => key.startsWith('${cachePrefix}') && key !== CACHE_NAME)`
        );
        swCode = swCode.replace(
            /!key\.startsWith\(CACHE_PREFIX\)/,
            `!key.startsWith('${cachePrefix}')`
        );
        await fsp.writeFile(path.join(targetDir, 'sw.js'), swCode, 'utf8');
    }
}

async function writeScopedDataDir(distDir, targetDir, routeList) {
    const srcDataDir = path.join(distDir, 'data');
    const destDataDir = path.join(targetDir, 'data');
    await fsp.mkdir(destDataDir, { recursive: true });

    if (fs.existsSync(srcDataDir)) {
        const entries = await fsp.readdir(srcDataDir, { withFileTypes: true });
        for (const entry of entries) {
            if (!entry.isFile()) continue;
            if (entry.name === 'sidebar-config.json' || entry.name === 'routes-manifest.json' || entry.name === 'static-data.js') {
                continue;
            }
            await fsp.copyFile(path.join(srcDataDir, entry.name), path.join(destDataDir, entry.name));
        }
    }

    await fsp.writeFile(path.join(destDataDir, 'routes-manifest.json'), JSON.stringify(routeList, null, 2), 'utf8');

    const coreFeedFiles = ['routes-manifest.json', 'dashboard-v1.json', 'dashboard-v2.json'];
    const corePayloads = {};
    for (const feedName of coreFeedFiles) {
        const feedPath = path.join(destDataDir, feedName);
        if (fs.existsSync(feedPath)) {
            try {
                corePayloads[feedName] = JSON.parse(await fsp.readFile(feedPath, 'utf8'));
            } catch {
                // Skip invalid optional payload
            }
        }
    }

    await fsp.writeFile(
        path.join(destDataDir, 'static-data.js'),
        `window.XIVIG_STATIC_DATA = Object.assign(window.XIVIG_STATIC_DATA || {}, ${JSON.stringify(corePayloads)});\n`,
        'utf8'
    );
}

async function writeStandaloneMetaFiles(targetDir, spec, pagesList) {
    const pkgMeta = getPackageMeta(rootDir);
    const pkgJson = {
        name: `xivig-${spec.id}-dashboard`,
        version: pkgMeta.version,
        private: true,
        description: `${spec.name} — Standalone XIVIG UI Package`,
        scripts: {
            preview: 'npx serve .',
        },
    };
    const readmeMd = [
        `# ${spec.name} (${spec.brandTitle})`,
        '',
        spec.tagline,
        '',
        '## Usage',
        '- Double-click `index.html` locally (`file://`), or serve with any static web server (`npm run preview`).',
        '- Deploy this directory directly to GitHub Pages, Vercel, or Netlify (`.nojekyll` included).',
        '',
        `## Included Views (${pagesList.length})`,
        ...pagesList.map((p) => `- \`${p}\``),
        '',
    ].join('\n');

    await Promise.all([
        fsp.writeFile(path.join(targetDir, '.nojekyll'), '', 'utf8'),
        fsp.writeFile(path.join(targetDir, 'package.json'), JSON.stringify(pkgJson, null, 2) + '\n', 'utf8'),
        fsp.writeFile(path.join(targetDir, 'README.md'), readmeMd, 'utf8'),
    ]);
}

function buildLauncherHtml(manifest) {
    const summaries = manifest?.modules || [];
    const totalPages = Number(manifest?.totalCompiledViews ?? summaries.reduce((sum, s) => sum + Number(s.pagesCount || 0), 0));
    const cards = summaries.map((s, idx) => {
        const num = String(idx + 1).padStart(2, '0');
        const category = ['general', 'projects'].includes(s.id)
            ? 'ops'
            : ['ecommerce', 'blog', 'course'].includes(s.id)
                ? 'commerce'
                : 'engineering';
        const quickLinks = (s.quickLinks || []).slice(0, 4).map((q) =>
            `<a class="route-chip" href="./${s.folder}/${q.path}">${q.label}</a>`
        ).join('');

        return `
        <article class="module-card" data-category="${category}" data-search="${(s.name + ' ' + s.brandTitle + ' ' + s.tagline + ' ' + s.folder).toLowerCase()}" style="--module-accent: ${s.accent};">
          <div class="module-accent-bar" aria-hidden="true"></div>
          <div class="module-head">
            <div class="module-id-wrap">
              <span class="module-num">${num}</span>
              <div>
                <span class="module-brand">${s.brandTitle}</span>
                <h2>${s.name}</h2>
              </div>
            </div>
            <span class="module-badge">${s.pagesCount} views</span>
          </div>
          <p class="module-desc">${s.tagline}</p>
          <div class="module-routes" aria-label="Quick entry routes for ${s.name}">
            <span class="routes-label">KEY ENTRY POINTS</span>
            <div class="routes-list">${quickLinks}</div>
          </div>
          <div class="module-foot">
            <div class="module-meta">
              <span class="meta-dot" aria-hidden="true"></span>
              <code>./${s.folder}/</code>
            </div>
            <a class="launch-btn" href="./${s.folder}/index.html">
              <span>Launch App</span>
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8h9m0 0L9 4.5M12.5 8 9 11.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </a>
          </div>
        </article>`;
    }).join('\n');

    return `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>XIVIG Standalone Dashboards — Elite Suite Launcher</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
  <script>
    (function(){
      try {
        var t = localStorage.getItem('xivig-launcher-theme');
        if (!t) t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', t === 'dark' ? 'dark' : 'light');
      } catch (e) {}
    })();
  </script>
  <style>
    :root {
      --bg: #F6F8FC;
      --bg-mesh: radial-gradient(ellipse 80% 55% at 15% -5%, rgba(64, 89, 232, 0.12), transparent 65%), radial-gradient(ellipse 60% 45% at 88% 4%, rgba(14, 165, 233, 0.10), transparent 60%);
      --surface: #FFFFFF;
      --surface-muted: #F1F5F9;
      --topbar: rgba(255, 255, 255, 0.84);
      --border: rgba(15, 23, 42, 0.09);
      --border-strong: rgba(15, 23, 42, 0.16);
      --text: #0F172A;
      --text-muted: #475569;
      --brand: #4059E8;
      --brand-hover: #334AD4;
      --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.04), 0 6px 20px rgba(15, 23, 42, 0.04);
      --shadow-lg: 0 12px 32px rgba(15, 23, 42, 0.09);
      --r-sm: 6px;
      --r-md: 10px;
      --r-lg: 14px;
    }
    html[data-theme="dark"] {
      color-scheme: dark;
      --bg: #0A0D14;
      --bg-mesh: radial-gradient(ellipse 75% 50% at 20% -8%, rgba(99, 102, 241, 0.22), transparent 65%), radial-gradient(ellipse 55% 45% at 85% 5%, rgba(6, 182, 212, 0.14), transparent 60%);
      --surface: #111827;
      --surface-muted: #1E293B;
      --topbar: rgba(17, 24, 39, 0.82);
      --border: rgba(148, 163, 184, 0.14);
      --border-strong: rgba(148, 163, 184, 0.26);
      --text: #F8FAFC;
      --text-muted: #94A3B8;
      --brand: #6366F1;
      --brand-hover: #4F46E5;
      --shadow-sm: 0 2px 6px rgba(0, 0, 0, 0.3), 0 10px 26px rgba(0, 0, 0, 0.28);
      --shadow-lg: 0 18px 40px rgba(0, 0, 0, 0.45);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      font-size: 15px;
      line-height: 1.55;
      background: var(--bg-mesh), var(--bg);
      color: var(--text);
      min-height: 100vh;
      -webkit-font-smoothing: antialiased;
    }
    a:focus-visible, button:focus-visible, input:focus-visible {
      outline: 2px solid var(--brand);
      outline-offset: 2px;
    }
    .topbar {
      position: sticky;
      top: 0;
      z-index: 40;
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      background: var(--topbar);
      border-bottom: 1px solid var(--border);
    }
    .topbar-inner {
      max-width: 1280px;
      margin: 0 auto;
      padding: 12px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .brand-lockup {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-weight: 800;
      font-size: 16px;
      letter-spacing: -0.02em;
      color: var(--text);
      text-decoration: none;
    }
    .brand-mark {
      width: 34px;
      height: 34px;
      border-radius: var(--r-md);
      background: linear-gradient(135deg, #4059E8, #6366F1);
      color: #FFFFFF;
      display: grid;
      place-items: center;
      font-weight: 800;
      font-size: 14px;
      box-shadow: 0 4px 12px rgba(64, 89, 232, 0.32);
    }
    .brand-ver {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 999px;
      background: rgba(64, 89, 232, 0.12);
      color: var(--brand);
    }
    .topbar-tools {
      display: flex;
      align-items: center;
      gap: 10px;
      flex: 1 1 auto;
      justify-content: flex-end;
    }
    .search-box {
      position: relative;
      flex: 0 1 310px;
      min-width: 200px;
    }
    .search-box svg {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--text-muted);
      pointer-events: none;
    }
    .search-input {
      width: 100%;
      min-height: 38px;
      padding: 7px 36px 7px 34px;
      border-radius: 999px;
      border: 1px solid var(--border-strong);
      background: var(--surface);
      color: var(--text);
      font: inherit;
      font-size: 13.5px;
    }
    .search-kbd {
      position: absolute;
      right: 10px;
      top: 50%;
      transform: translateY(-50%);
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      color: var(--text-muted);
      border: 1px solid var(--border);
      border-radius: 5px;
      padding: 1px 5px;
      pointer-events: none;
    }
    .theme-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 38px;
      padding: 0 14px;
      border-radius: 999px;
      border: 1px solid var(--border-strong);
      background: var(--surface);
      color: var(--text);
      font: 600 13px/1 'Inter', sans-serif;
      cursor: pointer;
    }
    .theme-btn:hover { border-color: var(--brand); color: var(--brand); }
    .wrap {
      max-width: 1280px;
      margin: 0 auto;
      padding: 36px 24px 64px;
    }
    .hero {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--r-lg);
      padding: 28px 32px;
      box-shadow: var(--shadow-sm);
      margin-bottom: 24px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
    }
    .hero-copy { max-width: 640px; }
    .kicker {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 999px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.08em;
      background: rgba(64, 89, 232, 0.12);
      color: var(--brand);
    }
    h1 {
      font-size: clamp(26px, 3.4vw, 38px);
      font-weight: 800;
      letter-spacing: -0.03em;
      line-height: 1.15;
      margin: 12px 0 8px;
    }
    .lead {
      color: var(--text-muted);
      margin: 0;
      font-size: 14.5px;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(132px, 1fr));
      gap: 10px;
      flex-shrink: 0;
    }
    .kpi-tile {
      padding: 12px 16px;
      border-radius: var(--r-md);
      background: var(--surface-muted);
      border: 1px solid var(--border);
    }
    .kpi-val {
      display: block;
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: var(--text);
    }
    .kpi-lbl {
      display: block;
      font-size: 11.5px;
      font-weight: 600;
      color: var(--text-muted);
    }
    .filter-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 20px;
    }
    .filter-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .filter-pill {
      min-height: 36px;
      padding: 6px 14px;
      border-radius: 999px;
      border: 1px solid var(--border-strong);
      background: var(--surface);
      color: var(--text-muted);
      font: 600 13px/1 'Inter', sans-serif;
      cursor: pointer;
    }
    .filter-pill.active, .filter-pill:hover {
      background: var(--brand);
      border-color: var(--brand);
      color: #FFFFFF;
    }
    .count-note {
      font-size: 13px;
      font-weight: 600;
      color: var(--text-muted);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
      gap: 20px;
    }
    .module-card {
      position: relative;
      display: flex;
      flex-direction: column;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--r-lg);
      padding: 22px;
      box-shadow: var(--shadow-sm);
      overflow: hidden;
      transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
    }
    .module-card:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow-lg);
      border-color: var(--module-accent, var(--brand));
    }
    .module-card[hidden] { display: none; }
    .module-accent-bar {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: var(--module-accent, var(--brand));
    }
    .module-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 12px;
    }
    .module-id-wrap {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .module-num {
      width: 38px;
      height: 38px;
      border-radius: var(--r-md);
      background: color-mix(in srgb, var(--module-accent, #4059E8) 14%, transparent);
      color: var(--module-accent, var(--brand));
      font-family: 'JetBrains Mono', monospace;
      font-weight: 700;
      font-size: 13px;
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .module-brand {
      display: block;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      font-weight: 600;
      color: var(--text-muted);
    }
    .module-head h2 {
      margin: 2px 0 0;
      font-size: 17px;
      font-weight: 700;
      letter-spacing: -0.015em;
    }
    .module-badge {
      flex-shrink: 0;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11.5px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--surface-muted);
      color: var(--text);
      border: 1px solid var(--border);
    }
    .module-desc {
      margin: 0 0 16px;
      font-size: 13.5px;
      color: var(--text-muted);
    }
    .module-routes {
      margin-top: auto;
      padding: 12px;
      border-radius: var(--r-md);
      background: var(--surface-muted);
      border: 1px solid var(--border);
      margin-bottom: 16px;
    }
    .routes-label {
      display: block;
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.08em;
      color: var(--text-muted);
      margin-bottom: 8px;
    }
    .routes-list {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .route-chip {
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      border-radius: var(--r-sm);
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text);
      text-decoration: none;
      font-size: 12px;
      font-weight: 500;
    }
    .route-chip:hover {
      border-color: var(--module-accent, var(--brand));
      color: var(--brand);
    }
    .module-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding-top: 12px;
      border-top: 1px solid var(--border);
    }
    .module-meta {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      color: var(--text-muted);
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .meta-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #10B981;
      flex-shrink: 0;
    }
    .launch-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 36px;
      padding: 7px 14px;
      border-radius: 999px;
      background: var(--brand);
      color: #FFFFFF;
      text-decoration: none;
      font-size: 13px;
      font-weight: 600;
      flex-shrink: 0;
    }
    .launch-btn:hover { background: var(--brand-hover); }
    .arch-strip {
      margin-top: 28px;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 14px;
    }
    .arch-item {
      padding: 16px 18px;
      border-radius: var(--r-md);
      background: var(--surface);
      border: 1px solid var(--border);
      font-size: 13px;
      color: var(--text-muted);
    }
    .arch-item strong {
      display: block;
      color: var(--text);
      font-size: 13.5px;
      margin-bottom: 4px;
    }
    @media (max-width: 640px) {
      .hero { padding: 20px; }
      .grid { grid-template-columns: 1fr; }
      .kpi-grid { width: 100%; }
    }
    @media (prefers-reduced-motion: reduce) {
      .module-card { transition: none; }
      .module-card:hover { transform: none; }
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand-lockup" href="./01-general-dashboard/index.html">
        <span class="brand-mark" aria-hidden="true">X</span>
        <span>XIVIG Standalone Suite</span>
        <span class="brand-ver">${manifest.version ? `v${manifest.version}` : 'v1.1.2'}</span>
      </a>
      <div class="topbar-tools">
        <div class="search-box">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.6"/><path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
          <input type="search" id="launcherSearch" class="search-input" placeholder="Filter 7 standalone modules..." aria-label="Filter standalone modules">
          <span class="search-kbd" aria-hidden="true">/</span>
        </div>
        <button type="button" id="launcherThemeBtn" class="theme-btn" aria-label="Toggle Light and Dark theme">Theme</button>
      </div>
    </div>
  </header>

  <main class="wrap">
    <section class="hero" aria-label="Standalone Suite Summary">
      <div class="hero-copy">
        <span class="kicker">7 PORTABLE APPLICATIONS &bull; HTTP + FILE:// READY</span>
        <h1>XIVIG Standalone Dashboards</h1>
        <p class="lead">Self-contained enterprise packages sliced cleanly from <code>dist/</code> with isolated storage namespaces, scoped sidebars, classic offline fallback scripts, PWA manifests, and zero broken links.</p>
      </div>
      <div class="kpi-grid">
        <div class="kpi-tile">
          <span class="kpi-val">${summaries.length}</span>
          <span class="kpi-lbl">Standalone Modules</span>
        </div>
        <div class="kpi-tile">
          <span class="kpi-val">${totalPages}</span>
          <span class="kpi-lbl">Compiled Views</span>
        </div>
        <div class="kpi-tile">
          <span class="kpi-val">HTTP + file://</span>
          <span class="kpi-lbl">Dual Runtime</span>
        </div>
        <div class="kpi-tile">
          <span class="kpi-val">0 Broken</span>
          <span class="kpi-lbl">Link Gate Verified</span>
        </div>
      </div>
    </section>

    <div class="filter-bar">
      <div class="filter-pills" role="group" aria-label="Filter dashboards by category">
        <button type="button" class="filter-pill active" data-cat="all" aria-pressed="true">All (${summaries.length})</button>
        <button type="button" class="filter-pill" data-cat="ops" aria-pressed="false">Operations &amp; Projects</button>
        <button type="button" class="filter-pill" data-cat="commerce" aria-pressed="false">Commerce, Blog &amp; LMS</button>
        <button type="button" class="filter-pill" data-cat="engineering" aria-pressed="false">Pipeline &amp; Analytics</button>
      </div>
      <span class="count-note" id="launcherVisibleCount">Showing ${summaries.length} of ${summaries.length} modules</span>
    </div>

    <section class="grid" id="launcherGrid" aria-label="Standalone Dashboard Packages">
      ${cards}
    </section>

    <section class="arch-strip" aria-label="Deployment Highlights">
      <div class="arch-item">
        <strong>Isolated Storage Scopes</strong>
        Each app injects a unique <code>XIVIG_APP_ID</code> so favorites, recent history, and custom sidebars stay separate.
      </div>
      <div class="arch-item">
        <strong>Deploy Anywhere Static</strong>
        Every folder ships its own <code>package.json</code>, <code>README.md</code>, <code>.nojekyll</code>, and static JSON payloads.
      </div>
      <div class="arch-item">
        <strong>Common UI &amp; Form Suite Included</strong>
        All packages include the 25-component Design System, Component Playground, Form Builder, and Error/Auth views.
      </div>
    </section>
  </main>

  <script>
    (function () {
      var root = document.documentElement;
      var themeBtn = document.getElementById('launcherThemeBtn');
      var searchInput = document.getElementById('launcherSearch');
      var countEl = document.getElementById('launcherVisibleCount');
      var cards = Array.from(document.querySelectorAll('.module-card'));
      var pills = Array.from(document.querySelectorAll('.filter-pill'));
      var activeCat = 'all';

      function syncThemeLabel() {
        var isDark = root.getAttribute('data-theme') === 'dark';
        if (themeBtn) themeBtn.textContent = isDark ? 'Light Mode' : 'Dark Mode';
      }
      syncThemeLabel();

      themeBtn && themeBtn.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        try { localStorage.setItem('xivig-launcher-theme', next); } catch (e) {}
        syncThemeLabel();
      });

      function applyFilters() {
        var q = (searchInput && searchInput.value || '').trim().toLowerCase();
        var shown = 0;
        cards.forEach(function (card) {
          var catOk = activeCat === 'all' || card.getAttribute('data-category') === activeCat;
          var qOk = !q || (card.getAttribute('data-search') || '').indexOf(q) !== -1;
          var visible = catOk && qOk;
          card.hidden = !visible;
          if (visible) shown += 1;
        });
        if (countEl) countEl.textContent = 'Showing ' + shown + ' of ' + cards.length + ' modules';
      }

      pills.forEach(function (pill) {
        pill.addEventListener('click', function () {
          activeCat = pill.getAttribute('data-cat') || 'all';
          pills.forEach(function (p) {
            var on = p === pill;
            p.classList.toggle('active', on);
            p.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          applyFilters();
        });
      });

      searchInput && searchInput.addEventListener('input', applyFilters);
      document.addEventListener('keydown', function (e) {
        if (e.key === '/' && document.activeElement !== searchInput && !/input|textarea/i.test((document.activeElement || {}).tagName || '')) {
          e.preventDefault();
          searchInput && searchInput.focus();
        }
      });
    })();
  </script>
</body>
</html>
`;
}

export function formatStandaloneReadmeSection(manifest) {
    const rows = (manifest.modules || []).map((mod, idx) => {
        const num = String(idx + 1).padStart(2, '0');
        return `| ${num} | **${mod.name}** | \`standalone-dashboards/${mod.folder}/\` | \`${mod.brandTitle}\` | \`${mod.pagesCount}\` | ${mod.tagline} |`;
    });
    return [
        `Auto-generated from \`standalone-dashboards/manifest.json\` (**${manifest.totalModules} modules · ${manifest.totalCompiledViews} compiled views**):`,
        '',
        '| # | Application | Directory | Brand Title | Views | Scope Summary |',
        '| :-: | :--- | :--- | :--- | :-: | :--- |',
        ...rows,
        '',
        `- \`standalone-dashboards/index.html\` — Elite Suite Launcher for all ${manifest.totalModules} modules (${manifest.totalCompiledViews} total compiled views, mirrored to \`dist/standalone-dashboards/\`).`,
    ].join('\n');
}

export async function syncReadmeStandaloneInventory(manifest, targetReadmePath = path.join(rootDir, 'README.md')) {
    if (!fs.existsSync(targetReadmePath)) return false;
    const raw = await fsp.readFile(targetReadmePath, 'utf8');
    const startMarker = '<!-- STANDALONE_INVENTORY:START -->';
    const endMarker = '<!-- STANDALONE_INVENTORY:END -->';
    const startIdx = raw.indexOf(startMarker);
    const endIdx = raw.indexOf(endMarker);
    if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) return false;

    const generatedBlock = `${startMarker}\n${formatStandaloneReadmeSection(manifest)}\n${endMarker}`;
    const next = raw.slice(0, startIdx) + generatedBlock + raw.slice(endIdx + endMarker.length);
    if (next !== raw) {
        await fsp.writeFile(targetReadmePath, next, 'utf8');
    }
    return true;
}

export async function generateStandaloneDashboards({ distDir = defaultDistDir, outDir = defaultOutDir, syncReadme = true } = {}) {
    if (!fs.existsSync(path.join(distDir, 'index.html'))) {
        throw new Error(`Compiled dist/ directory not found at "${distDir}". Run "npm run build" first.`);
    }

    await fsp.rm(outDir, { recursive: true, force: true });
    await fsp.mkdir(outDir, { recursive: true });

    const summaries = [];

    for (const spec of STANDALONE_DASHBOARDS) {
        const targetDir = path.join(outDir, spec.folder);
        await fsp.mkdir(targetDir, { recursive: true });

        const pageList = Array.from(new Set(['index.html', ...spec.pages, ...COMMON_SHELL_PAGES]));
        const allowedPagesSet = new Set(pageList);
        const scopedSidebar = appendCommonSidebarGroup(spec.sidebar);
        const fallbackMenuHtml = renderFallbackSidebarHtml(scopedSidebar);

        await copyStaticAssets(distDir, targetDir, spec);
        await writeScopedDataDir(distDir, targetDir, pageList);

        for (const pageName of pageList) {
            const sourceFilename = pageName === 'index.html' ? spec.entrySource : pageName;
            const sourcePath = path.join(distDir, sourceFilename);
            if (!fs.existsSync(sourcePath)) {
                throw new Error(`Missing source page "${sourceFilename}" in dist/ while building "${spec.folder}".`);
            }
            const rawHtml = await fsp.readFile(sourcePath, 'utf8');
            const adapted = adaptHtmlForStandalone(rawHtml, spec, allowedPagesSet, fallbackMenuHtml);
            await fsp.writeFile(path.join(targetDir, pageName), adapted, 'utf8');
        }

        await writeStandaloneMetaFiles(targetDir, spec, pageList);

        const check = await validateDirectory(targetDir, { checkAssets: true });
        if (check.brokenLinks.length > 0 || check.brokenAssets.length > 0) {
            throw new Error(
                `Quality gate failed for ${spec.folder}: brokenLinks=${check.brokenLinks.length}, brokenAssets=${check.brokenAssets.length}`
            );
        }

        const quickLinks = [];
        for (const group of spec.sidebar || []) {
            for (const sub of group.submenu || []) {
                if (sub?.path && sub?.label && !quickLinks.some((q) => q.path === sub.path)) {
                    quickLinks.push({ label: sub.label, path: sub.path });
                }
                if (quickLinks.length >= 4) break;
            }
            if (quickLinks.length >= 4) break;
        }

        summaries.push({
            id: spec.id,
            folder: spec.folder,
            name: spec.name,
            brandTitle: spec.brandTitle,
            tagline: spec.tagline,
            accent: spec.accent,
            pagesCount: check.totalHtml,
            quickLinks,
        });
    }

    const totalCompiledViews = summaries.reduce((sum, s) => sum + Number(s.pagesCount || 0), 0);
    const pkgMeta = getPackageMeta(rootDir);
    const generatedAt = await resolveBuildTimestamp(rootDir);
    const manifest = {
        version: pkgMeta.version,
        generatedAt,
        totalModules: summaries.length,
        totalCompiledViews,
        modules: summaries,
    };

    await fsp.writeFile(path.join(outDir, '.nojekyll'), '', 'utf8');
    await fsp.writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    await fsp.writeFile(path.join(outDir, 'index.html'), buildLauncherHtml(manifest), 'utf8');

    if (syncReadme && path.resolve(outDir) === path.resolve(defaultOutDir)) {
        await syncReadmeStandaloneInventory(manifest);
    }

    return summaries;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    generateStandaloneDashboards()
        .then((summaries) => {
            console.log('📦 Generated 7 Standalone Dashboards inside standalone-dashboards/:');
            for (const s of summaries) {
                console.log(`   ✅ ${s.folder.padEnd(25)} (${String(s.pagesCount).padStart(2)} pages) -> ./${s.folder}/index.html`);
            }
            console.log('   🚀 Hub Launcher -> standalone-dashboards/index.html');
        })
        .catch((err) => {
            console.error('❌ Standalone dashboard generation failed:', err);
            process.exit(1);
        });
}
