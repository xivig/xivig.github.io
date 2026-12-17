<?php

use App\Http\Controllers\XivigPageController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| XIVIG Generated Web Routes (Built automatically from docs/)
|--------------------------------------------------------------------------
| Registers clean Laravel URLs, named routes (`xivig.*`), legacy `.html`
| module link compatibility, and 301/404 fallbacks.
*/

// --- HOME ---
Route::get('/', [XivigPageController::class, 'show'])->defaults('view', 'pages.index')->name('xivig.index');

// --- ADDITIONAL-PAGES ---
Route::get('/account-onboarding', [XivigPageController::class, 'show'])->defaults('view', 'pages.additional-pages.account-onboarding')->name('xivig.account.onboarding');
Route::get('/account-settings', [XivigPageController::class, 'show'])->defaults('view', 'pages.additional-pages.account-settings')->name('xivig.account.settings');
Route::get('/help-support', [XivigPageController::class, 'show'])->defaults('view', 'pages.additional-pages.help-support')->name('xivig.help.support');
Route::get('/profile', [XivigPageController::class, 'show'])->defaults('view', 'pages.additional-pages.profile')->name('xivig.profile');

// --- ANALYTICS ---
Route::get('/audience-analytics', [XivigPageController::class, 'show'])->defaults('view', 'pages.analytics.audience-analytics')->name('xivig.audience.analytics');
Route::get('/conversion-funnel', [XivigPageController::class, 'show'])->defaults('view', 'pages.analytics.conversion-funnel')->name('xivig.conversion.funnel');
Route::get('/overview', [XivigPageController::class, 'show'])->defaults('view', 'pages.analytics.overview')->name('xivig.overview');
Route::get('/realtime-monitor', [XivigPageController::class, 'show'])->defaults('view', 'pages.analytics.realtime-monitor')->name('xivig.realtime.monitor');
Route::get('/report-builder', [XivigPageController::class, 'show'])->defaults('view', 'pages.analytics.report-builder')->name('xivig.report.builder');
Route::get('/system-metrics', [XivigPageController::class, 'show'])->defaults('view', 'pages.analytics.system-metrics')->name('xivig.system.metrics');

// --- APPS ---
Route::get('/calendar', [XivigPageController::class, 'show'])->defaults('view', 'pages.apps.calendar')->name('xivig.calendar');
Route::get('/chat', [XivigPageController::class, 'show'])->defaults('view', 'pages.apps.chat')->name('xivig.chat');
Route::get('/compose', [XivigPageController::class, 'show'])->defaults('view', 'pages.apps.compose')->name('xivig.compose');
Route::get('/file-manager', [XivigPageController::class, 'show'])->defaults('view', 'pages.apps.file-manager')->name('xivig.file.manager');
Route::get('/inbox', [XivigPageController::class, 'show'])->defaults('view', 'pages.apps.inbox')->name('xivig.inbox');
Route::get('/kanban', [XivigPageController::class, 'show'])->defaults('view', 'pages.apps.kanban')->name('xivig.kanban');
Route::get('/read', [XivigPageController::class, 'show'])->defaults('view', 'pages.apps.read')->name('xivig.read');
Route::get('/task-manager', [XivigPageController::class, 'show'])->defaults('view', 'pages.apps.task-manager')->name('xivig.task.manager');
Route::get('/video-player', [XivigPageController::class, 'show'])->defaults('view', 'pages.apps.video-player')->name('xivig.video.player');

// --- AUTH ---
Route::get('/forgot-password', [XivigPageController::class, 'show'])->defaults('view', 'pages.auth.forgot-password')->name('xivig.forgot.password');
Route::get('/lockscreen', [XivigPageController::class, 'show'])->defaults('view', 'pages.auth.lockscreen')->name('xivig.lockscreen');
Route::get('/login', [XivigPageController::class, 'show'])->defaults('view', 'pages.auth.login')->name('xivig.login');
Route::get('/multi-step-account-onboarding', [XivigPageController::class, 'show'])->defaults('view', 'pages.auth.multi-step-account-onboarding')->name('xivig.multi.step.account.onboarding');
Route::get('/register', [XivigPageController::class, 'show'])->defaults('view', 'pages.auth.register')->name('xivig.register');
Route::get('/reset-password', [XivigPageController::class, 'show'])->defaults('view', 'pages.auth.reset-password')->name('xivig.reset.password');
Route::get('/two-factor-authentication', [XivigPageController::class, 'show'])->defaults('view', 'pages.auth.two-factor-authentication')->name('xivig.two.factor.authentication');

// --- BRAND-SHOWCASE ---
Route::get('/xivig', [XivigPageController::class, 'show'])->defaults('view', 'pages.brand-showcase.xivig')->name('xivig.xivig');

// --- CHARTS ---
Route::get('/apexcharts', [XivigPageController::class, 'show'])->defaults('view', 'pages.charts.apexcharts')->name('xivig.apexcharts');
Route::get('/chartjs', [XivigPageController::class, 'show'])->defaults('view', 'pages.charts.chartjs')->name('xivig.chartjs');
Route::get('/e-chart', [XivigPageController::class, 'show'])->defaults('view', 'pages.charts.e-chart')->name('xivig.e.chart');
Route::get('/highchart', [XivigPageController::class, 'show'])->defaults('view', 'pages.charts.highchart')->name('xivig.highchart');
Route::get('/jtvector-map', [XivigPageController::class, 'show'])->defaults('view', 'pages.charts.jtvector-map')->name('xivig.jtvector.map');

// --- CONTENT ---
Route::get('/blog-analytics', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.blog-analytics')->name('xivig.blog.analytics');
Route::get('/blog-authors', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.blog-authors')->name('xivig.blog.authors');
Route::get('/blog-calendar', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.blog-calendar')->name('xivig.blog.calendar');
Route::get('/blog-campaigns', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.blog-campaigns')->name('xivig.blog.campaigns');
Route::get('/blog-categories', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.blog-categories')->name('xivig.blog.categories');
Route::get('/blog-comments', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.blog-comments')->name('xivig.blog.comments');
Route::get('/blog-dashboard', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.blog-dashboard')->name('xivig.blog.dashboard');
Route::get('/blog-detail', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.blog-detail')->name('xivig.blog.detail');
Route::get('/blog-list', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.blog-list')->name('xivig.blog.list');
Route::get('/blog-media', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.blog-media')->name('xivig.blog.media');
Route::get('/blog-settings', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.blog-settings')->name('xivig.blog.settings');
Route::get('/blog-studio', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.blog-studio')->name('xivig.blog.studio');
Route::get('/blog-subscribers', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.blog-subscribers')->name('xivig.blog.subscribers');
Route::get('/course-catalog', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.course-catalog')->name('xivig.course.catalog');
Route::get('/course-dashboard', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.course-dashboard')->name('xivig.course.dashboard');
Route::get('/course-instructors', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.course-instructors')->name('xivig.course.instructors');
Route::get('/course-interface', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.course-interface')->name('xivig.course.interface');
Route::get('/course-learner-dashboard', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.course-learner-dashboard')->name('xivig.course.learner.dashboard');
Route::get('/course-students', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.course-students')->name('xivig.course.students');
Route::get('/course-studio', [XivigPageController::class, 'show'])->defaults('view', 'pages.content.course-studio')->name('xivig.course.studio');

// --- DASHBOARDS ---
Route::get('/dashboard-v2', [XivigPageController::class, 'show'])->defaults('view', 'pages.dashboards.dashboard-v2')->name('xivig.dashboard.v2');

// --- DEPLOYMENTS ---
Route::get('/build-history', [XivigPageController::class, 'show'])->defaults('view', 'pages.deployments.build-history')->name('xivig.build.history');
Route::get('/deployment-add', [XivigPageController::class, 'show'])->defaults('view', 'pages.deployments.deployment-add')->name('xivig.deployment.add');
Route::get('/deployment-details', [XivigPageController::class, 'show'])->defaults('view', 'pages.deployments.deployment-details')->name('xivig.deployment.details');
Route::get('/deployment-list', [XivigPageController::class, 'show'])->defaults('view', 'pages.deployments.deployment-list')->name('xivig.deployment.list');
Route::get('/releases', [XivigPageController::class, 'show'])->defaults('view', 'pages.deployments.releases')->name('xivig.releases');

// --- DOCUMENTATION ---
Route::get('/documentation', [XivigPageController::class, 'show'])->defaults('view', 'pages.documentation.documentation')->name('xivig.documentation');

// --- ECOMMERCE ---
Route::get('/create-order', [XivigPageController::class, 'show'])->defaults('view', 'pages.ecommerce.create-order')->name('xivig.create.order');
Route::get('/ecommerce-add-product', [XivigPageController::class, 'show'])->defaults('view', 'pages.ecommerce.ecommerce-add-product')->name('xivig.ecommerce.add.product');
Route::get('/ecommerce-cart', [XivigPageController::class, 'show'])->defaults('view', 'pages.ecommerce.ecommerce-cart')->name('xivig.ecommerce.cart');
Route::get('/ecommerce-dashboard', [XivigPageController::class, 'show'])->defaults('view', 'pages.ecommerce.ecommerce-dashboard')->name('xivig.ecommerce.dashboard');
Route::get('/ecommerce-edit-product', [XivigPageController::class, 'show'])->defaults('view', 'pages.ecommerce.ecommerce-edit-product')->name('xivig.ecommerce.edit.product');
Route::get('/ecommerce-operations', [XivigPageController::class, 'show'])->defaults('view', 'pages.ecommerce.ecommerce-operations')->name('xivig.ecommerce.operations');
Route::get('/ecommerce-order-details', [XivigPageController::class, 'show'])->defaults('view', 'pages.ecommerce.ecommerce-order-details')->name('xivig.ecommerce.order.details');
Route::get('/ecommerce-orders', [XivigPageController::class, 'show'])->defaults('view', 'pages.ecommerce.ecommerce-orders')->name('xivig.ecommerce.orders');
Route::get('/ecommerce-product-detail', [XivigPageController::class, 'show'])->defaults('view', 'pages.ecommerce.ecommerce-product-detail')->name('xivig.ecommerce.product.detail');
Route::get('/ecommerce-product-show', [XivigPageController::class, 'show'])->defaults('view', 'pages.ecommerce.ecommerce-product-show')->name('xivig.ecommerce.product.show');
Route::get('/ecommerce-products', [XivigPageController::class, 'show'])->defaults('view', 'pages.ecommerce.ecommerce-products')->name('xivig.ecommerce.products');
Route::get('/edit-order', [XivigPageController::class, 'show'])->defaults('view', 'pages.ecommerce.edit-order')->name('xivig.edit.order');
Route::get('/store-settings', [XivigPageController::class, 'show'])->defaults('view', 'pages.ecommerce.store-settings')->name('xivig.store.settings');

// --- ERRORS ---
Route::get('/400', [XivigPageController::class, 'show'])->defaults('view', 'pages.errors.400')->name('xivig.400');
Route::get('/403', [XivigPageController::class, 'show'])->defaults('view', 'pages.errors.403')->name('xivig.403');
Route::get('/404', [XivigPageController::class, 'show'])->defaults('view', 'pages.errors.404')->name('xivig.404');
Route::get('/500', [XivigPageController::class, 'show'])->defaults('view', 'pages.errors.500')->name('xivig.500');
Route::get('/503', [XivigPageController::class, 'show'])->defaults('view', 'pages.errors.503')->name('xivig.503');
Route::get('/maintenance', [XivigPageController::class, 'show'])->defaults('view', 'pages.errors.maintenance')->name('xivig.maintenance');

// --- EXTRAS ---
Route::get('/blank', [XivigPageController::class, 'show'])->defaults('view', 'pages.extras.blank')->name('xivig.blank');
Route::get('/faq', [XivigPageController::class, 'show'])->defaults('view', 'pages.extras.faq')->name('xivig.faq');
Route::get('/gallery', [XivigPageController::class, 'show'])->defaults('view', 'pages.extras.gallery')->name('xivig.gallery');
Route::get('/invoice', [XivigPageController::class, 'show'])->defaults('view', 'pages.extras.invoice')->name('xivig.invoice');
Route::get('/pricing-table', [XivigPageController::class, 'show'])->defaults('view', 'pages.extras.pricing-table')->name('xivig.pricing.table');
Route::get('/search', [XivigPageController::class, 'show'])->defaults('view', 'pages.extras.search')->name('xivig.search');
Route::get('/sitemap', [XivigPageController::class, 'show'])->defaults('view', 'pages.extras.sitemap')->name('xivig.sitemap');

// --- FORMS ---
Route::get('/advanced-components', [XivigPageController::class, 'show'])->defaults('view', 'pages.forms.advanced-components')->name('xivig.advanced.components');
Route::get('/form-basic', [XivigPageController::class, 'show'])->defaults('view', 'pages.forms.form-basic')->name('xivig.form.basic');
Route::get('/form-builder', [XivigPageController::class, 'show'])->defaults('view', 'pages.forms.form-builder')->name('xivig.form.builder');
Route::get('/form-extras', [XivigPageController::class, 'show'])->defaults('view', 'pages.forms.form-extras')->name('xivig.form.extras');
Route::get('/form-grid', [XivigPageController::class, 'show'])->defaults('view', 'pages.forms.form-grid')->name('xivig.form.grid');
Route::get('/form-pickers', [XivigPageController::class, 'show'])->defaults('view', 'pages.forms.form-pickers')->name('xivig.form.pickers');
Route::get('/form-wizard', [XivigPageController::class, 'show'])->defaults('view', 'pages.forms.form-wizard')->name('xivig.form.wizard');
Route::get('/image-cropper', [XivigPageController::class, 'show'])->defaults('view', 'pages.forms.image-cropper')->name('xivig.image.cropper');
Route::get('/image-dropzone', [XivigPageController::class, 'show'])->defaults('view', 'pages.forms.image-dropzone')->name('xivig.image.dropzone');
Route::get('/quill-editor', [XivigPageController::class, 'show'])->defaults('view', 'pages.forms.quill-editor')->name('xivig.quill.editor');

// --- PAGES ---
Route::get('/academy', [XivigPageController::class, 'show'])->defaults('view', 'pages.pages.academy')->name('xivig.academy');
Route::get('/academy-course', [XivigPageController::class, 'show'])->defaults('view', 'pages.pages.academy-course')->name('xivig.academy.course');
Route::get('/blog', [XivigPageController::class, 'show'])->defaults('view', 'pages.pages.blog')->name('xivig.blog');
Route::get('/checkout', [XivigPageController::class, 'show'])->defaults('view', 'pages.pages.checkout')->name('xivig.checkout');
Route::get('/contact-directory', [XivigPageController::class, 'show'])->defaults('view', 'pages.pages.contact-directory')->name('xivig.contact.directory');
Route::get('/notification', [XivigPageController::class, 'show'])->defaults('view', 'pages.pages.notification')->name('xivig.notification');
Route::get('/order-details', [XivigPageController::class, 'show'])->defaults('view', 'pages.pages.order-details')->name('xivig.order.details');
Route::get('/payment-success', [XivigPageController::class, 'show'])->defaults('view', 'pages.pages.payment-success')->name('xivig.payment.success');

// --- PIPELINE ---
Route::get('/environments', [XivigPageController::class, 'show'])->defaults('view', 'pages.pipeline.environments')->name('xivig.environments');
Route::get('/pipeline-webhooks', [XivigPageController::class, 'show'])->defaults('view', 'pages.pipeline.pipeline-webhooks')->name('xivig.pipeline.webhooks');

// --- PROJECTS ---
Route::get('/project-add', [XivigPageController::class, 'show'])->defaults('view', 'pages.projects.project-add')->name('xivig.project.add');
Route::get('/project-details', [XivigPageController::class, 'show'])->defaults('view', 'pages.projects.project-details')->name('xivig.project.details');
Route::get('/project-edit', [XivigPageController::class, 'show'])->defaults('view', 'pages.projects.project-edit')->name('xivig.project.edit');
Route::get('/project-list', [XivigPageController::class, 'show'])->defaults('view', 'pages.projects.project-list')->name('xivig.project.list');
Route::get('/project-reports', [XivigPageController::class, 'show'])->defaults('view', 'pages.projects.project-reports')->name('xivig.project.reports');
Route::get('/project-timeline', [XivigPageController::class, 'show'])->defaults('view', 'pages.projects.project-timeline')->name('xivig.project.timeline');

// --- SETTINGS ---
Route::get('/admin-settings', [XivigPageController::class, 'show'])->defaults('view', 'pages.settings.admin-settings')->name('xivig.admin.settings');

// --- TABLE ---
Route::get('/editable-table', [XivigPageController::class, 'show'])->defaults('view', 'pages.table.editable-table')->name('xivig.editable.table');
Route::get('/responsive-table', [XivigPageController::class, 'show'])->defaults('view', 'pages.table.responsive-table')->name('xivig.responsive.table');

// --- TABLES ---
Route::get('/basic-table', [XivigPageController::class, 'show'])->defaults('view', 'pages.tables.basic-table')->name('xivig.basic.table');
Route::get('/datatable', [XivigPageController::class, 'show'])->defaults('view', 'pages.tables.datatable')->name('xivig.datatable');

// --- UI-ELEMENTS ---
Route::get('/bootstrap-icon', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.bootstrap-icon')->name('xivig.bootstrap.icon');
Route::get('/component-playground', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.component-playground')->name('xivig.component.playground');
Route::get('/design-system', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.design-system')->name('xivig.design.system');
Route::get('/font-awesome', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.font-awesome')->name('xivig.font.awesome');
Route::get('/ui-badges-alerts', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-badges-alerts')->name('xivig.ui.badges.alerts');
Route::get('/ui-buttons', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-buttons')->name('xivig.ui.buttons');
Route::get('/ui-cards', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-cards')->name('xivig.ui.cards');
Route::get('/ui-cards-hover', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-cards-hover')->name('xivig.ui.cards.hover');
Route::get('/ui-carousel', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-carousel')->name('xivig.ui.carousel');
Route::get('/ui-list-group', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-list-group')->name('xivig.ui.list.group');
Route::get('/ui-modals', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-modals')->name('xivig.ui.modals');
Route::get('/ui-notification', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-notification')->name('xivig.ui.notification');
Route::get('/ui-offcanvas', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-offcanvas')->name('xivig.ui.offcanvas');
Route::get('/ui-progressbar', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-progressbar')->name('xivig.ui.progressbar');
Route::get('/ui-range-slider', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-range-slider')->name('xivig.ui.range.slider');
Route::get('/ui-sweet-alert', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-sweet-alert')->name('xivig.ui.sweet.alert');
Route::get('/ui-tabs', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-tabs')->name('xivig.ui.tabs');
Route::get('/ui-timeline', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-timeline')->name('xivig.ui.timeline');
Route::get('/ui-toggle', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-toggle')->name('xivig.ui.toggle');
Route::get('/ui-tooltip-popover', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-tooltip-popover')->name('xivig.ui.tooltip.popover');
Route::get('/ui-typography', [XivigPageController::class, 'show'])->defaults('view', 'pages.ui-elements.ui-typography')->name('xivig.ui.typography');

// --- USERS ---
Route::get('/user-activity', [XivigPageController::class, 'show'])->defaults('view', 'pages.users.user-activity')->name('xivig.user.activity');
Route::get('/user-add', [XivigPageController::class, 'show'])->defaults('view', 'pages.users.user-add')->name('xivig.user.add');
Route::get('/user-details', [XivigPageController::class, 'show'])->defaults('view', 'pages.users.user-details')->name('xivig.user.details');
Route::get('/user-edit', [XivigPageController::class, 'show'])->defaults('view', 'pages.users.user-edit')->name('xivig.user.edit');
Route::get('/user-list', [XivigPageController::class, 'show'])->defaults('view', 'pages.users.user-list')->name('xivig.user.list');
Route::get('/user-roles', [XivigPageController::class, 'show'])->defaults('view', 'pages.users.user-roles')->name('xivig.user.roles');

// --- LEGACY REDIRECT & SPA HTML BRIDGE ---
Route::redirect('/summernote-editor', '/quill-editor', 301);
Route::redirect('/summernote-editor.html', '/quill-editor', 301);
Route::get('/{page}.html', [XivigPageController::class, 'resolveHtml'])->where('page', '[A-Za-z0-9_-]+')->name('xivig.html.bridge');

// --- 404 FALLBACK ---
Route::fallback(fn () => response()->view('pages.errors.404', [], 404));
