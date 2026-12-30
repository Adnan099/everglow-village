# ☃️ Deployment & Supabase Setup

This guide describes how to deploy the current Everglow Village project and configure shared features.

## 1. Configure Supabase

1. Create or open your Supabase project.
2. Open **Project Settings → API**.
3. Copy the Project URL and the browser-safe **publishable/anon** key.
4. Add those values to `config.js`:

```js
window.EVERGLOW = {
  SUPABASE_URL: "https://YOUR-PROJECT.supabase.co",
  SUPABASE_KEY: "YOUR-PUBLISHABLE-OR-ANON-KEY"
};
```

Never put a `service_role` key or any secret key in `config.js`.

If both values are blank, the project can run in local practice mode. Practice mode does not synchronize data across devices.

## 2. Apply database scripts

Open **Supabase → SQL Editor**. Back up important data and review each script before running it.

For a fresh database, apply the core scripts in this order:

1. `supabase.sql` — core villages and sealed messages.
2. `supabase-snowmen.sql` — shared snowmen.
3. `supabase-evergreen-studio.sql` — Evergreen Studio data.
4. `supabase-v10.sql` — visitor identities, guestbook/dashboard features, and V10 database additions.
5. `supabase-v11-persistent-snowmen.sql` — persistent snowman condition (HP) support.

`supabase-v9-spam-guard.sql` is optional. It adds a per-village message rate limit. Review its trade-off before applying it.

### Important migration rules

- The numbered SQL filenames are retained because they represent database migration history. Do not delete or rename them just to make the repository look newer.
- Do not rerun an older migration over a newer database without understanding what its `CREATE OR REPLACE FUNCTION` statements change.
- In particular, do not rerun `supabase-snowmen.sql` after the V10 migration has been applied: it can replace newer snowman RPC definitions with older ones.
- If this is an existing live project, do not blindly rerun every SQL file. Check which migrations have already been applied and run only the missing ones.
- Read SQL comments and inspect errors. Do not ignore failed statements.

## 3. Deploy to Netlify

1. Push the project to GitHub.
2. In Netlify, create or open the site and connect the GitHub repository.
3. Set the publish directory to the repository root (`.`), matching `netlify.toml`.
4. Trigger a deploy.
5. Open the deployed site and hard-refresh it.

You can also deploy the complete project folder manually, but Git-connected deployment is easier to maintain.

## 4. Test before sharing

Use two separate browsers or devices:

- Create a new village.
- Copy the visitor invite link and open it in another browser.
- Send a test message and verify the expected sealed-message behavior.
- Build a snowman and verify that another visitor can see it.
- Check that visitors cannot remove other visitors' snowmen.
- Verify owner moderation and dashboard functions.
- Test tree saving, gifts, music, mini-games, and Evergreen Studio.
- Test on a physical phone, including touch controls and portrait/landscape layouts.

## 5. Security and operational notes

- The private host link contains an owner credential. Do not share or publish it.
- The browser-side Supabase key must be publishable/anon only.
- Visitor identity is browser-local; clearing browser storage or changing devices can lose that anonymous identity.
- Online counts are estimates based on periodic activity updates, not guaranteed real-time presence.
- Practice mode stores data only in the current browser.
- This project is not a hardened service. Monitor public submissions and use moderation tools.

## Rollback

Keep a copy of the previous Netlify deploy before releasing changes. If the frontend breaks, restore the previous deploy. Database migrations should not be reversed casually: inspect dependencies and plan a database rollback before dropping tables, columns, or functions.
