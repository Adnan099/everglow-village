# 🎄 Everglow Village

*A little winter world made for wandering, wonder, and sharing memories.*

Everglow Village is a cozy, walkable Christmas village you can explore in your browser. Build a village, meet friendly characters, collect hidden stars, play mini-games, decorate trees, build snowmen, listen to Christmas music, and leave sealed messages beneath the Great Tree.

This is a procedurally rendered interactive experience—not a prerecorded video.

## ✨ Highlights

- Explore a snowy village with keyboard, touch, or on-screen movement controls.
- Create and share your own village with visitor invite links.
- Leave sealed messages at the Great Tree.
- Collect hidden stars and play Gift Match.
- Meet characters and take part in local snowball-fight gameplay.
- Build and share snowmen, with owner moderation.
- Customize trees in Evergreen Studio.
- Choose from five Christmas music tracks.
- Switch themes and night mode.

## 🗂️ Project Layout

```text
everglow-village/
├── index.html
├── style.css
├── config.js
├── app.js
├── api.js
├── village.js
├── v10.js
├── characters.js
├── gifts.js
├── magic.js
├── play.js
├── snow.js
├── studio.js
├── themes.js
├── favicon.svg
├── music/
├── *.sql
├── netlify.toml
├── README.md
├── DEPLOYMENT.md
├── RELEASE-NOTES.md
└── GIT-WINTER-GUIDE.md
```

The JavaScript files are loaded by `index.html`. The SQL files are database setup scripts and migrations; keep them in the repository even when their filenames contain earlier release numbers. Those names identify migration history and do not mean the current frontend is an old release.

## 🚀 Run Locally

This is a static web project. You do not need Python or Node just to open the site.

1. Clone the repository:

   ```bash
   git clone https://github.com/Adnan099/everglow-village.git
   cd everglow-village
   ```

2. Open `index.html` in a browser for a quick local preview.

3. For a more reliable local test, use VS Code Live Server or another static local web server.

Without Supabase configuration, the app can use practice mode. Practice mode stores data in the current browser only; it does not sync villages between devices.

## ☁️ Deploy

The project is configured for Netlify.

1. Configure `config.js` with your Supabase project URL and browser-safe publishable/anon key.
2. Deploy the complete project folder (the folder containing `index.html` and `netlify.toml`) to Netlify.
3. Apply any required Supabase SQL scripts in the order described in [DEPLOYMENT.md](DEPLOYMENT.md).
4. Test village creation, guest invites, messages, snowmen, and owner controls using a second browser or device.

See **[DEPLOYMENT.md](DEPLOYMENT.md)** for the detailed setup and migration order.

## 🎮 Controls

| Input | Action |
|---|---|
| `W` `A` `S` `D` or arrow keys | Move around |
| Tap / click a destination | Tap-to-walk |
| On-screen directional pad | Move on touch devices |
| `F` | Throw a snowball (when available) |

The interface also provides buttons for navigation, music, sharing, and night mode.

## 🎵 Music

Use the music control in the top bar to choose a Christmas track. Audio files are stored in `music/`. Playback is visitor-initiated to respect browser autoplay restrictions.

## 🔐 Security Notes

- Only use a Supabase **publishable/anon** key in browser-side `config.js`.
- Never put a Supabase `service_role` key or any secret key in frontend code or Git.
- The private host link contains an owner credential. Treat it like a password and never post it publicly.
- The included SQL scripts should be reviewed before being applied to a live database.
- This is a small seasonal project, not a hardened platform against determined abuse. Monitor guest submissions and use the moderation controls.

## 🧰 Troubleshooting

**Friends cannot see shared data:** Check that Supabase is configured correctly and that the required SQL migrations have been applied. Practice mode is local-only.

**“Invalid tree owner” or save errors:** Check the live Supabase RPC function definitions and permissions. A frontend deployment alone cannot repair a database-side mismatch.

**Music does not play:** Start playback using the music controls. Browser autoplay rules, network access, or unavailable audio files can affect playback.

**Changes do not appear after deployment:** Hard-refresh the browser and confirm that the latest files were deployed.

## 📜 License & Credits

Check the license and attribution requirements for every included asset and dependency before redistribution. Do not assume that third-party music, fonts, or other assets are covered by the same license as the source code. Preserve any original attribution and license notices.

---

Made with ❄️, 🎄, and a little Christmas magic.
