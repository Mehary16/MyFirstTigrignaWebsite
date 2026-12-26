import fs from 'node:fs';
import path from 'node:path';

const PLACEHOLDER_ID = '00000000-0000-4000-8000-000000000000';

const baseUrl = (process.env.PRODUCTION_URL ?? process.env.SMOKE_BASE_URL ?? 'http://localhost:3000').replace(
  /\/$/,
  ''
);

const HTTP_METHODS = ['GET', 'POST', 'PATCH', 'DELETE', 'PUT'];

function collectApiChecks(apiRoot) {
  /** @type {{ method: string; path: string }[]} */
  const checks = [];

  function walk(dir, urlPrefix) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        const segment = entry.name.startsWith('[') ? PLACEHOLDER_ID : entry.name;
        walk(fullPath, `${urlPrefix}/${segment}`);
        continue;
      }

      if (entry.name !== 'route.ts') continue;

      const source = fs.readFileSync(fullPath, 'utf8');
      for (const method of HTTP_METHODS) {
        if (new RegExp(`export\\s+async\\s+function\\s+${method}\\b`).test(source)) {
          checks.push({ method, path: urlPrefix });
        }
      }
    }
  }

  walk(apiRoot, '/api');
  return checks;
}

const apiRoot = path.join(process.cwd(), 'app', 'api');
if (!fs.existsSync(apiRoot)) {
  console.error('app/api not found');
  process.exit(1);
}

const checks = collectApiChecks(apiRoot);

if (!checks.length) {
  console.error('No API route handlers discovered.');
  process.exit(1);
}

const bodyFor = (method) => (method === 'GET' || method === 'HEAD' ? undefined : '{}');

let failed = 0;

for (const check of checks) {
  const url = `${baseUrl}${check.path}`;
  const response = await fetch(url, {
    method: check.method,
    headers: check.method === 'GET' ? undefined : { 'Content-Type': 'application/json' },
    body: bodyFor(check.method)
  });

  if (response.status !== 401 && response.status !== 403) {
    failed += 1;
    console.error(`FAIL ${check.method} ${check.path} → ${response.status} (expected 401 or 403)`);
  }
}

if (failed) {
  console.error(`API auth smoke failed: ${failed}/${checks.length} routes did not reject anonymous access.`);
  process.exit(1);
}

console.log(`API auth smoke OK: ${checks.length} anonymous requests rejected (${baseUrl}).`);