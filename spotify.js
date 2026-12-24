import { block, item } from "./model.js";
const redirect_uri = location.origin + "/spotify";
const encode = (b) =>
  btoa(String.fromCharCode(...new Uint8Array(b)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
export async function connect(client_id) {
  const verifier = encode(crypto.getRandomValues(new Uint8Array(48))),
    state = crypto.randomUUID();
  const code_challenge = encode(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)),
  );
  sessionStorage.setItem("spotify", JSON.stringify({ verifier, state }));
  location.assign(
    "https://accounts.spotify.com/authorize?" +
      new URLSearchParams({
        client_id,
        redirect_uri,
        response_type: "code",
        state,
        code_challenge,
        code_challenge_method: "S256",
        scope: "user-top-read",
      }),
  );
}
export async function spotify(client_id) {
  const q = new URLSearchParams(location.search);
  history.replaceState(null, "", "/studio");
  const saved = JSON.parse(sessionStorage.getItem("spotify"));
  sessionStorage.removeItem("spotify");
  if (!saved || q.get("state") !== saved.state || !q.get("code"))
    throw Error("Spotify authorization cancelled.");
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id,
      grant_type: "authorization_code",
      redirect_uri,
      code: q.get("code"),
      code_verifier: saved.verifier,
    }),
  });
  if (!response.ok) throw Error("Spotify authorization failed.");
  const { access_token } = await response.json();
  return Promise.all(
    [
      ["Top artists", "top/artists"],
      ["Top tracks", "top/tracks"],
      ["Public playlists", "playlists"],
    ].map(async ([title, path]) => {
      const r = await fetch(
        "https://api.spotify.com/v1/me/" + path + "?limit=8",
        { headers: { Authorization: "Bearer " + access_token } },
      );
      if (!r.ok) throw Error("Spotify could not load " + title);
      const { items } = await r.json();
      return {
        ...block("Spotify", title, "List"),
        items: items
          .filter((x) => x && (path !== "playlists" || x.public))
          .map((x) => ({
            ...item(),
            name: x.name.slice(0, 150),
            detail:
              x.artists
                ?.map((a) => a.name)
                .join(", ")
                .slice(0, 180) || "",
            image: (x.images || x.album?.images)?.[0]?.url || "",
            url: x.external_urls.spotify,
          })),
      };
    }),
  );
}
