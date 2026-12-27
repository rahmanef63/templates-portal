import * as React from "react";
import { useMutation, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { ArrowUp } from "@phosphor-icons/react/dist/csr/ArrowUp";
import { ArrowDown } from "@phosphor-icons/react/dist/csr/ArrowDown";
import { PencilSimple } from "@phosphor-icons/react/dist/csr/PencilSimple";
import { Trash } from "@phosphor-icons/react/dist/csr/Trash";
import { Plus } from "@phosphor-icons/react/dist/csr/Plus";
import { CircleNotch } from "@phosphor-icons/react/dist/csr/CircleNotch";
import { SignOut } from "@phosphor-icons/react/dist/csr/SignOut";
import { Check } from "@phosphor-icons/react/dist/csr/Check";
import { anyApi as api } from "convex/server";
import { entry, settingFields, templateList, type TemplateValues } from "#lib/catalog-validation.ts";

const input =
  "h-10 w-full rounded-md border border-border-strong bg-background px-3 text-sm outline-none focus:border-primary";
const label = "text-[13px] font-medium text-muted-foreground";
const btnPrimary =
  "inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50";
const btnGhost =
  "inline-flex h-9 items-center gap-1.5 rounded-md border border-border-strong bg-background px-3 text-sm font-medium transition hover:bg-muted";
const iconBtn =
  "grid size-8 place-items-center rounded-md border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-30";

type TemplateRow = TemplateValues & { _id: string };

function validationMessage({ issues }: { issues: readonly { path: readonly PropertyKey[]; message: string }[] }) {
  const first = issues[0];
  if (!first) return "Check the fields and try again.";
  const path = first.path.map((p) => typeof p === "number" ? "#" + (p + 1) : String(p)).join(" ");
  return path ? path + " — " + first.message : first.message;
}

const EMPTY: TemplateValues = {
  slug: "",
  title: "",
  vertical: "",
  blurb: "",
  demo: "",
  repo: "",
  thumb: "",
  features: [],
};

function TemplateForm({
  initial,
  rows,
  editingId,
  onSave,
  onCancel,
}: {
  initial: TemplateValues;
  rows: TemplateRow[] | undefined;
  editingId?: string;
  onSave: (v: TemplateValues) => Promise<void>;
  onCancel: () => void;
}) {
  const [v, setV] = React.useState<TemplateValues>(initial);
  const [busy, setBusy] = React.useState(false);
  const [problem, setProblem] = React.useState("");
  const set = (k: keyof TemplateValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setV((p) => ({ ...p, [k]: e.target.value }));

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || !rows) return;
        const parsed = entry.safeParse({
          ...v,
          slug: v.slug.trim(),
          thumb: v.thumb.trim(),
          demo: v.demo?.trim(),
          repo: v.repo?.trim(),
          features: v.features.map((feature) => feature.trim()).filter(Boolean),
        });
        if (!parsed.success) {
          setProblem(validationMessage(parsed.error));
          return;
        }
        // Validate the prospective full list, replacing the edited row rather than
        // counting it twice. Convex metadata is stripped by the shared schema.
        const next = editingId === undefined
          ? [...rows, parsed.data]
          : rows.map((row) => row._id === editingId ? parsed.data : row);
        const checked = templateList.safeParse(next);
        if (!checked.success) {
          setProblem("Catalogue " + validationMessage(checked.error));
          return;
        }
        setBusy(true);
        setProblem("");
        try {
          await onSave(parsed.data);
        } catch {
          setProblem("Could not save this template. Your edits are still here.");
        } finally {
          setBusy(false);
        }
      }}
      className="grid gap-3 rounded-lg border border-border bg-background-subtle p-4"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <span className={label}>Title</span>
          <input aria-label="Title" required value={v.title} onChange={set("title")} className={`mt-1 ${input}`} />
        </div>
        <div>
          <span className={label}>Vertical</span>
          <input aria-label="Vertical" required value={v.vertical} onChange={set("vertical")} className={`mt-1 ${input}`} />
        </div>
        <div>
          <span className={label}>Slug</span>
          <input aria-label="Slug" required value={v.slug} onChange={set("slug")} className={`mt-1 ${input}`} />
        </div>
        <div>
          <span className={label}>Thumbnail path</span>
          <input aria-label="Thumbnail path" required value={v.thumb} onChange={set("thumb")} placeholder={"/thumbs/" + (v.slug.trim() || "slug") + ".webp"} className={`mt-1 ${input}`} />
        </div>
        <div>
          <span className={label}>Demo URL</span>
          <input aria-label="Demo URL" value={v.demo} onChange={set("demo")} className={`mt-1 ${input}`} />
        </div>
        <div>
          <span className={label}>Repo URL</span>
          <input aria-label="Repo URL" value={v.repo} onChange={set("repo")} className={`mt-1 ${input}`} />
        </div>
      </div>
      <div>
        <span className={label}>Blurb</span>
        <textarea aria-label="Blurb" required
          value={v.blurb}
          onChange={set("blurb")}
          rows={2}
          className={`mt-1 min-h-[64px] w-full rounded-md border border-border-strong bg-background px-3 py-2 text-sm outline-none focus:border-primary`}
        />
      </div>
      <div>
        <span className={label}>Features (one per line)</span>
        <textarea aria-label="Features (one per line)"
          value={v.features.join("\n")}
          onChange={(e) => setV((p) => ({ ...p, features: e.target.value.split("\n") }))}
          rows={4}
          className={`mt-1 min-h-[96px] w-full rounded-md border border-border-strong bg-background px-3 py-2 font-mono text-[13px] outline-none focus:border-primary`}
        />
      </div>
      {problem && <p role="alert">{problem}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy || !rows} className={btnPrimary}>
          {busy ? <CircleNotch className="size-4 animate-spin" /> : <Check weight="bold" className="size-4" />}
          Save
        </button>
        <button type="button" onClick={onCancel} className={btnGhost}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function SettingsCard() {
  const s: Partial<Record<string, string>> | null | undefined = useQuery(api.settings.get);
  const upsert = useMutation(api.settings.upsert);
  const [problem, setProblem] = React.useState("");
  const [state, setState] = React.useState<"idle" | "saving" | "saved" | "failed">("idle");
  React.useEffect(() => {
    if (state !== "saved") return;
    const timer = window.setTimeout(() => setState("idle"), 1500);
    return () => window.clearTimeout(timer);
  }, [state]);
  if (s === undefined) return null;

  const fields: [string, string][] = [
    ["siteName", "Site name"],
    ["makerName", "Maker name"],
    ["makerRole", "Maker role"],
    ["makerHandle", "GitHub handle"],
    ["makerSite", "Portfolio URL"],
    ["makerGithub", "GitHub URL"],
    ["makerResources", "Resources URL"],
  ];

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (state === "saving") return;
        const fd = new FormData(e.currentTarget);
        const args: Record<string, string> = {};
        for (const key of [...fields.map(([k]) => k), "siteDesc"]) {
          const value = String(fd.get(key) ?? "").trim();
          if (value) args[key] = value;
        }
        const parsed = settingFields.safeParse(args);
        if (!parsed.success || !Object.keys(parsed.data).length) {
          setProblem(parsed.success ? "Enter at least one setting." : validationMessage(parsed.error));
          setState("failed");
          return;
        }
        setProblem("");
        setState("saving");
        try {
          await upsert(parsed.data);
          setState("saved");
        } catch {
          setProblem("Could not save settings. Please try again.");
          setState("failed");
        }
      }}
      className="rounded-xl border border-border bg-background p-6 shadow-[var(--shadow-card)]"
    >
      <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Site & maker</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {fields.map(([k, lbl]) => (
          <div key={k}>
            <span className={label}>{lbl}</span>
            <input aria-label={lbl} name={k} defaultValue={s?.[k] ?? ""} className={`mt-1 ${input}`} />
          </div>
        ))}
      </div>
      <div className="mt-3">
        <span className={label}>Site description</span>
        <textarea aria-label="Site description"
          name="siteDesc"
          defaultValue={s?.siteDesc ?? ""}
          rows={2}
          className="mt-1 min-h-[64px] w-full rounded-md border border-border-strong bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Blank fields keep their saved values.</p>
      {state === "failed" && <p role="alert">{problem}</p>}
      <button type="submit" disabled={state === "saving"} className={`mt-4 ${btnPrimary}`}>
        {state === "saved" ? <Check weight="bold" className="size-4" /> : null}
        {state === "saved" ? "Saved" : state === "saving" ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}

export default function Dashboard() {
  const { signOut } = useAuthActions();
  const templates: TemplateRow[] | undefined = useQuery(api.templates.list);
  const create = useMutation(api.templates.create);
  const update = useMutation(api.templates.update);
  const remove = useMutation(api.templates.remove);
  const reorder = useMutation(api.templates.reorder);

  const [message, setMessage] = React.useState("");
  const [editing, setEditing] = React.useState<string | null>(null);
  const [adding, setAdding] = React.useState(false);

  async function move(index: number, dir: -1 | 1) {
    if (!templates) return;
    const j = index + dir;
    if (j < 0 || j >= templates.length) return;
    const ids = templates.map((t) => t._id);
    [ids[index], ids[j]] = [ids[j], ids[index]];
    setMessage("");
    try {
      await reorder({ ids });
    } catch {
      setMessage("Could not reorder templates. Please try again.");
    }
  }

  return (
    <div className="mx-auto max-w-[1000px] px-5 py-10 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em]">Content</h1>
          <p className="text-[13px] text-faint">
            Edits are saved to the connected catalogue.{" "}
            <a href="/" className="text-primary hover:underline">
              View site ↗
            </a>
          </p>
        </div>
        <button onClick={() => void signOut().catch(() => setMessage("Sign-out failed. Please try again."))} className={btnGhost}>
          <SignOut weight="bold" className="size-4" />
          Sign out
        </button>
      </div>

      {message && <p role="alert">{message}</p>}
      <SettingsCard />

      <div className="mt-8 mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
          Templates {templates ? `(${templates.length})` : ""}
        </h2>
        <button onClick={() => setAdding((a) => !a)} className={btnPrimary}>
          <Plus weight="bold" className="size-4" />
          Add template
        </button>
      </div>

      {adding ? (
        <div className="mb-4">
          <TemplateForm
            initial={EMPTY}
            rows={templates}
            onCancel={() => setAdding(false)}
            onSave={async (v) => {
              await create(v);
              setAdding(false);
            }}
          />
        </div>
      ) : null}

      <div className="space-y-2">
        {templates?.map((t, i) => (
          <div key={t._id} className="rounded-lg border border-border bg-background">
            <div className="flex items-center gap-3 p-3">
              <div className="flex flex-col">
                <button className={iconBtn} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                  <ArrowUp weight="bold" className="size-3.5" />
                </button>
                <button
                  className={iconBtn}
                  disabled={i === templates.length - 1}
                  onClick={() => move(i, 1)}
                  aria-label="Move down"
                >
                  <ArrowDown weight="bold" className="size-3.5" />
                </button>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{t.title}</p>
                <p className="truncate text-[13px] text-faint">{t.vertical}</p>
              </div>
              <button
                className={iconBtn}
                onClick={() => setEditing(editing === t._id ? null : t._id)}
                aria-label="Edit"
              >
                <PencilSimple weight="bold" className="size-4" />
              </button>
              <button
                className={iconBtn}
                onClick={() => {
                  if (!confirm(`Delete "${t.title}"?`)) return;
                  setMessage("");
                  void remove({ id: t._id }).catch(() => setMessage("Could not delete template. Please try again."));
                }}
                aria-label="Delete"
              >
                <Trash weight="bold" className="size-4" />
              </button>
            </div>
            {editing === t._id ? (
              <div className="border-t border-border p-3">
                <TemplateForm
                  rows={templates}
                  editingId={t._id}
                  initial={{
                    slug: t.slug,
                    title: t.title,
                    vertical: t.vertical,
                    blurb: t.blurb,
                    demo: t.demo,
                    repo: t.repo,
                    thumb: t.thumb,
                    features: t.features,
                  }}
                  onCancel={() => setEditing(null)}
                  onSave={async (v) => {
                    await update({ id: t._id, ...v });
                    setEditing(null);
                  }}
                />
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
