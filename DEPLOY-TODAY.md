# Deploy Everglow Village today

## 1. Configure shared letters (required for friends on other devices)

1. Create a free Supabase project.
2. Open **SQL Editor**, create a query, paste the complete `supabase.sql`, and run it.
3. Open **Project Settings → API** and copy the Project URL and anon/publishable key.
4. Put those two values in `config.js`:

```js
window.EVERGLOW = {
  SUPABASE_URL: "https://YOUR-PROJECT.supabase.co",
  SUPABASE_KEY: "YOUR-ANON-OR-PUBLISHABLE-KEY"
};
```

Use only the anon/publishable key in the browser. Never use the service-role or secret key.

## 2. Deploy to Netlify

1. Save the edited `config.js`.
2. Extract the ZIP.
3. Drag the **contents of the `everglow-village` folder** into Netlify Drop, or connect the folder to a GitHub repository and deploy it.
4. Open the deployed URL on your phone.
5. Create a test village, copy the guest invite link from Town Hall, and open it in a private/incognito window or a second device.
6. Send a test letter and verify it appears as a sealed ornament.

## 3. Before sharing widely

- Test the guest link on a second device, not just the owner's browser.
- Save the private host link somewhere secure. Anyone who gets it can manage the village.
- The current host credential is a bearer link, not a full account system. Do not post it publicly.
- The app intentionally keeps letters sealed until the village's December 25 midnight in the creator's timezone. Test the configured date behavior before launch.
- Practice mode (blank Supabase config) stores data only in that browser and does not create cross-device sharing.
- Supabase project owners can access their own database contents.
- This is a small seasonal app, not a hardened platform against determined abuse. Keep guest submissions monitored and close the post office if spam appears.

## Included interactions

- Walk around with WASD/arrow keys, tap-to-walk, or the on-screen directional pad.
- Collect seven hidden stars in the Great Star Hunt. Progress is saved on that device for that village.
- Play Gift Match: four pairs, 45 seconds.
- Visit the Great Tree, Post Office, Clock Tower, Cocoa Stall, Town Hall, and Frozen Pond.
