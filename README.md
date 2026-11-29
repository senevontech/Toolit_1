# Toolmitra — Free Online Tools

Next.js (static export) frontend + NestJS backend for the conversions that cannot run in the browser.

Most tools (image, most PDF, developer, text, calculators, SEO) run **entirely in the browser** — files never leave the user's device.
The backend is only used for Office ↔ PDF, PDF → Word/Excel/PowerPoint, Protect/Unlock PDF, server-side PDF compression and video processing.

## Frontend

```bash
cd frontend
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL / NEXT_PUBLIC_SITE_URL
npm install
npm run dev                  # http://localhost:3000
npm run build                # static export -> frontend/dist
npm run lint                 # ESLint (next/core-web-vitals)
npm run typecheck            # tsc + tool-registry check
npm test                     # logic tests for tool helpers
python scripts/generate-og-images.py   # regenerate social preview images (needs Pillow)
```

## Backend

```bash
cd backend
cp .env.example .env
npm install
pip install -r requirements.txt
npm run start:dev            # http://localhost:5000
npm test                     # file validation + job runner tests
```

System dependencies (installed automatically in the Docker image):

| Tool | Used for |
|---|---|
| Python 3 + `requirements.txt` | PDF → Word / Excel / PPT, protect / unlock |
| LibreOffice | Word / Excel / PPT → PDF, Word → HTML |
| FFmpeg | Video → MP3, compress, cut |
| Ghostscript | Server-side PDF compression |

Or run everything with Docker:

```bash
docker compose up --build
```

## Configuration (backend)

See `backend/.env.example`. Key settings:

- `ALLOWED_ORIGINS` — comma-separated frontend URLs allowed by CORS
- `MAX_DOCUMENT_MB` / `MAX_VIDEO_MB` — upload limits (default 50 / 100)
- `MAX_CONCURRENT_JOBS` / `MAX_QUEUED_JOBS` — conversion concurrency (default 2 / 20)
- `DOCUMENT_TIMEOUT_MS` / `VIDEO_TIMEOUT_MS` — hard kill timeouts

Built-in protections: per-IP rate limiting (60 req/min, 10/min on converters), magic-byte file validation,
streamed responses, automatic deletion of uploads and outputs, and a sweeper for stale temp files.

Health check: `GET /api/health`

## Adding a tool

1. Create the component in `frontend/src/components/tools/<category>/`.
2. Register metadata (name, slug, description, category, icon) in `frontend/src/lib/tools.ts`.
3. Map the slug to the component in `frontend/src/components/tools/ToolRenderer.tsx`.
4. Optionally add FAQs and related tools in `frontend/src/lib/toolContent.ts`.
5. Run `python scripts/generate-og-images.py` to create its social preview image.
6. Optional: add a Hindi landing page in `frontend/src/lib/i18n/hi.ts`.

`npm run typecheck` fails if a tool is listed without a component, or if `toolContent.ts` references an unknown slug.

Tools that upload files must set `processing: "server"` in `tools.ts` so the page shows the correct privacy notice.

## Notes

- `@next/next/no-img-element` is disabled: previews use `blob:`/`data:` URLs and the static export sets `images.unoptimized`, so `next/image` adds nothing.
- The AI background remover loads Transformers.js (Apache-2.0) and the MODNet model (Apache-2.0) from a CDN on first use. Avoid `@imgly/background-removal` — it is AGPL-3.0.
- CI (`.github/workflows/ci.yml`) runs lint, type checks, tests and builds for both apps.
