@php
    $activeFolder = $activeFolder ?? ($folder ?? null);
    $activeLabel = $activeLabel ?? ($labelFilter ?? '');
    $counts = $folderCounts ?? [];
@endphp

<aside class="col-lg-3">
    <div class="laravel-mail-sidebar">
        <a
            href="{{ route('admin.mail.compose') }}"
            class="btn btn-primary w-100 rounded-pill fw-semibold mb-3 d-inline-flex align-items-center justify-content-center gap-2 {{ request()->routeIs('admin.mail.compose') ? 'disabled' : '' }}"
            @if(request()->routeIs('admin.mail.compose')) aria-current="page" tabindex="-1" @endif
        >
            <i class="bi bi-pencil-square" aria-hidden="true"></i>
            <span>Compose Mail</span>
        </a>

        <div class="card-box p-3 mb-3">
            <div class="mail-sidebar__heading px-2 mb-2">Folders</div>
            <nav class="mail-nav nav flex-column gap-1" aria-label="Mailbox folders">
                @foreach($folders as $key => $meta)
                    @php
                        $cnt = (int) ($counts[$key] ?? 0);
                        $isActive = !$activeLabel && $activeFolder === $key;
                    @endphp
                    <a
                        href="{{ route('admin.mail.inbox', ['folder' => $key]) }}"
                        class="mail-nav__link nav-link {{ $isActive ? 'is-active' : '' }}"
                        data-mail-folder="{{ $key }}"
                    >
                        <span class="d-flex align-items-center gap-2">
                            <i class="bi {{ $meta['icon'] }}" aria-hidden="true"></i>
                            <span>{{ $meta['label'] }}</span>
                        </span>
                        <span class="badge mail-nav__badge rounded-pill {{ $cnt > 0 ? '' : 'd-none' }}" data-mail-count="{{ $key }}">
                            {{ $cnt }}
                        </span>
                    </a>
                @endforeach
            </nav>
        </div>

        <div class="card-box p-3">
            <div class="mail-sidebar__heading px-2 mb-2">Labels</div>
            <nav class="mail-nav nav flex-column gap-1" aria-label="Mailbox labels">
                @foreach($labels as $labelName => $dotColor)
                    <a
                        href="{{ route('admin.mail.inbox', ['label' => $labelName]) }}"
                        class="mail-nav__link mail-nav__link--compact nav-link {{ strtolower($activeLabel) === strtolower($labelName) ? 'is-active' : '' }}"
                        data-mail-label="{{ $labelName }}"
                    >
                        <span class="d-flex align-items-center gap-2">
                            <span class="mail-label-dot {{ $dotColor }}" aria-hidden="true"></span>
                            <span>{{ $labelName }}</span>
                        </span>
                    </a>
                @endforeach
            </nav>
        </div>
    </div>
</aside>
