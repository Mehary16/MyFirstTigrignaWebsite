/**
 * Optional post-deploy gate: run as Teacher with session cookies or a bearer token.
 *
 * Env:
 *   PRODUCTION_URL — default https://my-first-tigrigna-website.vercel.app
 *   PLATFORM_HEALTH_COOKIE — full Cookie header from a logged-in Teacher browser session
 *
 * Exits 0 when { ok: true } or when checks run and adminConfigured is true (even if some tables missing).
 * Exits 1 when unreachable, 401/403, or admin not configured.
 */

const base = (process.env.PRODUCTION_URL ?? 'https://my-first-tigrigna-website.vercel.app').replace(/\/$/, '');
const cookie = process.env.PLATFORM_HEALTH_COOKIE;

if (!cookie) {
  console.log('SKIP platform health auth check (set PLATFORM_HEALTH_COOKIE to enforce after deploy).');
  process.exit(0);
}

const response = await fetch(`${base}/api/health/platform`, {
  headers: { cookie }
});

if (!response.ok) {
  console.error(`Platform health HTTP ${response.status}:`, await response.text());
  process.exit(1);
}

const body = await response.json();

if (!body.adminConfigured) {
  console.error('FAIL: SUPABASE_SERVICE_ROLE_KEY not configured on production.');
  process.exit(1);
}

if (!body.ok) {
  const failed = (body.checks ?? []).filter((c) => !c.ok);
  console.error(`FAIL: ${failed.length} platform check(s) failed:`);
  for (const check of failed) {
    console.error(`  - ${check.label}: ${check.detail ?? 'unknown'} (${check.setupStep ?? 'see PLATFORM_SETUP.md'})`);
  }
  process.exit(1);
}

console.log('Platform health OK (all checks passed).');