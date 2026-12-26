# URA Cards / LuxeCard

A React/Vite digital business-card prototype with Supabase authentication, card editing, sharing, QR scanning and exploratory analytics. These are implemented prototype flows, not audited or production-certified capabilities.

**Deployment status:** the repository has a Vercel homepage but its operation is unverified. Do not publish this app or use real contact details until privacy, authorization and storage policies pass staging tests.

## Local build

Node 22 and npm are recommended. `npm ci` then `npm run build` builds the frontend. `npm run dev` serves it locally. Missing or invalid credentials now use a client whose fetch rejects without contacting a placeholder host. A real auth and editing flow requires a dedicated **synthetic development** Supabase project. Use that project's public anon/publishable key, never a service-role or secret key:

```dotenv
VITE_SUPABASE_URL=https://YOUR_SYNTHETIC_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_KEY
```

The root `schema.sql` is a flat-card prototype schema matching the current code; `supabase_schema.sql` is an incompatible older schema, not a sequential migration. Do not apply both. `friends_schema.sql` and `schema_analytics.sql` are additional prototype scripts, not verified production migrations.

## Review-only privacy patch

The original schema allowed all callers to select all card rows, including rows marked private and raw contact fields; the original public UI masked only phone. The proposed migration in `migrations/001_review_public_card_projection.sql` limits direct card reads to owners and exposes a public JSON projection for explicitly public cards, omitting internal owner identifiers and private contact fields. It disables untrusted client analytics inserts, so public event tracking is deliberately paused. The public page uses this RPC and fails closed if unavailable. New cards default to private, new email defaults to private, and the editor adds explicit publish and show-email switches. This changes public read/analytics behavior and **must not be merged or run on a live database without review**.

The patch is not a complete privacy solution. Before staging or production:
- Review historical rows for explicit publication consent; existing false privacy flags may have come from permissive defaults. No existing data should be automatically published.
- Review arbitrary theme/image/social content in the public projection; remove or constrain any data not specifically opted in.
- Replace unrestricted profile reads and the friend view with least-privilege projections; review self-update of role, row-level policy grants, and storage object policies. The storage schema isn't provided.
- Replace client-side slug collision checking with a server-coordinated allocator or bounded unique-conflict retry. Owner-only RLS can hide other users' collisions.
- Verify signup triggers and all client paths against a fresh local/synthetic Supabase instance. Add role-based integration checks with anonymous, owner and non-owner identities. Test public/private card reads, contact masking, profile permissions, friend relationships, image upload, and analytics validation before restoring tracking.
- Use a private staging environment. Do not take a dependency on any deployed project or copy production data.

No database was accessed and no deployment is part of this draft. A static GitHub Pages build alone cannot supply verified secure Supabase behavior.

## Layout

`pages/` routes, `components/` UI, `services/` data access, `types.ts` domain types and root SQL prototype scripts.
