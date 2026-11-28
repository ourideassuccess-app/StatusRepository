# Product Requirements — Telugu/Hindi HD Status Platform

**Document status:** Approved product direction and implementation requirements. This document is a specification, not a claim that every feature is already implemented.

## 1. Product vision

A subscription-based platform for Telugu and Hindi speakers in India and worldwide. Users choose an admin-created status, personalise it with their own media and text, preview it, and (with an eligible active paid entitlement) export it in HD and share it to WhatsApp or other supported apps.

**Core journey:** Choose a Status → Add Your Photo or Name → Preview → Subscribe/verify entitlement → Save in HD → Share.

- Initial languages: Telugu and Hindi; architecture must allow more languages.
- No advertisements.
- Responsive website/PWA and Android app use the same backend, account, content catalogue, projects and entitlement rules. iOS can be added later.
- Login is required before users can view status content.
- Main content categories include festivals, birthdays, anniversaries, motivation, devotional, quotes, good morning/night, special occasions and trending content.

## 2. Non-negotiable original-content protection

Admin-uploaded source content is immutable from the customer editor's perspective.

For an admin video, the user MUST NOT be able to trim, crop, cut, replace, delete, mute, change audio, alter duration, change playback speed, change its original effects, or otherwise edit the original video. The admin video is a locked background/source layer. The user may add separate personal overlay layers only.

The same principle applies to admin-provided image backgrounds: preserve the original source and do not let personalisation overwrite it. Any allowed display fitting (such as contain/cover in the preview renderer) must not destructively modify the stored source.

Enforce this in the data model, API and renderer, not merely by hiding controls. The backend must reject client project updates that attempt to modify or remove the protected source asset. The renderer must always use the canonical admin asset/version.

## 3. Free-user and subscriber access policy

### Free users may
- Log in and browse/view content permitted by the catalogue's free-preview policy.
- Open the editor for eligible content.
- Add multiple personal photos and videos as overlays, add text/name, adjust permitted layer properties, apply supported simple effects and preview the composition.
- Save an editing project for later reopening, subject to account/storage limits.

### Free users may NOT
- Download, save, export, render-to-file, or share the final personalised video.
- Obtain a final output through a direct API endpoint, guessed URL, cached job result or unprotected storage object.

### Active eligible subscribers may
- Export/download the final HD video and use the platform's share action, after server-side entitlement verification.
- Use other paid features enabled by the configured plan or content entitlement.

### Enforcement requirements
- The backend is authoritative. A hidden/disabled UI button is not sufficient.
- Verify the user's current entitlement at project-export creation and again before issuing any output download/share URL.
- Protect render-job status/results and media URLs. Use private storage and short-lived signed URLs, scoped to the user and output.
- Expired, cancelled, refunded or revoked entitlements must stop future exports. Do not assume that a previously issued long-lived URL remains authorised.
- Do not provide a free-user workaround through public media URLs, browser cache, debug endpoints or mobile local file paths.
- Preview is not an export. Preview may be rendered in-memory/streamed for editing, but it must not expose an unrestricted downloadable final file.
- Share must use the authorised final output. The share control must not bypass export entitlement checks.
- Individual content purchase does not automatically grant export rights unless the admin explicitly configures that product/entitlement to include export access.

## 4. Personalisation editor — Version 1

### Source and layers
- The admin's original image/video is the locked base layer.
- Users can add multiple personal photo layers and multiple personal video layers.
- Photo background removal is supported in V1; video background removal is explicitly out of scope for V1.
- Background removal is applied to each personal photo individually. Keep the original uploaded photo so the user can redo the removal or restore it.
- Add a name or custom text. Text controls include font, size, colour, alignment, position and rotation.
- Users can move, resize, rotate, adjust opacity, remove/replace, reorder (bring forward/send backward) and animate their own layers.
- The personal photo/video overlays remain visible for the full duration of the admin video in V1. No advanced timeline/keyframe editing in V1.
- Admin source layer cannot be selected for destructive editing and cannot be moved, deleted, replaced, trimmed or altered by the user.

### Interaction
- Android: finger drag, pinch-to-resize and rotate gestures; handles and accessible controls for precise adjustments.
- Web: mouse/touch drag, resize/rotate handles and keyboard-accessible controls where practical.
- Save project and reopen it later, preserving layer order and settings.
- Preview the full composition before export.

### Simple animation presets
Fade, Zoom, Slide, Bounce, Rotate and Glow/Pulse. Provide simple speed controls. Use shared preset definitions and consistent behaviour across web and mobile; do not introduce a complex timeline in V1.

### Layer data model
Each user layer should store at minimum: stable layer ID, type, source media reference, x/y position, width/height or scale, rotation, opacity, z-index, animation preset and animation speed. Text layers additionally store text and style. The locked admin source reference/version is stored separately and cannot be replaced by client-supplied values.

### Rendering and output
- Target portrait output: 1080 × 1920 (9:16), subject to source/device/browser capability.
- Video output: MP4 where supported; image output: high-quality JPEG or PNG.
- Preserve admin-provided audio by default. User overlays must not alter the original audio track in V1.
- Prefer device-side rendering: Android native media APIs, iOS AVFoundation when iOS is introduced, and browser Canvas/WebCodecs/Web Workers where supported. Keep a rendering abstraction for future cloud rendering.
- Handle low-memory devices, unsupported codecs, large source files, interrupted exports and insufficient storage. Provide a safe lower-resolution fallback when required and clearly label output resolution.
- Keep temporary render files separate from source content and clean them up safely.
- Do not claim guaranteed 1080p if device/browser/source limitations prevent it.

## 5. Admin content management

A single responsive web admin dashboard works on desktop and mobile browsers; a separate native admin Android app is not required for V1.

- Desktop: normal file picker, multi-select and drag/drop.
- Mobile browser: Gallery/Files selection and camera where browser permissions support it.
- Upload one or many image/video files; show progress and per-file errors.
- Metadata: title, Telugu title, Hindi title, language, category, tags, thumbnail, free/premium, subscription eligibility and individual price where applicable.
- States: DRAFT, LIVE and UNAVAILABLE. Only LIVE content is visible to customers; UNAVAILABLE must be blocked by backend access checks.
- Admin can preview before publishing; explicit confirmation required before changing to LIVE.
- Support edit metadata, replace media with version history, delete under controlled policy, schedule, republish, bulk upload and bulk publish after review.
- Audit log: actor, role, action, old/new status, content ID and timestamp.
- Pipeline: upload → validate → process/thumbnail → admin preview → publish → authorised customer access.
- Development may use local disk/JSON adapter. Production must use PostgreSQL metadata and private Cloudflare R2 object storage with short-lived signed URLs.

## 6. Accounts, identity and languages

- Firebase Authentication provider abstraction for phone OTP and Google sign-in is the planned starting point; verify tokens on the backend.
- Keep identity provider replaceable.
- User profile includes preferred language and account settings.
- Protect account sessions, support logout/revocation and account deletion workflows.
- Telugu/Hindi content translations should be stored independently from generic content metadata.

## 7. Subscription, offers and payments

Admin-configurable indicative plans (not hard-coded in clients):
- Monthly: regular ₹99; first-time offer ₹49.
- Annual: regular ₹499; first-time offer ₹299.
- Promotional examples such as FREE30 for 30 days, with configurable start/end, eligibility, redemption caps, per-user limits, active/inactive state and redemption history.
- Admin can create/change offers without app code changes. Validate applicable store and consumer-protection rules before publishing an offer.
- Do not silently convert free access to paid renewal. Any recurring renewal must have clear disclosure and legally/store-compliant user consent.
- Individual content purchases may be offered; entitlement mapping must explicitly define what each purchase unlocks.

Payment architecture:
- Website: Razorpay where permitted and appropriate.
- Android: Google Play Billing where required by current Play policies; assess any applicable India/territory alternative billing programme before use.
- iOS (future): Apple In-App Purchase where required.
- A website purchase must be recognised in the app after login through a shared backend entitlement model, subject to applicable store rules.
- Backend verifies all payment states. Never trust a frontend success callback.
- Razorpay: server-created order and amount, signature validation, captured-state verification, raw-body HMAC webhook validation, idempotency, event IDs, retries, reconciliation and audit.
- Google/Apple: server-side purchase/subscription validation; process renewals, refunds, cancellations, expiry, grace periods and restore.
- Never store card numbers, CVV or bank credentials.

Unified entitlement fields should include user ID, product/plan, provider, transaction ID, status, start/end, renewal state and refund/cancellation state. Export permission must be derived from verified entitlements.

## 8. Website/PWA and mobile parity

The website is a full user alternative, not just a marketing page. It should support login, browse, preview, personalisation, browser rendering where supported, HD download/share for entitled users, purchases where permitted, profile, favourites/history and subscription status. The Android app and website share content, account, project format and entitlement rules.

## 9. Security and privacy requirements

- HTTPS everywhere; secrets only in server-side secret management.
- Authentication and authorisation on every protected API. Enforce RBAC, ownership and least privilege; prevent IDOR/BOLA.
- Admin mandatory 2FA, strong authentication, roles, least privilege, session expiry, reauthentication for sensitive actions, audit logs and session revocation.
- Validate input, rate-limit endpoints, limit request sizes, secure errors, version APIs and log security events.
- Protect against SQL injection, XSS, CSRF, brute force, credential stuffing, API abuse, scraping and DDoS.
- Follow OWASP API Security Top 10; use Cloudflare DNS/CDN/WAF/DDoS/bot controls/rate limits/Turnstile as appropriate.
- Upload security: inspect MIME and file signatures, enforce size/duration/codec quotas, reject executable content, generate safe object names, prevent path traversal, scan files and isolate user uploads.
- Private R2 buckets; no public permanent URLs for protected media. Short-lived, user-scoped signed URLs only after entitlement check.
- Database TLS, least-privilege DB roles, backups and tested restore process.
- Android: no backend secrets in app, secure token storage, obfuscation and integrity signals; FLAG_SECURE for protected screens where appropriate.
- Website: secure HttpOnly/SameSite cookies, CSRF protection where applicable, CSP, protected files, account-enumeration controls and anti-scraping.
- Monitor failed logins, suspicious sessions/downloads/payments, admin activity, storage/API errors and backup failures. Incident response includes session revocation, admin disablement and credential rotation.
- Before launch: vulnerability scanning, API/payment manipulation tests, cross-user file access checks, admin permission tests, upload security tests, mobile/web testing and qualified penetration test. No payment launch with critical vulnerabilities.
- Screenshot/recording prevention is limited: browsers cannot reliably block screenshots; Android secure-window flags block many screenshots; iOS has no universal prevention; external cameras cannot be prevented. Use dynamic user-specific watermarking, signed links, rate limits and bulk-download anomaly detection as deterrents.

## 10. Planned database domains

Users, UserProfiles, Languages, Categories, Content, ContentFiles, ContentTranslations, ContentTags, ContentStatusHistory, SubscriptionPlans, Subscriptions, Entitlements, Payments, PaymentProviders, IndividualPurchases, PromotionalCodes, PromotionalRedemptions, Downloads, Favourites, Notifications, AdminUsers, AdminRoles, AdminPermissions, AuditLogs, UserUploadedPhotos, PersonalisationProjects, RenderJobs, Refunds, UserSessions and SecurityEvents. Referral programme can be added later.

PostgreSQL stores metadata and references, not the media binaries. Keep modular adapters for storage, authentication, billing, notifications and rendering. Separate object namespaces for originals, processed videos, images, thumbnails, previews, user photos, personalised outputs and temporary files.

## 11. Implementation phases

1. Architecture, ERD, GitHub workflow, backend, auth, language model and admin login.
2. Content system, secure admin upload/processing, categories, status workflow and customer browsing.
3. Personalisation: shared layer model, web editor, Android editor, photo background removal, text, gestures, presets, preview and HD export with subscription gating.
4. Website/PWA parity: login, browse, personalise, browser rendering, responsive download/share flow.
5. Commerce: Razorpay, Play Billing, future Apple IAP, subscriptions, offers, promo codes, individual purchases and unified entitlements.
6. Notifications, analytics, favourites/history and account controls.
7. Security hardening, performance, device compatibility, penetration testing and restore drills.
8. Production deployment: database, private object storage, CDN/WAF, domain/SSL, monitoring, website and app releases.

## 12. Cost planning requirement

Before production commitments, prepare explicit estimates for development/test, launch, 1k, 10k, 50k and 100k monthly active users. Break down storage, bandwidth/egress, database, hosting, OTP, notifications, payment fees, rendering, monitoring and backups. State assumptions, free-tier limits, growth drivers and usage alerts/caps. Recheck provider pricing at implementation time; do not treat any estimate as a current quote.

## 13. Version 1 scope decisions

- Photo background removal: YES.
- Video background removal: NO.
- Multiple personal photo and video overlays: YES.
- Simple animation presets: YES.
- Advanced timeline/keyframe editing: NO.
- Original admin video editing: NEVER allowed for end users.
- Final video download/export/share without an active eligible subscription: NEVER allowed.
- Responsive web admin dashboard: YES; separate native admin app: NO.
- QA AI agent: NOT included. Normal automated software tests remain part of responsible development.
