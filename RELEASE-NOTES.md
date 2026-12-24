# Everglow Village V9

- Christmas menu button in the top-left corner, on phone and PC.
- Night mode (top bar), remembered on the device.
- Sound-only music bar with five Pixabay carols in `music/`; YouTube player removed.
- Fixed: host key overwrite, Gift Match double-tap, skip link, hits during open panels, edge snowmen,
  snowmen going local after a network error, stale tree drafts, blocked browser shortcuts.
- Optional: `supabase-v9-spam-guard.sql`.
- Not tested on the live Supabase project or a physical phone.

# Everglow Village V8 — Release Notes

## Included in V8

- Christmas-tree mobile navigation button with a left-side slide-out places panel.
- Real Christmas recordings selected through an embedded YouTube player rather than only synthesized instrument tracks.
- YouTube privacy-enhanced embed host, with visitor-initiated playback.
- New-village owner key generated during creation, stored per village in browser storage, and retained in a session fallback.
- Complete project source and Supabase SQL setup files.
- Existing Great Tree messages, village sharing, snowmen, NPC snowball fights, Evergreen Studio, gift wrapping, themes, stars, and Gift Match retained.

## Ownership warning

The V8 frontend stores the generated owner key and passes it to tree-saving calls. The “invalid tree owner” issue is not confirmed resolved until the deployed Supabase `ev_create` and `ev_tree_save` functions are verified together and a brand-new village passes an end-to-end save/reload test.

## Deployment

Deploy the complete `everglow-village` folder to Netlify. Review the three SQL scripts and apply any missing migrations in Supabase in this order:

1. `supabase.sql`
2. `supabase-snowmen.sql`
3. `supabase-evergreen-studio.sql`

Do not place a Supabase `service_role` or secret key in `config.js`.

## Testing and limitations

- Packaging and JavaScript syntax checks are appropriate pre-deployment checks.
- Live Supabase RPC, cross-device sync, and real phone-browser behaviour still need verification.
- YouTube videos may become unavailable for embedding; playback and ads are controlled by YouTube.
- NPC snowball fights are local mini-games, not persistent real-time multiplayer.
## V10 — Shared Memories Update

V10 adds anonymous visitor nicknames, creator-attributed shared snowmen, a village guestbook, owner moderation controls, and a basic owner dashboard with visit and activity summaries. Visitor identity is browser-local; online counts are heartbeat-based estimates. Apply `supabase-v10.sql` after the existing base and snowman migrations. See `DEPLOY-V10.md` for deployment and testing steps.

## V11 — Guestbook shortcut and persistent snowman condition
- Added a dedicated guestbook/dashboard shortcut below the Christmas-tree menu button.
- Added Supabase-backed snowman damage state (0–3 condition) and periodic shared-state refresh.
- Requires the additive `supabase-v11-persistent-snowmen.sql` migration after V10.
