import React, { useEffect, useState } from "react";
import { api, config } from "./api";
import { Field, Select, Button } from "./controls";
import { Copy, Trash2, Upload, ExternalLink } from "lucide-react";
export function Buy({ product, owned, buy }) {
  const [gift, set] = useState("");
  const available = product === "host" ? config.hostCheckout : config.checkout;
  return (
    <>
      <Field
        label="Gift to a published username (optional)"
        hint="Leave empty for your account"
        value={gift}
        max={24}
        change={(v) => set(v.toLowerCase().trim())}
      />
      <button
        className="primary full"
        disabled={!available || (owned && !gift)}
        onClick={() => buy(product, gift)}
      >
        {!available
          ? "Checkout unavailable"
          : gift
            ? "Gift to @" + gift
            : owned
              ? "Already active"
              : "Continue to Stripe"}
      </button>
    </>
  );
}
export function Host({ user, stats, run, open, buy, toast }) {
  const [data, set] = useState({ items: [], domains: [] }),
    [title, name] = useState(""),
    [paste, write] = useState(""),
    [domain, edit] = useState(""),
    [origin, choose] = useState(location.origin),
    [search, filter] = useState(""),
    [order, sort] = useState("Newest");
  async function reload() {
    const fresh = await api("host");
    set(fresh);
    edit(fresh.domain || "");
  }
  useEffect(() => {
    if (stats.hasHost) run(reload);
  }, [stats.hasHost]);
  const items = data.items.filter((i) =>
    i.title.toLowerCase().includes(search.toLowerCase()),
  );
  if (order === "Most viewed") items.sort((a, b) => b.views - a.views);
  if (order === "Largest") items.sort((a, b) => b.bytes - a.bytes);
  return (
    <>
      <h2>Image Host</h2>
      {!stats.hasHost ? (
        <>
          <p>
            Share images and plain text with permanent links. Track views,
            organize your gallery and connect a domain.
          </p>
          <h3>
            {config.monetization ? "Lifetime access" : "Free during beta"}
          </h3>
          <small>
            {config.monetization
              ? "One payment includes the Image Host badge. Separate from Premium."
              : "Sign in to upload images and create shareable text pastes."}
          </small>
          {!user && (
            <button className="plain full" onClick={() => open("Account")}>
              Sign in
            </button>
          )}
          {config.monetization && <Buy product="host" buy={buy} />}
        </>
      ) : (
        <>
          <div className="group">
            <b>{data.items.length} / 200 shares</b>
            <small>
              {data.items.reduce((n, i) => n + i.views, 0)} views ·{" "}
              {(data.items.reduce((n, i) => n + i.bytes, 0) / 1048576).toFixed(
                2,
              )}{" "}
              MB
            </small>
          </div>
          <small>Anyone with a link can read a share immediately.</small>
          <label className="file">
            <Upload size={16} />
            Upload images
            <input
              hidden
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const list = [...e.target.files];
                e.target.value = "";
                run(async () => {
                  try {
                    for (const f of list)
                      await api(
                        "host/image?title=" + encodeURIComponent(f.name),
                        f,
                      );
                  } finally {
                    await reload();
                  }
                });
              }}
            />
          </label>
          <details>
            <summary>Create a text paste</summary>
            <Field label="Title" value={title} change={name} max={100} />
            <Field
              area
              label="Plain text"
              max={50000}
              value={paste}
              change={write}
            />
            <button
              className="primary full"
              disabled={!title.trim() || !paste}
              onClick={() =>
                run(async () => {
                  await api("host/paste", { title, paste });
                  name("");
                  write("");
                  await reload();
                })
              }
            >
              Share paste
            </button>
          </details>
          <details>
            <summary>Custom domain</summary>
            <Field
              label="Hostname"
              hint="images.example.com"
              value={domain}
              change={edit}
              max={253}
            />
            <small>
              Add a TXT record at _g6.{domain || "images.example.com"}{" "}
              containing
            </small>
            <code>g6={data.challenge}</code>
            <small>
              The hostname also needs DNS routing and a TLS binding on the G6
              server.
            </small>
            <button
              className="plain full"
              disabled={!domain && !data.domain}
              onClick={() =>
                run(async () => {
                  await api("host/domain", { domain });
                  choose(location.origin);
                  await reload();
                  toast(domain ? "Domain verified" : "Domain removed");
                })
              }
            >
              {domain ? "Verify domain" : "Remove domain"}
            </button>
          </details>
          <Select
            label="Share domain"
            value={origin}
            options={[
              ...new Set([
                location.origin,
                ...data.domains
                  .concat(data.domain || [])
                  .map((d) => "https://" + d),
              ]),
            ]}
            change={choose}
          />
          <h3>Gallery</h3>
          <Field label="Search" value={search} change={filter} />
          <Select
            label="Sort by"
            value={order}
            change={sort}
            options={["Newest", "Most viewed", "Largest"]}
          />
          {items.map((i) => {
            const url = origin + "/s/" + i.id;
            return (
              <div key={i.id} className="group share">
                {i.isText ? (
                  <p>{i.preview}</p>
                ) : (
                  <img loading="lazy" alt="" src={i.preview} />
                )}
                <b>{i.title}</b>
                <small>
                  {i.views} views · {Math.ceil(i.bytes / 1024)} KB ·{" "}
                  {new Date(i.created_at).toLocaleDateString()}
                </small>
                <div className="row">
                  <a href={url} target="_blank" rel="noreferrer">
                    <ExternalLink size={16} /> Open
                  </a>
                  <Button
                    icon={Copy}
                    label="Copy link"
                    action={() =>
                      run(async () => {
                        await navigator.clipboard.writeText(url);
                        toast("Link copied");
                      })
                    }
                  />
                  <Button
                    icon={Trash2}
                    label="Delete share"
                    action={() =>
                      run(async () => {
                        if (
                          confirm("Delete this share and disable its link?")
                        ) {
                          await api("host/remove", { id: i.id });
                          await reload();
                        }
                      })
                    }
                  />
                </div>
              </div>
            );
          })}
          {config.monetization && (
            <details>
              <summary>Gift Image Host</summary>
              <Buy product="host" owned buy={buy} />
            </details>
          )}
        </>
      )}
    </>
  );
}
