const base = (process.env.PRODUCTION_URL ?? 'https://my-first-tigrigna-website.vercel.app').replace(/\/$/, '');

/** @type {{ path: string; expectStatus: number; label: string }[]} */
const checks = [
  { path: '/', expectStatus: 200, label: 'Home' },
  { path: '/login', expectStatus: 200, label: 'Login' },
  { path: '/api/health/platform', expectStatus: 401, label: 'Platform health (unauthenticated)' }
];

let failed = false;

for (const check of checks) {
  const url = `${base}${check.path}`;
  try {
    const response = await fetch(url, { redirect: 'manual' });
    if (response.status !== check.expectStatus) {
      console.error(`FAIL ${check.label}: ${url} → ${response.status} (expected ${check.expectStatus})`);
      failed = true;
    } else {
      console.log(`OK   ${check.label}: ${response.status}`);
    }
  } catch (error) {
    console.error(`FAIL ${check.label}: ${url}`, error);
    failed = true;
  }
}

if (failed) {
  process.exit(1);
}

console.log(`Production smoke passed for ${base}`);