# Project scan: data paths and launch gaps

This is a source inventory of the current repository, not a production certification or a claim that every execution branch has been exercised. `server.js` owns the HTTP router; `public/` contains the panel and song editor; `db/` contains experimental adapters; `scripts/` contains operator tools and synthetic tests; `contracts/` and `vendor/reedance/` contain the imported content contracts. Backups include the logical state plus library/export files, not PostgreSQL session/OTP tables.

## HTTP and data-path inventory

The categories below include dynamic `:id` paths and their methods. Authorization and same-origin checks remain in `server.js`.

| Route family | Reads/writes in experimental row mode; remaining cost |
|---|---|
| `/health/live`, `/health/ready` | Live is process-only; ready reads the **entire state** and checks session/phone stores. It is not a disk/write or provider health test. |
| `/analytics/opt-out`, `/r/:id`, `/v/:id` | Scoped writes: analytics secret, analytics and/or Android settings properties; each property can grow. |
| `/api/admin/login`, `/logout`, `/me`, `/credentials`, `/directory` | Login reads all users and credentials, not all state; session user is targeted; credentials update uses users and credential map; directory returns all users. Session storage has a separate pool in concurrent mode. |
| `/api/catalog/v1` | Reads all content and ready-content records before projecting/paginating. Response pagination is not database pagination. |
| `/api/ready-content`, `/api/ready-content/:id` | List reads all ready content and items; create/edit/delete use scoped collections. |
| `/api/library`, `/upload`, `/groups`, `/batch`, `/:id`, `/:id/group`, `/:id/integrity`, `/:id/cover-info`, `/:id/audio-info`, `/:id/audio-preview`, `/stats` | Individual file metadata lookup is targeted; listing, group, counts and mutations may load full files/items/history collections. Filesystem updates are not in the DB transaction. Streaming upload is the normal path; old base64 endpoint has a 5 MiB limit. |
| `/api/settings/bots`, `/api/settings/bots/:id`, `/api/settings/sms` | Scoped collections or properties; bots list is whole collection. SMS sending/auth is experimental and requires provider configuration. |
| `/api/android-settings`, `/analytics`, `/banners`, `/banners/:id`, `/header-icon` | Scoped properties and relevant content/file collections; analytics is a single property, not per-event rows. |
| `/api/auth/*` | OTP/session storage selected separately; phone signup scopes users; `/me` targets user id. Rate limits and delivery require production validation. |
| `/api/comments/targets`, `/manage`, `/thread`, `/audit`, `/api/comments`, `/api/reports`, comment reply/moderation and report resolution | Target projection and moderation pages/threads use direct SQL; count/search and recursive threads can be expensive. Legacy whole-list and audit paths still load their relevant entire collections. Mutations load relevant whole collections. |
| `/api/community/comments`, `/mine`, `/comments/:id`, `/reports` | Paginated public comments use direct SQL; legacy no-limit response and `mine` still load relevant entire collections. Comment/report writes use scoped full collections. |
| `/api/users`, `/premium-draw`, `/premium-bulk`, `/:id`, `/:id/premium` | List and most writes load the full users collection; single premium grant uses a targeted row. Draw and bulk grants retain atomicity by locking the relevant collections. |
| `/api/content`, `/api/import`, `/:id`, `/:id/history`, `/:id/workflow`, `/:id/restore`, `/:id/validate`, `/:id/check-links`, `/:id/exports`, `/exports/:id/pack`, `/exports/:id/manifest`, `/convert-draft` | Scoped collection reads/writes, but content, history, files, comments or ready content may still be read wholesale depending on operation. Export and validation do filesystem work; pack export stores a separate manifest for the current Android contract. |
| static GET | Serves files under `public/`; not a data-store query. |

All current direct `mutate(...)` calls in `server.js` now declare a scope or single-user target. Row-store scoped writes still reconstruct and lock all declared collections, and sparse positions reduce ordinary insertion writes rather than making reads O(1). Non-row snapshot and file modes still reconstruct all state. `admin-auth.js` also reads through the configured adapter. Startup and health deliberately retain full consistency reads. Backup, staging/migrations and offline restore intentionally process full logical state.

## Editor and contract inventory

`public/song-editor.js` handles metadata/rights, credits/media, lyrics and token timing, vocabulary/examples/relations/tables, grammar/checks, phrases, four question types, aliases, story/pages/words, highlights and both timelines. JSON fallback preserves unsupported or malformed structures. Tests include schema-field presence, editor interactions, confirmation, round-trip of extensions, story pack validation and async media races; they do **not** establish exhaustive behavioral coverage of all combinations or browser/Android compatibility. Imported `lesson.schema.json`, `draft.schema.json` and highlights fragment remain authoritative; standalone synced-lyrics contract is deferred.

## Deployment blockers and operations

- PostgreSQL storage, OTP and sparse migration are experimental; stop all writers from all versions before offline changes. New collection-lock keys have been appended; do not mix old and new writers, even if older code appears to start. Back up and test restore before any trial.
- PostgreSQL migration/backup/restore tests run against disposable local databases and synthetic files; they do not validate the user's server, real data, production permissions, recovery objectives or disk-failure behavior. Files and DB are not one transaction; sessions/OTP are excluded from backups.
- Benchmarks are synthetic database-only tests, without HTTP/auth/writes, real network or the user's resource constraints. They do not substantiate 4,000 concurrent users or suitability for a 1 vCPU/1 GiB VPS.
- The reviewed Android branch supports direct song `.rdpack` downloads with an HTTPS host allowlist and filename checksum, as well as signed-manifest mode; direct mode has no independent publisher signature and requires a trusted catalog. Android install, API integration, production SMS and payments remain unverified. Pack size target is not demonstrated.
- TLS/reverse proxy, firewall, secrets, monitoring, scheduled protected backups, upgrade/rollback rehearsal, resource and load testing and security review remain deployment work. Do not migrate real data or declare production readiness solely from this scan.
