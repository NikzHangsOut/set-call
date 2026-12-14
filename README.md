# Set Call

A phone-first call sheet for a film shoot. [Open the live app](https://set-call-nu.vercel.app/). See where to go, the general crew call, individual cast calls, and the scene schedule without signing in.

1. Open the calendar, choose a day, and select the fictional sample or create a call sheet. More than one sheet can live on the same date.
2. Select **Edit**, enter the shoot details, and add or adjust cast and scenes. Assign people to individual scenes and give a scene its own location if needed. Changes save in this browser.
3. Return to **Call sheet** to copy a read-only snapshot or print and save a PDF.

A snapshot is a copy, not a live schedule. Anyone with the link can see its contents. Send a new link or PDF after a change. Drafts never sync between browsers.

- [User guide](docs/user-guide.md)
- [Technical and maintenance guide](docs/technical-guide.md)
- [Test notes](docs/test-results.md)
- [Architecture, journey, and release diagrams](docs/draw.io/)

## Run it yourself

With [Docker Desktop](https://docs.docker.com/desktop/setup/install/mac-install/) running:

```sh
docker compose up --build -d
# Open http://localhost:8080
docker compose logs web
docker compose down
```

With Node.js 24:

```sh
npm ci
npm test
npm run build
npm run dev
```

## Screenshots

[Phone calendar](docs/screenshots/shoot-calendar-phone.png) · [Phone call sheet](docs/screenshots/call-sheet-phone.png) · [Phone editor](docs/screenshots/editor-phone.png)

## What’s in scope

One shoot day per sheet; multiple sheets in a browser-local calendar; per-scene location and cast; separate editing and phone views; time-sorted cast and scenes; snapshot link; browser print/PDF. No accounts, database, live revisions, or AI scene importer. A useful next step would be talking with a coordinator about how updated call sheets are distributed before adding live revision history.

AI tools assisted with planning, implementation, test creation, and documentation. The shipped app does not call an AI service. Any candidate hand edit and time spent should be recorded separately by the person who did the work.
