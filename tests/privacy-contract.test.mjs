import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const sql = readFileSync(new URL('../migrations/001_review_public_card_projection.sql', import.meta.url), 'utf8');
const service = readFileSync(new URL('../services/cards.ts', import.meta.url), 'utf8');
const page = readFileSync(new URL('../pages/PublicCardPage.tsx', import.meta.url), 'utf8');
const component = readFileSync(new URL('../components/CardPreview.tsx', import.meta.url), 'utf8');
test('public client calls projection and fails closed', () => {
  const route = service.split('async getCardBySlug')[1].split('ensureUniqueSlug')[0];
  assert.match(route, /rpc\('get_public_card'/);
  assert.match(route, /data\.is_private !== false/);
  assert.doesNotMatch(route, /\.select\(/);
});
test('review migration restricts direct reads and projects explicit contact flags', () => {
  assert.match(sql, /DROP POLICY IF EXISTS "Public cards are viewable by everyone."/);
  assert.match(sql, /USING \(auth.uid\(\) = user_id\)/);
  assert.match(sql, /c\.is_private IS FALSE/);
  assert.match(sql, /CASE WHEN c\.is_phone_private IS FALSE THEN c\.phone ELSE NULL END/);
  assert.match(sql, /CASE WHEN c\.is_email_private IS FALSE THEN c\.email ELSE NULL END/);
  assert.doesNotMatch(sql, /'user_id'/);
});
test('public route no longer asks clients to write untrusted analytics', () => {
  assert.doesNotMatch(page, /AnalyticsService|trackEvent/);
  assert.match(sql, /REVOKE INSERT ON public.analytics FROM anon, authenticated/);
});
test('preview respects both contact privacy flags', () => {
  assert.match(component, /isPhonePrivate \?/);
  assert.match(component, /isEmailPrivate \?/);
});
// Source-contract checks only. A real PostgreSQL/Supabase role and fixture matrix remains mandatory.

test('unconfigured client prevents network requests and disallows secret/service-role keys', () => {
  const config = readFileSync(new URL('../services/supabase.ts', import.meta.url), 'utf8');
  assert.match(config, /payload\.role === 'anon'/);
  assert.match(config, /global: \{ fetch: async \(\) => \{ throw new Error/);
});
