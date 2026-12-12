import http from 'node:http';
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
    res.on('error', () => {});
    try {
        const urlPart = (req.url || '/').split('?')[0];
        let rawPath;
        try {
            rawPath = decodeURIComponent(urlPart);
        } catch {
            res.writeHead(400);
            res.end('Bad Request');
            return;
        }
        const safeRel = rawPath === '/' ? 'index.html' : rawPath.replace(/^\/+/, '');
        let filePath = path.resolve(rootDir, safeRel);
        if (filePath !== rootDir && !filePath.startsWith(rootDir + path.sep)) {
            res.writeHead(403);
            res.end('Forbidden');
            return;
        }
        const stat = await fsp.stat(filePath);
        if (stat.isDirectory()) filePath = path.join(filePath, 'index.html');
        const ext = path.extname(filePath).toLowerCase();
        const body = await fsp.readFile(filePath);
        res.writeHead(200, {
            'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
            'Content-Length': body.byteLength,
        });
        res.end(body);
    } catch {
        if (!res.headersSent) {
            res.writeHead(404);
        }
        if (!res.writableEnded) {
            res.end('Not Found');
        }
    }
});

server.keepAliveTimeout = 60_000;
server.headersTimeout = 65_000;

server.listen(port, '127.0.0.1', () => {
    console.log(`E2E static server serving dist/ on http://127.0.0.1:${port}`);
});
