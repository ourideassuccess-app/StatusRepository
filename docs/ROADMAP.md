# Product implementation roadmap

The complete agreed requirements are in `PRODUCT_REQUIREMENTS.md`; the hard editor/export rules are in `EDITOR_AND_ENTITLEMENT_RULES.md`.

1. **Architecture and identity:** ERD, GitHub workflow, backend, PostgreSQL, authentication, language model, admin login, 2FA and RBAC.
2. **Content/admin:** secure multi-file upload from desktop/mobile browsers, validation/scanning, thumbnails, categories, translations, DRAFT/LIVE/UNAVAILABLE workflow, preview, scheduling, bulk review/publish and audit history. Production storage uses private Cloudflare R2.
3. **Shared editor foundation:** immutable admin source reference, shared layer/project model and shared animation preset definitions.
4. **Web editor:** multiple photo/video overlays, photo-only background removal, text, mouse/touch gestures, layer ordering, simple animations, save/reopen and preview.
5. **Android editor:** matching layer model and gestures, photo-only background removal, preview and device-side rendering.
6. **Export controls:** HD image/video rendering, preserve admin audio, low-memory handling, MP4/JPEG/PNG output, and server-side subscription entitlement checks before export/download/share. Free users can preview but cannot export, download or share final video. Original admin video remains uneditable.
7. **Website/PWA parity:** login, browse, personalise, browser rendering where supported, purchases where permitted, project history and entitled downloads/share.
8. **Commerce:** configurable plans/offers/promo codes, Razorpay webhooks, Google Play and Apple IAP server validation, unified entitlements, refunds/cancellations/restore and explicit individual-purchase rights.
9. **Production readiness:** notifications, analytics, account deletion, policies, backups/restore drills, monitoring, WAF, vulnerability assessment, penetration test and store releases.

Website screenshot/recording cannot be reliably blocked. Use dynamic watermarking, signed links and abuse detection as deterrents. Android secure-window flags can block many screenshots; iOS has no universal screenshot-blocking mechanism.
