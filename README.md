# Fieldnotes · Berth blog

A Bun / TanStack Start / React / Tailwind blog template for [Berth](https://github.com/evumi/berth). Includes a paginated SSR journal, article metadata, RSS, email OTP sign-in, a protected writing studio, published/draft states, and S3 image uploads. Licensed under Apache-2.0 (see [LICENSE](LICENSE) and [NOTICE](NOTICE)); the pinned editor's MIT notice is in [licenses/editor-widget.txt](licenses/editor-widget.txt).

## Local development

Use Bun **1.4.3**, matching Berth’s Worker build/runtime and CI. Generate and update `bun.lock` with this version; newer Bun releases can write a lockfile format that the platform cannot read. From this directory:

```sh
bun install --frozen-lockfile
cp .env.example .env
# Set BETTER_AUTH_SECRET to a random string of at least 32 characters.
# Set ADMIN_EMAILS to your email (comma-separated for multiple writers).
bun run db:migrate
bun run db:seed
NODE_ENV=development bun run dev --port 3121
```

Open http://localhost:3121, then `/login`. Request a six-digit code; without Resend, codes appear only when `NODE_ENV=development` in the server terminal. A verified session and the current `ADMIN_EMAILS` list are checked on every admin read, mutation, and upload-signing request. The stored role is not the authority: removing an email immediately revokes studio access for existing sessions. Readers never need accounts.

The seed is idempotent and adds three example articles. Local data uses `file:local.db`; this database and `.env` are ignored by Git. Bun loads `.env`; use Bun to launch commands. Do not put secrets into `VITE_*` variables, which are public build-time values.

```sh
bun run build
bun run typecheck
bun test
# Optional standalone production server (not used by Berth's Worker runner):
NODE_ENV=production bun run start
```

The tests create a fresh disposable database, apply migrations, exercise the production fetch export, check draft isolation/SSR/RSS/admin redirects, complete an OTP login, verify immediate admin revocation, and reject unauthorized upload signing. Build before running tests. The production server entry is `dist/server/server.js` with default `{ fetch }`; static assets are in `dist/client`.

## Writing

The studio is at `/admin`. Create an entry, add a title and description, then save as draft or select Published and save. Change back to Draft and save to unpublish. Delete asks for confirmation. Slugs are normalized, uniquely constrained in the database, and conflicting slugs receive a random suffix; changing a slug does not redirect the old address. The studio lists the 500 most recently edited entries.

Content uses Slate JSON, limited to 500,000 JSON characters, 10,000 nodes and 20 levels. The article renderer handles text formatting, headings, links, images, lists, tables, quotes and code, with Shiki highlighting for JavaScript, TypeScript and shell. Drawings and Mermaid are intentionally not rendered. URLs reject active protocols and ambiguous slash forms.

The authenticated editor loads `virgoone/editor-widget` at commit `1311077aea7a23eb8839f72daed5cead6acd4a1a` from jsDelivr. `VITE_EDITOR_WIDGET_URL` can point to a self-hosted copy; preserve the widget's accompanying assets and license. Loading or registration failures time out after 15 seconds and expose a validated Slate JSON editor. Invalid fallback JSON disables saving. The widget itself is a third-party full editor bundle; unsupported drawing features may still appear in its toolbar, but public articles never import its drawing renderers.

## Berth deployment

1. Create a Git full-stack Worker from this repository and select **libSQL** storage at service creation. Link a libSQL database in each environment. Use `http://<database-service>:8080` for Berth's non-TLS sqld; the link supplies `LIBSQL_URL` / `LIBSQL_AUTH_TOKEN`.
2. Set `BETTER_AUTH_SECRET`, `ADMIN_EMAILS`, `RESEND_API_KEY`, and `EMAIL_FROM`. Use a verified sending domain in Resend. Outside explicit development mode, missing email configuration fails closed and never logs OTPs. `BERTH_PUBLIC_URL` supplies the auth origin; `BETTER_AUTH_URL` may override it. Redeploy when changing origins.
3. The checked-in `berth.json` enables KV and storage, creates/binds the `media` bucket with write permission, builds the app, and runs `db:migrate` before deployment. Configure Worker resources separately (512 MiB recommended). Database and memory fields do not belong in the worker declaration.
4. **Separately configure the media bucket as public**, attach a public download domain, and set `S3_PUBLIC_URL_BASE` to that HTTPS origin/path (without a trailing slash). Public access/domain and CORS are platform settings, not supported bucket fields in `berth.json`.
5. Configure bucket CORS to allow your exact preview/production origins, PUT/GET/HEAD methods, and the `Content-Type` header (expose ETag if your object store requires it). Each environment should use separate bindings and data. The signing request is same-origin, admin-only and returns a five-minute PUT URL; file bytes go directly to storage.
6. Deploy preview, verify email, image upload and editor loading, then promote to production.

The S3 binding supplies `BERTH_S3_ENDPOINT`, `BERTH_S3_REGION`, `BERTH_S3_BUCKET`, `BERTH_S3_ACCESS_KEY_ID`, and `BERTH_S3_SECRET_ACCESS_KEY`. Images are PNG/JPEG/WebP/GIF with a declared maximum of 8 MiB. SVG is excluded. Presigned PUT does not enforce byte size at the storage layer, so configure bucket quotas and lifecycle cleanup for unused uploads. Deleted posts do not delete shared media.

`/api/upload` implements the pinned widget's `@better-upload/client@3.0.4` single-file protocol (`route: commons`, response `files[].signedUrl` and `files[].file.objectInfo.key`); the cover uploader uses the same client and endpoint. It is not a generic arbitrary-key signing service.

`@evumi/better-auth-berth@0.1.2` is consumed from npm through its real `withBerth`, `createBerthDrizzle`, and `createBerthS3` APIs. Its published Drizzle import also loads its Kysely module, so the Kysely peers are installed even though application queries use Drizzle. With no KV binding, database rate-limit storage uses the included `rateLimit` table.

Public pages/feed allow a 60-second cache and 600-second stale window; published content may remain cached briefly after unpublishing. Admin pages and signing responses use no-store. No analytics, ads, personal assets, original deployment workflows or legacy data imports are included.

## Verification limits

Local automated tests do not substitute for real Resend delivery, Berth KV, remote sqld, bucket CORS/public-domain setup or S3 uploads. These require your deployment credentials. The editor CDN and mobile layout should also be checked in the browser before publishing. CI installs the lockfile, migrates/seeds, builds, typechecks, and runs integration tests.

## License

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
