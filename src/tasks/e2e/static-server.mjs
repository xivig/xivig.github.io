import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const rootDir = path.resolve('dist');
const port = Number(process.env.E2E_PORT || 4179);

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.woff': 'font/woff',
    '.ico': 'image/x-icon',
    '.webmanifest': 'application/manifest+json',
};

const server = http.createServer(async (req, res) => {
    const rawPath = decodeURIComponent((req.url || '/').split('?')[0]);
    let filePath = path.join(rootDir, rawPath === '/' ? 'index.html' : rawPath);
    if (!filePath.startsWith(rootDir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
    }
    try {
        const stat = await fsp.stat(filePath);
        if (stat.isDirectory()) filePath = path.join(filePath, 'index.html');
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        fs.createReadStream(filePath).pipe(res);
    } catch {
        res.writeHead(404);
        res.end('Not Found');
    }
});

server.listen(port, '127.0.0.1', () => {
    console.log(`E2E static server serving dist/ on http://127.0.0.1:${port}`);
});
