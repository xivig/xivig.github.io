/**
 * XIVIG Media Studio Module
 * Powered by Plyr with offline synthesized demo streams, chapter switching, and local file loading.
 */
import 'plyr/dist/plyr.css';
import Plyr from 'plyr';
import NotificationService from './sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import { resolveCmsAsset } from '../core/cms-assets.js';

const STUDIO_CHAPTERS = [
    {
        id: 'chap-arch',
        title: '01. Workspace Token Architecture',
        subtitle: 'Porcelain Light & Obsidian Dark elevation layers',
        duration: '04:12',
        poster: 'dashboard-banner.png',
        accent: '#4059E8',
        freq: 220,
    },
    {
        id: 'chap-perf',
        title: '02. Vite 8 Zero-Hydration Bundling',
        subtitle: 'Modular lazy mounts and code-split admin engines',
        duration: '06:35',
        poster: 'hero-background.jpg',
        accent: '#10B981',
        freq: 261.63,
    },
    {
        id: 'chap-a11y',
        title: '03. WCAG 2.2 Keyboard & Focus Flows',
        subtitle: 'Custom rounded selects, dialogs, and skip landmarks',
        duration: '05:18',
        poster: 'gallery-item-01.jpg',
        accent: '#F59E0B',
        freq: 329.63,
    },
];

/**
 * Generates an in-memory 4-second soft chord WAV Blob URL (zero network requests).
 */
function createSyntheticWavBlobUrl(baseFreq = 220, seconds = 4) {
    const sampleRate = 22050;
    const totalSamples = sampleRate * seconds;
    const buffer = new ArrayBuffer(44 + totalSamples * 2);
    const view = new DataView(buffer);

    const writeStr = (offset, str) => {
        for (let i = 0; i < str.length; i += 1) view.setUint8(offset + i, str.charCodeAt(i));
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + totalSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, totalSamples * 2, true);

    for (let i = 0; i < totalSamples; i += 1) {
        const t = i / sampleRate;
        const env = Math.sin((Math.PI * i) / totalSamples);
        const wave = 0.25 * (
            Math.sin(2 * Math.PI * baseFreq * t)
            + 0.6 * Math.sin(2 * Math.PI * (baseFreq * 1.25) * t)
            + 0.4 * Math.sin(2 * Math.PI * (baseFreq * 1.5) * t)
        );
        const sample = Math.max(-1, Math.min(1, wave * env));
        view.setInt16(44 + i * 2, sample * 0x7fff, true);
    }

    const blob = new Blob([buffer], { type: 'audio/wav' });
    return URL.createObjectURL(blob);
}

/**
 * Attaches an animated canvas captureStream to <video> when no external video file is uploaded.
 */
function attachAnimatedCanvasStream(videoEl, chapter) {
    if (typeof document === 'undefined') return null;
    videoEl.poster = resolveCmsAsset(chapter.poster, 'dashboard-banner.png');
    if (typeof HTMLCanvasElement.prototype.captureStream !== 'function') return null;

    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    let phase = 0;

    const drawFrame = () => {
        if (!document.body.contains(videoEl)) return;
        phase += 0.04;
        const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        grad.addColorStop(0, '#0F172A');
        grad.addColorStop(1, '#1E293B');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Animated waveform bars
        ctx.fillStyle = chapter.accent || '#4059E8';
        for (let i = 0; i < 36; i += 1) {
            const barH = 40 + Math.abs(Math.sin(phase + i * 0.35)) * 160;
            ctx.fillRect(60 + i * 24, canvas.height - 100 - barH, 14, barH);
        }

        ctx.fillStyle = '#94A3B8';
        ctx.font = 'bold 16px Inter, sans-serif';
        ctx.fillText('XIVIG MEDIA STUDIO — LOCAL STREAM PREVIEW', 60, 82);

        ctx.fillStyle = '#F8FAFC';
        ctx.font = 'bold 34px Inter, sans-serif';
        ctx.fillText(chapter.title, 60, 132);

        ctx.fillStyle = '#CBD5E1';
        ctx.font = '20px Inter, sans-serif';
        ctx.fillText(chapter.subtitle, 60, 170);

        requestAnimationFrame(drawFrame);
    };

    drawFrame();
    try {
        const stream = canvas.captureStream(24);
        videoEl.srcObject = stream;
        return stream;
    } catch {
        return null;
    }
}

export const initMediaPlayers = () => {
    const mainVideoEl = document.getElementById('mainVideoPlayer');
    const briefingAudioEl = document.getElementById('briefingAudioPlayer');
    const chapterListEl = document.getElementById('mediaChapterList');
    const uploadInput = document.getElementById('mediaLocalFileInput');
    const activeTitleEl = document.getElementById('activeMediaTitle');
    const activeSubEl = document.getElementById('activeMediaSubtitle');

    if (mainVideoEl && mainVideoEl.dataset.plyrMounted !== 'true') {
        attachAnimatedCanvasStream(mainVideoEl, STUDIO_CHAPTERS[0]);
    }

    if (briefingAudioEl && !briefingAudioEl.getAttribute('src')) {
        briefingAudioEl.src = createSyntheticWavBlobUrl(220, 4);
    }

    const playerElements = Array.from(document.querySelectorAll('.js-player'))
        .filter((el) => el.dataset.plyrMounted !== 'true');

    if (!playerElements.length) return;

    const players = playerElements.map((p) => {
        p.dataset.plyrMounted = 'true';
        return new Plyr(p, {
            tooltips: { controls: true, seek: true },
            keyboard: { focused: true, global: false },
            settings: ['speed', 'loop'],
        });
    });

    const videoPlayer = players.find((inst) => inst.elements?.original?.id === 'mainVideoPlayer') || players[0];
    const audioPlayer = players.find((inst) => inst.elements?.original?.id === 'briefingAudioPlayer');

    players.forEach((instance) => {
        instance.on('play', () => {
            players.forEach((other) => {
                if (other !== instance) other.pause();
            });
        });
    });

    const renderChapterList = (activeId = STUDIO_CHAPTERS[0].id) => {
        if (!chapterListEl) return;
        chapterListEl.innerHTML = STUDIO_CHAPTERS.map((chap) => {
            const isActive = chap.id === activeId;
            return `
                <button type="button" class="xv-media-chapter text-start w-100 p-3 rounded-4 border d-flex align-items-center justify-content-between gap-2 ${isActive ? 'is-active border-primary bg-primary-subtle' : ''}" data-chapter-id="${escapeHtml(chap.id)}">
                    <div class="flex-grow-1 min-w-0 overflow-hidden">
                        <div class="fw-semibold fs-13 text-main text-truncate">${escapeHtml(chap.title)}</div>
                        <div class="fs-11 text-muted text-truncate">${escapeHtml(chap.subtitle)}</div>
                    </div>
                    <span class="xv-chapter-duration badge rounded-pill flex-shrink-0 px-2 py-1">${escapeHtml(chap.duration)}</span>
                </button>
            `;
        }).join('');

        chapterListEl.querySelectorAll('[data-chapter-id]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cid = btn.getAttribute('data-chapter-id');
                const chap = STUDIO_CHAPTERS.find((c) => c.id === cid);
                if (!chap) return;
                if (activeTitleEl) activeTitleEl.textContent = chap.title;
                if (activeSubEl) activeSubEl.textContent = chap.subtitle;
                if (mainVideoEl) {
                    mainVideoEl.removeAttribute('src');
                    attachAnimatedCanvasStream(mainVideoEl, chap);
                }
                if (audioPlayer && briefingAudioEl) {
                    briefingAudioEl.src = createSyntheticWavBlobUrl(chap.freq, 4);
                }
                renderChapterList(chap.id);
                NotificationService.toast(`Switched stream: ${chap.title}`, 'info');
            });
        });
    };

    renderChapterList();

    document.querySelectorAll('[data-media-speed]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const rate = Number(btn.getAttribute('data-media-speed') || 1);
            if (videoPlayer) videoPlayer.speed = rate;
            if (audioPlayer) audioPlayer.speed = rate;
            document.querySelectorAll('[data-media-speed]').forEach((b) => {
                b.className = `btn btn-sm rounded-pill px-3 ${Number(b.getAttribute('data-media-speed')) === rate ? 'btn-primary' : 'btn-outline-secondary'}`;
            });
        });
    });

    uploadInput?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const mime = String(file.type || '');
        if (!mime.startsWith('video/') && !mime.startsWith('audio/')) {
            NotificationService.toast('Select a valid local video/* or audio/* file.', 'error');
            return;
        }
        const objUrl = URL.createObjectURL(file);
        if (mime.startsWith('audio/') && audioPlayer) {
            audioPlayer.source = {
                type: 'audio',
                title: file.name,
                sources: [{ src: objUrl, type: mime }],
            };
            NotificationService.toast(`Loaded audio track "${file.name}".`, 'success');
        } else if (videoPlayer) {
            if (mainVideoEl) mainVideoEl.srcObject = null;
            videoPlayer.source = {
                type: 'video',
                title: file.name,
                sources: [{ src: objUrl, type: mime }],
            };
            if (activeTitleEl) activeTitleEl.textContent = file.name;
            if (activeSubEl) activeSubEl.textContent = `Local file (${Math.max(1, Math.round(file.size / 1024))} KB • ${mime})`;
            NotificationService.toast(`Loaded video "${file.name}".`, 'success');
        }
    });
};
