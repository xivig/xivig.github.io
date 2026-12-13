/**
 * Shared SVG certificate generator & downloader for XIVIG Academy Learner & Admin views.
 */
import { escapeHtml } from '../core/security.js';

export function buildCertificateSvg({ title, category, level, score, instructorName, certificateId, learnerName = '' }) {
    const certId = certificateId || `CERT-XIV-${new Date().getFullYear()}`;
    const issuedOn = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const recipientLine = learnerName
        ? `Awarded to ${escapeHtml(learnerName)} for completing`
        : 'This certifies successful completion of';

    return `
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560" viewBox="0 0 900 560">
  <rect width="900" height="560" rx="24" fill="#0F172A"/>
  <rect x="20" y="20" width="860" height="520" rx="18" fill="#182235" stroke="#4059E8" stroke-width="3"/>
  <rect x="34" y="34" width="832" height="492" rx="12" fill="none" stroke="#94A3B8" stroke-opacity="0.35" stroke-dasharray="6 6"/>
  <text x="450" y="105" text-anchor="middle" fill="#60A5FA" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="4">XIVIG ENTERPRISE ACADEMY</text>
  <text x="450" y="160" text-anchor="middle" fill="#F8FAFC" font-family="Inter, Arial, sans-serif" font-size="38" font-weight="700">Certificate of Mastery</text>
  <text x="450" y="215" text-anchor="middle" fill="#CBD5E1" font-family="Inter, Arial, sans-serif" font-size="16">${recipientLine}</text>
  <text x="450" y="270" text-anchor="middle" fill="#FFFFFF" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="700">${escapeHtml(String(title || 'XIVIG Course').slice(0, 48))}</text>
  <text x="450" y="320" text-anchor="middle" fill="#94A3B8" font-family="Inter, Arial, sans-serif" font-size="16">Discipline: ${escapeHtml(category || 'Engineering')}  |  Level: ${escapeHtml(level || 'Intermediate')}</text>
  <text x="450" y="365" text-anchor="middle" fill="#34D399" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700">Assessment Score: ${score ?? 100}%</text>
  <line x1="140" y1="435" x2="360" y2="435" stroke="#475569" stroke-width="1.5"/>
  <text x="250" y="460" text-anchor="middle" fill="#F1F5F9" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="600">${escapeHtml(instructorName || 'XIVIG Faculty')}</text>
  <text x="250" y="482" text-anchor="middle" fill="#94A3B8" font-family="Inter, Arial, sans-serif" font-size="12">Lead Instructor</text>
  <line x1="540" y1="435" x2="760" y2="435" stroke="#475569" stroke-width="1.5"/>
  <text x="650" y="460" text-anchor="middle" fill="#F1F5F9" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="600">${escapeHtml(issuedOn)}</text>
  <text x="650" y="482" text-anchor="middle" fill="#94A3B8" font-family="Inter, Arial, sans-serif" font-size="12">Credential ID: ${escapeHtml(certId)}</text>
</svg>`.trim();
}

export function downloadSvgCertificate(course, instructor, learnerName = '', explicitCertId = '', explicitScore = null) {
    const svg = buildCertificateSvg({
        title: course?.title,
        category: course?.category,
        level: course?.level,
        score: explicitScore ?? course?.assessment?.lastScore ?? 100,
        instructorName: instructor?.name,
        certificateId: explicitCertId || course?.certificateId,
        learnerName,
    });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const baseName = explicitCertId || course?.certificateId || course?.id || 'certificate';
    a.download = `${String(baseName).replace(/[^a-z0-9-_]/gi, '_')}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}
