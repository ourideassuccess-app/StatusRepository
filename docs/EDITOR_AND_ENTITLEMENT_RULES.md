# Editor and Export Access — Enforced Rules

This is the implementation contract for the customer editor. It supplements `PRODUCT_REQUIREMENTS.md`.

## Immutable source asset

A project references an admin-owned content ID and immutable media asset/version ID. The client may not submit a replacement source ID or source-edit operations. The server loads the canonical source reference from the content record. Project updates only accept user-owned overlay layers and permitted presentation settings.

Reject attempts to mutate source fields such as `sourceMediaId`, `sourceVersion`, `sourceDuration`, `sourceAudio`, `sourceTrim`, `sourceCrop`, `sourceMuted`, `sourcePlaybackRate`, `sourceDeleted` or equivalent fields. Do not expose source-layer delete/replace/trim/audio controls in the UI. Tests must prove that crafted API requests cannot modify the source.

## Layer permissions

| Layer | Owner | User may change? | User may delete? |
|---|---|---:|---:|
| Admin source image/video | Platform/admin | No destructive changes | No |
| Personal photo | User | Yes | Yes |
| Personal video overlay | User | Yes | Yes |
| Personal text/name | User | Yes | Yes |

Allowed user-layer changes: position, scale/dimensions, rotation, opacity, z-order, supported animation preset/speed, replace/remove, and text content/style. V1 personal media overlays span the full base-video duration.

## Export authorization flow

1. User requests export for a saved project.
2. API authenticates user and loads the project from the database.
3. API verifies project ownership and that the referenced admin content remains LIVE and exportable.
4. API checks the authoritative entitlement service for an active subscription or explicitly configured export entitlement.
5. If not entitled, return a clear subscription-required response and do not create an export job or expose an output file.
6. If entitled, create a scoped render job and render using the canonical locked source plus validated user overlay layers.
7. Before returning the output, re-check entitlement and ownership; issue a short-lived signed download URL or stream through an authorised endpoint.
8. Share action uses the same authorised output. No public permanent output URLs.

## UI states

Free user: editor and preview are available for eligible content; final Export/Download/Share actions show a subscription-required prompt and do not run. Active eligible subscriber: actions are enabled only after the backend confirms access. Expired/refunded/revoked: new exports and downloads are denied.

## Minimum acceptance tests

- User cannot trim/crop/replace/delete/mute/change speed or audio of the admin source video.
- User cannot remove or replace the admin source by editing project JSON or calling the API directly.
- Multiple personal photo/video layers can be added, edited, reordered and removed.
- Background removal applies to photos only and original uploaded photo is retained for redo.
- Photo/video overlays appear for the full base-video duration in V1.
- Free user can preview but cannot start final export, download an output, or share a final output.
- Free user cannot bypass the restriction with direct API calls, guessed URLs, cached output references or another user's render ID.
- Active subscriber can export only their own project and receives an authorised output.
- Expired/refunded/revoked subscription blocks subsequent export/download requests.
- An individual content purchase does not grant export unless its entitlement explicitly says so.
- Project save/reopen preserves all user layers and cannot alter the canonical source asset.
