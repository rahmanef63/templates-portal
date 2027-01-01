<script lang="ts">
  import { breadcrumbList, jsonLdString } from '#lib/seo.ts';
  const TITLE = 'Update guide — Free Templates';
  const DESCRIPTION = 'Move your template to a new version without losing data. The backend redeploy preserves every table; the frontend updates in place via an upstream git remote.';
  const schema = jsonLdString({
    '@context': 'https://schema.org',
    ...breadcrumbList([
      { name: 'Home', path: '/' },
      { name: 'Update guide', path: '/docs/update' }
    ])
  });
</script>
<svelte:head>
  <title>{TITLE}</title>
  <meta name="description" content={DESCRIPTION} />
  <meta property="og:title" content={TITLE} />
  <meta property="og:description" content={DESCRIPTION} />
  {@html '<script type="application/ld+json">' + schema + '<\/script>'}
</svelte:head>

<div class="mx-auto max-w-3xl px-4 py-16 [overflow-wrap:anywhere] sm:px-6 sm:py-20">
  <!-- Heading -->
  <header class="border-b border-border pb-8">
    <p class="mb-4 inline-flex items-center rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
      Docs · Update
    </p>
    <h1 class="text-3xl font-bold tracking-tight sm:text-4xl">
      Update to a new version without losing your data
    </h1>
    <p class="mt-4 text-lg text-muted-foreground">
      A template has two halves: the <span class="font-medium text-foreground">backend</span> (your
      Convex data and schema) and the <span class="font-medium text-foreground">frontend</span> (the
      app code you cloned). They update independently — and neither one
      requires you to throw away what you already have.
    </p>
  </header>

  <!-- TL;DR -->
  <section class="mt-10 rounded-xl border border-border bg-muted/40 p-6">
    <h2 class="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
      The short version
    </h2>
    <ul class="mt-4 space-y-3 text-sm">
      <li class="flex gap-3">
        <span class="mt-0.5 select-none text-primary">→</span>
        <span>
          <span class="font-medium">Backend:</span> just run <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">convex deploy</code> again. Your table data is preserved.
        </span>
      </li>
      <li class="flex gap-3">
        <span class="mt-0.5 select-none text-primary">→</span>
        <span>
          <span class="font-medium">Frontend:</span> add the template
          repo as an <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">upstream</code> remote and <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">git pull</code> the new version into your customizations.
        </span>
      </li>
      <li class="flex gap-3">
        <span class="mt-0.5 select-none text-primary">→</span>
        <span>
          <span class="font-medium">Never</span> delete &amp; re-clone
          or re-scaffold — that is the delete-recreate loop and it puts your
          data at risk.
        </span>
      </li>
    </ul>
  </section>

  <!-- Backend -->
  <section class="mt-12">
    <h2 class="text-2xl font-bold tracking-tight">
      1. Backend — redeploy, data untouched
    </h2>
    <p class="mt-4 text-muted-foreground">
      Convex is data-first. When you redeploy, it <span class="font-medium text-foreground">
        preserves every row in every table
      </span>. A deploy pushes new functions and a new schema against the database
      you already have — it does not wipe it and start over.
    </p>

    <pre class="my-4 overflow-x-auto rounded-lg border border-border bg-muted/60 p-4 text-sm leading-relaxed"><code class="font-mono text-foreground">{`# from your project root
convex deploy`}</code></pre>

    <p class="mt-4 text-muted-foreground">
      Schema changes that come with a new version are <span class="font-medium text-foreground">
        additive and forward-compatible
      </span> by design: new tables and new optional fields are introduced without
      dropping or renaming what is already there. So updating the backend is
      usually just the one command above — your data flows straight through.
    </p>

    <div class="mt-5 rounded-lg border border-border bg-background p-5">
      <p class="text-sm font-semibold">When a change is destructive</p>
      <p class="mt-2 text-sm text-muted-foreground">
        On the rare occasion a version genuinely needs a breaking schema
        change (renaming a field, splitting a table), it ships with an <span class="font-medium text-foreground">
          explicit migration
        </span> in the release notes. You run that migration as a step — it is never
        silent, and it is never a reason to drop your tables.
      </p>
    </div>
  </section>

  <!-- Frontend -->
  <section class="mt-12">
    <h2 class="text-2xl font-bold tracking-tight">
      2. Frontend — pull the new code in place
    </h2>
    <p class="mt-4 text-muted-foreground">
      You cloned the template once and then made it yours. To get the new
      version&apos;s code, point git at the original template repo as a
      second remote called <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">upstream</code> and merge its changes into
      your branch.
    </p>

    <pre class="my-4 overflow-x-auto rounded-lg border border-border bg-muted/60 p-4 text-sm leading-relaxed"><code class="font-mono text-foreground">{`# one-time: register the template repo as "upstream"
git remote add upstream <template-repo-url>

# pull the new version into your working branch
git pull upstream main`}</code></pre>

    <p class="mt-4 text-muted-foreground">
      Git will merge cleanly where you haven&apos;t touched anything, and
      flag <span class="font-medium text-foreground">conflicts</span> only in files you customized. Resolve those conflicts — keep your
      branding and content, take the template&apos;s framework
      improvements — then commit the merge.
    </p>

    <pre class="my-4 overflow-x-auto rounded-lg border border-border bg-muted/60 p-4 text-sm leading-relaxed"><code class="font-mono text-foreground">{`# after resolving any conflicts in your customizations
git add .
git commit

# rebuild + redeploy
pnpm build:auto`}</code></pre>

    <p class="mt-4 text-muted-foreground">
      <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">build:auto</code> rebuilds the frontend and, when a Convex
      deploy key is present, redeploys the backend in the same step — so the
      new code and the data-preserving redeploy ship together.
    </p>
  </section>

  <!-- Avoid -->
  <section class="mt-12">
    <h2 class="text-2xl font-bold tracking-tight">
      What to avoid: the delete-recreate loop
    </h2>
    <div class="mt-4 rounded-xl border border-red-300/60 bg-red-50/60 p-6 dark:border-red-900/40 dark:bg-red-950/20">
      <p class="text-sm font-semibold text-red-900 dark:text-red-200">
        Do not delete and re-clone, and do not re-scaffold from scratch.
      </p>
      <p class="mt-3 text-sm text-red-900/80 dark:text-red-200/80">
        Tearing down a fresh copy and wiring a brand-new backend means
        standing up a new database — and that is exactly where you risk
        losing the data your old project holds. Updating <span class="font-medium">in place</span> — redeploy the
        backend, pull the frontend — keeps every table and every
        customization intact. It is the safe path, every time.
      </p>
    </div>
  </section>

  <!-- Roadmap -->
  <section class="mt-12">
    <h2 class="text-2xl font-bold tracking-tight">Coming soon</h2>
    <p class="mt-4 text-muted-foreground">
      A <span class="font-medium text-foreground">versioned shared
      package</span> is planned for the common framework parts that every
      template has in common. Once it lands, those updates ship through <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">pnpm update</code> with <span class="font-medium text-foreground">zero merge conflicts</span> — the framework moves forward on its own version line while your repo
      only holds the parts that are genuinely yours.
    </p>
  </section>

  <!-- Footer nav -->
  <div class="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-8 text-sm">
    <a
      href="/docs/setup"
      class="font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
    >
      ← Setup guide
    </a>
    <a
      href="/"
      class="font-medium text-primary underline-offset-4 hover:underline"
    >
      Back to portal →
    </a>
  </div>
</div>
