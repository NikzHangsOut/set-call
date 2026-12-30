<div align="center">

# Set Call

### A phone-first call sheet, from prep to set.

Plan cast calls and scenes, keep drafts in the browser, then share a read-only snapshot or a print-ready schedule. No sign-in required.

![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white) ![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white) ![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)

**[Open live demo](https://set-call-nu.vercel.app/)** · [User guide](docs/user-guide.md) · [Technical guide](docs/technical-guide.md) · [Test notes](docs/test-results.md)

</div>

---

## Product walkthrough

<table>
  <tr>
    <td align="center"><a href="docs/screenshots/shoot-calendar-phone.png"><img src="docs/screenshots/shoot-calendar-phone.png" width="210" alt="Set Call calendar for choosing a shoot date and saved sheet"></a><br><strong>01 · Plan</strong><br>Choose a date and call sheet</td>
    <td align="center"><a href="docs/screenshots/editor-phone.png"><img src="docs/screenshots/editor-phone.png" width="210" alt="Set Call editor for shoot details, cast and scenes"></a><br><strong>02 · Edit</strong><br>Schedule the shoot</td>
    <td align="center"><a href="docs/screenshots/call-sheet-phone.png"><img src="docs/screenshots/call-sheet-phone.png" width="210" alt="Set Call mobile reader with cast calls and ordered scenes"></a><br><strong>03 · Share</strong><br>Read, copy or print</td>
  </tr>
</table>

## Why Set Call?

On a shoot, the crew needs one clear schedule they can read on a phone. Set Call separates authoring from reading, so a coordinator can adjust a shoot plan without placing editing controls in the crew's way.

| Capability | What it delivers |
| --- | --- |
| Shoot calendar | Multiple sheets on the same date, independently saved and managed |
| Cast and scene planning | Individual cast calls, per-scene cast selections and optional location overrides |
| Phone-first reader | Time-sorted cast calls and scenes with shoot details at the top |
| Share and print | Read-only snapshot links and browser print/PDF output |
| Browser-local drafts | No account or database; detects and rejects known stale-tab edits |

## How it works

1. Open **View sample call sheet** to see a finished sheet, or choose a date and select **New call sheet**. More than one sheet can live on the same date.
2. Select **Edit** beside a saved sheet, enter the shoot details, and add or adjust cast and scenes. Assign people to individual scenes and give a scene its own location if needed. Changes save in this browser.
3. Return to **Call sheet** to copy a read-only snapshot or print and save a PDF.

> [!IMPORTANT]
> A snapshot is a copy, not a live schedule. Anyone with the link can see its contents. Send a new link or PDF after a change. Drafts never sync between browsers, and old snapshot links cannot be revoked. Do not share confidential shoot details via publicly forwardable links.

## Architecture

```mermaid
flowchart LR
  A[Calendar and editor] --> B[Validated client-side model]
  B <--> C[(Browser localStorage)]
  B --> D[Phone-first reader]
  D --> E[Read-only URL snapshot]
  D --> F[Browser print or PDF]
```

The React application runs entirely in the browser. TypeScript models handle validation, ordering, and snapshot encoding; Vite builds the static app for Vercel. Docker Compose provides a local container workflow, and GitHub Actions runs Vitest, type/build checks, and a container probe. There is no server-side storage or calendar sync.

For the complete design, see [architecture, journey, and release diagrams](docs/draw.io/) and the [technical and maintenance guide](docs/technical-guide.md).

## Run it yourself

### Node.js 24

```sh
npm ci
npm test
npm run build
npm run dev
```

### Docker

With [Docker Desktop](https://docs.docker.com/desktop/setup/install/mac-install/) running:

```sh
docker compose up --build -d
# Open http://localhost:8080
docker compose logs web
docker compose down
```

## Documentation

| Resource | Contents |
| --- | --- |
| [User guide](docs/user-guide.md) | Prepare, read, share and print a call sheet |
| [Technical and maintenance guide](docs/technical-guide.md) | Architecture, implementation, state, and release details |
| [Test notes](docs/test-results.md) | Verification of device flows and model behavior |
| [Draw.io diagrams](docs/draw.io/) | System architecture, user journey, and release workflow |

## Scope and next steps

One shoot day per sheet; multiple sheets in a browser-local calendar; per-scene location and cast; separate editing and phone views; time-sorted cast and scenes; snapshot link; browser print/PDF. No accounts, database, live revisions, or AI scene importer. Overnight schedules are not modeled.

A useful next step would be talking with a coordinator about how updated call sheets are distributed before adding live revision history.

Built with AI assistance (ChatGPT) for planning, implementation, tests, and documentation. **Set Call itself does not call an AI service.**
