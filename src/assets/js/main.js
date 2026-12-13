// ==========================================================================
// XIVIG ELITE ARCHITECTURE - ULTRA-FAST MODULAR APPLICATION RUNTIME
// Zero render-blocking delays, dynamic code-splitting, instantaneous FCP
// ==========================================================================

// 1. CORE BUNDLE STYLES (Synchronous minimal critical CSS)
import '../scss/admin-bundle.scss';

// 2. CORE RUNTIME DEPENDENCIES
import * as bootstrap from 'bootstrap';

// Expose Core Globals
window.bootstrap = bootstrap;

// 3. CORE FOUNDATION & UI SERVICES (Always active; heavy interactive tools lazy-loaded)
import { initXivig, releaseInitialTransitionLock } from './core/xivig-core.js';
import { initAccessibility } from './core/accessibility.js';
import UiController from './core/ui-controller.js';
import NotificationService from './components/sweet-alert.js';
import { initSidebar } from './core/sidebar.js';
import { initSettings } from './core/settings.js';
import { initI18n } from './core/i18n.js';
import { initExtensions } from './core/extensions.js';
import { initMobileController } from './core/mobile-controller.js';
import { NotificationBadge } from './components/notification-badge.js';
import { apiClient } from './core/api-client.js';
window.xivigApi = apiClient;

// Global reference for legacy notifications
window.NotificationService = NotificationService;

function scheduleIdle(fn, timeout = 1200) {
    if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(fn, { timeout });
    } else {
        setTimeout(fn, 250);
    }
}

const App = {
    async init() {
        // Kick off conditional page module imports and shell listeners in parallel
        const conditionalMountPromise = this.mountConditionalModules();
        this.bindDeferredShellModules();

        // Global structural shell (critical path only)
        try {
            initXivig();
            initAccessibility();
            UiController.init();
            await initSidebar();
            initSettings();
            initI18n();
            initExtensions();
            initMobileController();
            window.headerBadge = new NotificationBadge('header-notification-badge');
        } catch (error) {
            console.error("Shell initialization error:", error);
        }

        releaseInitialTransitionLock();
        const pwaRuntime = {
            registration: null,
            async purgeStaleCaches({ purgeAll = false } = {}) {
                const keys = typeof caches !== 'undefined' ? await caches.keys() : [];
                const activeWorker = navigator.serviceWorker?.controller || this.registration?.active;
                if (activeWorker) {
                    return new Promise((resolve) => {
                        const ch = new MessageChannel();
                        const timer = setTimeout(() => resolve({ ok: false, keys }), 2500);
                        ch.port1.onmessage = (e) => {
                            clearTimeout(timer);
                            resolve(e.data || { ok: true, keys });
                        };
                        activeWorker.postMessage({ type: 'PURGE_STALE_CACHES', purgeAll }, [ch.port2]);
                    });
                }
                return { ok: true, deleted: [], keys };
            },
            async checkForUpdates() {
                if (this.registration && typeof this.registration.update === 'function') {
                    await this.registration.update();
                    if (this.registration.waiting) {
                        this.registration.waiting.postMessage({ type: 'SKIP_WAITING' });
                        return true;
                    }
                }
                return false;
            },
        };
        if (typeof window !== 'undefined') {
            window.XivigPWA = pwaRuntime;
        }
        scheduleIdle(() => {
            if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
                navigator.serviceWorker
                    .register('./sw.js', { scope: './' })
                    .then((reg) => {
                        pwaRuntime.registration = reg;
                        reg.addEventListener('updatefound', () => {
                            const worker = reg.installing;
                            if (!worker) return;
                            worker.addEventListener('statechange', () => {
                                if (worker.state === 'installed' && navigator.serviceWorker.controller) {
                                    worker.postMessage({ type: 'SKIP_WAITING' });
                                    window.dispatchEvent(new CustomEvent('xivig:pwa-update-ready'));
                                }
                            });
                        });
                    })
                    .catch(() => {});
            }
        });
        await conditionalMountPromise;
    },

    bindDeferredShellModules() {
        let searchLoaded = false;
        let pendingAutoOpen = false;
        const loadSearch = (triggerEl, openImmediately = false) => {
            if (openImmediately) pendingAutoOpen = true;
            if (searchLoaded) return;
            searchLoaded = true;
            import('./core/global-search.js')
                .then(({ initGlobalSearch }) => {
                    initGlobalSearch({ openOnInit: pendingAutoOpen });
                    if (triggerEl && triggerEl.id === 'mobileSearchTrigger' && !pendingAutoOpen) {
                        triggerEl.click();
                    }
                })
                .catch((err) => console.error('Global search init error:', err));
        };
        const headerSearch = document.getElementById('headerGlobalSearchInput');
        headerSearch?.addEventListener('focus', () => loadSearch(headerSearch, true), { once: true });
        const mobileSearch = document.getElementById('mobileSearchTrigger');
        mobileSearch?.addEventListener('click', () => loadSearch(mobileSearch, false), { once: true });
        document.addEventListener('keydown', (e) => {
            if (!window.__xivigGlobalSearchReady && ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
                e.preventDefault();
                loadSearch(null, true);
            }
        });

        let headerActionsLoaded = false;
        const loadHeaderActions = () => {
            if (headerActionsLoaded) return;
            headerActionsLoaded = true;
            import('./components/header-actions.js')
                .then(({ initHeaderActions }) => initHeaderActions())
                .catch((err) => console.error('Header actions init error:', err));
        };

        let guardLoaded = false;
        const loadUnsavedGuard = () => {
            if (guardLoaded) return;
            guardLoaded = true;
            import('./core/unsaved-changes.js')
                .then(({ initUnsavedChangesGuard }) => initUnsavedChangesGuard())
                .catch((err) => console.error('Unsaved guard init error:', err));
        };
        document.addEventListener('input', loadUnsavedGuard, { once: true, capture: true });

        scheduleIdle(() => {
            loadSearch(null);
            loadHeaderActions();
            loadUnsavedGuard();
            import('./core/rounded-select.js')
                .then(({ initRoundedSelects }) => initRoundedSelects())
                .catch((err) => console.error('Rounded select init error:', err));
        });
    },

    async mountConditionalModules() {
        const tasks = [];
        const mountWhen = (condition, loader) => {
            if (!condition) return;
            tasks.push(Promise.resolve().then(loader));
        };

        // 1. Alert Triggers
        initNotifications();

        // 2. Notification Drawer & Notification Center
        mountWhen(document.querySelector('.notification-select-all') || document.getElementById('notificationsCenterRoot'), async () => {
            const { initNotificationSelect, initNotificationCenter } = await import('./components/notification-manager.js');
            initNotificationSelect();
            initNotificationCenter();
        });

        // 3. Lightbox & Gallery
        mountWhen(document.querySelector('[data-fancybox], .gallery-filter, .filter-btn, #gallery-grid'), async () => {
            const { initLightbox, initGalleryFilter } = await import('./components/lightbox.js');
            initLightbox();
            initGalleryFilter();
        });

        // 4. Pricing Toggle
        mountWhen(document.getElementById('pricingSwitch') || document.querySelector('.pricing-card'), async () => {
            const { initPricingToggle } = await import('./components/pricing.js');
            initPricingToggle();
        });

        // 5. Kanban Board
        mountWhen(document.getElementById('kanbanBoardHost') || document.querySelector('.kanban-wrapper, .kanban-column, #todo, #inprogress'), async () => {
            const { initKanban } = await import('./apps/Kanban.js');
            initKanban();
        });

        // 6. Task Manager
        mountWhen(document.getElementById('taskManagerRoot') || document.querySelector('.task-manager-module, #taskListContainer'), async () => {
            const { initTaskManager } = await import('./apps/task-manager.js');
            initTaskManager();
        });

        // 7. Calendar
        mountWhen(document.getElementById('calendar'), async () => {
            const { initCalendarApp } = await import('./apps/calendar.js');
            initCalendarApp();
        });

        // 8. Chat Application
        mountWhen(document.getElementById('chatAppRoot'), async () => {
            const { initChatApp } = await import('./apps/chat-app.js');
            initChatApp();
        });

        // 9. Mail Application & File Manager
        mountWhen(document.getElementById('mailboxRoot') || document.getElementById('mailReaderRoot') || document.querySelector('.mail-list, #mail-container, .mail-sidebar, #composeForm'), async () => {
            const { initMailSelection, initComposeMail, initReadMail } = await import('./apps/mail-logic.js');
            initMailSelection();
            if (initComposeMail) initComposeMail();
            if (initReadMail) initReadMail();
        });
        mountWhen(document.getElementById('fileManagerRoot'), async () => {
            const { initFileManager } = await import('./apps/file-manager.js');
            initFileManager();
        });

        // 10. Search Application
        mountWhen(document.getElementById('search-input') || document.querySelector('.search-results'), async () => {
            const { initSearchApp } = await import('./apps/search.js');
            initSearchApp();
        });

        // 11. Icon Suites
        mountWhen(document.getElementById('iconFilterInput') || document.getElementById('faSearchInput') || document.getElementById('iconContainer'), async () => {
            const { initIconApp } = await import('./apps/fontawesome-logic.js');
            initIconApp();
        });
        mountWhen(document.getElementById('filter_input') && document.getElementById('bsIconContainer'), async () => {
            const { initIconFilter } = await import('./apps/bs-icon.js');
            initIconFilter('filter_input', 'bsIconContainer');
        });

        // 12. Video Players
        mountWhen(document.querySelector('video, audio, .plyr'), async () => {
            const { initMediaPlayers } = await import('./components/video-player.js');
            initMediaPlayers();
        });

        // 13. DataTables
        mountWhen(document.querySelector('#example, .dataTable, table.table-hover[id]'), async () => {
            const { initDataTables } = await import('./components/data-table.js');
            initDataTables();
        });

        // 14. Vector Map
        mountWhen(document.getElementById('map') || document.getElementById('map-vector') || document.querySelector('.vector-map, .vector-map-module'), async () => {
            const { initVectorMap } = await import('./components/vector-map.js');
            initVectorMap();
        });

        // 15. Store Settings & Commerce Subsystem
        mountWhen(document.getElementById('storeSettingsForm') || document.getElementById('shippingMatrixTable'), async () => {
            const { initStoreSettings } = await import('./pages/store-settings.js');
            initStoreSettings();
        });
        mountWhen(
            document.getElementById('productsTable') ||
            document.getElementById('addProductForm') ||
            document.getElementById('editProductForm') ||
            document.getElementById('productDetailRoot') ||
            document.getElementById('ordersTable') ||
            document.getElementById('orderEditorForm') ||
            document.getElementById('orderDetailContainer') ||
            document.getElementById('cart-items-container') ||
            document.getElementById('checkoutOrderForm'),
            async () => {
                const {
                    initProductsPage,
                    initProductFormPage,
                    initProductDetailPage,
                    initOrdersPage,
                    initOrderFormPage,
                    initOrderDetailPage,
                    initCartAndCheckoutPage,
                } = await import('./pages/commerce-ui.js');
                initProductsPage();
                initProductFormPage();
                initProductDetailPage();
                initOrdersPage();
                initOrderFormPage();
                initOrderDetailPage();
                initCartAndCheckoutPage();
            }
        );
        mountWhen(document.getElementById('commerceOperationsRoot'), async () => {
            const { initCommerceOperationsPage } = await import('./pages/commerce-operations.js');
            initCommerceOperationsPage();
        });
        mountWhen(document.getElementById('ecommerceDashboardRoot'), async () => {
            const { initEcommerceDashboardPage } = await import('./pages/ecommerce-dashboard.js');
            initEcommerceDashboardPage();
        });

        // 15b. Content Management System (Blog CMS)
        mountWhen(document.getElementById('blogListRoot'), async () => {
            const { initBlogListPage } = await import('./pages/cms-ui.js');
            initBlogListPage();
        });
        mountWhen(document.getElementById('blogStudioRoot'), async () => {
            const { initBlogStudioPage } = await import('./pages/cms-ui.js');
            initBlogStudioPage();
        });

        // 15c. Learning Management System (Courses, Assessments, Certificates & Analytics)
        mountWhen(document.getElementById('courseAdminDashboardRoot'), async () => {
            const { initCourseAdminDashboardPage } = await import('./pages/lms-ui.js');
            initCourseAdminDashboardPage();
        });
        mountWhen(document.getElementById('courseInterfaceRoot'), async () => {
            const { initCourseInterfacePage } = await import('./pages/lms-ui.js');
            initCourseInterfacePage();
        });
        mountWhen(document.getElementById('courseStudioRoot'), async () => {
            const root = document.getElementById('courseStudioRoot');
            try {
                const { initCourseStudioPage } = await import('./pages/lms-ui.js');
                initCourseStudioPage();
            } catch (error) {
                console.error('Course Studio initialization failed:', error);
                if (root) {
                    root.innerHTML = '<div class="card border rounded-4 p-4 p-lg-5"><span class="text-danger fw-semibold small text-uppercase">Course Studio could not load</span><h2 class="h5 fw-bold mt-2">The editor failed to initialize</h2><p class="text-muted mb-0">Reload the page. If the issue continues, check the browser console for the initialization error.</p></div>';
                }
            }
        });

        // 15d. Section F: Projects, Users & Deployments Management
        mountWhen(document.getElementById('projectListRoot') || document.getElementById('projectDetailsRoot') || document.getElementById('projectFormRoot'), async () => {
            const { initProjectListPage, initProjectDetailsPage, initProjectFormPage } = await import('./pages/projects-ui.js');
            initProjectListPage();
            initProjectDetailsPage();
            initProjectFormPage();
        });
        mountWhen(document.getElementById('userListRoot') || document.getElementById('userDetailsRoot') || document.getElementById('userFormRoot'), async () => {
            const { initUserListPage, initUserDetailsPage, initUserFormPage } = await import('./pages/users-ui.js');
            initUserListPage();
            initUserDetailsPage();
            initUserFormPage();
        });
        mountWhen(document.getElementById('deploymentListRoot') || document.getElementById('deploymentDetailsRoot') || document.getElementById('deploymentAddRoot') || document.getElementById('releasesHistoryRoot'), async () => {
            const { initDeploymentListPage, initDeploymentDetailsPage, initDeploymentAddPage, initReleasesHistoryPage } = await import('./pages/deployments-ui.js');
            initDeploymentListPage();
            initDeploymentDetailsPage();
            initDeploymentAddPage();
            initReleasesHistoryPage();
        });

        // 16. Form Wizards
        mountWhen(document.querySelector('[data-wizard], #smartwizard, #wizard-form'), async () => {
            const { initFormWizard } = await import('./forms/form-wizard.js');
            initFormWizard();
        });

        // 17. Form Pickers & Advanced Inputs
        mountWhen(document.querySelector('.color-picker, .flatpickr, .air-datepicker, input[type="date"]'), async () => {
            const { initFormPickers } = await import('./forms/form-pickers.js');
            initFormPickers();
        });
        mountWhen(document.querySelector('.cleave-input, [data-cleave], .advanced-form'), async () => {
            const { initFormAdv } = await import('./forms/form-adv.js');
            initFormAdv();
        });

        // 18. Image Plugins
        mountWhen(document.getElementById('cropper-image') || (document.getElementById('image') && (document.getElementById('croppedResult') || document.querySelector('.img-preview'))), async () => {
            const { initImageCropper } = await import('./forms/form-plugins.js');
            initImageCropper();
        });
        mountWhen(document.querySelector('.dropzone, #myDropzone'), async () => {
            const { initImageDropzone } = await import('./forms/form-plugins.js');
            initImageDropzone();
        });
        mountWhen(document.getElementById('quill-editor') || document.getElementById('summernote-editor') || document.getElementById('editor'), async () => {
            const { initSummernote } = await import('./forms/form-plugins.js');
            initSummernote();
        });

        // 19. Specialized Pages
        mountWhen(document.querySelector('.maintenance-container'), async () => {
            const { initMaintenance } = await import('./pages/maintenance.js');
            initMaintenance();
        });
        mountWhen(document.querySelector('.analytics-dashboard, #growthChart, #userDistChart'), async () => {
            try {
                const { initAnalyticsOverview } = await import('./pages/analytics.js');
                initAnalyticsOverview();
            } catch (e) {
                console.error("Analytics Overview init error:", e);
            }
        });
        mountWhen(document.querySelector('.system-metrics-container, #realtimeChart, #cpuChart'), async () => {
            try {
                const { initSystemMetrics } = await import('./pages/system-metrics.js');
                initSystemMetrics();
            } catch (e) {
                console.error("System Metrics init error:", e);
            }
        });

        // 20. Dashboard v1 (Executive Overview)
        mountWhen(document.getElementById('dashboardV1Grid') || document.getElementById('activities-chart'), async () => {
            try {
                const { initDashboard } = await import('./pages/dashboard.js');
                await initDashboard();
            } catch (e) {
                console.warn("Dashboard v1 init skipped:", e);
            }
        });

        // 21. Dashboard v2 (Advanced Analytics)
        mountWhen(document.getElementById('dashboardV2Grid') || document.getElementById('scatterChart'), async () => {
            try {
                const { initDashboardV2 } = await import('./pages/dashboard-v2.js');
                await initDashboardV2();
            } catch (e) {
                console.warn("Dashboard v2 init skipped:", e);
            }
        });

        // 22. Dedicated Chart Pages (ECharts, Highcharts, ApexCharts, Chart.js)
        mountWhen(document.querySelector('.echart, #echart, [id*="echart"], #barChart, #miniPie, #trafficPie, #deviceArea'), async () => {
            try {
                const { EChartModule } = await import('./charts/echart.js');
                EChartModule.initAll();
            } catch (e) {
                console.error("ECharts init error:", e);
            }
        });
        mountWhen(document.querySelector('#highchart, .highchart, [id*="highchart"], #highchartLine, #highchartArea'), async () => {
            try {
                const { default: HighchartManager } = await import('./charts/highchart-manager.js');
                HighchartManager.initAll();
            } catch (e) {
                console.error("Highcharts init error:", e);
            }
        });
        mountWhen(document.querySelector('#apex-chart, .apex-chart, [id*="apex"], #apexSpline, #apexColumn'), async () => {
            try {
                const { default: ApexchartManager } = await import('./charts/apexchart-manager.js');
                ApexchartManager.initAll();
            } catch (e) {
                console.error("Apexcharts init error:", e);
            }
        });
        mountWhen(document.querySelector('canvas.chartjs, #myChart, [id*="chartjs"], #verticalBar, #horizontalBar, #groupedBar, #stackedBar, #lineChart, #areaChart'), async () => {
            try {
                const { default: ChartManager } = await import('./charts/chart-manager.js');
                ChartManager.initAll();
            } catch (e) {
                console.error("Chart.js init error:", e);
            }
        });

        // 23. Admin Settings
        mountWhen(document.getElementById('sortable-sidebar') || document.querySelector('.admin-settings'), async () => {
            try {
                const { initAdminSettings } = await import('./pages/admin-settings.js');
                initAdminSettings();
            } catch (e) {
                console.error("Admin Settings init error:", e);
            }
        });

        // 24. Help & Support
        mountWhen(document.querySelector('.help-support-module') || document.getElementById('faqAccordion'), async () => {
            try {
                const { initHelpSupport } = await import('./pages/help-support.js');
                initHelpSupport();
            } catch (e) {
                console.error("Help Support init error:", e);
            }
        });

        // 25. Profile Page
        mountWhen(document.querySelector('.profile-module') || document.getElementById('pills-profile-tab'), async () => {
            try {
                const { initProfile } = await import('./pages/profile.js');
                initProfile();
            } catch (e) {
                console.error("Profile init error:", e);
            }
        });

        // 26. Account Onboarding & Account Settings
        mountWhen(document.querySelector('.onboarding-module'), async () => {
            try {
                const { initAccountOnboarding } = await import('./pages/account-onboarding.js');
                initAccountOnboarding();
            } catch (e) {
                console.error("Account Onboarding init error:", e);
            }
        });
        mountWhen(document.querySelector('.account-settings'), async () => {
            try {
                const { initAccountSettings } = await import('./pages/account-settings.js');
                initAccountSettings();
            } catch (e) {
                console.error("Account Settings init error:", e);
            }
        });

        // 26b. Ecommerce Dashboard Product Analytics (ApexCharts interactive telemetry)
        mountWhen(document.getElementById('productSalesTrendChart') || document.getElementById('categoryDonutChart'), async () => {
            try {
                const { initProductAnalyticsPage } = await import('./pages/product-analytics.js');
                initProductAnalyticsPage();
            } catch (e) {
                console.error("Product Analytics init error:", e);
            }
        });

        // 26c. Extended Section Modules (Content, Learning, Projects, Users, Pipeline, Analytics, Tables)
        mountWhen(document.querySelector('#blogDashboardRoot, #blogCategoriesRoot, #blogAuthorsRoot, #blogCommentsRoot, #blogMediaRoot, #blogSettingsRoot'), async () => {
            try {
                const blog = await import('./pages/blog-admin.js');
                blog.initBlogDashboardPage();
                blog.initBlogCategoriesAdminPage();
                blog.initBlogAuthorsAdminPage();
                blog.initBlogCommentsPage();
                blog.initBlogMediaPage();
                blog.initBlogSettingsPage();
            } catch (e) {
                console.error("Blog administration init error:", e);
            }
        });

        mountWhen(document.querySelector('#blogCalendarRoot, #blogSubscribersRoot, #blogCampaignsRoot'), async () => {
            try {
                const workflows = await import('./pages/blog-workflows.js');
                workflows.initBlogCalendarPage();
                workflows.initBlogSubscribersPage();
                workflows.initBlogCampaignsPage();
            } catch (e) {
                console.error('Blog workflow initialization error:', e);
            }
        });

        mountWhen(document.querySelector('#blogTrafficTrendChart, #courseCatalogRoot, #courseInstructorsRoot, #courseStudentsRoot, #projectTimelineRoot, #projectReportsRoot, #projectBudgetChart, #userRolesRoot, #userActivityRoot, #pipelineEnvironmentsRoot, #pipelineWebhooksRoot, #audienceChannelChart, #conversionFunnelChart, #realtimeFeedBody, #editableTableRoot'), async () => {
            try {
                const mods = await import('./pages/section-modules.js');
                mods.initBlogAnalyticsPage();
                mods.initCourseCatalogPage();
                mods.initCourseInstructorsPage();
                mods.initCourseStudentsPage();
                mods.initProjectTimelinePage();
                mods.initProjectReportsPage();
                mods.initUserRolesPage();
                mods.initUserActivityPage();
                mods.initPipelineEnvironmentsPage();
                mods.initPipelineWebhooksPage();
                mods.initAnalyticsExtensions();
                mods.initEditableTablePage();
            } catch (e) {
                console.error("Section modules init error:", e);
            }
        });

        // 26d. Unified Design System Explorer
        mountWhen(document.getElementById('designSystemRoot'), async () => {
            try {
                const { initDesignSystemPage } = await import('./pages/design-system.js');
                initDesignSystemPage();
            } catch (e) {
                console.error("Design System init error:", e);
            }
        });

        // 26e. Interactive Component Playground, Form Builder & Report Builder
        mountWhen(document.getElementById('componentPlaygroundRoot'), async () => {
            const { initComponentPlayground } = await import('./pages/component-playground.js');
            initComponentPlayground();
        });
        mountWhen(document.getElementById('formBuilderRoot'), async () => {
            const { initFormBuilder } = await import('./pages/form-builder.js');
            initFormBuilder();
        });
        mountWhen(document.getElementById('reportBuilderRoot'), async () => {
            const { initReportBuilder } = await import('./pages/report-builder.js');
            initReportBuilder();
        });

        await Promise.allSettled(tasks);
    }
};

const initNotifications = () => {
    const selectors = {
        'sa-basic': () => NotificationService.basic('Elite Notification', 'This is a clean, modular alert.'),
        'sa-success': () => NotificationService.success('Task Finished', 'Data synchronized successfully.'),
        'sa-error': () => NotificationService.error('System Error', 'Unable to reach the secure server.'),
        'sa-warning': () => {
            NotificationService.confirm('Delete Record?', 'This action is permanent.')
                .then(res => res.isConfirmed && NotificationService.success('Deleted', 'File removed.'));
        },
        'custom-html-alert': () => NotificationService.basic('Rich Content', 'You can use <b>HTML</b> and <br> custom layouts.'),
        'ajax-alert': () => {
            const mockApi = () => new Promise(resolve => setTimeout(resolve, 2500));
            NotificationService.loader('Fetching Data', 'Talking to Xivig API...', mockApi);
        }
    };
    Object.entries(selectors).forEach(([id, action]) => {
        const btn = document.getElementById(id);
        if (btn) btn.addEventListener('click', action);
    });
};

window.App = App;

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
        App.init();
    });
} else {
    App.init();
}
