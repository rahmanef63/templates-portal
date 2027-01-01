<script>
  import { SITE_URL } from "#lib/site.ts";
  import { breadcrumbList, jsonLdString, schemaGraph } from "#lib/seo.ts";

  const TITLE = "Brand Kit — Portable brand settings & JSON export";
  const DESCRIPTION =
    "Build and download a portable brand-kit.json in your browser: colors, theme preset, logo, favicon, contact details, and social links. Nothing is uploaded.";
  const schema = jsonLdString(schemaGraph(
    breadcrumbList([
      { name: "Home", path: "/" },
      { name: "Brand Kit", path: "/brand-kit" },
    ]),
    {
      "@type": "WebApplication",
      name: "Brand Kit",
      description: DESCRIPTION,
      url: SITE_URL + "/brand-kit",
      applicationCategory: "DesignApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript",
      isAccessibleForFree: true,
      featureList: [
        "Export brand-kit.json",
        "Maps to siteSettings",
        "Runs entirely in the browser",
      ],
    }
  ));

  let f = $state({
    siteName: "",
    ownerName: "",
    tagline: "",
    seoDescription: "",
    contactEmail: "",
    contactPhone: "",
    logoUrl: "",
    faviconUrl: "",
    brandColor: "#6366f1",
    themePreset: "system",
    socials: {
      twitter: "",
      linkedin: "",
      github: "",
      youtube: "",
      instagram: "",
    },
  });

  const THEME_PRESETS = ["system", "light", "dark"];

  /**
   * Build the export object. Keys match `settings.upsert` args exactly so the
   * downloaded file imports cleanly. Empty fields are omitted (upsert only
   * patches provided fields), and `socials` is serialized to a JSON string.
   */
  /** @param {typeof f} form */
  function buildSiteSettings(form) {
    /** @type {Record<string, string>} */
    const out = {};
    /** @param {string} key @param {string} value */
    const put = (key, value) => {
      const v = value.trim();
      if (v) out[key] = v;
    };

    put("siteName", form.siteName);
    put("ownerName", form.ownerName);
    put("tagline", form.tagline);
    put("seoDescription", form.seoDescription);
    put("contactEmail", form.contactEmail);
    put("contactPhone", form.contactPhone);
    put("logoUrl", form.logoUrl);
    put("faviconUrl", form.faviconUrl);
    put("brandColor", form.brandColor);
    put("themePreset", form.themePreset);

    /** @type {Record<string, string>} */
    const socials = {};
    for (const [k, v] of Object.entries(form.socials)) {
      const trimmed = v.trim();
      if (trimmed) socials[k] = trimmed;
    }
    if (Object.keys(socials).length) {
      // Schema stores socials as a JSON string — serialize so upsert accepts it.
      out.socials = JSON.stringify(socials);
    }

    return out;
  }

  const inputCls =
    "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-primary";

  /** @type {[keyof typeof f.socials, string][]} */
  const socialFields = [
    ["twitter", "Twitter / X"],
    ["linkedin", "LinkedIn"],
    ["github", "GitHub"],
    ["youtube", "YouTube"],
    ["instagram", "Instagram"],
  ];

  const exportObj = $derived(buildSiteSettings(f));
  const json = $derived(JSON.stringify(exportObj, null, 2));

  function download() {
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "brand-kit.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
</script>
<svelte:head>
  <title>{TITLE}</title>
  <meta name="description" content={DESCRIPTION} />
  <meta property="og:title" content={TITLE} />
  <meta property="og:description" content={DESCRIPTION} />
  {@html '<script type="application/ld+json">' + schema + '<\/script>'}
</svelte:head>

<div class="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
  <!-- Header -->
  <header class="mb-10">
    <p class="mb-3 inline-flex items-center rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
      Stateless · Client-side only
    </p>
    <h1 class="text-3xl font-bold tracking-tight sm:text-4xl">
      Brand Kit
    </h1>
    <p class="mt-4 max-w-2xl text-muted-foreground">
      Fill in your brand once, then download a portable <code class="rounded bg-muted px-1.5 py-0.5 text-xs">
        brand-kit.json
      </code> and import it into any template&apos;s dashboard. It maps directly to
      your <code class="rounded bg-muted px-1.5 py-0.5 text-xs">
        siteSettings
      </code>. Nothing is uploaded — your data stays in your browser, then in <em>your</em> Convex.
    </p>
  </header>

  <div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
    <!-- Form -->
    <form
      class="min-w-0 flex flex-col gap-8"
      onsubmit={(e) => e.preventDefault()}
    >
      <!-- Identity -->
      <fieldset class="min-w-0 rounded-xl border border-border bg-background p-6">
        <legend class="px-2 text-sm font-semibold">Identity</legend>
        <div class="grid gap-5 sm:grid-cols-2">
          <label class="flex flex-col gap-1.5">
            <span class="text-sm font-medium">Site name</span>
            <input
              class={inputCls}
              bind:value={f.siteName}
              placeholder="Acme Studio"
            />
          </label>
          <label class="flex flex-col gap-1.5">
            <span class="text-sm font-medium">Owner name</span>
            <input
              class={inputCls}
              bind:value={f.ownerName}
              placeholder="Jane Doe"
            />
          </label>
          <label class="flex flex-col gap-1.5">
            <span class="text-sm font-medium">Tagline</span>
            <input
              class={inputCls}
              bind:value={f.tagline}
              placeholder="Design that ships."
            />
            <span class="text-xs text-muted-foreground">A short one-liner.</span>
          </label>
          <label class="flex flex-col gap-1.5">
            <span class="text-sm font-medium">Bio / SEO description</span>
            <textarea
              class={`${inputCls} min-h-[2.5rem] resize-y`}
              rows={2}
              bind:value={f.seoDescription}
              placeholder="We build branded sites for modern teams."></textarea>
            <span class="text-xs text-muted-foreground">Used for meta description and your about blurb.</span>
          </label>
        </div>
      </fieldset>

      <!-- Contact -->
      <fieldset class="min-w-0 rounded-xl border border-border bg-background p-6">
        <legend class="px-2 text-sm font-semibold">Contact</legend>
        <div class="grid gap-5 sm:grid-cols-2">
          <label class="flex flex-col gap-1.5">
            <span class="text-sm font-medium">Contact email</span>
            <input
              type="email"
              class={inputCls}
              bind:value={f.contactEmail}
              placeholder="hello@acme.com"
            />
          </label>
          <label class="flex flex-col gap-1.5">
            <span class="text-sm font-medium">Contact phone</span>
            <input
              class={inputCls}
              bind:value={f.contactPhone}
              placeholder="+1 555 0100"
            />
          </label>
        </div>
      </fieldset>

      <!-- Brand assets & theme -->
      <fieldset class="min-w-0 rounded-xl border border-border bg-background p-6">
        <legend class="px-2 text-sm font-semibold">
          Brand assets &amp; theme
        </legend>
        <div class="grid gap-5 sm:grid-cols-2">
          <label class="flex flex-col gap-1.5">
            <span class="text-sm font-medium">Logo URL</span>
            <input
              class={inputCls}
              bind:value={f.logoUrl}
              placeholder="https://…/logo.svg"
            />
          </label>
          <label class="flex flex-col gap-1.5">
            <span class="text-sm font-medium">Favicon URL</span>
            <input
              class={inputCls}
              bind:value={f.faviconUrl}
              placeholder="https://…/favicon.ico"
            />
          </label>
          <div class="flex flex-col gap-1.5">
            <label for="brand-hex" class="text-sm font-medium">Brand color (hex)</label>
            <div class="flex items-center gap-3">
              <input
                type="color"
                aria-label="Brand color picker"
                class="h-9 w-12 shrink-0 cursor-pointer rounded-md border border-border bg-background p-1"
                value={/^#[0-9a-fA-F]{6}$/.test(f.brandColor) ? f.brandColor : "#6366f1"}
                oninput={(e) => f.brandColor = e.currentTarget.value}
              />
              <input
                class={`${inputCls} min-w-0`}
                id="brand-hex"
                bind:value={f.brandColor}
                placeholder="#6366f1"
              />
            </div>
          </div>
          <label class="flex flex-col gap-1.5">
            <span class="text-sm font-medium">Theme preset</span>
            <select
              class={inputCls}
              bind:value={f.themePreset}
            >
              {#each THEME_PRESETS as t (t)}
                <option value={t}>{t}</option>
              {/each}
            </select>
          </label>
        </div>
      </fieldset>

      <!-- Socials -->
      <fieldset class="min-w-0 rounded-xl border border-border bg-background p-6">
        <legend class="px-2 text-sm font-semibold">Socials</legend>
        <div class="grid gap-5 sm:grid-cols-2">
          {#each socialFields as [key, label] (key)}
            <label class="flex flex-col gap-1.5">
              <span class="text-sm font-medium">{label}</span>
              <input
                class={inputCls}
                bind:value={f.socials[key]}
                placeholder={`https://…/${key}`}
              />
            </label>
          {/each}
        </div>
      </fieldset>
    </form>

    <!-- Sidebar: preview + actions + how-to -->
    <aside class="min-w-0 flex flex-col gap-6 lg:sticky lg:top-20 lg:self-start">
      <div class="rounded-xl border border-border bg-background p-5">
        <div class="mb-3 flex items-center justify-between">
          <h2 class="text-sm font-semibold">Live JSON preview</h2>
          <span class="text-xs text-muted-foreground" aria-live="polite">
            {Object.keys(exportObj).length} field{Object.keys(exportObj).length === 1 ? "" : "s"}
          </span>
        </div>
        <pre class="max-h-72 overflow-auto rounded-lg bg-muted p-3 text-xs leading-relaxed"><code>{json}</code></pre>
        <button
          type="button"
          onclick={download}
          class="mt-4 inline-flex w-full items-center justify-center rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          Download brand-kit.json
        </button>
      </div>

      <div class="rounded-xl border border-border bg-muted/40 p-5">
        <h2 class="text-sm font-semibold">How to use it</h2>
        <ol class="mt-3 list-decimal space-y-2 pl-4 text-sm text-muted-foreground">
          <li>
            In each template&apos;s dashboard, go to <code class="rounded bg-muted px-1.5 py-0.5 text-xs">
              /dashboard/admin/settings
            </code> and import this JSON.
          </li>
          <li>
            It maps to your <code class="rounded bg-muted px-1.5 py-0.5 text-xs">
              siteSettings
            </code> — fill your brand once, reuse across all your templates.
          </li>
          <li>
            Your data stays in <em>your</em> Convex; the portal never stores
            it.
          </li>
        </ol>
        <a
          href="/docs/setup"
          class="mt-4 inline-flex text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Read the setup guide →
        </a>
      </div>
    </aside>
  </div>
</div>
