# topDash

A sleek, macOS Launchpad-inspired personal dashboard for organizing and launching your web apps. Grouped containers, real-time search, and a polished dark UI — all running in a lightweight Docker container.

> ⚠️ **Early Alpha — Heavy Development in Progress**
>
> This project is in its very early stages. Core features are still being built, APIs may change, and things will break. Use at your own curiosity.

![Next.js](https://img.shields.io/badge/Next.js-16.2.9-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker)

## Overview

**topDash** is a self-hosted app launcher designed to replace your browser bookmarks bar. It presents your services in categorized glassmorphic containers with instant search, Lucide icons, and smooth interactions — just like Launchpad, but for your homelab or daily driver apps.

## Current Features

- **🗂️ Smart Containers** — Organize apps into color-coded, frosted-glass groups (e.g., Dev, Media, Monitoring)
- **🔍 Real-Time Search** — Filter apps instantly by name or URL across all containers
- **🎨 Native Aesthetic** — Dark backdrop, backdrop-blur cards, rounded-3xl tiles, Geist typography
- **⚡ Launchpad UX** — Hover lift + scale effects, responsive grid (3→8 columns), clear search button
- **🖼️ Flexible Icons** — Lucide icons, custom image URLs, or favicon auto-fetch support
- **🐳 Dockerized** — Single-command deployment via the included production Dockerfile

## Tech Stack

- **Framework:** Next.js 16.2.9 (App Router, Turbopack)
- **Runtime:** React 19, TypeScript 5
- **Styling:** Tailwind CSS v4 + daisyUI 5 (custom dark theme)
- **Icons:** Lucide React
- **Deploy:** Standalone Next.js output, Docker, Node.js 22 Alpine

## Getting Started

### Development

```bash
pnpm install
pnpm dev
```

Visit [http://localhost:3000](http://localhost:3000).

### Docker (Production)

Set the [authentication environment variables](#authentication-and-passkeys) in `.env.local` before starting the container.

```bash
docker build -t top-dash .
docker run --env-file .env.local -p 3000:3000 -v top-dash-data:/app/data top-dash
```

The app runs on port `3000` using Next.js standalone mode. You can also build and run it with `pnpm build:docker` and `pnpm start:docker`.

### Database seeding & persistence

A starter database is committed at `db-seed/dashmyb.db` (schema migrated + default apps, no account data). On container boot, `entrypoint.sh` copies it to `/app/data/dashmyb.db` **only if** no database exists yet, then starts the server.

Reuse the same volume at `/app/data` on every deploy to keep your apps, settings, and admin account. In Dokploy, mount a persistent volume to `/app/data` and reuse it across redeploys. If the existing account is in a container started without a volume, stop that container and copy its `/app/data` directory into the persistent volume before replacing it. If you set a custom SQLite `DATABASE_URL`, keep that file on persistent storage too. Regenerate the seed after schema changes with `pnpm db:init`.

## Data Model

Apps are structured in plain JSON (serializable for future persistence):

```ts
type AppIcon =
  | { type: "image"; url: string }
  | { type: "icon"; name: string }   // Lucide PascalCase name
  | { type: "favicon"; url: string }

interface App {
  id: string
  name: string
  icon: AppIcon
  url: string
}

interface Container {
  id: string
  name: string
  color: string   // daisyUI token: primary, secondary, accent, info...
  apps: App[]
}
```

## Roadmap

- [ ] **Health Check** — Live status indicators for each app (ping / HTTP check)
- [ ] **Containers** — Full CRUD for creating, editing, and reordering app groups
- [ ] **Export / Import** — Backup and restore your dashboard layout as JSON

## License

MIT

## Authentication and passkeys

Authentication uses Better Auth with SQLite/Drizzle. Create the admin account once
at `/setup`. On a new browser or device, open the same dashboard and sign in with
the existing username and password or an available passkey. To enroll a passkey,
open **Settings → Passkeys → Add a passkey**. Give it a name
(such as “iPhone”) and follow the device prompt. On subsequent visits choose
**Sign in with a passkey**. Settings also lists and removes registered passkeys.
Password sign-in remains available if a passkey is unavailable. Public sign-up is disabled.

Passkeys support Face ID, Touch ID, device PINs, password managers, and compatible
security keys. Your device chooses the verification method; topDash never receives
biometric data. Registration and sign-in require user verification and discoverable
credentials. See [Better Auth passkeys](https://better-auth.com/docs/plugins/passkey).

Before starting, copy `.env.example` to `.env.local` and set:

- `BETTER_AUTH_SECRET`: a persistent random secret of at least 32 characters;
  generate one with `openssl rand -base64 32`.
- `BETTER_AUTH_URL` (optional): set an explicit origin if your reverse proxy
  rewrites the `Host` header or you need a non-default scheme. Otherwise Dashtop
  uses the incoming host with HTTPS, or HTTP for loopback addresses.

For Docker, supply the secret as a runtime variable and keep the existing
`/app/data` volume. A reverse proxy should route only your configured domains
and preserve the browser-facing `Host` header. HTTPS is required for remote
passkeys. Choose a stable hostname before enrolling passkeys:
credentials are tied to that hostname. No Apple developer account or native iOS app
is needed for Face ID through browser passkeys.

Database migrations run automatically. Existing usernames and bcrypt password
hashes are preserved; old sessions expire, so sign in with your existing password
once after upgrading, then add a passkey. Apps and settings are retained. Account
email identifiers are internal placeholders; this app does not send email or offer
email recovery. Back up the database volume and retain your password for recovery.

## App icons

New apps default to **Site favicon**. topDash tries `/favicon.ico` directly in
your browser, preserving the app's protocol and port. If that fails, topDash
looks for icons declared in the website's HTML on public IPv4 sites using
standard HTTP or HTTPS ports. A placeholder appears while loading or if no
icon can be displayed.

Add/Edit App includes a live preview, the Lucide icon picker, and background
colors. Select **Image URL** to use an image directly, including for private
sites that serve their icon at a custom path. Changing an app's website URL
updates its automatic favicon. Existing custom icons and images are kept when
editing other fields. No third-party favicon service is used.

## Per-app health checks

In **Add/Edit App → Health check**, enable checks and configure an HTTP(S) URL,
GET or POST, and an interval from 5 to 86400 seconds (default: 60). Existing apps
have health checks disabled. POST requests have an empty body.

Checks start when the dashboard opens and repeat while it remains open; browser
background timer throttling can delay them. Checks run from the topDash server,
so the configured URL must be reachable from that server/container, including any
private network apps. Dashboard cookies and authorization headers are not forwarded.
Redirects are followed; only a final 2xx response counts as healthy. Network failures
and the five-second timeout count as unhealthy.

Apps show Checking, Online, or Unavailable. Launch is blocked until a successful
check; unavailable apps turn gray but keep drag, right-click, and long-press editing.
Checks continue after failures, and the app becomes clickable again after recovery.
Turning checks off restores normal launching. The server shares in-flight requests
and recent results per app/configuration to avoid duplicate checks within the configured
interval in one server process. No checks run as a background service when the dashboard
is closed. The database migration runs automatically and preserves app data.

## Availability charts

Right-click an app (or long-press on mobile) and choose **Availability**. The chart
has 1-hour, 24-hour, and 7-day views, with green successful checks, red failures,
and gray periods without samples. Hover a bar for its successful/failed counts.
The percentage is the share of recorded checks returning 2xx, not a time-weighted
uptime guarantee; periods without checks are excluded.

[TanStack Query](https://tanstack.com/query/latest/docs/framework/react/overview)
handles health polling, caching, cancellation, and chart updates, while
[Recharts](https://recharts.github.io/) renders the chart. Existing per-app intervals
and launch restrictions are retained. Refreshing chart history does not send an
extra probe to the app.

New checks are saved in SQLite and retained for 30 days. Duplicate cached results
are recorded once. History survives dashboard refreshes and server restarts, and
is deleted with its app. Collection starts after this update; earlier checks were
not stored. Disabling health checks keeps existing history but stops collecting
new samples. Closing the dashboard stops polling; gaps remain unknown.


## Editing and deleting apps

Right-click an app (or long-press on mobile) to edit it. Add app is available from
the dashboard background's context menu. The navbar contains Settings and Sign out.

The shared Add/Edit dialog has a live preview and separate General, Appearance,
and Health check sections. New apps use the site favicon automatically; select
Icon pack to choose a Lucide icon and customize the background color. If a favicon
is unavailable, the [generated default icon](public/icons/app-placeholder.webp) is
used; its imagegen prompt is in [asset notes](public/icons/README.md).

Health-check fields stay visible and disabled while the app's switch is off.
Switching off and on during an edit restores the unsaved settings. Each app keeps
its own health configuration. Deleting from the editor or context menu opens a
confirmation showing the app's name; Cancel leaves the app and its history intact.
