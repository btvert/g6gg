# G6.gg

G6 is a React profile editor with a Node 24 server. The root opens the marketing page, /studio opens the editor, /dashboard shows account progress and /your_handle serves the published snapshot. New profiles display only a background and avatar. Guest edits stay in memory. Sign in and use Save draft to persist changes privately. Publish updates the public snapshot. Unpublishing releases the handle.

## Start locally

Run npm ci, npm test, npm run build and npm start. Open http://localhost:3000. Rebuild after editing the frontend. With no environment variables the editor works in guest mode. See [account setup](ACCOUNT_SETUP.md) to enable signup. For a connected server, copy .env.example to .env and run node --env-file=.env server.js after building.

## Azure launch

1. Use a Linux Azure App Service with Node 24, HTTPS only, and startup command npm start. Set the runtime variables in .env.example in App Service configuration. Set NODE_ENV to production. Keep keys out of Git and browser bundles. Use the public origin without a trailing slash for SITE_URL.
2. The g6gg Supabase project already has the migration under supabase/migrations. For a fresh project, apply all migrations in order. Set SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and the server-only SUPABASE_SECRET_KEY. Configure Supabase email/password auth, the site URL and approved redirects for the production origin. Configure SMTP before opening registration.
3. Add the GitHub Actions secret AZURE_WEBAPP_PUBLISH_PROFILE for that app, then the repository variable AZURE_WEBAPP_NAME. Run the workflow manually or push to main. With no app name the workflow runs build and tests only. The workflow packages dependencies on Linux, so leave remote builds off.
4. Bind g6.gg in App Service, complete the DNS validation and point the apex to the assigned app IP. Add the managed TLS certificate. Check /api/config, sign up, confirm email, save and reload a draft, publish and open the public URL in a different browser. Confirm that draft edits stay private.
5. Before launch, set up abuse reporting, policies for user media, storage quotas and cleanup for unreferenced uploads. Removing an image from a draft does not purge the underlying private object. Signed URLs expire after two hours. Reload to refresh them.

## Data sources

- Set STEAM_API_KEY for a public Steam vanity name or SteamID64 lookup, sorted by hours played. LASTFM_API_KEY enables top artists by username. SOUNDCLOUD_CLIENT_ID and SOUNDCLOUD_CLIENT_SECRET enable public SoundCloud likes and playlists. Imports are editable snapshots. Repeat import to update.
- Set SPOTIFY_CLIENT_ID and register https://g6.gg/spotify as an exact Spotify redirect URI. Use an approved account for development. Authorization uses PKCE and user-top-read. Import top artists, top tracks and public playlists. Tokens are discarded after import. Playlist membership does not measure plays. Spotify streaming history JSON imports calculate hours per artist and track locally. Choose nonoverlapping files to avoid double counting. Raw history never goes to the server.
- Xbox, PlayStation, Epic Games, Riot Games, Battle.net, Nintendo and Roblox blocks are self-reported. Xbox gamertags and PlayStation IDs have default links to Xbox and PSNProfiles. Other links can be entered manually. No provider account ownership or game data is verified. Confirm provider permissions for public commercial display before enabling API imports.
- The Fontshare catalog in fonts.json loads on demand through Fontshare CSS. Profile images are decoded, resized, stripped of metadata and encoded as WebP. MP3 uploads are stored as supplied.

## Lifetime Premium

Create a single Stripe one-time price. Set STRIPE_PRICE_ID, STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET. Send checkout.session.completed and checkout.session.async_payment_succeeded to https://g6.gg/api/webhook. Confirm a test payment updates g6_lifetime and replaying the webhook is harmless before entering live keys. The return URL alone never grants access. Refunds and disputes require manual entitlement review.

PREMIUM_FEATURES is a comma-separated feature list. Custom fonts are always free. Monetization is off unless MONETIZATION_ENABLED=true is explicitly set. In free beta checkout is disabled, customization gates are empty, and Image Host is available to verified accounts. When monetization is enabled, defaults are fire,water,electricity,layouts,typewriter,seo,advanced,effects,pages. Existing environment overrides continue to take precedence. Set an empty string for all-free publishing. Changes apply at next publication. Editors can try effects before buying. Checkout is unavailable until configured. Disable all gates during a free beta.

## Testing

The Node suite uses a local Supabase REST double and synthetic Stripe events. It does not contact payment services or production accounts. Run a live provider smoke test before launch.

## Studio and sharing

Apply the studio_host migration before starting this build. Private audio lives in g6-audio. Profiles support 12 MP3s up to 20 MiB each, with individual artwork and titles. Playback starts on user interaction. Cursor images are resized to fit 32 pixels when saved. Profile images and signed audio expire after two hours in an open tab. Use a storage lifecycle job to purge abandoned objects after checking both snapshots. Configure upload quotas and moderation before opening public registration.

Discord user IDs fetch public Lanyard presence every 30 seconds while enabled. A participating account and available avatar or decoration data are required. Server widgets accept an invite code and use Discord's public invite counts. These are display widgets and do not verify ownership.

Set STRIPE_HOST_PRICE_ID to a distinct one-time Stripe price for Image Host. The Premium and Host dialogs support gifts to a published handle. The recipient is fixed at checkout creation. The webhook checks the paid line item against that product's configured price. Check both products in Stripe test mode before enabling real charges. Premium publishing options include layouts, advanced (cursor, gradient and swap), typewriter, effects (Aurora sky and Rainbow lettering) and seo in addition to the original flags. No price or discount is assumed in the UI.

Image Host shares are public by link, independent of profile publishing. Up to 200 images and text pastes are listed per account. View counts measure requests including repeated requests and bots. Gallery previews use temporary signed URLs. Removing an item disables its share path. Set SITE_URL to the canonical app origin. SHARE_DOMAINS is an optional comma-separated list of bare public hostnames. Point each to the app and provision TLS. Users may verify one additional hostname via the TXT challenge shown in Host. The operator must still bind the hostname and certificate. Serve only /s/ on these alternate hosts. Keep the app origin separate from user domains.

## Vercel staging

Use the Vite preset and Node 24. Vite builds the static editor into dist. The api/g6.js function handles the Express API, shared content and profile metadata through vercel.json rewrites. The standalone entry point remains npm start for local and Azure use.

Without Supabase settings, the editor starts in guest mode. To enable persistence, set SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY in the Vercel production environment, set SITE_URL to the production origin and allow that origin in Supabase Auth. Keep secrets server-side. Redeploy after changing variables. Vercel function payload limits apply to uploads and responses even when the standalone server accepts larger files.

### Profile pages and legal hosts

Profiles support up to five vertically scrolling sections, with 24 blocks per section and 60 overall. The first section holds the profile identity; additional sections can have titles and custom blocks. Existing profile JSON remains compatible. All fonts and profile pages are free during the beta. The public leaderboard lists at most 100 published profiles, ranked by recorded views, and excludes profiles that hide views or opt out of listing.

Attach `privacy.g6.gg` and `terms.g6.gg` to the same Vercel project (or bind them to the same app after Azure migration). The hostname selects the legal page at its root; the main site also supports /privacy and /terms. On Azure, these hosts need their own HTTPS bindings. The terms page is intentionally a placeholder; review the privacy policy and complete the terms before public launch.
