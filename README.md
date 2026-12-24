# G6.gg

G6 is a React profile editor with a Node 24 server. The root opens the editor and /your_handle serves the published snapshot. New profiles display only a background and avatar. Guest edits stay in memory. Sign in and use Save draft to persist changes privately. Publish updates the public snapshot. Unpublishing releases the handle.

## Start locally

Run npm ci, npm test, npm run build and npm start. Open http://localhost:3000. Rebuild after editing the frontend. With no environment variables the editor works in guest mode. For a connected server, copy .env.example to .env and run node --env-file=.env server.js after building.

## Azure launch

1. Use a Linux Azure App Service with Node 24, HTTPS only, and startup command npm start. Set the runtime variables in .env.example in App Service configuration. Set NODE_ENV to production. Keep keys out of Git and browser bundles. Use the public origin without a trailing slash for SITE_URL.
2. The g6gg Supabase project already has the migration under supabase/migrations. For a fresh project, apply it once. Set SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and the server-only SUPABASE_SECRET_KEY. Configure Supabase email/password auth, the site URL and approved redirects for the production origin. Configure SMTP before opening registration.
3. Add the GitHub Actions secret AZURE_WEBAPP_PUBLISH_PROFILE for that app, then the repository variable AZURE_WEBAPP_NAME. Run the workflow manually or push to main. With no app name the workflow runs build and tests only. The workflow packages dependencies on Linux, so leave remote builds off.
4. Bind g6.gg in App Service, complete the DNS validation and point the apex to the assigned app IP. Add the managed TLS certificate. Check /api/config, sign up, confirm email, save and reload a draft, publish and open the public URL in a different browser. Confirm that draft edits stay private.
5. Before launch, set up abuse reporting, policies for user media, storage quotas and cleanup for unreferenced uploads. Removing an image from a draft does not purge the underlying private object. Signed URLs expire after two hours. Reload to refresh them.

## Data sources

- Set STEAM_API_KEY for a public Steam vanity name or SteamID64 lookup, sorted by hours played. LASTFM_API_KEY enables top artists by username. SOUNDCLOUD_CLIENT_ID and SOUNDCLOUD_CLIENT_SECRET enable public SoundCloud likes and playlists. Imports are editable snapshots. Repeat import to update.
- Set SPOTIFY_CLIENT_ID and register https://g6.gg/spotify as an exact Spotify redirect URI. Use an approved account for development. Authorization uses PKCE and user-top-read. Import top artists, top tracks and public playlists. Tokens are discarded after import. Playlist membership does not measure plays. Spotify streaming history JSON imports calculate hours per artist and track locally. Choose nonoverlapping files to avoid double counting. Raw history never goes to the server.
- Xbox, PlayStation, Epic Games, Riot Games, Battle.net, Nintendo and Roblox blocks are self-reported. Xbox gamertags and PlayStation IDs have default links to Xbox and PSNProfiles. Other links can be entered manually. No provider account ownership or game data is verified. Confirm provider permissions for public commercial display before enabling API imports.
- The Fontshare catalog in fonts.json loads on demand through Fontshare CSS. Media uploads are decoded, resized, stripped of metadata and encoded as WebP. Raw uploaded files are never served.

## Lifetime Premium

Create a single Stripe one-time price. Set STRIPE_PRICE_ID, STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET. Send checkout.session.completed and checkout.session.async_payment_succeeded to https://g6.gg/api/webhook. Confirm a test payment updates g6_lifetime and replaying the webhook is harmless before entering live keys. The return URL alone never grants access. Refunds and disputes require manual entitlement review.

PREMIUM_FEATURES is a comma-separated list of fire, water, electricity, glow, fonts, custom, banner and edges. Defaults are fire,water,electricity. Set an empty string for all-free publishing. Changes apply at next publication. Editors can try effects before buying. Checkout is unavailable until configured. Disable all gates during a free beta.

## Testing

The Node suite uses a local Supabase REST double and synthetic Stripe events. It does not contact payment services or production accounts. Run a live provider smoke test before launch.
