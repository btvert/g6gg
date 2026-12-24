import { item } from "./model.js";
const env = process.env;
async function json(url, opts = {}) {
  const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw Error("Provider unavailable");
  return res.json();
}
export async function lookup(provider, user, kind) {
  if (!/^[\w-]{1,64}$/.test(user)) throw Error("Invalid username");
  if (provider === "Steam" && env.STEAM_API_KEY) {
    const call = async (path, params) =>
      (
        await json(
          "https://api.steampowered.com/" +
            path +
            "/?" +
            new URLSearchParams({ key: env.STEAM_API_KEY, ...params }),
        )
      ).response;
    const steamid = /^\d{17}$/.test(user)
      ? user
      : (await call("ISteamUser/ResolveVanityURL/v1", { vanityurl: user }))
          .steamid;
    if (!steamid) throw Error();
    const { games } = await call("IPlayerService/GetOwnedGames/v1", {
      steamid,
      include_appinfo: "true",
      include_played_free_games: "true",
    });
    return {
      url: "https://steamcommunity.com/profiles/" + steamid,
      items: games
        .sort((a, b) => b.playtime_forever - a.playtime_forever)
        .slice(0, 8)
        .map((g) => ({
          name: g.name.slice(0, 150),
          detail: (g.playtime_forever / 60).toFixed(1) + " h played",
          url: "https://store.steampowered.com/app/" + g.appid,
          image:
            "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/" +
            g.appid +
            "/header.jpg",
        })),
    };
  }
  if (provider === "Last.fm" && env.LASTFM_API_KEY) {
    const data = await json(
      "https://ws.audioscrobbler.com/2.0/?" +
        new URLSearchParams({
          method: "user.gettopartists",
          api_key: env.LASTFM_API_KEY,
          user,
          format: "json",
          limit: "8",
        }),
    );
    return {
      url: "https://www.last.fm/user/" + user,
      items: data.topartists.artist.map((a) => ({
        ...item(),
        name: a.name.slice(0, 150),
        detail: a.playcount + " plays",
        url: a.url,
      })),
    };
  }
  if (provider === "SoundCloud" && env.SOUNDCLOUD_CLIENT_SECRET) {
    const headers = {
      Authorization:
        "Basic " +
        Buffer.from(
          env.SOUNDCLOUD_CLIENT_ID + ":" + env.SOUNDCLOUD_CLIENT_SECRET,
        ).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    };
    if (Date.now() > expires) {
      const data = await json("https://secure.soundcloud.com/oauth/token", {
        method: "POST",
        headers,
        body: "grant_type=client_credentials",
      });
      token = data.access_token;
      expires = Date.now() + (data.expires_in - 60) * 1000;
    }
    const get = (path) =>
      json("https://api.soundcloud.com/" + path, {
        headers: { Authorization: "OAuth " + token },
      });
    const url = "https://soundcloud.com/" + user;
    const account = await get("resolve?url=" + encodeURIComponent(url));
    const records = await get(
      "users/" +
        encodeURIComponent(account.urn || account.id) +
        "/" +
        (kind === "playlists" ? "playlists" : "likes/tracks") +
        "?limit=8&linked_partitioning=true",
    );
    return {
      url,
      items: (records.collection || records).map((row) => {
        const t = row.track || row;
        return {
          name: t.title.slice(0, 150),
          detail: t.user.username,
          url: t.permalink_url,
          image: t.artwork_url || "",
        };
      }),
    };
  }
  throw Error();
}
let token,
  expires = 0;
