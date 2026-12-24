# Deploy Everglow Village V10

## Before deployment
1. Download the current Netlify deploy or keep the previous deploy available for rollback.
2. Back up the live Supabase database.
3. Confirm `supabase.sql`, `supabase-snowmen.sql`, and any required Evergreen Studio migrations are already installed.
4. Run `supabase-v10.sql` in Supabase SQL Editor. It is additive and intended to be re-runnable, but review any SQL errors rather than ignoring them.
5. Do not rerun `supabase-snowmen.sql` after V10, because it can replace V10's snowman RPC definitions with the older versions.

## Deploy
1. Deploy the contents of this `everglow-village` folder to the existing Netlify site.
2. Open an existing village using its original visitor link.
3. Open its private owner link separately and verify owner controls.

## Test with two separate browsers
- Visitor A chooses a nickname and builds a snowman.
- Visitor B sees the snowman and its creator in the Guestbook & Village Dashboard panel.
- Visitor B cannot remove Visitor A's snowman.
- Visitor A can remove their own snowman.
- The owner can moderate visitor snowmen and guestbook messages.
- Refreshing the village does not create a new visit session every 30 seconds.
- Check visit totals, unique anonymous browser IDs, and online estimates.
- Verify the existing tree, gifts, music, mini-games and village links still work.

## Important limitations
- Visitor identity is stored in that browser. Clearing browser storage or changing devices loses that anonymous identity.
- Online count is a heartbeat-based estimate, not Supabase Realtime Presence.
- This release does not include persistent visitor decorations or synchronized character movement.
- Practice mode is local-only and is not a multiplayer backend.
- SQL changes and frontend syntax checks do not prove that the live Supabase project is configured correctly. Test the actual deployed site.

## Rollback
Restore the previous Netlify deploy if needed. Keep the additive database migration in place unless you have reviewed dependencies and planned a database rollback. Do not drop V10 tables while the V10 frontend or RPCs may still be in use.

## V11 persistent snowman damage add-on

The V11 application adds a dedicated Guestbook shortcut directly below the Christmas-tree menu button. It also stores shared snowman condition (`hp`, from 0 to 3) in Supabase and refreshes shared snowman state periodically.

Before deploying the V11 application, run `supabase-v11-persistent-snowmen.sql` once in the same Supabase project, after the V10 SQL has succeeded. This migration adds one column and one RPC, and replaces `ev_snow_list` so it returns the saved condition. It does not recreate villages or delete existing snowmen.

Deploy the contents of the `everglow-village` folder to Netlify. Then hard-refresh the existing village link. Existing village slugs and records are retained.

Note: V11 persists damage to database-backed visitor snowmen. Built-in decorative snowmen and local practice-mode snowmen are not shared database records. Cross-visitor updates are polled approximately every eight seconds, not instant realtime.
