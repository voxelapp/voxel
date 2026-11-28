# Voxel sync server

Optional. Voxel works fully offline without it. Run this if you want your notes, tasks, calendar, files and focus data on more than one device.

- Node 22.13+, no dependencies, one file (`server.mjs`), data in one SQLite file.
- Each token is a private account. Nobody can read another token's data.
- Conflicts: the newest edit wins. Deletes are kept as tombstones so they sync too (handled in the app).
- Optional end-to-end encryption: set a passphrase in the app and the server only ever stores encrypted bytes.

## Run it locally

```
cd server
node server.mjs
```

On first start it prints a token once. Copy it. To choose your own tokens (one per person, `label:token`):

```
SLATE_TOKENS="me:a-long-random-string" node server.mjs
```

Env: `PORT` (8787), `SLATE_DB` (./data/slate.db), `SLATE_TOKENS`, `SLATE_MAX_BYTES` (100 MB per file), `SLATE_CORS_ORIGIN` (*).

In Voxel: click the sync chip in the sidebar, open **Voxel server**, paste the URL and token, Save.

## Deploy

Always use HTTPS in production and a long random token (`openssl rand -base64 32`). The server needs a persistent disk for `/data`, otherwise data is lost on restart.

### Fly.io
1. Install flyctl, `fly auth login`.
2. `cd server`, edit `app` in `fly.toml`.
3. `fly launch --no-deploy --copy-config`
4. `fly volumes create voxel_data --size 1`
5. `fly secrets set SLATE_TOKENS="me:YOUR_LONG_TOKEN"`
6. `fly deploy`. Your URL is `https://<app>.fly.dev`.

### Railway
1. New project, Deploy from GitHub repo, set the root directory to `server`.
2. Variables: `SLATE_TOKENS=me:YOUR_LONG_TOKEN`, `SLATE_DB=/data/slate.db`.
3. Add a Volume mounted at `/data`.
4. Settings, Networking, Generate Domain. Use that https URL in Voxel.

### Render
1. New, Blueprint, point at the repo (uses `server/render.yaml`), or New Web Service with Docker and root `server`.
2. Add a Disk mounted at `/data` (needs a paid instance), set `SLATE_DB=/data/slate.db` and `SLATE_TOKENS`.
3. Use the `onrender.com` URL in Voxel.

### Any VPS with Docker
```
docker build -t voxel-sync server
docker run -d -p 8787:8787 -v slate:/data -e SLATE_TOKENS="me:YOUR_LONG_TOKEN" voxel-sync
```
Put it behind Caddy or nginx for HTTPS.

## API
All routes except `/health` need `Authorization: Bearer <token>`.
- `GET /v1/list` returns `{items:[{name,u}]}`
- `GET /v1/blob/:name` returns the bytes
- `PUT /v1/blob/:name` with header `X-Voxel-Version: <updatedAt ms>`. Older versions are ignored.
- `DELETE /v1/blob/:name`
