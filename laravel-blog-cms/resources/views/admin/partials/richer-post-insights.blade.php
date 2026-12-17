@php
    use Modules\Blog\Models\PostEngagement;

    $insights = $postInsights ?? collect();
@endphp

<section class="card card-box border-0 shadow-sm overflow-hidden dashboard-widget-card h-100" aria-label="Richer Post Insights">
    <div class="card-header bg-transparent border-0 px-4 pt-4 pb-3 d-flex flex-wrap justify-content-between align-items-start gap-2">
        <div class="d-flex align-items-center gap-2">
            <span class="widget-drag-handle" title="Drag to reorder card" aria-hidden="true"><i class="bi bi-grip-vertical"></i></span>
            <div>
                <h5 class="fw-black text-main mb-0">Richer Post Insights</h5>
                <p class="text-muted extra-small mb-0">Track engagement metrics beyond just views.</p>
            </div>
        </div>
        <div class="d-flex align-items-center gap-1.5">
            <a href="{{ route('admin.analytics.index') }}" class="btn btn-sm btn-outline-primary rounded-pill px-3 extra-small fw-semibold">
                Full Analytics
            </a>
            <button type="button" class="btn btn-sm btn-light border rounded-circle widget-move-up" aria-label="Move Richer Post Insights up" style="width: 28px; height: 28px; padding: 0;">
                <i class="bi bi-arrow-up extra-small" aria-hidden="true"></i>
            </button>
            <button type="button" class="btn btn-sm btn-light border rounded-circle widget-move-down" aria-label="Move Richer Post Insights down" style="width: 28px; height: 28px; padding: 0;">
                <i class="bi bi-arrow-down extra-small" aria-hidden="true"></i>
            </button>
        </div>
    </div>

    <div class="widget-state-layer d-none"></div>
    <div class="widget-body-content">
        <div class="table-responsive">
            <table class="table table-hover align-middle mb-0" aria-label="Richer Post Insights Table">
                <thead class="border-top border-bottom border-secondary border-opacity-10">
                    <tr class="text-muted text-uppercase" style="font-size: 0.68rem; letter-spacing: 0.06em;">
                        <th scope="col" class="ps-4 py-3 fw-bold">Post Title</th>
                        <th scope="col" class="py-3 fw-bold text-center text-nowrap">Unique Visitors</th>
                        <th scope="col" class="py-3 fw-bold text-center text-nowrap">Avg. Read Time</th>
                        <th scope="col" class="py-3 fw-bold text-nowrap" style="min-width: 190px;">Avg. Scroll Depth</th>
                        <th scope="col" class="pe-4 py-3 fw-bold text-center">Actions</th>
                    </tr>
                </thead>
                <tbody class="small">
                    @forelse($insights as $insightPost)
                        @php
                            $uniqueVisitors = (int) ($insightPost->unique_visitors_count ?? 0);
                            $avgReadFormatted = PostEngagement::formatDuration($insightPost->avg_read_seconds ?? 0);
                            $scrollPct = min(100, max(0, (int) round((float) ($insightPost->avg_scroll_depth ?? 0))));
                            $categoryLabel = $insightPost->categories->first()?->name ?? 'General';
                        @endphp
                        <tr>
                            <td class="ps-4 py-3">
                                <div class="fw-bold text-main" style="font-size: 0.875rem;">{{ $insightPost->title }}</div>
                                <div class="text-muted extra-small">{{ $categoryLabel }}</div>
                            </td>
                            <td class="py-3 text-center">
                                <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1 extra-small fw-bold">
                                    {{ number_format($uniqueVisitors) }}
                                </span>
                            </td>
                            <td class="py-3 text-center text-nowrap">
                                <span class="text-muted fw-semibold d-inline-flex align-items-center gap-1.5">
                                    <i class="bi bi-clock" aria-hidden="true"></i>
                                    <span>{{ $avgReadFormatted }}</span>
                                </span>
                            </td>
                            <td class="py-3">
                                <div class="d-flex align-items-center gap-2.5">
                                    <div class="progress flex-grow-1 rounded-pill" style="height: 6px; max-width: 145px; background-color: rgba(148, 163, 184, 0.22);" role="progressbar" aria-label="Average scroll depth for {{ $insightPost->title }}" aria-valuenow="{{ $scrollPct }}" aria-valuemin="0" aria-valuemax="100">
                                        <div class="progress-bar rounded-pill" style="width: {{ $scrollPct }}%; background-color: #16a34a;"></div>
                                    </div>
                                    <span class="fw-bold text-main extra-small text-nowrap">{{ $scrollPct }}%</span>
                                </div>
                            </td>
                            <td class="pe-4 py-3 text-center">
                                <a
                                    href="{{ route('admin.posts.show', $insightPost->id) }}"
                                    class="d-inline-flex align-items-center justify-content-center rounded-circle text-decoration-none"
                                    style="width: 34px; height: 34px; background: rgba(64, 89, 232, 0.08); color: var(--xv-brand, #4059E8);"
                                    title="View post insights for {{ $insightPost->title }}"
                                    aria-label="View insights for {{ $insightPost->title }}"
                                >
                                    <i class="bi bi-eye-fill" aria-hidden="true"></i>
                                </a>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="5" class="text-center py-5 text-muted">
                                No posts available for engagement insights yet.
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
</section>
