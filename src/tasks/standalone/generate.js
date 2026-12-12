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
        entrySource: 'ecommerce-product-analytics.html',
        pages: [
            'ecommerce-product-analytics.html',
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
        entrySource: 'blog-list.html',
        pages: [
            'blog-list.html',
            'blog-detail.html',
            'blog-studio.html',
            'blog-categories.html',
            'blog-authors.html',
            'blog-analytics.html',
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
                path: 'index.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Editorial Feed', path: 'index.html' },
                    { label: 'Editorial Analytics', path: 'blog-analytics.html' },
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
                    { label: 'Blog List', path: 'blog-list.html' },
                    { label: 'Blog Studio', path: 'blog-studio.html' },
                    { label: 'Article Reader', path: 'blog-detail.html' },
                    { label: 'Categories & Tags', path: 'blog-categories.html' },
                    { label: 'Editorial Authors', path: 'blog-authors.html' },
                    { label: 'Quill Editor', path: 'quill-editor.html' },
                    { label: 'Publishing Calendar', path: 'calendar.html' },
                ],
            },
            {
                id: 3,
                label: 'Media Library',
                icon: 'bi bi-images',
                path: 'gallery.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Media Gallery', path: 'gallery.html' },
                    { label: 'Asset Vault', path: 'file-manager.html' },
                    { label: 'Image Cropper', path: 'image-cropper.html' },
                    { label: 'Upload Dropzone', path: 'image-dropzone.html' },
                ],
            },
            {
                id: 4,
                label: 'Authors & Newsletter',
                icon: 'bi bi-people',
                path: 'user-list.html',
                hasSubmenu: true,
                submenu: [
                    { label: 'Authors & Roles', path: 'user-list.html' },
                    { label: 'Invite Author', path: 'user-add.html' },
                    { label: 'Contributors Directory', path: 'contact-directory.html' },
                    { label: 'Subscriber Inbox', path: 'inbox.html' },
                    { label: 'Compose Newsletter', path: 'compose.html' },
                    { label: 'Read Mail', path: 'read.html' },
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
                    { label: 'Course Interface', path: 'course-interface.html' },
                    { label: 'Course Studio', path: 'course-studio.html' },
                    { label: 'Students & Certificates', path: 'course-students.html' },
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
            'ecommerce-product-analytics.html',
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
                    { label: 'Product Funnel KPIs', path: 'ecommerce-product-analytics.html' },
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
                <a href="javascript:;" class="sidebar__link">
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
        /(<h4\b[^>]*class=["'][^"']*sidebar__title[^"']*["'][^>]*>)([^<]*)(<\/h4>)/i,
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

async function copyStaticAssets(distDir, targetDir) {
    for (const sub of ['assets', 'images']) {
        const srcSub = path.join(distDir, sub);
        const destSub = path.join(targetDir, sub);
        if (fs.existsSync(srcSub)) {
            await fsp.cp(srcSub, destSub, { recursive: true, force: true });
        }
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
    const pkgJson = {
        name: `xivig-${spec.id}-dashboard`,
        version: '1.0.1',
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

function buildLauncherHtml(summaries) {
    const cards = summaries.map((s) => `
        <article class="card">
          <div class="card-top">
            <span class="dot" style="background:${s.accent}"></span>
            <span class="badge">${s.pagesCount} pages</span>
          </div>
          <h2>${s.name}</h2>
          <p>${s.tagline}</p>
          <div class="card-meta"><code>./${s.folder}/index.html</code></div>
          <a class="btn" href="./${s.folder}/index.html">Open Dashboard →</a>
        </article>`).join('\n');

    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>XIVIG Standalone Dashboards (7 Modules)</title>
  <style>
    :root { color-scheme: dark; --bg: #070b14; --panel: #0f172a; --line: rgba(148,163,184,0.16); --text: #f1f5f9; --muted: #94a3b8; --accent: #818cf8; }
    * { box-sizing: border-box; }
    body { margin: 0; font: 15px/1.6 'Inter', system-ui, -apple-system, sans-serif; background: radial-gradient(ellipse 70% 50% at 50% -10%, rgba(99,102,241,.22), transparent 70%), var(--bg); color: var(--text); min-height: 100vh; padding: 48px 24px; }
    .wrap { max-width: 1180px; margin: 0 auto; }
    .kicker { display: inline-block; padding: 5px 12px; border-radius: 999px; font: 600 11px monospace; letter-spacing: .12em; background: rgba(129,140,248,.14); color: var(--accent); border: 1px solid rgba(129,140,248,.26); }
    h1 { font-size: clamp(28px, 4vw, 44px); letter-spacing: -.03em; margin: 14px 0 8px; }
    .lead { color: var(--muted); max-width: 660px; margin: 0 0 34px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 16px; }
    .card { display: flex; flex-direction: column; padding: 22px; border-radius: 16px; background: var(--panel); border: 1px solid var(--line); }
    .card-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
    .dot { width: 10px; height: 10px; border-radius: 50%; }
    .badge { font: 600 11px monospace; color: var(--muted); padding: 3px 9px; border-radius: 999px; border: 1px solid var(--line); }
    .card h2 { font-size: 18px; margin: 0 0 8px; }
    .card p { font-size: 13.5px; color: var(--muted); margin: 0 0 14px; flex: 1; }
    .card-meta { font-size: 12px; color: #cbd5e1; margin-bottom: 14px; }
    .btn { display: inline-flex; justify-content: center; padding: 9px 16px; border-radius: 999px; text-decoration: none; font-weight: 600; font-size: 13px; background: #6366f1; color: #fff; }
    .btn:hover { background: #4f46e5; }
  </style>
</head>
<body>
  <main class="wrap">
    <span class="kicker">STANDALONE MODULE PACKAGES</span>
    <h1>XIVIG 7 Standalone Dashboards</h1>
    <p class="lead">Each folder is a self-contained static dashboard generated from <code>dist/</code> with isolated navigation state, scoped sidebar menu, full HTTP &amp; offline <code>file://</code> bundles, and <code>.nojekyll</code> ready for independent deployment.</p>
    <section class="grid">${cards}
    </section>
  </main>
</body>
</html>
`;
}

export async function generateStandaloneDashboards({ distDir = defaultDistDir, outDir = defaultOutDir } = {}) {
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

        await copyStaticAssets(distDir, targetDir);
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

        summaries.push({
            id: spec.id,
            folder: spec.folder,
            name: spec.name,
            tagline: spec.tagline,
            accent: spec.accent,
            pagesCount: check.totalHtml,
        });
    }

    await fsp.writeFile(path.join(outDir, '.nojekyll'), '', 'utf8');
    await fsp.writeFile(path.join(outDir, 'index.html'), buildLauncherHtml(summaries), 'utf8');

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
