# Image Processor: Colored ASCII Art Generator

Upload a picture, get back a **colored ASCII-art rendering** of it. Each pixel block becomes a character whose shape reflects brightness and whose color matches the original pixel.

Under the hood it is an asynchronous, queue-based backend: the API never does the heavy image work itself. It stores the upload, records a job, and hands the work to a separate worker process.

> **Status: Mostly done.** Auth, upload, queue, worker, storage and a small React UI are in place. The frontend is as barebone as it can get, and you can do me a favor by pulling a request to complete it (please no vibing bullshit, I could just do it myself). See [Current status](#current-status) and [Known gaps](#known-gaps).

## Showcase
![Upload View](assets/upload.jpeg)
![Result View](assets/result.jpeg)

## How it works

```text
Client ──POST /api/images/upload──▶ Fastify API ──▶ Cloudflare R2   (original saved under uploads/)
                                        │
                                        ├──▶ Postgres (Neon): ImageJob row, status QUEUED
                                        └──▶ Redis / BullMQ: job on "image-queue"
                                                         │
                                                         ▼
                                              Worker (separate process)
                                              1. mark job PROCESSING
                                              2. download original from R2
                                              3. render ASCII with Sharp
                                              4. upload output/ascii/<uuid>.txt and output/image/<uuid>.png
                                              5. mark job COMPLETED (or FAILED) and store the output keys
```

1. **API (Fastify):** authenticates the user, validates the upload (JPEG, PNG or WebP, max 5 MB), stores the file in R2, creates an `ImageJob` row, enqueues a BullMQ job, and returns `201` with the job id immediately.
2. **Queue (Redis + BullMQ):** buffers jobs between the API and the worker.
3. **Worker:** runs the conversion and records the results. It can be run and scaled independently of the API.

### The ASCII conversion

Implemented in `src/services/ascii.service.ts`:

- Resizes the image to **100 columns**; the row count follows the aspect ratio, corrected for the fact that characters are taller than wide.
- Picks a character per cell from the ramp `.:-=+*#%@` based on perceived luminance (`0.299R + 0.587G + 0.114B`).
- Produces two outputs: a plain-text `.txt` file, and a **colored PNG**, built by drawing each character as an SVG `<tspan>` filled with the cell's original RGB color on a black background, then rasterized with Sharp.

## Tech stack

| Area | Choice |
| --- | --- |
| Runtime / language | Node.js (ESM), TypeScript, run with `tsx` |
| API framework | Fastify 5, TypeBox schemas and type provider |
| API docs | `@fastify/swagger` + Swagger UI at `/documentation` |
| Auth | `@fastify/jwt` + `@fastify/cookie` (JWT in an httpOnly cookie), `bcrypt` password hashing |
| Uploads | `@fastify/multipart` |
| Queue | BullMQ on Redis |
| Image processing | Sharp |
| ORM / database | Prisma 8 (`@prisma/orm-postgres`, over `pg`), PostgreSQL (Neon) |
| Object storage | Cloudflare R2 (S3-compatible, via `@aws-sdk/client-s3`) |
| Frontend | React 19 + Vite (in `web/`) |

## Project structure

```text
image-processor/
├── prisma/
│   └── schema.prisma            # Data model, read by Prisma 8 as its contract
├── prisma.config.ts             # Prisma 8 config (reads DATABASE_URL)
├── neon.ts                      # Neon project / branch config
├── src/
│   ├── api.ts                   # API entry: registers plugins + routes, listens on :3000
│   ├── worker.ts                # BullMQ worker entry (runs separately from the API)
│   ├── modules/
│   │   ├── user/                # register / login / logout / me  (route, controller, service, schema)
│   │   ├── image/               # upload + job status              (route, controller, service, schema)
│   │   ├── hash.ts              # bcrypt helpers
│   │   └── error.schema.ts      # shared error response schema
│   ├── services/
│   │   ├── ascii.service.ts     # image → ASCII text + colored PNG
│   │   └── storage.service.ts   # R2 upload / download / delete / signed URLs
│   ├── lib/                     # Prisma client and Redis/BullMQ singletons (shared by API and worker)
│   ├── plugins/                 # Fastify plugins exposing db / redis / imageQueue
│   ├── prisma/                  # Emitted contract.json + contract.d.ts (git-ignored)
│   └── types/                   # Fastify + JWT type augmentation
└── web/                         # React + Vite frontend (proxies /api → localhost:3000)
```

## API

Interactive docs are served at `http://localhost:3000/documentation`.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/healthcheck` | none | Liveness check (returns `202 {"status":"OK"}`) |
| `POST` | `/api/users/register` | none | Create an account (`email`, `password` of 8 to 200 chars) |
| `POST` | `/api/users/login` | none | Verifies credentials, sets an httpOnly `token` cookie, returns `204` |
| `POST` | `/api/users/logout` | none | Clears the `token` cookie |
| `GET` | `/api/users/me` | yes | Current user |
| `POST` | `/api/images/upload` | yes | Multipart upload (one file); creates and enqueues a job, returns `201` |
| `GET` | `/api/images/:id` | yes | Job status, plus signed URLs for the PNG and text once available |
| `POST` | `/api/image-jobs/count` | yes | Debug route, **currently broken** (see [Known gaps](#known-gaps)) |

Protected routes accept the JWT from the cookie or an `Authorization: Bearer <token>` header. Tokens expire after **1 hour**.

## Data model

- **User**: `id` (uuid), unique `email`, hashed `password`.
- **ImageJob**: `status` (`QUEUED` → `PROCESSING` → `COMPLETED` / `FAILED`), `originalImageDir` (R2 key of the upload), `resultTextUrl` and `resultImageUrl` (R2 keys of the outputs), owner `userId`, and a `presetId`.
- **ProcessingPreset**: size / format / effects settings. Left over from the original generic image-processing design and **not used by the worker yet**.

Storage columns hold **R2 object keys, not URLs**; URLs are meant to be generated on read (see `getSignedDownloadUrl`).

## Getting started

### Prerequisites

- Node.js 22.18+ or 24.11+, and npm
- A PostgreSQL 17+ database (the project is set up for [Neon](https://neon.com))
- A Redis instance (local or hosted)
- A Cloudflare R2 bucket with an access key

### 1. Clone and install

```bash
git clone https://github.com/minhtoriet/image-processor.git
cd image-processor
npm install
```

### 2. Configure environment

Create a `.env` file in the project root:

```dotenv
# Postgres: used by the app and the Prisma CLI
DATABASE_URL=

# Redis (used by both the API and the worker)
REDIS_URL=redis://localhost:6379

# JWT signing secret
SECRET_KEY=

# Cloudflare R2 (the token needs Object Read & Write on the bucket)
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
```

### 3. Set up the database

The contract files in `src/prisma/` are git-ignored, so emit them after cloning and after every schema change. For a **new, empty database**:

```bash
npx prisma contract emit    # replaces `prisma generate`
npx prisma db init          # creates the tables and signs the database
```

For a database that already has the tables from the Prisma 7 version, don't run `db init`. Follow the [Prisma 7 to 8 upgrade guide](https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql) instead.

The upload endpoint currently hardcodes `presetId: 1`, so a preset row with id 1 must exist, or job creation will fail on the foreign key. Insert any placeholder row for now (the worker does not read its values):

```sql
INSERT INTO "ProcessingPreset" (name, "targetWidth", "targetHeight", format, effects)
VALUES ('ascii', 100, 0, 'png', '{}');
```

### 4. Run it

The API and the worker are separate processes. Start each in its own terminal:

```bash
npm run dev:api       # API on http://localhost:3000
npm run dev:worker    # background worker
```

Then the frontend, in a third terminal:

```bash
cd web
npm install
npm run dev           # http://localhost:5173, proxies /api to the API
```

To check the production build, run `npm run build && npm run preview` (http://localhost:4173). The API must be running for either.

### 5. Try it

In the UI: register, log in, upload an image, and watch the job card update until the PNG and text links appear. Or call the API directly:

1. `POST /api/users/register` with `{ "email": "...", "password": "..." }`
2. `POST /api/users/login`, which sets the auth cookie
3. `POST /api/images/upload` with a multipart file, then watch the worker log the job as completed. The outputs appear in your R2 bucket under `output/ascii/` and `output/image/`.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev:api` / `dev:worker` | Run the API / worker with `tsx watch` |
| `npm run start:api` / `start:worker` | Run the API / worker with `tsx`, without watching |
| `npm start` | Run API and worker together via `concurrently` |
| `npm run build` | Type-check with `tsc` (emits nothing) |
| `npm run db:migrate` | Apply Prisma 8 migration files |

## Current status

**Working**
- User registration, login (cookie-based JWT), logout, `/me`
- Authenticated image upload to Cloudflare R2
- BullMQ job queue and a standalone worker with PROCESSING / COMPLETED / FAILED status tracking
- Colored ASCII rendering (text + PNG) saved back to R2
- Swagger documentation
- React UI: register / log in / log out, upload, live job status, PNG preview and downloads

**In progress**
- Nothing. The UI is bad but that's intended. I'm done with UIs.

## Known gaps

- **No ownership check on jobs.** `GET /api/images/:id` lets any logged-in user read any job, including its download URLs. Fix this before deploying.
- **Jobs can stick in `PROCESSING`** if downloading the original from R2 fails, since that step is outside the worker's `try`.
- **Job list isn't saved.** The UI forgets uploaded jobs on refresh.
- **Migrations are git-ignored.** Remove `migrations/` from `.gitignore` before relying on `db:migrate`.
- **Presets unused.** `ProcessingPreset` is not read by the worker; output width is fixed at 100 columns.
- **No tests**.
- `src/plugins/redisTest.ts` is a manual smoke-test script, not part of the app.
