# G6 account setup

Production runs at https://www.g6.gg. The app uses the g6gg Supabase project iosvicncfguwvgdbkpga. The GitHub integration deploys main. Keep every credential out of Git and chat.

## 1. Supabase Auth

The signup_guard migration is already installed on this project. For a new project, apply all migrations in order.

- In Authentication → URL Configuration set Site URL to `https://www.g6.gg`. Add these exact redirect URLs to the allowlist.
  - `https://www.g6.gg/auth`
  - `https://www.g6.gg/reset`
- In Authentication → Hooks enable **Before User Created** using the Postgres function `public.g6_before_signup`. Enable it before allowing signups. Direct email signup attempts without a fresh matching ticket must be rejected. Google and Discord users must pass the separate G6 activation check after their first successful login.
- Under Sign In / Providers allow new users, enable email/password and Confirm email, and set a minimum password length of at least eight. Disable anonymous, phone and unused providers. Enable manual identity linking if users should connect additional providers in the dashboard.
- Leave Supabase's native CAPTCHA switch off. G6 uses Cloudflare Turnstile separately. The app checks confirmed email and a server-side activation record before allowing account API calls. If the hook is disabled, direct Auth requests can create unactivated users and send email. Do not skip the hook.
- Keep the default confirmation and reset templates with the Supabase ConfirmationURL variable. The PKCE callback requires the same browser and device that started the flow. Use the latest link.

## 2. Resend delivery

Verify a sending domain such as mail.g6.gg in Resend. Publish the exact DNS records Resend gives you and wait for verification. Use a sending-only API key scoped to that domain. In Supabase Authentication → SMTP Settings enable custom SMTP.

| Setting | Value |
| --- | --- |
| Sender | G6 |
| From | accounts@mail.g6.gg, if mail.g6.gg is verified |
| Host | smtp.resend.com |
| Port | 465 |
| Username | resend |
| Password | Resend sending API key |

Save, set appropriate Supabase Auth email rate limits, and disable click tracking on authentication mail. Supabase issues and validates the links. The Resend key belongs only in Supabase SMTP. No Resend variable is needed in Vercel.

## 3. Cloudflare Turnstile

Create a Managed widget for `www.g6.gg` in Cloudflare Turnstile. The apex `g6.gg` also covers its subdomains. Use the site key and secret from the same widget. G6 checks the success flag, expected action (signup or activate) and exact hostname against SITE_URL on the server. Email signup exchanges the response for a five-minute, single-use ticket bound to the email. OAuth activation requires a valid response after sign-in. Expired unconsumed tickets are removed during later registration attempts.

## 4. OAuth

Both providers use the same authorized redirect URI in their developer consoles.

```
https://iosvicncfguwvgdbkpga.supabase.co/auth/v1/callback
```

- Google Cloud → Google Auth Platform. Configure branding and audience, add test users if applicable and create a Web application client. Set the JavaScript origin to https://www.g6.gg. Add the redirect URI above. Enable Google in Supabase Authentication → Sign In / Providers and save its client ID and secret there.
- Discord Developer Portal → New Application → OAuth2. Add the same redirect URI. Copy the OAuth2 client ID and secret into Supabase's Discord provider and enable it. G6 requests identify and email. No bot token is used. The community invite at https://discord.gg/hCFpfkVPB3 is independent of OAuth.

## 5. Vercel

Under g6gg → Settings → Environment Variables, keep SITE_URL, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY. Add these production variables as each integration is ready.

```
TURNSTILE_SITE_KEY=<site key>
TURNSTILE_SECRET_KEY=<secret key>
EMAIL_SIGNUP_ENABLED=true
GOOGLE_OAUTH_ENABLED=true
DISCORD_OAUTH_ENABLED=true
```

Mark server secrets sensitive. Do not use VITE_ prefixes. Leave an unfinished provider's switch false. Redeploy production after changes. Check /api/config for captcha (public site key only), emailSignup and providers. Use a separate Supabase test project and separate Turnstile keys for local development.

## Acceptance checks

1. Visit /signup, complete the checkbox, confirm the email arrives through Resend, and open the link in the same browser. A second signup without a valid ticket should fail. Check expiry and resend.
2. Set up a username and save a draft. Verify it stays private until published. Sign out, log in again and test /recover.
3. With separate test accounts, sign in with each OAuth provider. Verify the one-time challenge appears and protected API calls are denied until it succeeds. Confirm returning users go to /dashboard. Test connecting another provider and cancelling consent.
4. Before changing the domain, update SITE_URL, both Supabase allowlisted URLs, Turnstile domains and Google origins. The provider callback stays on Supabase while the same project is used.
