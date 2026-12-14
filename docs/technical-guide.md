# Technical and maintenance guide

## Where to look

| Area | File |
| --- | --- |
| Calendar and sheet picker | `src/Calendar.tsx` |
| Editor, reader, autosave, sharing, and print actions | `src/main.tsx` |
| Types, time ordering, validation and snapshot encoding | `src/model.ts` |
| Unit tests for the model | `src/model.test.ts` |
| Mobile and print layouts | `src/style.css` |
| Local container | `Dockerfile`, `compose.yaml` |
| CI and hosting | `.github/workflows/ci.yml`, `vercel.json` |

![System architecture](draw.io/Set_Call_Architecture.png)
The calendar groups saved sheets by shoot date. Each sheet keeps its own roster and scenes; preview, sharing and printing use only the selected sheet.

| Diagram | Preview | Editable source |
| --- | --- | --- |
| System architecture | [PNG](draw.io/Set_Call_Architecture.png) | [Draw.io](draw.io/Set_Call_Architecture.drawio) |
| User journey | [PNG](draw.io/Set_Call_User_Journey.png) | [Draw.io](draw.io/Set_Call_User_Journey.drawio) |
| Tests and release | [PNG](draw.io/Set_Call_Test_and_Release.png) | [Draw.io](draw.io/Set_Call_Test_and_Release.drawio) |

## State and data

The client keeps a browser workspace with independently keyed sheets. A sheet has an optional display name plus `date` (YYYY-MM-DD), `location`, `call` (HH:mm), and arrays of cast and scene rows with stable IDs. Scenes optionally override the shoot location and reference the cast roster by ID. Removing a cast row clears its scene references. Both lists sort a copy for display; equal times keep insertion order. Empty time inputs display at the end. A cast call before crew call is valid. Overnight schedules are not modeled.

The workspace saves under `set-call:workspace:v2` in localStorage. If that key is absent, the previous `set-call:v1` draft is loaded as a single calendar entry; the original is not deleted. The workspace key permits up to 180 sheets, subject to browser quota. The editor accepts incomplete fields to let people work incrementally. Output actions require a valid date, location, general call and complete entered rows. Startup checks the saved structure at runtime. Browser data is scoped to origin, so localhost and production are separate. There is no server-side calendar sync. Before a write, the app rereads local storage and applies only the selected sheet change. It rejects edits or deletes when another tab has already changed that same sheet. This protects against stale tabs; localStorage does not provide an atomic multi-tab transaction.

A snapshot is versioned JSON encoded as URL-safe Base64 after `#sheet=`. It contains a creation timestamp and the sheet. The receiver validates it before use. Snapshot data now includes optional scene locations and cast IDs; links shared by the earlier app still open. Limits protect against overly long URLs and malformed data. The fragment is not part of the page request, but it is neither secret nor revocable. Snapshot mode never overwrites the local draft. The print button calls the browser’s print dialog; the matching print stylesheet hides controls and keeps the sheet readable.

## Build and release

1. Use Node 24 and `npm ci`. Run `npm test`, then `npm run build`.
2. For the Mac container, start Docker Desktop. Run `docker compose up --build -d`; open `http://localhost:8080`. This builds the host-native image `set-call:local`; no registry is needed. Check `docker compose logs web` if it fails. Stop it with `docker compose down`.
3. Push a feature branch and open a pull request. GitHub Actions installs locked dependencies, runs Vitest and type/build checks, and probes the Compose container. Configure the `verify` check as required on `main`.
4. In Vercel, import the repository as Vite; production branch `main`, build `npm run build`, output `dist`. A merge into `main` deploys automatically after the Git integration is configured. Vercel serves the static app, not the Docker image.
5. Check the exact stable production URL signed out on a phone. Open the sample, edit, preview, refresh, and compare times. Open any snapshot in a fresh browser session. Check the print output and verify the repo is public. An HTTP smoke alone only proves the container answers.

## Maintain it

Run the checks after changing the model or layout. If you change a stored field, preserve old drafts with a migration or bump the key and explain the change. If you change the snapshot format, keep a reader for old versions or display a clear unsupported-version error. Update the user guide and diagrams when they no longer match. Record the commit, browser/device, and result in the test notes. Revert a broken production commit through a pull request so the repository and the deployed app agree.
