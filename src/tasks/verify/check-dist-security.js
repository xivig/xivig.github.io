import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../..');

const SECRET_PATTERNS = [
    { name: 'GitHub PAT', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{40,}\b/g },
    { name: 'AWS Access Key', re: /\bAKIA[0-9A-Z]{16}\b/g },
    { name: 'Private Key Header', re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/g },
    { name: 'Live Stripe Key', re: /\bsk_live_[A-Za-z0-9]{16,}\b/g },
];

const ALLOWED_PLUGIN_CDN_PREFIXES = [
    'https://cdn.jsdelivr.net/npm/quill@2.0.3/',
    'https://unpkg.com/maplibre-gl@4.3.2/',
    'https://unpkg.com/dropzone@6.0.0-beta.1/',
    'https://cdn.jsdelivr.net/npm/@simonwep/pickr/',
    'https://cdn.jsdelivr.net/npm/flatpickr',
    'https://cdn.jsdelivr.net/npm/cleave.js@1.6.0/',
    'https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.2/',
];

const DANGEROUS_HTML_PATTERNS = [
    { name: 'javascript: URI attribute', re: /\b(?:href|src|action)\s*=\s*["']\s*javascript:/gi },
    { name: 'vbscript: URI attribute', re: /\b(?:href|src|action)\s*=\s*["']\s*vbscript:/gi },
    { name: 'Insecure http:// <link> stylesheet', re: /<link\b[^>]*\bhref\s*=\s*["']http:\/\//gi },
    { name: 'External httpbin mock target', re: /httpbin\.org/gi },
];

async function collectFiles(dir) {
    const out = [];
    if (!fs.existsSync(dir)) return out;
    const entries = await fsp.readdir(dir, { withFileTypes: true });
    for (const e of entries) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) {
            out.push(...await collectFiles(full));
        } else if (e.isFile()) {
            out.push(full);
        }
    }
    return out;
}

export async function auditCompiledBundleSecurity(projectRoot = rootDir) {
    const scanDirs = [
        path.join(projectRoot, 'dist'),
        path.join(projectRoot, 'docs'),
        path.join(projectRoot, 'home'),
    ];
    const findings = [];
    let filesScanned = 0;

    for (const base of scanDirs) {
        if (!fs.existsSync(base)) continue;
        const files = await collectFiles(base);
        for (const fullPath of files) {
            const ext = path.extname(fullPath).toLowerCase();
            if (!['.html', '.js', '.css', '.json', '.md', '.webmanifest'].includes(ext)) continue;
            filesScanned += 1;
            const rel = path.relative(projectRoot, fullPath).replace(/\\/g, '/');
            const text = await fsp.readFile(fullPath, 'utf8');

            for (const pat of SECRET_PATTERNS) {
                pat.re.lastIndex = 0;
                if (pat.re.test(text)) {
                    findings.push({ file: rel, rule: pat.name });
                }
            }

            if (ext === '.html') {
                for (const pat of DANGEROUS_HTML_PATTERNS) {
                    pat.re.lastIndex = 0;
                    if (pat.re.test(text)) {
                        findings.push({ file: rel, rule: pat.name });
                    }
                }
                const scriptSrcRe = /<script\b[^>]*\bsrc\s*=\s*["'](https?:\/\/[^"']+)["'][^>]*>/gi;
                let m;
                while ((m = scriptSrcRe.exec(text)) !== null) {
                    const srcUrl = m[1];
                    if (!ALLOWED_PLUGIN_CDN_PREFIXES.some((prefix) => srcUrl.startsWith(prefix))) {
                        findings.push({ file: rel, rule: `Unallowlisted external script: ${srcUrl}` });
                    }
                }
            }
        }
    }

    return {
        filesScanned,
        findings,
    };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    auditCompiledBundleSecurity()
        .then((res) => {
            if (res.findings.length > 0) {
                console.error(`❌ Compiled bundle security scan failed (${res.findings.length} finding(s) across ${res.filesScanned} files):`);
                res.findings.slice(0, 20).forEach((f) => console.error(`   - ${f.file}: ${f.rule}`));
                process.exit(1);
            }
            console.log(`✅ Compiled bundle security scan passed across ${res.filesScanned} artifacts in dist/ and docs/.`);
        })
        .catch((err) => {
            console.error('❌ Compiled bundle security scan crashed:', err);
            process.exit(1);
        });
}
