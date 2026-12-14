# Verification

- Node 24: 16 Vitest checks pass. Covers time ordering, ties, invalid fields, early cast call, malformed data, Unicode snapshot round-trip, calendar grouping, legacy drafts and links, scene membership, cast removal, confirmed-delete data rules, and month boundaries.
- TypeScript and Vite production build: pass.
- Fresh Chromium contexts, 390 px and 320 px: verified initial order, edit, add/remove cast, refresh, invalid fields/links, snapshot read-only mode, and a separate browser retaining its own draft state. Generated a PDF using browser print CSS and checked the call and scene content. This was a self-check, not an independent user test.
- Docker Desktop on the owner’s M3: not run here. Follow the Mac smoke checklist below.
- GitHub Actions and signed-out Vercel release: verify after publishing; no status is claimed before then.

- Calendar build local browser check: both same-day sheets survive refresh; scene-specific cast and locations persist, migrate and transfer correctly.

## Mac smoke checklist

1. Run `npm ci && npm test`; expect 16 passing tests.
2. Run `docker compose up --build -d` after opening Docker Desktop.
3. At `http://localhost:8080`, open the Main unit sample and confirm **Stage B** and a 07:00 general call. Mira’s call should be 06:40. Scene 12 should initially come before 4A even though 4A was entered first.
4. Change a time, preview, and refresh. Confirm the order changes and the edit survives.
5. Create a second sheet on the same date, refresh, and confirm both are listed. Check that each scene shows only its assigned people.
6. From the public site, copy a snapshot and open it in an independent browser. A localhost link is for the same machine only. Check PDF output with **Print / Save PDF**.
7. Stop the local service with `docker compose down`.
