import React, { useEffect, useState } from "react";
import { Nav, Brand, community } from "./Home.jsx";
import { api } from "./api.js";
import { Eye, Trophy, ArrowUpRight } from "lucide-react";
export function Legal({ kind }) {
  const privacy = kind === "privacy";
  useEffect(() => {
    document.title =
      (privacy ? "Privacy policy" : "Terms of service") + " · G6";
  }, [privacy]);
  return (
    <div className="site legal">
      <div className="topbar">
        <a href="https://www.g6.gg/" className="gbrand">
          <img src="/logo.png" alt="G6" />
        </a>
        <a className="soft" href="https://www.g6.gg/">
          Back to G6
        </a>
      </div>
      <article className="legal-body">
        {privacy ? (
          <>
            <h1>Privacy policy</h1>
            <p className="legaldate">Updated December 24, 2026</p>
            <p>
              G6 is a profile-building and image-sharing service operated by
              Brandon Thery. This policy explains what information G6 processes
              during its beta and how that information is used and shared.
            </p>
            <h2>Information you provide</h2>
            <p>
              When you register, G6 uses Supabase Auth to store account
              identifiers, your email address, verification status, login
              identities and authentication information. If you use email and
              password, Supabase handles password hashing and recovery. When you
              connect Google or Discord, the provider sends the account
              information necessary for authentication, such as your email,
              username, identifier and profile image when available.
            </p>
            <p>
              G6 stores the profile content you enter, including your display
              name, username, biography, optional location, pronouns,
              occupation, links, gaming and music data, customization settings,
              and uploaded images or audio. Image Host also stores shared images
              and text pastes, titles, domain settings and view totals. The app
              uses this information to save drafts, publish your pages, serve
              media, and maintain accounts.
            </p>
            <h2>Public content and visibility</h2>
            <p>
              Saved drafts are private to your account. Publishing makes your
              selected profile information, public media and links accessible to
              anyone who visits the profile. Published profiles may be indexed
              by search engines, and visitors may copy or save them. View totals
              are accumulated from profile requests, and eligible published
              profiles can appear on the leaderboard. You can hide view totals
              or disable leaderboard listing in your profile settings.
              Unpublishing releases the profile URL. Image Host links are
              accessible to anyone who has the link, independently of profile
              publishing.
            </p>
            <h2>Storage, logs and protection</h2>
            <p>
              G6 uses local and session storage to maintain sign-in sessions,
              OAuth state and temporary selections. The application counts
              profile and share requests and uses rate limits to protect the
              service. Hosting and authentication providers may process IP
              addresses, browser information, request metadata and security
              logs. G6 uses authentication, private media storage and temporary
              signed URLs. Publicly shared media can still be copied during
              access.
            </p>
            <h2>Third-party services</h2>
            <ul>
              <li>
                <a href="https://vercel.com/legal/privacy-policy">Vercel</a>{" "}
                hosts the website and API and may process request logs.
              </li>
              <li>
                <a href="https://supabase.com/privacy">Supabase</a> provides
                authentication, database storage and file storage.
              </li>
              <li>
                <a href="https://resend.com/legal/privacy-policy">Resend</a>{" "}
                delivers verification and recovery emails through Supabase SMTP,
                processing email addresses and delivery information.
              </li>
              <li>
                <a href="https://www.cloudflare.com/privacypolicy/">
                  Cloudflare Turnstile
                </a>{" "}
                processes challenge and security signals to prevent automated
                abuse.
              </li>
              <li>
                <a href="https://policies.google.com/privacy">Google</a> and{" "}
                <a href="https://discord.com/privacy">Discord</a> provide
                optional sign-in. Discord may also provide invite information,
                avatar images and decorations.
              </li>
              <li>
                <a href="https://lanyard.rest/">Lanyard</a> provides optional
                public Discord presence data when you enter a Discord ID.
                Visitors' browsers request that presence data.
              </li>
              <li>
                <a href="https://www.spotify.com/legal/privacy-policy/">
                  Spotify
                </a>
                ,{" "}
                <a href="https://store.steampowered.com/privacy_agreement/">
                  Steam
                </a>
                , <a href="https://soundcloud.com/pages/privacy/">SoundCloud</a>{" "}
                and <a href="https://www.last.fm/legal/privacy">Last.fm</a>{" "}
                support optional gaming and music imports when enabled. G6
                stores selected results as profile content. Spotify
                authorization uses a browser-based OAuth flow. Imported Spotify
                history files are processed locally to calculate totals and top
                entries.
              </li>
              <li>
                <a href="https://www.fontshare.com/">Fontshare</a> supplies
                optional custom fonts. Browser requests for fonts, provider
                artwork and external links may disclose your IP address and
                other connection metadata to those services.
              </li>
              <li>
                <a href="https://stripe.com/privacy">Stripe</a> is intended for
                optional payments when monetization is enabled. Checkout is
                disabled during the free beta. G6 does not collect card details
                through its own editor.
              </li>
            </ul>
            <p>
              These services have their own privacy policies. G6 uses providers
              to operate the service, secure accounts and provide features users
              choose. G6 may also disclose information when legally required or
              necessary to address abuse or security incidents. The current beta
              does not contain an advertising network or an advertising tracking
              script.
            </p>
            <h2>Retention and your choices</h2>
            <p>
              Account and profile records remain stored while needed to provide
              the service. You can edit drafts, unpublish pages and remove
              hosted shares. Removing a reference to uploaded profile media does
              not necessarily immediately delete its stored object. Provider
              logs, backups and copies saved by third parties may remain for
              their applicable retention periods. G6 may retain information
              needed to fulfill legal, security and operational obligations.
            </p>
            <p>
              Depending on where you live, you may have rights to access,
              correct, delete, or receive a copy of your data, or object to or
              restrict certain processing. You can request help with account
              deletion or privacy questions through the{" "}
              <a href={community}>G6 community support server</a>. Ask for a
              private support channel and avoid posting sensitive details
              publicly. G6 may need to verify account ownership before acting on
              a request.
            </p>
            <h2>International processing and children</h2>
            <p>
              G6 and its providers may process information in the United States
              and other countries. G6 is intended for people old enough to use
              the service lawfully, and does not knowingly seek personal
              information from children under 13. If you believe a child has
              submitted personal information, contact G6 support.
            </p>
            <h2>Changes</h2>
            <p>
              As the service develops, this policy may change. The date above
              identifies the current published version.
            </p>
          </>
        ) : (
          <>
            <h1>Terms of service</h1>
            <p className="legaldate">Beta placeholder</p>
            <p>
              The full G6 terms of service are being prepared. This page is a
              placeholder and does not present finalized terms. Contact{" "}
              <a href={community}>G6 support</a> with questions.
            </p>
          </>
        )}
      </article>
      <div className="bottom">
        <a href="https://www.g6.gg/">G6</a>
        <a href="https://privacy.g6.gg/">Privacy</a>
        <a href="https://terms.g6.gg/">Terms</a>
      </div>
    </div>
  );
}
export function Leaderboard() {
  const [rows, set] = useState(null),
    [error, warn] = useState("");
  useEffect(() => {
    document.title = "Leaderboard · G6";
    api("leaderboard")
      .then((r) => set(r.profiles))
      .catch((e) => warn(e.message));
  }, []);
  return (
    <div className="site leaderboard">
      <Nav />
      <section className="wrap">
        <div className="leader-intro">
          <Trophy size={32} />
          <h1>Leaderboard</h1>
          <p>Most-viewed published profiles · all time</p>
        </div>
        <div className="ranking">
          <div className="rank-row rank-head">
            <span>Rank</span>
            <span>Profile</span>
            <span>Views</span>
          </div>
          {error ? (
            <p role="alert">{error}</p>
          ) : !rows ? (
            <p>Loading rankings…</p>
          ) : !rows.length ? (
            <p>No eligible profiles have been published yet.</p>
          ) : (
            rows.map((r, i) => (
              <a className="rank-row" key={r.handle} href={"/" + r.handle}>
                <strong className={i < 3 ? "rank-top" : ""}>#{i + 1}</strong>
                <span>
                  <b>{r.name || r.handle}</b>
                  <small>@{r.handle}</small>
                </span>
                <span>
                  <Eye size={17} />
                  {Number(r.views).toLocaleString()}
                  <ArrowUpRight size={16} />
                </span>
              </a>
            ))
          )}
        </div>
        <p className="ranknote">
          Counts reflect recorded profile requests; repeat visits may count.
          Only published profiles that allow listing are included.
        </p>
      </section>
    </div>
  );
}
