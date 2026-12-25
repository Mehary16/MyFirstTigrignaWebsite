import { readFileSync } from 'fs';
import { createClient } from '@supabase/supabase-js';

const raw = readFileSync('.env.local', 'utf8');
const env = {};
for (const line of raw.split(/\r?\n/)) {
  if (!line || line.startsWith('#')) continue;
  const i = line.indexOf('=');
  if (i < 0) continue;
  env[line.slice(0, i).trim()] = line.slice(i + 1).trim();
}

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = env.SUPABASE_SERVICE_ROLE_KEY;

console.log('NEXT_PUBLIC_SUPABASE_URL:', url ? new URL(url).hostname : 'MISSING');
console.log('NEXT_PUBLIC_SUPABASE_ANON_KEY:', anon ? 'set' : 'MISSING');
console.log('SUPABASE_SERVICE_ROLE_KEY:', service ? 'set' : 'MISSING');

async function probe(label, client, table) {
  const head = await client.from(table).select('id', { count: 'exact', head: true });
  const row = await client.from(table).select('*').limit(1);
  console.log(`${label} ${table} head:`, head.error ? head.error.message : 'OK');
  console.log(`${label} ${table} select*:`, row.error ? row.error.message : 'OK');
}

if (!url || !anon) {
  console.log('Fix .env.local before probing.');
  process.exit(1);
}

const anonClient = createClient(url, anon);
await probe('anon', anonClient, 'kahoot_live_sessions');
await probe('anon', anonClient, 'kahoot_session_questions');

if (service) {
  const admin = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } });
  await probe('service', admin, 'kahoot_live_sessions');
  await probe('service', admin, 'kahoot_session_questions');
  await probe('service', admin, 'kahoot_live_players');
  await probe('service', admin, 'kahoot_live_answers');
} else {
  console.log('(Add SUPABASE_SERVICE_ROLE_KEY to probe as admin.)');
}