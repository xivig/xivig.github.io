import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultRootDir = path.resolve(__dirname, '../../..');

export const STARTER_CATALOG = Object.freeze([
  {
    id: 'minimal-admin',
    title: 'Minimal Admin Shell',
    description: 'Vite 8 + Bootstrap 5.3 + Porcelain/Obsidian theme hydration with collapsible sidebar and KPI overview.',
    devCommand: 'npm install && npm run dev',
  },
  {
    id: 'rest-api-admin',
    title: 'REST API Admin (Full Stack)',
    description: 'Node 22 HTTP API server + Vite /api proxy + live auth + AbortController apiClient + skeleton/retry CRUD table.',
    devCommand: 'npm install && npm run api (terminal 1) + npm run dev (terminal 2)',
  },
  {
    id: 'brand-landing',
    title: 'Brand & Docs Landing',
    description: 'Vite 8 + Handlebars partials + sticky glass navbar with hover-intent dropdown and filterable docs view.',
    devCommand: 'npm install && npm run dev',
  },
]);

export function listStarters(rootDir = defaultRootDir) {
  const startersDir = path.join(rootDir, 'starters');
  return STARTER_CATALOG.map((item) => ({
    ...item,
    path: path.join(startersDir, item.id),
    exists: fs.existsSync(path.join(startersDir, item.id, 'package.json')),
  }));
}

function sanitizePackageName(dirPath) {
  const base = path.basename(path.resolve(dirPath)).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return base || 'xivig-starter-app';
}

export async function createStarter({
  template,
  targetDir,
  force = false,
  rootDir = defaultRootDir,
} = {}) {
  const meta = STARTER_CATALOG.find((item) => item.id === template);
  if (!meta) {
    const valid = STARTER_CATALOG.map((item) => item.id).join(', ');
    throw new Error(`Unknown starter template "${template}". Choose one of: ${valid}`);
  }
  if (!targetDir || !String(targetDir).trim()) {
    throw new Error('Target directory (--dir) is required.');
  }

  const sourceDir = path.join(rootDir, 'starters', meta.id);
  if (!fs.existsSync(sourceDir)) {
    throw new Error(`Starter source directory not found: ${sourceDir}`);
  }

  const resolvedTarget = path.resolve(targetDir);
  if (resolvedTarget === rootDir || resolvedTarget === path.join(rootDir, 'starters')) {
    throw new Error('Refusing to scaffold directly into repository root or starters/. Choose a dedicated project folder.');
  }

  if (fs.existsSync(resolvedTarget)) {
    const existing = await fsp.readdir(resolvedTarget);
    if (existing.length > 0 && !force) {
      throw new Error(`Target directory "${resolvedTarget}" is not empty. Pass --force to overwrite.`);
    }
  }

  await fsp.mkdir(resolvedTarget, { recursive: true });
  await fsp.cp(sourceDir, resolvedTarget, {
    recursive: true,
    force: true,
    filter: (src) => {
      const base = path.basename(src);
      return base !== 'node_modules' && base !== 'dist';
    },
  });

  const pkgPath = path.join(resolvedTarget, 'package.json');
  const pkg = JSON.parse(await fsp.readFile(pkgPath, 'utf8'));
  pkg.name = sanitizePackageName(resolvedTarget);
  await fsp.writeFile(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');

  return {
    template: meta.id,
    title: meta.title,
    targetDir: resolvedTarget,
    packageName: pkg.name,
    devCommand: meta.devCommand,
  };
}

export function parseStarterArgs(argv = []) {
  const out = { list: false, force: false, template: '', dir: '' };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = String(argv[i] || '');
    if (arg === '--list' || arg === '-l') out.list = true;
    else if (arg === '--force' || arg === '-f') out.force = true;
    else if (arg.startsWith('--template=')) out.template = arg.slice('--template='.length);
    else if (arg === '--template' || arg === '-t') out.template = argv[i + 1] || '';
    else if (arg.startsWith('--dir=')) out.dir = arg.slice('--dir='.length);
    else if (arg === '--dir' || arg === '-d') out.dir = argv[i + 1] || '';
  }
  return out;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const args = parseStarterArgs(process.argv.slice(2));
  if (args.list || (!args.template && !args.dir)) {
    console.log('Available XIVIG Starter Projects:\n');
    for (const s of listStarters()) {
      console.log(`  • ${s.id.padEnd(16)} — ${s.title}`);
      console.log(`    ${s.description}`);
      console.log(`    Run: npm run starter:create -- --template=${s.id} --dir=../my-${s.id}\n`);
    }
    process.exit(0);
  }

  createStarter({ template: args.template, targetDir: args.dir, force: args.force })
    .then((res) => {
      console.log(`✅ Created "${res.title}" (${res.packageName}) at:`);
      console.log(`   ${res.targetDir}\n`);
      console.log(`Next steps:`);
      console.log(`   cd "${res.targetDir}"`);
      console.log(`   ${res.devCommand}`);
    })
    .catch((err) => {
      console.error(`❌ ${err.message}`);
      process.exit(1);
    });
}
