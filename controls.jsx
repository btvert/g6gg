import {
  brands,
  switches,
  profileLayouts,
  scenery,
  textEffects,
  defaultFrameColor,
  alignments,
  alignment,
  avatarRoundness,
  sectionsOf,
  sectionOf,
  maxSections,
  maxSectionBlocks,
} from "./extras.js";
import React from "react";
import {
  Upload,
  X,
  ChevronDown,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Pencil,
  Check,
  AlignLeft,
  AlignCenter,
  AlignRight,
} from "lucide-react";
import {
  families,
  frameChoices,
  layouts,
  positions,
  socials,
  themes,
  item,
} from "./model.js";
import { Icon } from "./Page.jsx";
import { config } from "./api.js";
export function Button({ icon: I, label, action, disabled = false, cls = "" }) {
  return (
    <button
      className={"square " + cls}
      title={label}
      aria-label={label}
      onClick={action}
      disabled={disabled}
    >
      <I size={17} />
    </button>
  );
}
export function Field({
  label,
  value,
  change,
  max = 80,
  hint = "",
  area = false,
}) {
  const Tag = area ? "textarea" : "input";
  return (
    <label>
      {label}
      <Tag
        value={value}
        maxLength={max}
        placeholder={hint}
        onChange={(e) => change(e.target.value)}
      />
      {area && (
        <small className="counter">
          {value.length} / {max}
        </small>
      )}
    </label>
  );
}
export function Select({ label, value, change, options }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {options.map((x) => (
          <option key={x} value={x}>
            {x || "Use page style"}
          </option>
        ))}
      </select>
    </label>
  );
}
export function UploadBox({ title, value, change, upload, images }) {
  return (
    <div className="row">
      <label className="file">
        {value ? (
          <img src={images[value] || value} alt="" />
        ) : (
          <Upload size={16} />
        )}
        {title}
        <input
          hidden
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            upload(e.target.files[0], change);
            e.target.value = "";
          }}
        />
      </label>
      {value && (
        <Button icon={X} label={"Remove " + title} action={() => change("")} />
      )}
    </div>
  );
}
export function actions(arr, i, change) {
  function move(d) {
    const copy = [...arr];
    copy.splice(i + d, 0, ...copy.splice(i, 1));
    change(copy);
  }
  return (
    <>
      <Button
        label="Move up"
        icon={ArrowUp}
        disabled={!i}
        action={() => move(-1)}
      />
      <Button
        label="Move down"
        icon={ArrowDown}
        disabled={i === arr.length - 1}
        action={() => move(1)}
      />
      <Button
        label="Remove"
        icon={Trash2}
        action={() => change(arr.filter((_, j) => j !== i))}
      />
    </>
  );
}
function AlignButtons({ label, value, change }) {
  return (
    <div className="alignment">
      <span>{label}</span>
      <div role="group" aria-label={label}>
        {alignments.map((a, i) => {
          const Icon = [AlignLeft, AlignCenter, AlignRight][i];
          return (
            <button
              key={a}
              type="button"
              title={label + " " + a}
              aria-label={label + " " + a}
              aria-pressed={value === a}
              onClick={() => change(a)}
            >
              <Icon size={17} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
export function Panel({
  tab,
  p,
  patch,
  images,
  upload,
  open,
  selected,
  setSelected,
  run,
  importData,
  avatar,
  addSectionBlock,
}) {
  const field = (k, label, max, hint) => (
    <Field
      label={label}
      max={max}
      hint={hint}
      value={p[k]}
      change={(s) => patch({ [k]: s })}
    />
  );
  const file = (k, title) => (
    <UploadBox
      {...{ title, upload, images }}
      value={p[k]}
      change={(v) => patch({ [k]: v })}
    />
  );
  const color = (k, label) => (
    <label className="row">
      {label}
      <input
        type="color"
        value={
          p[k] ||
          (k === "nameColor" || k === "glowTextColor"
            ? p.ink
            : k === "frameColor"
              ? defaultFrameColor(p.frame, p.swap ? p.surface : p.accent)
              : p.accent)
        }
        onChange={(e) => patch({ [k]: e.target.value })}
      />
    </label>
  );
  const range = (k, label, unit, max, current = p[k]) => (
    <label>
      {label}
      <span className="badge">
        {current}
        {unit}
      </span>
      <input
        type="range"
        max={max}
        value={current}
        onChange={(e) => patch({ [k]: +e.target.value })}
      />
    </label>
  );
  const toggles = (...keys) =>
    keys.map((k) => (
      <label key={k} className="toggle">
        {switches[k]}
        <input
          type="checkbox"
          checked={p[k]}
          onChange={() => patch({ [k]: !p[k] })}
        />
      </label>
    ));
  const select = (k, label, options) => (
    <Select
      {...{ label, options }}
      value={p[k]}
      change={(v) => patch({ [k]: v })}
    />
  );
  if (tab === "Audio")
    return (
      <>
        <h2>Audio manager</h2>
        <small>
          Upload music you have permission to share. MP3 · 20 MB per track · up
          to 12 tracks.
        </small>
        {p.tracks.length < 12 && (
          <label className="file">
            <Upload size={16} />
            Add audio
            <input
              hidden
              type="file"
              accept="audio/mpeg,.mp3"
              onChange={(e) => {
                const f = e.target.files[0];
                e.target.value = "";
                upload(
                  f,
                  (file) =>
                    patch({
                      tracks: [
                        ...p.tracks,
                        {
                          file,
                          title: f.name.replace(/\.mp3$/i, "").slice(0, 100),
                          cover: "",
                        },
                      ],
                    }),
                  true,
                );
              }}
            />
          </label>
        )}
        {toggles("volume")}
        {p.tracks.map((t, i) => {
          const update = (v) =>
            patch({
              tracks: p.tracks.map((x) => (x === t ? { ...t, ...v } : x)),
            });
          return (
            <div className="group" key={t.file}>
              <div className="row">
                <b className="grow">Track {i + 1}</b>
                {actions(p.tracks, i, (tracks) => patch({ tracks }))}
              </div>
              <Field
                label="Audio title"
                value={t.title}
                max={100}
                change={(title) => update({ title })}
              />
              <UploadBox
                {...{ upload, images }}
                title="Cover art"
                value={t.cover}
                change={(cover) => update({ cover })}
              />
              <label className="file">
                Replace audio
                <input
                  hidden
                  type="file"
                  accept="audio/mpeg"
                  onChange={(e) => {
                    upload(e.target.files[0], (file) => update({ file }), true);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          );
        })}
      </>
    );
  if (tab === "Profile")
    return (
      <>
        <h2>Profile</h2>
        <div className="row avatarRow">
          <img alt="Your avatar" src={images[p.avatar] || "/cat.webp"} />
          <div>
            <button className="plain" onClick={avatar}>
              <Upload size={15} />
              Change avatar
            </button>
            <small>PNG, JPG or WebP · 8 MB max</small>
          </div>
          {p.avatar && (
            <Button
              icon={X}
              label="Reset avatar"
              action={() => patch({ avatar: "" })}
            />
          )}
        </div>
        <label>
          Username
          <div className="prefix">
            g6.gg/
            <input
              placeholder="username"
              value={p.handle}
              maxLength={24}
              onChange={(e) =>
                patch({
                  handle: e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9_]/g, ""),
                })
              }
            />
          </div>
        </label>
        {field("name", "Display name", 40, "Your name")}
        {file("favicon", "Custom browser favicon")}
        <small>
          Empty uses the G6 logo. The icon appears on your published page.
        </small>
        <Field
          area
          label="Bio"
          hint="A little about you…"
          value={p.bio}
          change={(bio) => patch({ bio })}
        />
        {field("location", "Location")}
        {field("pronouns", "Pronouns", 40)}
        {field("occupation", "Occupation")}
        {toggles("showUid", "showViews")}
        {p.showViews && toggles("leaderboard")}
        {toggles("badges")}
        <details>
          <summary>
            Discord widgets <ChevronDown size={16} />
          </summary>
          {field("discord", "Discord user ID", 20, "Numeric ID")}
          <small>
            Presence, avatar and decoration use public Lanyard data. Join the{" "}
            <a
              href="https://discord.gg/lanyard"
              target="_blank"
              rel="noreferrer"
            >
              Lanyard server
            </a>{" "}
            to enable sharing. IDs are self-reported.
          </small>
          {toggles("presence", "discordAvatar", "decoration")}
          {field("invite", "Server invite code", 64, "Code after discord.gg/")}
        </details>
        <details>
          <summary>
            Search & social previews <ChevronDown size={16} />
          </summary>
          {field("seoTitle", "Page title", 70)}
          {field("description", "Meta description", 180)}
          {file("shareImage", "Share image")}
          {toggles("animated")}
        </details>
        <hr />
        <h3>Background</h3>
        <div className="themes">
          {themes.map((t) => (
            <button
              title={t}
              aria-label={t}
              key={t}
              className={t + (!p.background && t === p.theme ? " chosen" : "")}
              style={{ backgroundColor: p.color }}
              onClick={() => patch({ theme: t, background: "" })}
            >
              {!p.background && t === p.theme && <Check size={16} />}
            </button>
          ))}
        </div>
        {p.theme === "Solid" && color("color", "Background color")}
        {file("background", "Upload background")}
        <details>
          <summary>
            Banner & edges <ChevronDown size={16} />
          </summary>
          {file("banner", "Banner")}
          {file("left", "Left edge")}
          {file("right", "Right edge")}
        </details>
      </>
    );
  if (tab === "Design")
    return (
      <>
        <h2>Design</h2>
        {select("layout", "Profile layout", profileLayouts)}
        {select("scene", "Background effects", scenery)}
        <h3>Text appearance</h3>
        {select("lettering", "Name style", textEffects)}
        {toggles("glowName")}
        {p.glowName && color("glowNameColor", "Name glow color")}
        {select("textEffect", "Profile text style", textEffects)}
        {toggles("glowText")}
        {p.glowText && color("glowTextColor", "Text glow color")}
        <h3>Avatar</h3>
        {color("avatarBorderColor", "Border color")}
        {range("avatarBorderWidth", "Border thickness", " px", 20)}
        {range("avatarRadius", "Avatar roundness", "%", 50, avatarRoundness(p))}
        <button
          className="plain full"
          onClick={() =>
            patch({
              avatarBorderWidth: 4,
              avatarBorderColor: "#f6f5ff",
              avatarRadius: null,
            })
          }
        >
          Reset avatar style
        </button>
        <h3>Alignment</h3>
        {[
          ["nameAlign", "Name"],
          ["factsAlign", "Location, pronouns & occupation"],
          ["bioAlign", "Bio"],
          ["socialsAlign", "Social row"],
        ].map(([k, label]) => (
          <AlignButtons
            key={k}
            {...{ label }}
            value={alignment(p, k)}
            change={(v) => patch({ [k]: v })}
          />
        ))}

        {toggles("typewriter")}
        {p.typewriter && (
          <details open>
            <summary>Typewriter lines</summary>
            <small>Your bio appears first.</small>
            {p.phrases.map((phrase, i) => (
              <div className="group" key={i}>
                <div className="row">
                  <b className="grow">Line {i + 1}</b>
                  {actions(p.phrases, i, (phrases) => patch({ phrases }))}
                </div>
                <Field
                  label="Text"
                  value={phrase}
                  change={(v) =>
                    patch({
                      phrases: p.phrases.map((x, j) => (i === j ? v : x)),
                    })
                  }
                />
              </div>
            ))}
            <button
              className="plain full"
              disabled={p.phrases.length >= 10}
              onClick={() => patch({ phrases: [...p.phrases, ""] })}
            >
              Add line
            </button>
          </details>
        )}
        {file("cursor", "Custom cursor")}
        <small>Use a small square image for the pointer.</small>
        <h3>Profile & block style</h3>
        {p.layout === "Classic" && !p.gradient && toggles("panel")}
        {range("blur", "Profile blur", " px", 80)}
        {range("radius", "Corner radius", " px", 48)}
        {range("opacity", "Opacity", "%", 100)}
        {color("surface", "Block color")}
        {color("ink", "Text color")}
        {color("nameColor", "Name color")}
        <button className="plain full" onClick={() => patch({ nameColor: "" })}>
          Match name to text color
        </button>
        {color("accent", "Accent color")}
        {color(
          "iconColor",
          p.mono ? "Social icon color" : "Fallback social icon color",
        )}
        {toggles("gradient", "swap", "mono")}
        <h3>Icons & badges</h3>
        {toggles("glowLinks")}
        {p.badges && toggles("glowBadges")}
        <h3>Borders</h3>
        <Select
          label="Profile and block border effect"
          options={frameChoices}
          value={p.frame}
          change={(frame) => patch({ frame })}
        />
        {color("frameColor", "Default border color")}
        <button
          className="plain full"
          onClick={() => patch({ frameColor: "", frameWidth: undefined })}
        >
          Use effect defaults
        </button>
        {range(
          "frameWidth",
          "Default border thickness",
          " px",
          12,
          p.frameWidth ?? (p.frame === "Double" ? 4 : 1),
        )}
        <small>
          Applies to the main profile and all blocks unless overridden.
        </small>
        <hr />
        <h3>Typography</h3>
        <Select
          label="Titles"
          options={families}
          value={p.heading}
          change={(heading) => patch({ heading })}
        />
        <Select
          label="Body text"
          options={families}
          value={p.body}
          change={(body) => patch({ body })}
        />
        <small>Override these styles inside individual blocks.</small>
      </>
    );
  if (tab === "Pages") {
    const sections = sectionsOf(p);
    function remove(i) {
      if (
        !confirm(
          "Remove this page? Its blocks will move to the first available page.",
        )
      )
        return;
      const others = sections.filter((_, j) => i !== j),
        counts = others.map(
          (_, j) =>
            p.blocks.filter((b) => sectionOf(b) === (j >= i ? j + 1 : j))
              .length,
        );
      const blocks = p.blocks.map((b) => {
        const old = sectionOf(b);
        if (old !== i) return { ...b, section: old > i ? old - 1 : old };
        const to = counts.findIndex((n) => n < maxSectionBlocks);
        if (to < 0) return null;
        counts[to]++;
        return { ...b, section: to };
      });
      if (blocks.includes(null)) {
        alert("Move or remove some blocks before removing this page.");
        return;
      }
      patch({ sections: others, blocks });
    }
    return (
      <>
        <h2>Profile pages</h2>
        <small>
          Visitors scroll through up to five sections. Move blocks between pages
          in the Blocks tab.
        </small>
        {sections.map((title, i) => (
          <div className="group" key={i}>
            <div className="row">
              <b className="grow">
                Page {i + 1} {i === 0 ? "· Profile" : ""}
              </b>
              {i > 0 && (
                <Button
                  label={"Remove page " + (i + 1)}
                  icon={Trash2}
                  action={() => remove(i)}
                />
              )}
            </div>
            {i > 0 && (
              <Field
                label="Section title"
                value={title}
                max={64}
                change={(v) =>
                  patch({ sections: sections.map((x, j) => (j === i ? v : x)) })
                }
              />
            )}
            <small>
              {p.blocks.filter((b) => sectionOf(b) === i).length} /{" "}
              {maxSectionBlocks} blocks
            </small>
            <button className="plain full" onClick={() => addSectionBlock(i)}>
              <Plus size={16} />
              Add block to page {i + 1}
            </button>
            <button
              className="plain full"
              onClick={() =>
                document
                  .querySelector(".screen [data-section='" + i + "']")
                  ?.scrollIntoView({ block: "start", behavior: "smooth" })
              }
            >
              Preview page {i + 1}
            </button>
          </div>
        ))}
        <button
          className="primary full"
          disabled={sections.length >= maxSections}
          onClick={() =>
            patch({ sections: [...sections, "Page " + (sections.length + 1)] })
          }
        >
          <Plus size={17} />
          Add page ({sections.length}/{maxSections})
        </button>
      </>
    );
  }
  if (tab === "Links")
    return (
      <>
        <h2>Social links</h2>
        <small>
          Choose a platform or add your own icon. Text buttons copy their value.
        </small>
        <div className="picker">
          {socials.map((icon) => (
            <button
              key={icon}
              aria-label={icon}
              title={icon}
              style={{ color: brands[icon] ? "#" + brands[icon] : "white" }}
              disabled={p.links.length >= 64}
              onClick={() =>
                patch({
                  links: [
                    {
                      icon,
                      position: "Below bio",
                      url: "",
                      mode: [
                        "Bitcoin",
                        "Ethereum",
                        "Solana",
                        "Litecoin",
                        "XRP",
                        "Monero",
                      ].includes(icon)
                        ? "Text"
                        : "Link",
                    },
                    ...p.links,
                  ],
                })
              }
            >
              <Icon name={icon} />
            </button>
          ))}
        </div>
        <button
          className="plain full"
          disabled={p.links.length >= 64}
          onClick={() =>
            patch({
              links: [
                { icon: "Website", position: "Below bio", url: "" },
                ...p.links,
              ],
            })
          }
        >
          + Add custom URL or text
        </button>
        {p.links.map((l, i) => {
          const set = (props) =>
            patch({
              links: p.links.map((v, j) => (j === i ? { ...l, ...props } : v)),
            });
          return (
            <div className="group" key={i}>
              <div className="row">
                <Icon name={l.icon} />
                <b>{l.icon}</b>
                <span className="grow" />
                {actions(p.links, i, (links) => patch({ links }))}
              </div>
              <Select
                label="Platform"
                options={socials}
                value={l.icon}
                change={(icon) => set({ icon })}
              />
              <Select
                label="Social mode"
                options={["Link", "Text"]}
                value={l.mode || "Link"}
                change={(mode) => set({ mode, url: "", text: "" })}
              />
              <Field
                label="Label"
                value={l.label || ""}
                max={60}
                change={(label) => set({ label })}
              />
              {l.mode === "Text" ? (
                <Field
                  label="Text to copy"
                  value={l.text || ""}
                  max={256}
                  change={(text) => set({ text })}
                />
              ) : (
                <Field
                  label={l.icon === "Email" ? "Email" : "Link"}
                  value={
                    l.icon === "Email" ? l.url.replace(/^mailto:/, "") : l.url
                  }
                  max={1024}
                  change={(url) =>
                    set({
                      url: l.icon === "Email" && url ? "mailto:" + url : url,
                    })
                  }
                  hint={l.icon === "Email" ? "you@example.com" : "https://…"}
                />
              )}
              <UploadBox
                {...{ images, upload }}
                title="Custom icon"
                value={l.image || ""}
                change={(image) => set({ image })}
              />
              <Select
                label="Position"
                options={positions}
                value={l.position}
                change={(position) => set({ position })}
              />
            </div>
          );
        })}
      </>
    );
  const b = p.blocks[selected];
  if (!b)
    return (
      <>
        <h2>Blocks</h2>
        <small>Show off games, music or a collection of your own.</small>
        {p.blocks.map((v, i) => (
          <div className="row group" key={v.id}>
            <button className="grow truncate" onClick={() => setSelected(i)}>
              <Icon name={v.source} />
              {v.title || "Untitled"} <small>P{sectionOf(v) + 1}</small>
            </button>
            <Button label="Edit" icon={Pencil} action={() => setSelected(i)} />
            {actions(p.blocks, i, (blocks) => patch({ blocks }))}
          </div>
        ))}
        <button className="primary full" onClick={() => open("Add block")}>
          <Plus size={18} />
          Add block
        </button>
      </>
    );
  const set = (props) =>
    patch({
      blocks: p.blocks.map((v) => (v.id === b.id ? { ...v, ...props } : v)),
    });
  return (
    <>
      <div className="row">
        <h2 className="grow">{b.source || "Custom block"}</h2>
        <button className="plain" onClick={() => setSelected(-1)}>
          Done
        </button>
      </div>
      <Field
        label="Block title"
        max={64}
        value={b.title}
        change={(title) => set({ title })}
      />
      <label>
        Page
        <select
          value={sectionOf(b)}
          onChange={(e) => set({ section: Number(e.target.value) })}
        >
          {sectionsOf(p).map((title, i) => (
            <option
              key={i}
              value={i}
              disabled={
                sectionOf(b) !== i &&
                p.blocks.filter((x) => sectionOf(x) === i).length >=
                  maxSectionBlocks
              }
            >
              {i + 1} · {title || "Profile"}
            </option>
          ))}
        </select>
      </label>
      <Field
        label="Block description / paragraph"
        area
        max={4000}
        value={b.text || ""}
        change={(text) => set({ text })}
      />
      {p.layout === "Classic" && (
        <label className="row">
          <input
            type="checkbox"
            checked={!!b.wide}
            onChange={(e) => set({ wide: e.target.checked })}
          />{" "}
          Full-width block
        </label>
      )}
      <AlignButtons
        label="Block text alignment"
        value={b.textAlign || "left"}
        change={(textAlign) => set({ textAlign })}
      />
      {b.source && (
        <>
          <Field
            label={
              b.source === "Steam"
                ? "Vanity name or SteamID64"
                : "Username or gamertag"
            }
            value={b.username}
            change={(username) => set({ username })}
          />
          {config[b.source] && (
            <button
              className="plain full"
              onClick={() => run(() => importData(b, set, "tracks"))}
            >
              Import {b.source === "SoundCloud" ? "likes" : "public stats"}
            </button>
          )}
          {b.source === "SoundCloud" && config.SoundCloud && (
            <button
              className="plain full"
              onClick={() => run(() => importData(b, set, "playlists"))}
            >
              Import playlists
            </button>
          )}
          {!config[b.source] && (
            <small>
              Manual stats. Add an optional profile link below to override any
              automatic link.
            </small>
          )}
        </>
      )}
      <Field
        label="Optional link"
        hint="g6.gg or https://…"
        value={b.url}
        max={1024}
        change={(url) => set({ url })}
      />
      <Select
        label="Layout"
        options={layouts}
        value={b.layout}
        change={(layout) => set({ layout })}
      />
      {b.layout === "Spotlight" && (
        <small>
          A single item with a cover image fills the entire block, with text
          over the image.
        </small>
      )}
      <details>
        <summary>
          Fonts & frame <ChevronDown size={16} />
        </summary>
        {["heading", "body", "frame"].map((k, i) => (
          <Select
            key={k}
            label={["Title font", "Text font", "Frame"][i]}
            value={b[k]}
            options={["", ...(i === 2 ? frameChoices : families)]}
            change={(v) => set({ [k]: v })}
          />
        ))}
        <label>
          Border color
          <input
            type="color"
            value={
              b.borderColor ||
              p.frameColor ||
              defaultFrameColor(
                b.frame || p.frame,
                p.swap ? p.surface : p.accent,
              )
            }
            onChange={(e) => set({ borderColor: e.target.value })}
          />
        </label>
        <label>
          Border thickness (
          {b.borderWidth ??
            p.frameWidth ??
            ((b.frame || p.frame) === "Double" ? 4 : 1)}
          px)
          <input
            type="range"
            min="0"
            max="12"
            value={
              b.borderWidth ??
              p.frameWidth ??
              ((b.frame || p.frame) === "Double" ? 4 : 1)
            }
            onChange={(e) => set({ borderWidth: Number(e.target.value) })}
          />
        </label>
        <button
          className="plain full"
          onClick={() =>
            set({ borderColor: undefined, borderWidth: undefined })
          }
        >
          Use default border color and thickness
        </button>
      </details>
      {b.items.map((it, i) => {
        const update = (props) =>
          set({
            items: b.items.map((x, j) => (j === i ? { ...x, ...props } : x)),
          });
        return (
          <div className="group" key={i}>
            <div className="row">
              <b className="grow">Item {i + 1}</b>
              {actions(b.items, i, (items) => set({ items }))}
            </div>
            <UploadBox
              title="Cover image"
              value={it.image}
              change={(image) => update({ image })}
              {...{ upload, images }}
            />
            <Field
              label="Name"
              value={it.name}
              max={150}
              change={(name) => update({ name })}
            />
            <Field
              label="Details"
              hint="Hours, author, notes…"
              value={it.detail}
              max={180}
              change={(detail) => update({ detail })}
            />
            <Field
              label="Optional link"
              value={it.url}
              max={1024}
              hint="g6.gg or https://…"
              change={(url) => update({ url })}
            />
          </div>
        );
      })}
      <button
        className="plain full"
        disabled={b.items.length >= 16}
        onClick={() => set({ items: [...b.items, item()] })}
      >
        <Plus size={16} />
        Add item
      </button>
      <button className="primary full" onClick={() => setSelected(-1)}>
        Done
      </button>
    </>
  );
}
