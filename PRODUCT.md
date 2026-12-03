# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Primary: members of the general public who visit to explore the 12A2 class yearbook.
- Secondary: students and teachers contributing memories, and the administrator reviewing submissions.

## Product Purpose

Preserve and share the photos, videos, and written memories of class 12A2, school years 2023–2026. Success means visitors can revisit the class's memories and contribute material for the archive.

## Positioning

A digital yearbook for one graduating class that combines its written memories with a browsable photo and video archive and a moderated contribution flow.

## Operating Context

Visitors browse the static website, open the album, filter media, and submit photos or videos. Submissions are staged for an administrator to review, edit, approve, or reject. Approved media moves to the main media repository; rejected media is removed.

## Capabilities and Constraints

- The public site is a static website hosted through GitHub Pages; media contribution and moderation use a Cloudflare Worker.
- The public pages and worker are maintained in separate repositories; the media archive and temporary submissions are also stored in separate repositories.
- Preserve existing content, media data, IDs, JavaScript hooks, album and viewer behavior, filtering, pagination, upload, and moderation workflows during visual work.
- The existing implementation uses plain HTML, CSS, and JavaScript. No framework or additional visual dependency is required.
- Administrative review is a distinct workflow from public browsing and submission.

## Brand Commitments

- The yearbook represents class 12A2, school years 2023–2026.
- The existing classroom and class identity imagery are established project assets and must not be replaced with invented or unverified assets.

## Evidence on Hand

- Public site content and interaction hooks: `index.html`, `script.js`, and `setting.js`.
- Administrative review surface: `admin.html`, `admin.js`, and `admin.css`.
- Public media catalog: `data/media.json`.
- Contribution and moderation service: `cloudflare worker/worker.js`.

## Product Principles

- Preserve the class's real memories and original contributions.
- Make browsing and contributing understandable to first-time visitors.
- Keep review decisions explicit and controlled by an administrator.
- Treat the existing content and media as the source of truth.
- Preserve the static-site and worker-based operating model.
