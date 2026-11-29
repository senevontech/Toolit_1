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
npm run typecheck
```

## Backend

```bash
cd backend
cp .env.example .env
npm install
pip install -r requirements.txt
npm run start:dev            # http://localhost:5000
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
4. Optionally add FAQs in `frontend/src/lib/toolContent.ts`.

`npm run typecheck` fails if a tool is listed without a component.
