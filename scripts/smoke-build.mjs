import fs from 'node:fs';
import path from 'node:path';

const manifestPath = path.join(process.cwd(), '.next', 'app-path-routes-manifest.json');

if (!fs.existsSync(manifestPath)) {
  console.error('Missing build manifest. Run npm run build first.');
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const routes = [...new Set(Object.values(manifest))];

const required = [
  '/api/health/platform',
  '/student/dashboard',
  '/teacher/dashboard',
  '/student/alphabet',
  '/login'
];

const missing = required.filter((route) => !routes.includes(route));

if (missing.length) {
  console.error('Build smoke failed — routes not in manifest:', missing.join(', '));
  process.exit(1);
}

console.log('Build smoke OK:', required.join(', '));