# Everglow Village

A cozy, walkable Christmas village with sealed messages, snowmen, friendly characters, mini-games, decorations, Christmas music, and Evergreen Studio.

## Deploy

1. Deploy the complete `everglow-village` folder to your Netlify site.
2. Set `config.js` to your Supabase project URL and publishable/anon key.
3. Keep Supabase service-role and secret keys out of browser code.

## Supabase setup

1. Open your project's SQL Editor.
2. Review the SQL scripts in this folder and apply the schema and feature scripts your village uses.
3. Back up important data and review each script's output before applying changes to a live project.

## Sharing your village

1. Create your village.
2. Open Town Hall or use the share arrow in the top bar.
3. Copy the visitor invite link and send it to friends.
4. Friends can visit and leave a sealed message at the Great Tree.

Keep the private host link to yourself. It contains the owner key and gives access to host controls. Practice mode stores data only in the current browser and does not synchronize between devices.

## Features

- Village themes, decorations, and collectible stars.
- Gift matching, wrapping, and presents.
- Character selection and NPC snowball fights.
- Great Tree messages and a village guestbook.
- Snowman building, shared snowmen, and owner moderation.
- Evergreen Studio tree customization and export.
- Christmas music and mobile navigation.

## Music

Use the music button in the top bar to choose a song. Music files are in the `music` folder; to add a song, place its MP3 there and add it to `tracks` in `app.js`.

## Troubleshooting

The frontend creates and stores an owner key for each new village. Supabase functions must accept and validate that same key for tree-saving operations. If a new village reports “invalid tree owner,” review the live RPC function definitions and permissions; a frontend-only update cannot fix a database-side mismatch.

Check JavaScript syntax before publishing. Live Supabase behavior, browser gameplay, cross-device synchronization, and physical mobile-device behavior need to be tested in the deployed environment.
