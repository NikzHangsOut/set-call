# Verification

- Node 24: 18 Vitest checks pass. Covers time ordering, ties, invalid fields, early cast call, malformed data, Unicode snapshot round-trip, calendar grouping, legacy drafts and links, scene membership, cast removal, confirmed deletion, stale-tab conflicts, preserving unrelated sheets, and month boundaries.
- TypeScript and Vite production build: pass.
- Fresh Chromium contexts, 390 px and 320 px: verified initial order, edit, add/remove cast, refresh, invalid fields/links, snapshot read-only mode, and a separate browser retaining its own draft state. Generated a PDF using browser print CSS and checked the call and scene content. This was a self-check, not an independent user test.
- Docker Desktop on the owner’s M3: not run here. Follow the Mac smoke checklist below.
- See the [GitHub Actions CI runs on main](https://github.com/NikzHangsOut/set-call/actions/workflows/ci.yml?query=branch%3Amain) and the [public Vercel site](https://set-call-nu.vercel.app/). The CI container smoke checks the HTTP response; browser checks are separate.

- Local release browser check: sample and create actions are visible on mobile; sheets created in a second tab survive saves to a different sheet, and conflicting saves are rejected. Same-day sheets, assignments, and snapshot sharing continue to work.

## Mac smoke checklist

1. Run `npm ci && npm test`; expect 18 passing tests.
2. Run `docker compose up --build -d` after opening Docker Desktop.
3. At `http://localhost:8080`, open the Main unit sample and confirm **Stage B** and a 07:00 general call. Mira’s call should be 06:40. Scene 12 should initially come before 4A even though 4A was entered first.
4. Change a time, preview, and refresh. Confirm the order changes and the edit survives.
5. Create a second sheet on the same date, refresh, and confirm both are listed. Check that each scene shows only its assigned people.
6. Open the same draft in two tabs. Change it in one and verify the other warns instead of overwriting.
7. From the public site, copy a snapshot and open it in an independent browser. A localhost link is for the same machine only. Check PDF output with **Print / Save PDF**.
8. Stop the local service with `docker compose down`.
