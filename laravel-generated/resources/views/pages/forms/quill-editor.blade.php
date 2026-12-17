@extends('layouts.admin')
@section('title', 'Quill Editor')
@section('meta_description', 'XIVIG — A modular enterprise admin UI platform for developers building real-world web applications.')

@section('content')
<div class="main__container container-fluid"><div class="page-header rounded-4 overflow-hidden position-relative"><div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3"><div class="page-header__left"><nav class="page-header__nav mb-1" aria-label="breadcrumb"><ol class="breadcrumb mb-0" id="pageBreadcrumbList"><li class="breadcrumb-item"><a href="{{ url('/') }}">Home</a></li><li class="breadcrumb-item"><span>Forms</span></li><li class="breadcrumb-item active" aria-current="page">Quill Editor</li></ol></nav><div class="d-flex align-items-center gap-2 flex-wrap"><h1 class="page-header__title mb-0" id="pageHeaderTitle">Quill Editor</h1><button type="button" class="btn btn-sm btn-outline-secondary rounded-circle page-header__fav-btn" id="pageFavoriteBtn" aria-label="Bookmark or pin current page" aria-pressed="false" title="Bookmark page (Alt+P)"><i class="bi bi-star" aria-hidden="true"></i></button></div></div><div class="page-header__right d-flex align-items-center gap-2.5 flex-wrap"><button type="button" class="btn btn-primary shadow-sm rounded-pill px-4 py-2 fw-bold" id="pagePrimaryActionBtn"> Export HTML </button></div></div></div><div class="quill-studio row g-4"><div class="col-12"><div class="card card-box quill-toolbar-shell rounded-4 p-4"><div class="d-flex align-items-center justify-content-between flex-wrap gap-3"><div><div class="d-flex align-items-center gap-2 mb-1"><span class="badge bg-primary-subtle text-primary rounded-pill extra-small fw-bold px-2.5 py-1">QUILL v2.0.3 STUDIO</span><span class="badge bg-success-subtle text-success rounded-pill extra-small fw-bold px-2.5 py-1" id="draftSyncBadge">Local Draft Sync</span></div><h4 class="fw-bold mb-0 text-main">Elite Rich Text &amp; Document Studio</h4><p class="text-muted extra-small mb-0 mt-1">Bi-directional Visual / HTML sync, curated document blueprints, reading-time telemetry, and click-to-edit surfaces.</p></div><div class="d-flex flex-wrap align-items-center gap-2"><select class="form-select form-select-sm" id="quillTemplateSelect" style="width: 185px;" aria-label="Load document blueprint"><option value="">Load Blueprint...</option><option value="architecture">Design System Brief</option><option value="release">v2.4 Release Notes</option><option value="runbook">Incident Runbook</option></select><button type="button" id="btnCopyHtml" class="btn btn-outline-secondary btn-sm rounded-pill px-3.5 fw-semibold"><i class="bi bi-clipboard me-1" aria-hidden="true"></i> Copy HTML </button><button type="button" id="btnClearEditor" class="btn btn-outline-danger btn-sm rounded-pill px-3.5 fw-semibold"><i class="bi bi-trash3 me-1" aria-hidden="true"></i> Clear </button><button type="button" id="btnExportDoc" class="btn btn-primary btn-sm rounded-pill px-4 fw-bold shadow-sm"><i class="bi bi-download me-1" aria-hidden="true"></i> Export HTML </button></div></div></div></div><div class="col-xl-9"><div class="card card-box p-0 quill-surface-card rounded-4 overflow-hidden"><div class="card-header bg-transparent border-bottom py-3 px-4 d-flex align-items-center justify-content-between flex-wrap gap-3"><ul class="nav nav-pills gap-2" id="editorViewTabs" role="tablist"><li class="nav-item"><button class="nav-link active rounded-pill px-3 py-1.5 extra-small fw-bold" id="tabVisual" type="button"><i class="bi bi-eye me-1" aria-hidden="true"></i> Visual Editor </button></li><li class="nav-item"><button class="nav-link rounded-pill px-3 py-1.5 extra-small fw-bold text-muted" id="tabSource" type="button"><i class="bi bi-code-slash me-1" aria-hidden="true"></i> Raw HTML Source </button></li></ul><div class="d-flex align-items-center gap-3 text-muted extra-small"><span>Words: <strong class="text-main" id="wordCountBadge">0</strong></span><span>&bull;</span><span>Chars: <strong class="text-main" id="charCountBadge">0</strong></span><span>&bull;</span><span>Read: <strong class="text-primary" id="readTimeBadge">1 min</strong></span></div></div><div class="card-body p-4"><div id="visualEditorPane" class="border rounded-4 overflow-hidden" style="border-color: var(--card-border) !important;"><div id="quill-editor"><h2>Atelier Design System Architecture</h2><p>Welcome to the <strong>Xivig Quill Studio</strong>. Engineered in pure <strong>Vanilla JS</strong> with adaptive Porcelain Light &amp; Obsidian Dark contrast, bi-directional HTML markup synchronization, and instant local draft recovery.</p><h3>Core Platform Principles</h3><ul><li><strong>Zero Layout Shift:</strong> Seamless toolbar mounting across desktop and tablet viewports.</li><li><strong>Semantic Typography:</strong> Clean heading scale, lists, links, and syntax code blocks.</li><li><strong>Live Synchronization:</strong> Switch smoothly between visual authoring and sanitized HTML source.</li></ul><blockquote>"Simplicity is the prerequisite for reliability." &mdash; Edsger W. Dijkstra</blockquote></div></div><div id="sourceCodePane" class="d-none"> <textarea class="form-control font-monospace quill-source-area p-3 custom-scroll" id="rawHtmlTextarea" rows="15" spellcheck="false" aria-label="Raw HTML source editor"></textarea> </div></div></div></div><div class="col-xl-3"><div class="card card-box rounded-4 p-4 mb-4"><h6 class="fw-bold text-main mb-3"><i class="bi bi-list-check text-primary me-2" aria-hidden="true"></i>Document Outline</h6><ul class="list-unstyled mb-0 d-grid gap-2 small" id="quillOutlineList"><li class="text-muted extra-small">Headings (H1–H3) will appear here...</li></ul></div><div class="card card-box rounded-4 p-4"><h6 class="fw-bold text-main mb-2"><i class="bi bi-keyboard text-primary me-2" aria-hidden="true"></i>Authoring Shortcuts</h6><div class="d-grid gap-2 extra-small text-muted"><div class="d-flex justify-content-between"><span>Bold</span><kbd class="header__kbd">Ctrl+B</kbd></div><div class="d-flex justify-content-between"><span>Italic</span><kbd class="header__kbd">Ctrl+I</kbd></div><div class="d-flex justify-content-between"><span>Link</span><kbd class="header__kbd">Ctrl+K</kbd></div><div class="d-flex justify-content-between"><span>Undo</span><kbd class="header__kbd">Ctrl+Z</kbd></div></div></div></div><div class="col-12"><div class="card card-box rounded-4 p-4"><div class="d-flex align-items-center justify-content-between mb-3 pb-3 border-bottom flex-wrap gap-2"><div><h5 class="fw-bold mb-0 text-main fs-16">Interactive Inline Edit Surface</h5><p class="text-muted extra-small mb-0">Transform static documentation blocks into an active rich-text editor on demand</p></div><div class="btn-group rounded-pill overflow-hidden inline-editor-btn-group" id="inlineActionGroup"><button id="btnInlineEdit" class="btn btn-outline-primary btn-sm px-4 fw-semibold" type="button"><i class="bi bi-pencil-square me-1" aria-hidden="true"></i> Edit Inline </button><button id="btnInlineCancel" class="btn btn-outline-secondary btn-sm px-3.5 d-none fw-semibold" type="button"><i class="bi bi-x-circle me-1" aria-hidden="true"></i> Cancel </button><button id="btnInlineSave" class="btn btn-success btn-sm px-4 d-none fw-bold" type="button"><i class="bi bi-check2-circle me-1" aria-hidden="true"></i> Save </button></div></div><div id="inlineEditableContent" class="quill-inline-well p-4"><h5 class="fw-bold text-main mb-2">Edge-Accelerated Performance</h5><p class="text-muted small mb-0">Transform any standard container into an active rich-text surface on the fly. Saving commits the updated DOM cleanly without lingering toolbar clutter.</p></div></div></div></div><link href="https://cdn.jsdelivr.net/npm/quill@2.0.3/dist/quill.snow.css" rel="stylesheet"> <script src="https://cdn.jsdelivr.net/npm/quill@2.0.3/dist/quill.js"></script> <script>
            (function() {
                const DRAFT_KEY = 'xivig_quill_studio_draft_v1';
                const TEMPLATES = {
                    architecture: '<h2>Design System Architecture Brief</h2><p>Built on semantic CSS custom properties supporting <strong>Porcelain Light</strong> and <strong>Obsidian Dark</strong> themes with WCAG AA contrast ratios.</p><h3>Key Tokens</h3><ul><li><code>--xv-brand</code>: Primary accent hue</li><li><code>--card-bg</code>: Elevated surface container</li></ul>',
                    release: '<h2>Release Notes — v2.4.0</h2><p>Summary of platform upgrades deployed to static CDN &amp; admin shell.</p><h3>Highlights</h3><ul><li>Added server-side paginated Commerce Operations hub.</li><li>Upgraded Global Command Palette with keyboard shortcuts.</li></ul>',
                    runbook: '<h2>Production Incident Runbook</h2><p><strong>Severity:</strong> P1 &bull; <strong>Owner:</strong> Platform SRE</p><h3>Immediate Triage Steps</h3><ol><li>Verify edge health metrics and latency percentile spikes.</li><li>Rollback unstable bundle revision via Build History.</li></ol>'
                };
            
                function initQuillPage() {
                    const editorEl = document.getElementById('quill-editor');
                    const visualPane = document.getElementById('visualEditorPane');
                    const sourcePane = document.getElementById('sourceCodePane');
                    const rawTextarea = document.getElementById('rawHtmlTextarea');
                    const tabVisual = document.getElementById('tabVisual');
                    const tabSource = document.getElementById('tabSource');
                    const wordCountBadge = document.getElementById('wordCountBadge');
                    const charCountBadge = document.getElementById('charCountBadge');
                    const readTimeBadge = document.getElementById('readTimeBadge');
                    const outlineList = document.getElementById('quillOutlineList');
                    const draftBadge = document.getElementById('draftSyncBadge');
                    if (!editorEl) return;
            
                    let quillInstance = null;
            
                    function updateTelemetry() {
                        if (!quillInstance) return;
                        const text = quillInstance.getText().trim();
                        const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
                        if (wordCountBadge) wordCountBadge.textContent = String(words);
                        if (charCountBadge) charCountBadge.textContent = String(text.length);
                        if (readTimeBadge) readTimeBadge.textContent = `${Math.max(1, Math.ceil(words / 200))} min`;
            
                        if (outlineList) {
                            const headings = Array.from(quillInstance.root.querySelectorAll('h1, h2, h3'));
                            outlineList.innerHTML = '';
                            if (headings.length === 0) {
                                const li = document.createElement('li');
                                li.className = 'text-muted extra-small';
                                li.textContent = 'Add H1–H3 headings to generate outline.';
                                outlineList.appendChild(li);
                            } else {
                                headings.forEach((h) => {
                                    const li = document.createElement('li');
                                    li.className = h.tagName === 'H3' ? 'ps-3 text-muted extra-small' : 'fw-semibold text-main extra-small';
                                    li.textContent = h.textContent.trim();
                                    outlineList.appendChild(li);
                                });
                            }
                        }
                        try {
                            localStorage.setItem(DRAFT_KEY, quillInstance.root.innerHTML);
                            if (draftBadge) draftBadge.textContent = `Saved ${new Date().toLocaleTimeString()}`;
                        } catch {}
                    }
            
                    function ensureQuill(cb, retries = 50) {
                        if (window.Quill) cb();
                        else if (retries > 0) setTimeout(() => ensureQuill(cb, retries - 1), 100);
                    }
            
                    ensureQuill(() => {
                        if (editorEl.__quill) {
                            quillInstance = editorEl.__quill;
                        } else {
                            const savedDraft = localStorage.getItem(DRAFT_KEY);
                            if (savedDraft && savedDraft.trim()) {
                                editorEl.innerHTML = savedDraft;
                            }
                            quillInstance = new Quill(editorEl, {
                                theme: 'snow',
                                placeholder: 'Start authoring rich content...',
                                modules: {
                                    toolbar: [
                                        [{ header: [1, 2, 3, false] }],
                                        ['bold', 'italic', 'underline', 'strike'],
                                        [{ color: [] }, { background: [] }],
                                        [{ list: 'ordered' }, { list: 'bullet' }],
                                        ['blockquote', 'code-block'],
                                        ['link', 'clean']
                                    ]
                                }
                            });
                            editorEl.__quill = quillInstance;
                            editorEl.setAttribute('data-quill-initialized', 'true');
                        }
                        quillInstance.on('text-change', updateTelemetry);
                        updateTelemetry();
                    });
            
                    document.getElementById('quillTemplateSelect')?.addEventListener('change', (e) => {
                        const tpl = TEMPLATES[e.target.value];
                        if (!tpl || !quillInstance) return;
                        quillInstance.root.innerHTML = tpl;
                        if (rawTextarea) rawTextarea.value = tpl;
                        updateTelemetry();
                        e.target.value = '';
                    });
            
                    tabVisual?.addEventListener('click', () => {
                        if (rawTextarea && quillInstance) {
                            quillInstance.root.innerHTML = rawTextarea.value;
                            updateTelemetry();
                        }
                        visualPane?.classList.remove('d-none');
                        sourcePane?.classList.add('d-none');
                        tabVisual.classList.add('active');
                        tabVisual.classList.remove('text-muted');
                        tabSource?.classList.remove('active');
                        tabSource?.classList.add('text-muted');
                    });
            
                    tabSource?.addEventListener('click', () => {
                        if (rawTextarea && quillInstance) rawTextarea.value = quillInstance.root.innerHTML;
                        visualPane?.classList.add('d-none');
                        sourcePane?.classList.remove('d-none');
                        tabSource.classList.add('active');
                        tabSource.classList.remove('text-muted');
                        tabVisual?.classList.remove('active');
                        tabVisual?.classList.add('text-muted');
                    });
            
                    document.getElementById('btnCopyHtml')?.addEventListener('click', () => {
                        const html = quillInstance ? quillInstance.root.innerHTML : (rawTextarea?.value || '');
                        navigator.clipboard?.writeText(html).then(() => {
                            window.NotificationService?.success?.('Copied HTML', 'Formatted markup copied to clipboard.');
                        });
                    });
            
                    document.getElementById('btnClearEditor')?.addEventListener('click', async () => {
                        const confirmClear = window.NotificationService?.confirm
                            ? (await window.NotificationService.confirm('Clear Editor?', 'Erase the active document draft?')).isConfirmed
                            : window.confirm('Clear editor content?');
                        if (confirmClear && quillInstance) {
                            quillInstance.setText('');
                            if (rawTextarea) rawTextarea.value = '';
                            localStorage.removeItem(DRAFT_KEY);
                            updateTelemetry();
                        }
                    });
            
                    const exportDoc = () => {
                        const html = quillInstance ? quillInstance.root.innerHTML : '';
                        const blob = new Blob([html], { type: 'text/html' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = 'xivig-document.html';
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                        URL.revokeObjectURL(url);
                    };
                    document.getElementById('btnExportDoc')?.addEventListener('click', exportDoc);
                    document.getElementById('pagePrimaryActionBtn')?.addEventListener('click', exportDoc);
            
                    // Inline Edit Surface
                    const btnInlineEdit = document.getElementById('btnInlineEdit');
                    const btnInlineSave = document.getElementById('btnInlineSave');
                    const btnInlineCancel = document.getElementById('btnInlineCancel');
                    const inlineBox = document.getElementById('inlineEditableContent');
                    let inlineQuill = null;
                    let originalInlineHtml = '';
            
                    function teardownInline() {
                        if (inlineQuill) {
                            const prev = inlineBox.previousElementSibling;
                            if (prev?.classList.contains('ql-toolbar')) prev.remove();
                            inlineBox.querySelectorAll('.ql-clipboard, .ql-tooltip').forEach((el) => el.remove());
                            inlineBox.classList.remove('ql-container', 'ql-snow');
                            inlineQuill = null;
                        }
                        btnInlineSave?.classList.add('d-none');
                        btnInlineCancel?.classList.add('d-none');
                        btnInlineEdit?.classList.remove('d-none');
                    }
            
                    btnInlineEdit?.addEventListener('click', () => {
                        ensureQuill(() => {
                            if (!inlineQuill && inlineBox) {
                                originalInlineHtml = inlineBox.innerHTML;
                                inlineQuill = new Quill(inlineBox, {
                                    theme: 'snow',
                                    modules: { toolbar: [['bold', 'italic', 'underline'], [{ list: 'ordered' }, { list: 'bullet' }], ['clean']] }
                                });
                                btnInlineEdit.classList.add('d-none');
                                btnInlineSave?.classList.remove('d-none');
                                btnInlineCancel?.classList.remove('d-none');
                            }
                        });
                    });
            
                    btnInlineSave?.addEventListener('click', () => {
                        if (!inlineQuill) return;
                        const html = inlineQuill.root.innerHTML;
                        teardownInline();
                        inlineBox.innerHTML = html;
                        window.NotificationService?.success?.('Inline Saved', 'Updated inline block content cleanly.');
                    });
            
                    btnInlineCancel?.addEventListener('click', () => {
                        if (!inlineQuill) return;
                        teardownInline();
                        inlineBox.innerHTML = originalInlineHtml;
                    });
                }
            
                if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initQuillPage);
                else initQuillPage();
            })();
            </script> </div>
@endsection
