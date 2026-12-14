# Technical and maintenance guide

## Where to look

| Area | File |
| --- | --- |
| Editor, reader, autosave, sharing, and print actions | `src/main.tsx` |
| Types, time ordering, validation and snapshot encoding | `src/model.ts` |
| Unit tests for the model | `src/model.test.ts` |
| Mobile and print layouts | `src/style.css` |
| Local container | `Dockerfile`, `compose.yaml` |
| CI and hosting | `.github/workflows/ci.yml`, `vercel.json` |

![System architecture](draw.io/Set_Call_Architecture.png)
[Editable architecture](draw.io/Set_Call_Architecture.drawio) · [Editable user journey](draw.io/Set_Call_User_Journey.drawio) · [Editable release flow](draw.io/Set_Call_Test_and_Release.drawio)

## State and data

The client keeps one typed draft: `date` (YYYY-MM-DD), `location`, `call` (HH:mm), and arrays of cast and scene rows with stable IDs. Both lists sort a copy for display; equal times keep insertion order. Empty time inputs display at the end. A cast call before crew call is valid. Overnight schedules are not modeled.

Drafts save under `set-call:v1` in localStorage. The editor accepts incomplete fields to let people work incrementally. Output actions require a valid date, location, general call and complete entered rows. Startup checks the saved structure at runtime. Browser data is scoped to origin, so localhost and production are separate.

A snapshot is versioned JSON encoded as URL-safe Base64 after `#sheet=`. It contains a creation timestamp and the sheet. The receiver validates it before use. Limits protect against overly long URLs and malformed data. The fragment is not part of the page request, but it is neither secret nor revocable. Snapshot mode never overwrites the local draft. The print button calls the browser’s print dialog; the matching print stylesheet hides controls and keeps the sheet readable.

## Build and release

1. Use Node 24 and `npm ci`. Run `npm test`, then `npm run build`.
2. For the Mac container, start Docker Desktop. Run `docker compose up --build -d`; open `http://localhost:8080`. This builds the host-native image `set-call:local`; no registry is needed. Check `docker compose logs web` if it fails. Stop it with `docker compose down`.
3. Push a feature branch and open a pull request. GitHub Actions installs locked dependencies, runs Vitest and type/build checks, and probes the Compose container. Configure the `verify` check as required on `main`.
4. In Vercel, import the repository as Vite; production branch `main`, build `npm run build`, output `dist`. A merge into `main` deploys automatically after the Git integration is configured. Vercel serves the static app, not the Docker image.
5. Check the exact stable production URL signed out on a phone. Open the sample, edit, preview, refresh, and compare times. Open any snapshot in a fresh browser session. Check the print output and verify the repo is public. An HTTP smoke alone only proves the container answers.

## Maintain it

Run the checks after changing the model or layout. If you change a stored field, preserve old drafts with a migration or bump the key and explain the change. If you change the snapshot format, keep a reader for old versions or display a clear unsupported-version error. Update the user guide and diagrams when they no longer match. Record the commit, browser/device, and result in the test notes. Revert a broken production commit through a pull request so the repository and the deployed app agree.
