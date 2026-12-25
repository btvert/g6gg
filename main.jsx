import {
  assets,
  sectionOf,
  sectionsOf,
  maxBlocks,
  maxSectionBlocks,
  normalizeAppearance,
} from "./extras";
import { Host, Buy } from "./Host";
import { Images, Music, Layers } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  UserRound,
  Blocks,
  Palette,
  Link2,
  Monitor,
  Smartphone,
  Undo2,
  Redo2,
  Eye,
  ArrowUpRight,
  Plus,
  X,
  Crown,
  Save,
  ArrowLeft,
  CloudCheck,
  Upload,
  BookOpen,
} from "lucide-react";
import { auth, api, config } from "./api.js";
import { connect, spotify } from "./spotify.js";
import { fresh, block, platforms, listening, gates, item } from "./model.js";
import { Page, Icon } from "./Page.jsx";
import { Panel, Button } from "./controls.jsx";
import { Legal, Leaderboard } from "./PublicExtras.jsx";
import { Home } from "./Home";
import { Account } from "./Account";
import { profile, validationMessage } from "./schema.js";
import { routes, validHandle } from "./routes";
import "./style.css";
import "./site.css";
const query = new URLSearchParams(location.search);
const initialTab = query.get("tab");
const route = ["privacy.g6.gg", "terms.g6.gg"].includes(location.hostname)
  ? location.hostname.split(".")[0]
  : location.pathname.slice(1).replace(/\/$/, "");
const tabs = {
  Profile: UserRound,
  Blocks,
  Pages: Layers,
  Design: Palette,
  Links: Link2,
  Audio: Music,
  Host: Images,
};
function Public() {
  const [result, set] = useState({});
  useEffect(() => {
    api("page/" + encodeURIComponent(route.toLowerCase()))
      .then((v) => {
        set(v);
        document.title =
          v.page.seoTitle || (v.page.name || v.page.handle) + " · G6";
      })
      .catch((e) => set({ error: e.message }));
  }, []);
  return result.page ? (
    <Page live stats={result} page={result.page} images={result.images} />
  ) : (
    <center>
      <h2>{result.error || "Loading…"}</h2>
      <a href="/">G6 Studio</a>
    </center>
  );
}
function Studio() {
  const [p, set] = useState(fresh),
    [tab, choose] = useState(
      Object.hasOwn(tabs, initialTab) ? initialTab : "Profile",
    ),
    [selected, pick] = useState(-1),
    [targetSection, setTargetSection] = useState(0),
    [images, setImages] = useState({}),
    [modal, open] = useState(initialTab === "Premium" ? "Premium" : ""),
    [message, notify] = useState(""),
    [phone, mobile] = useState(false),
    [preview, view] = useState(false),
    [busy, working] = useState(false),
    [user, login] = useState(null),
    [stats, updateStats] = useState({}),
    [premium, grant] = useState(false),
    [published, live] = useState(""),
    [saved, mark] = useState(null),
    [ready, loaded] = useState(!auth);
  const past = useRef([]),
    future = useRef([]),
    timer = useRef(),
    avatarFile = useRef(),
    panel = useRef(),
    files = useRef(new Map());
  const locked = premium ? [] : gates(p, config.paid);
  function toast(s) {
    notify(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => notify(""), 5000);
  }
  async function run(fn) {
    working(true);
    try {
      await fn();
    } catch (e) {
      if (e.code === "activation_required") {
        location.assign("/dashboard");
        return;
      }
      if (e.path?.[0] === "blocks" && typeof e.path[1] === "number")
        navigate("Blocks", e.path[1]);
      else if (e.path?.[0] === "links") navigate("Links");
      else if (e.path?.[0] === "tracks") navigate("Audio");
      toast(e.message);
    } finally {
      working(false);
    }
  }
  function change(next) {
    past.current = [...past.current.slice(-59), p];
    future.current = [];
    set(next);
  }
  function patch(v) {
    change({ ...p, ...v });
  }
  function navigate(name, i = -1) {
    choose(name);
    pick(i);
    panel.current?.scrollTo(0, 0);
  }
  function move(from, to) {
    if (from.length) {
      to.push(p);
      set(from.pop());
      navigate(tab);
    }
  }
  function append(list, base = p) {
    const section = Math.min(targetSection, sectionsOf(base).length - 1);
    if (
      base.blocks.length + list.length > maxBlocks ||
      base.blocks.filter((b) => sectionOf(b) === section).length + list.length >
        maxSectionBlocks
    ) {
      toast("Limit reached: 24 blocks per page, 60 total.");
      return;
    }
    change({
      ...base,
      blocks: [...base.blocks, ...list.map((b) => ({ ...b, section }))],
    });
    open("");
    navigate("Blocks", base.blocks.length);
  }
  useEffect(() => {
    if (!auth) return;
    run(async () => {
      const { data } = await auth.getSession();
      const account = data.session?.user;
      if (!account) {
        loaded(true);
        return;
      }
      const v = await api("me");
      login(account);
      grant(v.premium);
      updateStats(v);
      live(v.handle);
      setImages(v.images);
      const page = normalizeAppearance({ ...fresh(), ...v.page });
      const claim = sessionStorage.getItem("g6-claim");
      if (query.has("claim") && validHandle(claim || "")) {
        page.handle = claim;
        sessionStorage.removeItem("g6-claim");
      }
      set(page);
      mark(page);
      loaded(true);
      if (route === "spotify")
        append(
          (await spotify(config.spotify)).filter((b) => b.items.length),
          page,
        );
      if (location.search.includes("payment=complete")) {
        const product = new URLSearchParams(location.search).get("product");
        history.replaceState(null, "", "/studio");
        if (product === "gift")
          return toast(
            "Gift checkout returned. Activation follows payment verification.",
          );
        const key = product === "host" ? "hasHost" : "premium";
        for (let i = 0; !v[key] && i < 5; i++) {
          await new Promise((r) => setTimeout(r, 1500));
          Object.assign(v, await api("me"));
        }
        grant(v.premium);
        updateStats({ ...v });
        toast(
          v[key]
            ? "Lifetime access activated."
            : "Payment pending. Check again shortly.",
        );
      }
    });
  }, []);
  useEffect(() => {
    function exit(e) {
      if (p !== saved && (saved || past.current.length)) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    function esc(e) {
      if (e.key === "Escape") {
        open("");
        view(false);
      }
    }
    window.addEventListener("beforeunload", exit);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("beforeunload", exit);
      window.removeEventListener("keydown", esc);
    };
  }, [p, saved]);
  function buy(product, gift) {
    run(async () => {
      if (await save())
        location.assign((await api("checkout", { product, gift })).url);
    });
  }
  function upload(file, done, audio = false) {
    if (!file) return;
    if (audio && (file.type !== "audio/mpeg" || file.size > 20971520))
      return toast("Choose an MP3 up to 20 MB.");
    if (
      !audio &&
      (file.size > 8388608 ||
        !["image/png", "image/jpeg", "image/webp"].includes(file.type))
    )
      return toast("Choose a PNG, JPG or WebP up to 8 MB.");
    const id = "local:" + crypto.randomUUID();
    files.current.set(id, file);
    setImages((old) => ({ ...old, [id]: URL.createObjectURL(file) }));
    done(id);
  }
  async function save(publish = false) {
    if (!user) {
      open("Account");
      return false;
    }
    if (publish && locked.length) {
      open("Premium");
      return false;
    }
    let next = normalizeAppearance(structuredClone(p));
    const check = structuredClone(next);
    for (const [obj, k] of assets(check)) {
      const file = files.current.get(obj[k]);
      if (file)
        obj[k] =
          (file.type === "audio/mpeg" ? "audio:" : "media:") + obj[k].slice(6);
    }
    function validate(value) {
      const result = profile.safeParse(value);
      if (!result.success) {
        const issue = result.error.issues[0];
        throw Object.assign(Error(validationMessage(issue, value)), {
          path: issue.path,
        });
      }
      return result.data;
    }
    validate(check);
    const refs = assets(next);
    for (const id of new Set(refs.map(([obj, k]) => obj[k]))) {
      const file = files.current.get(id);
      if (!file) continue;
      const result = await api(
        file.type === "audio/mpeg"
          ? "audio"
          : id === next.cursor
            ? "upload?cursor=1"
            : id === next.favicon
              ? "upload?favicon=1"
              : "upload",
        file,
      );
      setImages((old) => ({ ...old, [result.id]: result.src }));
      for (const [obj, k] of refs) if (obj[k] === id) obj[k] = result.id;
    }
    next = validate(next);
    const result = await api("save", { page: next, publish });
    updateStats((old) => ({ ...old, uid: result.uid, views: result.views }));
    set(next);
    mark(next);
    if (publish) {
      live(next.handle);
      open("Published");
    } else toast("Draft saved");
    return true;
  }
  async function sign(e) {
    const f = new FormData(e.currentTarget.form);
    const email = f.get("email"),
      password = f.get("password");
    if (!email || password.length < 8)
      throw Error("Enter an email and a password of at least 8 characters.");
    const { data, error } = await auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.session)
      return toast("Confirm your email, then sign in here to keep editing.");
    const v = await api("me");
    if (v.page) {
      if (
        !past.current.length ||
        confirm("Load your saved page? Cancel keeps your current edits.")
      ) {
        const loadedPage = normalizeAppearance({ ...fresh(), ...v.page });
        set(loadedPage);
        mark(loadedPage);
        past.current = [];
        future.current = [];
        navigate("Profile");
      }
    }
    login(data.user);
    setImages((old) => ({ ...old, ...v.images }));
    grant(v.premium);
    updateStats(v);
    live(v.handle);
    open("");
    toast("Signed in");
  }
  async function importData(b, setBlock, kind) {
    if (!user) return open("Account");
    if (b.items.length && !confirm("Replace these items with public data?"))
      return;
    const result = await api("import", {
      source: b.source,
      username: b.username,
      kind,
    });
    setBlock(result);
  }
  function add(source, title, layout) {
    const b = block(source, title, layout);
    if (!config[source]) b.items.push(item());
    append([b]);
  }
  const avatar = () => avatarFile.current.click();
  const controls = (
    <div className="switch">
      <Button
        icon={Monitor}
        label="Desktop"
        cls={!phone ? "active" : ""}
        action={() => mobile(false)}
      />
      <Button
        icon={Smartphone}
        label="Mobile"
        cls={phone ? "active" : ""}
        action={() => mobile(true)}
      />
    </div>
  );
  return (
    <div className={"studio" + (preview ? " preview" : "")}>
      <input
        type="file"
        hidden
        ref={avatarFile}
        accept="image/png,image/webp,image/jpeg"
        onChange={(e) => {
          upload(e.target.files[0], (avatar) => patch({ avatar }));
          e.target.value = "";
        }}
      />
      <header>
        <div className="row">
          <a
            className="logo"
            href={user ? "/dashboard" : "/"}
            aria-label={user ? "Dashboard" : "Home"}
          >
            <img src="/logo.png" alt="G6" />
          </a>
          <i />
          <strong className="hide">Profile studio</strong>
          {!preview && (
            <>
              <Button
                label="Undo"
                icon={Undo2}
                disabled={!past.current.length}
                action={() => move(past.current, future.current)}
              />
              <Button
                label="Redo"
                icon={Redo2}
                disabled={!future.current.length}
                action={() => move(future.current, past.current)}
              />
            </>
          )}
        </div>
        {controls}
        <div className="row tools">
          {!preview && (
            <>
              {config.monetization && (
                <button
                  title="Lifetime Premium"
                  className="gold"
                  onClick={() => open("Premium")}
                >
                  <Crown size={17} />
                  <span>Premium</span>
                </button>
              )}
              <Button
                icon={saved === p ? CloudCheck : Save}
                label="Save draft"
                action={() => run(() => save())}
              />
            </>
          )}
          <button
            className="plain"
            aria-label={preview ? "Back to editor" : "Preview"}
            onClick={() => view(!preview)}
          >
            {preview ? (
              <>
                <ArrowLeft size={16} />
                Edit
              </>
            ) : (
              <>
                <Eye size={16} />
                <span>Preview</span>
              </>
            )}
          </button>
          <button className="primary" onClick={() => run(() => save(true))}>
            Publish
            <ArrowUpRight size={17} />
          </button>
        </div>
      </header>
      {!preview && (
        <aside>
          <nav>
            {Object.entries(tabs).map(([name, I]) => (
              <button
                key={name}
                className={tab === name ? "current" : ""}
                onClick={() => navigate(name)}
              >
                <I size={19} />
                {name}
              </button>
            ))}
          </nav>
          <div className="panel" ref={panel}>
            {tab === "Host" ? (
              <Host {...{ user, stats, run, open, buy, toast }} />
            ) : (
              <Panel
                {...{
                  tab,
                  p,
                  patch,
                  images,
                  upload,
                  open: (name) => {
                    if (name === "Add block") setTargetSection(0);
                    open(name);
                  },
                  selected,
                  run,
                  importData,
                  avatar,
                }}
                setSelected={(i) => navigate("Blocks", i)}
                addSectionBlock={(i) => {
                  setTargetSection(i);
                  open("Add block");
                }}
              />
            )}
          </div>
          <footer>
            <button onClick={() => open("Account")}>
              <UserRound size={17} />
              {user ? "Account" : "Sign in"}
            </button>
            <small>
              {!user
                ? "Guest session"
                : saved === p
                  ? "Saved"
                  : "Unsaved changes"}
            </small>
          </footer>
        </aside>
      )}
      <main className={phone ? "phone" : ""}>
        <div className="screen">
          <Page
            page={p}
            stats={stats}
            images={images}
            edit={preview ? null : (i) => navigate("Blocks", i)}
            avatar={avatar}
          />
        </div>
        {!preview && (
          <button
            className="add"
            onClick={() => {
              setTargetSection(0);
              open("Add block");
            }}
          >
            <Plus size={19} />
            Add block
          </button>
        )}
      </main>
      {modal && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) open("");
          }}
        >
          <div className="dialog" role="dialog" aria-label={modal}>
            <div className="row">
              <h2 className="grow">{modal}</h2>
              <Button label="Close" icon={X} action={() => open("")} />
            </div>
            {modal === "Add block" && (
              <>
                <button
                  className="custom"
                  onClick={() => add("", "Favorites", "Gallery")}
                >
                  <BookOpen />
                  Custom favorites
                  <Plus size={17} />
                </button>
                <div className="tiles">
                  <button
                    onClick={() =>
                      append([
                        {
                          ...block("", "About me", "List"),
                          wide: true,
                          text: "",
                        },
                      ])
                    }
                  >
                    <BookOpen />
                    Text section
                  </button>
                  <button
                    onClick={() =>
                      append([
                        {
                          ...block("", "Featured project", "Spotlight"),
                          wide: true,
                          items: [item()],
                        },
                      ])
                    }
                  >
                    <Images />
                    Featured project
                  </button>
                </div>
                <h3>Gaming</h3>
                <div className="tiles">
                  {platforms.slice(0, 8).map((s) => (
                    <button
                      key={s}
                      onClick={() => add(s, s + " games", "List")}
                    >
                      <Icon name={s} />
                      {s}
                    </button>
                  ))}
                </div>
                <h3>Music</h3>
                <div className="tiles">
                  {platforms.slice(8).map((s) => (
                    <button
                      key={s}
                      onClick={() =>
                        add(
                          s,
                          s === "SoundCloud" ? "Liked tracks" : "Top artists",
                          "List",
                        )
                      }
                    >
                      <Icon name={s} />
                      {s}
                    </button>
                  ))}
                </div>
                <h3>Spotlights</h3>
                <div className="tiles">
                  {[
                    "Favorite game",
                    "Favorite artist",
                    "Listening hours",
                    "Playlists",
                  ].map((s) => (
                    <button
                      key={s}
                      onClick={() =>
                        add("", s, s === "Playlists" ? "Gallery" : "Spotlight")
                      }
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <h3>Import from Spotify</h3>
                {config.spotify && (
                  <button
                    className="plain full"
                    onClick={() =>
                      run(async () => {
                        if (await save()) await connect(config.spotify);
                      })
                    }
                  >
                    <Icon name="Spotify" />
                    Connect Spotify
                  </button>
                )}
                <label className="file">
                  <Upload size={16} />
                  Import listening history
                  <input
                    type="file"
                    multiple
                    hidden
                    accept=".json"
                    onChange={(e) => {
                      const list = Array.from(e.target.files);
                      e.target.value = "";
                      run(async () =>
                        append(
                          listening(
                            (
                              await Promise.all(
                                list.map(async (f) =>
                                  JSON.parse(await f.text()),
                                ),
                              )
                            ).flat(),
                          ),
                        ),
                      );
                    }}
                  />
                </label>
                <small>
                  Select Spotify streaming history JSON files. Only totals and
                  top entries are saved.
                </small>
              </>
            )}
            {modal === "Account" &&
              (!auth ? (
                <p>
                  Guest editor only. This server needs Supabase settings to
                  enable accounts, drafts and publishing. Keep this tab open to
                  keep your changes.
                </p>
              ) : user ? (
                <>
                  <p>{user.email}</p>
                  <a className="plain full" href="/dashboard">
                    Account overview
                  </a>
                  {published && (
                    <>
                      <a href={"/" + published} target="_blank">
                        g6.gg/{published}
                      </a>
                      <button
                        className="plain full"
                        onClick={() =>
                          run(async () => {
                            if (confirm("Unpublish and release your handle?")) {
                              await api("unpublish", {});
                              live(null);
                              open("");
                            }
                          })
                        }
                      >
                        Unpublish
                      </button>
                    </>
                  )}
                  <button
                    className="plain full"
                    onClick={() =>
                      run(async () => {
                        if (saved !== p && !confirm("Discard unsaved edits?"))
                          return;
                        await auth.signOut();
                        window.onbeforeunload = null;
                        mark(p);
                        setTimeout(() => location.replace("/"), 100);
                      })
                    }
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <form onSubmit={(e) => e.preventDefault()}>
                  <small>
                    Sign in to save your draft or publish. Guest edits last
                    until you leave.
                  </small>
                  <label>
                    Email
                    <input type="email" name="email" required />
                  </label>
                  <label>
                    Password
                    <input
                      type="password"
                      minLength={8}
                      name="password"
                      required
                    />
                  </label>
                  <button
                    className="primary full"
                    onClick={(e) => run(() => sign(e))}
                  >
                    Sign in
                  </button>
                  <a
                    className="plain full"
                    href="/signup"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Create account in a new tab
                  </a>
                  <a className="plain full" href="/login">
                    Google, Discord or password reset
                  </a>
                </form>
              ))}
            {modal === "Premium" &&
              (!config.monetization ? (
                <p>
                  All customization and Image Host features are free during
                  beta.
                </p>
              ) : (
                <>
                  <p>
                    {premium
                      ? "Lifetime Premium is active on your account."
                      : "One payment. Lifetime access on this account."}
                  </p>
                  <p>
                    {config.paid.length
                      ? "Premium features include " + config.paid.join(", ")
                      : "All features are currently free."}
                  </p>
                  <small>Includes the exclusive Premium badge.</small>
                  <Buy product="premium" owned={premium} buy={buy} />
                </>
              ))}
            {modal === "Published" && (
              <>
                <a href={"/" + published} target="_blank">
                  g6.gg/{published}
                </a>
                <button
                  className="primary full"
                  onClick={() =>
                    run(async () => {
                      await navigator.clipboard.writeText(
                        location.origin + "/" + published,
                      );
                      toast("Link copied");
                    })
                  }
                >
                  Copy link
                </button>
              </>
            )}
          </div>
        </div>
      )}
      {(!ready || busy) && (
        <div className="overlay busy">
          {!ready && !busy ? (
            <button onClick={() => location.reload()}>
              Retry loading account
            </button>
          ) : (
            "Working…"
          )}
        </div>
      )}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(
  route === "privacy" || route === "terms" ? (
    <Legal kind={route} />
  ) : route === "leaderboard" ? (
    <Leaderboard />
  ) : !route ? (
    <Home />
  ) : route === "studio" || route === "spotify" ? (
    <Studio />
  ) : routes.includes(route) ? (
    <Account route={route} />
  ) : (
    <Public />
  ),
);
