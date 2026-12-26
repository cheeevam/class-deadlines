# Class Deadlines

A mobile-friendly Progressive Web App (PWA) where classmates can see and update assignments, tests, projects and other deadlines in real time. Open it from a link, or install it on a phone's home screen like an app.

**Features**

- Deadlines sorted by due date and grouped into **Overdue**, **Today & Tomorrow**, **This Week**, **Later** (and **Past** when toggled on)
- Colour-coded type badges (Test, Assignment, Project, Other), subject pills, notes with clickable links, "Added by", and countdown badges ("Due today", "Tomorrow", "In 3 days", "2d overdue")
- Search, one-tap type filters, subject chips, and a show/hide past toggle
- Summary strip: due today/tomorrow, this week, upcoming tests
- Personal **Done** checkbox — saved only on your own device, so it never removes anything for classmates
- Add / edit / delete protected by a shared **class passcode** (checked on the server; remembered on each device)
- Real-time sync: changes from classmates appear automatically
- Installable on Android and iPhone
- **Demo Mode** with sample data when Supabase isn't configured yet

**Stack:** Vite + React + TypeScript + Tailwind CSS + Supabase + lucide-react. Deploys to Vercel with zero config.

---

## What you need to do (2 steps)

### Step 1 — Set up Supabase (free)

1. Go to [supabase.com](https://supabase.com), sign in, and click **New project**. Pick a name, a database password (save it somewhere safe) and a region close to you.
2. Open `supabase/schema.sql` from this repo. Near the top, **change the default passcode `'class2026'`** to a passcode of your choice (it's on the line marked `>>> CHANGE 'class2026' HERE <<<`).
3. In Supabase, open **SQL Editor → New query**, paste the whole contents of `supabase/schema.sql`, and click **Run**.
4. Get your keys: open **Project Settings → API** (in newer dashboards: **Project Settings → API Keys**, or the **Connect** button). Copy:
   - **Project URL** → this is `VITE_SUPABASE_URL`
   - **anon public key** (or the **publishable** key) → this is `VITE_SUPABASE_ANON_KEY`

To change the passcode later, run in the SQL Editor:

```sql
update public.app_settings set class_passcode = 'your-new-passcode' where id = true;
```

### Step 2 — Deploy on Vercel (free)

1. Go to [vercel.com](https://vercel.com), sign in with GitHub, and click **Add New… → Project**.
2. Import the `class-deadlines` repository (if it's private, allow Vercel access to it). Vercel detects Vite automatically: build command `npm run build`, output directory `dist`.
3. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_ANON_KEY` = your anon public key
4. Click **Deploy**. You'll get a link like `https://class-deadlines.vercel.app` — share it in your class group.

> If you add or change the environment variables after the first deploy, redeploy (Vercel → Deployments → ⋯ → Redeploy) so the new values are built in.

---

## How classmates install it

**Android (Chrome)**
1. Open the link in Chrome.
2. Tap **Install App** in the app header if it appears, or tap the **⋮** menu → **Install app** / **Add to Home screen**.
3. Confirm. The icon appears on the home screen and opens full-screen like an app.

**iPhone / iPad (Safari)**
1. Open the link in **Safari** (installing doesn't work from Chrome on iPhone).
2. Tap the **Share** button (square with an arrow).
3. Scroll down and tap **Add to Home Screen**, then **Add**.

---

## Run locally (optional)

```bash
npm install
cp .env.example .env   # then fill in your Supabase URL and anon key
npm run dev
```

Without a `.env`, the app runs in Demo Mode with sample deadlines stored in the browser. The demo passcode is `class2026`.

## Security notes

- Anyone with the link can **view** deadlines.
- Adding, editing and deleting only work through database functions that check the class passcode on the server.
- The passcode is stored in `app_settings`, which has Row Level Security enabled with no read policies, so browsers can't read it.
- The anon key is designed to be public; the database rules above are what protect the data.
