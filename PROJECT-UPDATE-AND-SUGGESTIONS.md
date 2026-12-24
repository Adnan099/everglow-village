# Everglow Village — Project Update & Suggestions

## Release covered

This document describes the V8 project bundle. It records the features present in the supplied V8 source and separates verified checks from items that still need testing.

## What is included in this bundle

- Complete static website source: HTML, CSS, and JavaScript files.
- Supabase setup scripts for villages/messages, shared snowmen, and Evergreen Studio.
- Netlify configuration and deployment notes.
- Existing village exploration, places, themes, collectible stars, gifts, wrapping, character selection, and Gift Match mini-game.
- Great Tree sealed-message flow and village invite/host-link flow.
- Snowman builder and shared snowman support (requires the supplied Supabase migration).
- NPC snowball-fight mini-game with Mimi, Pip, and Santa.
- Evergreen Studio tree customization.
- Mobile navigation toggle using a Christmas-tree symbol and a left-side slide-out places panel.
- YouTube-embedded Christmas music choices. Playback is initiated by the visitor and uses YouTube's privacy-enhanced embed host.

## V8 changes recorded

1. **Mobile navigation:** a 🎄 button opens and closes the left-side navigation panel. Selecting a place closes the panel. This is not a hamburger-menu design.
2. **Music:** the app offers real recordings through YouTube embeds instead of relying only on synthesized melodies. YouTube supplies playback controls and controls availability/ads.
3. **New-village key handling:** the creation flow generates an owner key, stores it for the new village in browser storage, and keeps a session copy as a fallback. The key is then used when loading the village and saving the tree.
4. **Documentation:** this file, the README, and release notes describe the included project and deployment steps.

## Important: owner error is not yet confirmed fixed

The current frontend creation code generates a key and stores it locally, then uses that key for owner-only calls. However, the reported **“invalid tree owner”** error depends on the Supabase RPC/database implementation accepting the same key for `ev_create` and `ev_tree_save`.

The supplied frontend bundle alone cannot prove that the live database functions and permissions are correct. If a brand-new village still shows this error, inspect the Supabase SQL function definitions and the exact RPC error response. Do not publish or share anyone's private host link or owner key when debugging.

## Deploying the complete project

1. Extract this ZIP.
2. In Netlify, deploy the complete `everglow-village` folder (the folder containing `index.html` and `netlify.toml`).
3. Keep `config.js` configured with the correct Supabase project URL and browser-safe publishable/anon key.
4. In Supabase SQL Editor, review and run the included SQL scripts in this order if they have not already been applied:
   - `supabase.sql`
   - `supabase-snowmen.sql`
   - `supabase-evergreen-studio.sql`
5. Test village creation, tree editing, invite links, snowmen, and mobile navigation in a private/incognito browser and on a phone.

Never put a Supabase `service_role` key or any secret server key in browser-side `config.js`.

## Testing status and limitations

- The archive can be checked for ZIP integrity.
- JavaScript files can be checked for syntax errors with Node.js.
- No live Netlify deployment, live Supabase RPC, cross-device ownership, or physical-phone interaction is certified by packaging checks alone.
- YouTube playback requires network access, browser support, and videos that permit embedding. YouTube may display ads and its own controls.
- The NPC snowball fight is a local mini-game, not persistent real-time multiplayer combat.
- Practice/local-only mode does not synchronize village data between devices.

## Suggested next improvements

These are recommendations, not features claimed to be implemented in V8.

### Priority 1 — Reliability

- Add an automated end-to-end test: create a village, open its tree, decorate it, save, reload, and verify ownership.
- Add a clear recovery flow for a host who changes browser or loses local storage, without exposing owner keys.
- Add friendly diagnostics for Supabase errors (missing migration, permission denied, invalid owner key, network failure).
- Test multiple newly created villages in the same browser to ensure keys never cross between villages.

### Priority 2 — Mobile experience

- Add a visible close affordance and click-outside behavior to the Christmas sidebar.
- Improve focus handling and keyboard accessibility when the sidebar opens.
- Test small screens, landscape mode, safe-area insets, and touch targets.
- Consider an optional compact mode for the sidebar on very narrow screens.

### Priority 3 — Music and atmosphere

- Let visitors choose whether music starts manually (recommended default) and remember their selection locally.
- Add a clear stop button and explain that YouTube controls playback and volume.
- Periodically verify that configured YouTube video IDs remain embeddable; provide a fallback track if one is unavailable.
- Keep music optional so the village remains usable on slow connections or with autoplay restrictions.

### Priority 4 — Community features

- Add visitor presence or a simple guestbook with moderation and spam protection.
- Add a host-controlled visitor activity log with privacy-conscious defaults.
- Add more NPC conversations, seasonal quests, and collectible decorations.
- If real-time multiplayer features are added, design database permissions and abuse prevention before implementation.

### Priority 5 — Quality and maintainability

- Add a versioned changelog and a short in-app “What’s new” panel.
- Add automated accessibility checks and reduced-motion support.
- Add backup/export and restore for locally stored village settings.
- Keep database migrations versioned and document which release requires each migration.

## Suggested release workflow

For each update: keep a copy of the previous ZIP, change one feature group at a time, run JavaScript syntax checks, verify ZIP integrity, test on desktop and phone, test Supabase with a fresh village, and only then publish the new Netlify bundle.
