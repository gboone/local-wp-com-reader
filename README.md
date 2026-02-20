# P2 Reader

A local WordPress.com reader that works like a traditional RSS reader but with access to private WordPress.com blogs. Built as a PWA you can install from Chrome.

## Prerequisites

- **Node.js 20+** (LTS recommended)
- A **WordPress.com account** that is a member of one or more blogs
- A **WordPress.com developer app** (free to create)

## Getting Started

### 1. Create a WordPress.com App

1. Go to [developer.wordpress.com/apps](https://developer.wordpress.com/apps/)
2. Click **Create New Application**
3. Fill in:
   - **Name**: P2 Reader (or whatever you like)
   - **Description**: Local reader app
   - **Website URL**: `http://localhost:5174`
   - **Redirect URL**: `http://localhost:5174/callback`
   - **Type**: Web
4. Click **Create** and note your **Client ID**

### 2. Configure Environment

```bash
cp .env.example .env.local
```

Edit `.env.local` and set your Client ID:

```
VITE_WPCOM_CLIENT_ID=12345
VITE_WPCOM_REDIRECT_URI=http://localhost:5174/callback
```

### 3. Install & Run

```bash
npm install
npm run dev
```

Open [http://localhost:5174](http://localhost:5174) in Chrome.

### 4. Sign In

Click **Sign in with WordPress.com**. You'll be redirected to WordPress.com to authorize the app, then back to your local reader.

### 5. Install as PWA

Once the app loads in Chrome:
1. Look for the install icon in Chrome's address bar (or the three-dot menu > "Install P2 Reader")
2. Click **Install**
3. The app opens in its own window and behaves like a native app

## Features

### Blog Discovery & Subscriptions
- See all WordPress.com blogs you're a member of in the sidebar
- Click the **+** button on any blog to subscribe to it
- Subscribed blogs appear in the "Subscribed" section at the top of the sidebar

### Feed (Subscribed Blogs)
- Your feed shows posts from all subscribed blogs in reverse chronological order
- Click a post to read it in the detail pane
- Posts render with full media support (images, videos, embeds)
- Comments are threaded and displayed below each post
- **Like** posts directly from the reader
- **Open in browser** to leave a comment (always opens the fully qualified URL)

### Browsing Unsubscribed Blogs
- Click any blog in the sidebar to browse its posts, even if you're not subscribed
- Click into individual posts to read them and see comments
- Links always use the fully qualified post URL

### Keyboard Shortcuts
- **j** / **↓** — next post
- **k** / **↑** — previous post

### Sharing
- **Copy URL** — copies the fully qualified post URL to your clipboard
- **Share** — uses your system share sheet (on supported platforms)

### Notifications
- **Bell icon** in the header shows WordPress.com notifications (comments on your posts, replies to your comments, likes, mentions)
- Notifications poll every 30 seconds when the app is open
- **Regex pattern matching** — configure custom patterns in Notification Settings to get browser notifications when new posts or comments match

#### Configuring Regex Notifications

1. Click the bell icon, then the gear icon
2. Enable **Browser notifications** (you'll be prompted to allow notifications)
3. Add regex patterns with:
   - **Label**: a friendly name like "Deploy alerts"
   - **Pattern**: a regex like `deploy|release|hotfix`
   - **Flags**: `i` for case-insensitive (default)
   - **Scope**: posts only, comments only, or both
4. When new content on a subscribed blog matches a pattern, you'll get a browser notification

### Offline Support
- The app shell is fully cached — it loads instantly even offline
- Previously viewed posts are cached for offline reading
- API responses are cached with stale-while-revalidate for fast loading

## Architecture

```
src/
├── api/          # WordPress.com REST API v1.1 client
├── components/   # React components (layout, feed, blogs, notifications, sharing, auth)
├── hooks/        # React hooks for data fetching and state
├── stores/       # Zustand stores (auth, subscriptions, notification prefs)
├── lib/          # Utilities (URL rewriting, HTML sanitization, regex engine, IndexedDB)
├── types/        # TypeScript types for WP.com API responses and app state
├── styles/       # Global CSS with custom properties (light/dark theme)
└── sw.ts         # Service worker (precaching, API caching, push notifications)
```

**Tech stack**: Vite, React 19, TypeScript, React Router, Zustand, React Query, CSS Modules, IndexedDB, Workbox.

## URL Policy

P2 Reader always uses fully qualified URLs for posts and comments. It never generates `wp.me` shortlinks or `wordpress.com/read/blogs/` URLs. Any such links found in post content are rewritten or neutralized.

## Development

```bash
npm run dev       # Start dev server with HMR
npm run build     # Production build
npm run preview   # Preview production build locally
npm run lint      # ESLint
```

## Token & Security

- Your WordPress.com OAuth token is stored in browser localStorage
- The token expires after ~18 hours — you'll be prompted to re-authenticate
- This is a local-only app — the token never leaves your browser
- If you deploy this to a public URL, review the security implications of localStorage token storage

## Troubleshooting

**"Setup required" on login screen**: You need to set `VITE_WPCOM_CLIENT_ID` in `.env.local`. See step 2 above.

**OAuth redirect fails**: Make sure the redirect URL in your WordPress.com app settings exactly matches `VITE_WPCOM_REDIRECT_URI` in `.env.local` (including the port number).

**No blogs appear**: The app fetches blogs you're a member of. If you only have a personal WordPress.com blog, it should still appear. Private blogs require the correct access level.

**PWA won't install**: Make sure you're accessing via `localhost` (not `127.0.0.1`), and the service worker has registered (check DevTools > Application > Service Workers).

**Notifications not working**: Browser notifications require explicit permission. Click the bell icon > gear icon > enable "Browser notifications". Your browser may also need to allow notifications for localhost.
