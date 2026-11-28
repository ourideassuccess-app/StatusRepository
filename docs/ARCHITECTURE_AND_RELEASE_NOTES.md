# Architecture Direction and Release Notes

## Target architecture

- Mobile: Flutter (Android first; iOS later).
- Website/admin: Next.js + React, responsive desktop/mobile browser UI.
- API: Node.js + NestJS.
- Database: PostgreSQL with Prisma.
- Production media: private Cloudflare R2 buckets + Cloudflare CDN; signed access URLs.
- Identity: Firebase Authentication as the initial provider, with backend token verification and a replaceable provider interface.
- Website payments: Razorpay where allowed; Android Google Play Billing where required; Apple IAP for iOS where required.
- Notifications: Firebase Cloud Messaging.
- Source control and collaboration: GitHub, VS Code and AI coding assistant.

A single central backend/database owns accounts, content, projects, purchases and entitlements. Web and mobile clients must not implement separate business rules for source locking or export access.

## Storage and rendering boundaries

PostgreSQL stores metadata and object references. Media binaries belong in object storage. Keep separate object namespaces for admin originals, processed media, thumbnails, previews, user uploads, user-generated exports and temporary render files. Keep the local-disk development adapter replaceable by an R2 adapter without redesigning the admin workflow.

Rendering should be device-side by default for V1 where supported. Keep a provider interface so cloud rendering can be added later. Shared project/layer data model and animation preset definitions must be used by web and Flutter implementations.

## Development ZIP contents and honest status

This ZIP is an incremental development foundation, not a production-ready complete application. It includes:
- Existing customer website/API/Flutter starter structure.
- Responsive admin upload dashboard and local development media persistence from the previous media-upload build.
- Product requirements, editor/export access contract, target architecture and roadmap documents that record the complete agreed direction.

Not yet implemented in this foundation: production authentication/2FA/RBAC, private R2 storage, complete editor and gestures, photo background removal, HD video renderer, subscription/payment verification, server-side export gating, full audit persistence, production security controls and app-store deployment. The latest immutable-source and subscription-only export rules are requirements for the implementation; they are not falsely represented as already enforced by the current demo code.

The local upload demo is for local development only. Do not expose it publicly or use it for real customer data/payments until authentication, storage security, file validation/scanning, persistence, entitlement checks and security review are implemented.

## No QA AI agent

This project deliberately excludes the previously discussed QA AI agent. Conventional automated tests and security tests are still required during implementation.
