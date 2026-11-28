# Status Platform — Full-Shape Foundation (media upload development update)

This project contains the customer website, responsive admin dashboard, NestJS API, PostgreSQL foundation and Flutter Android foundation for the Telugu/Hindi HD status product.

## What is included in this development foundation

- Responsive admin upload dashboard at `/admin` for both desktop and mobile browsers.
- Select multiple image/video files using the computer file picker, phone gallery or Files picker; drag-and-drop is supported on desktop.
- Upload progress and per-file error feedback.
- Supported formats in this development build: JPG, PNG, WEBP, GIF, MP4, WEBM and MOV; maximum 150 MB per file.
- Admin metadata: general title, Telugu title, Hindi title, language, category and Free/Premium selection.
- Uploaded media is saved as DRAFT. Admin can preview it, publish it, move it back to Draft or mark it Unavailable.
- Only LIVE uploaded records are returned by the customer content endpoint.
- Customer website renders uploaded images and videos in the content cards.
- Uploaded files and content records survive API restarts using local disk storage and a JSON metadata file.

## Run locally on your computer

Requirements: Node.js 20+, Docker Desktop and (for Android work) Flutter stable.

1. Extract the ZIP.
2. Start PostgreSQL (needed by the wider project foundation):

   ```bash
   docker compose -f infra/docker-compose.yml up -d
   ```

3. Start the API in Terminal 1:

   ```bash
   cd apps/api
   cp .env.example .env
   npm install
   npx prisma generate
   npx prisma migrate dev --name init
   npm run start:dev
   ```

4. Start the website in Terminal 2:

   ```bash
   cd apps/web
   cp .env.example .env.local
   npm install
   npm run dev
   ```

5. Open:
   - Website: http://localhost:3000
   - Admin upload dashboard: http://localhost:3000/admin
   - API health: http://localhost:4000/api/health

6. In Admin, choose one or more files, set metadata, upload them as Draft, preview, then Publish. Refresh the customer website and select the same language to see LIVE media.

## Test from a mobile phone on the same Wi-Fi network

The phone and computer must be on the same Wi-Fi network. Replace `192.168.1.20` below with your computer's actual LAN IPv4 address.

1. In `apps/api/.env`, set:

   ```env
   WEB_ORIGIN=http://localhost:3000,http://192.168.1.20:3000
   PUBLIC_API_URL=http://192.168.1.20:4000/api
   ```

2. In `apps/web/.env.local`, set:

   ```env
   NEXT_PUBLIC_API_URL=http://192.168.1.20:4000/api
   ```

3. Restart both API and web development servers.
4. On the phone, open `http://192.168.1.20:3000/admin`. Choose media from Gallery/Files and upload. If the page cannot connect, check the computer firewall and confirm both devices are on the same Wi-Fi.

## Agreed product rules captured in this ZIP

- Users must never be able to edit the original admin video. They may only add their own overlay layers.
- Free users may personalise and preview eligible content, but may not export, download, save or share the final video without an active eligible subscription.
- These are documented product requirements and acceptance criteria. They are **not yet enforced in the current demo code**; the production editor, entitlement service and secure export pipeline still need to be implemented.
- V1 supports multiple personal photo/video overlays, photo-only background removal, simple animation presets and save/reopen projects. Video background removal and advanced timeline editing are out of scope.
- The QA AI agent is intentionally excluded.

See `docs/PRODUCT_REQUIREMENTS.md`, `docs/EDITOR_AND_ENTITLEMENT_RULES.md`, `docs/ARCHITECTURE_AND_RELEASE_NOTES.md` and `docs/ROADMAP.md` for the full agreed plan.

## Important development limitations — do not deploy this build publicly

This upload implementation is a local development/test adapter, not the production media platform:

- Files are stored in `apps/api/uploads/`; metadata is stored in `apps/api/uploads/content-records.json`. Back up this folder if you need to preserve test uploads.
- Local media URLs are served by the development API. This is not private Cloudflare R2 storage and does not use short-lived signed URLs.
- The admin API currently has no real admin authentication/2FA/RBAC. Anyone who can reach this development API could call the admin endpoints. Restrict it to your local test network only.
- The file type check uses browser/MIME metadata and file extension. Production must inspect file signatures, scan uploads, enforce quotas, and process media safely.
- The local JSON store is a development persistence adapter; production must use PostgreSQL transactions and Cloudflare R2 object storage.
- Firebase OTP/Google authentication, protected media entitlements, real payments, full editor/rendering, production audit persistence, and security testing are not complete.

The storage code is deliberately isolated so it can be replaced with the PostgreSQL + private R2 implementation without changing the basic admin upload experience.
