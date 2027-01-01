<script lang="ts">
  import { breadcrumbList, jsonLdString } from '#lib/seo.ts';
  const TITLE = 'Setup guide — Free Templates';
  const DESCRIPTION = 'Idempotent, no-nuke setup for your template — provision Convex, deploy, and claim admin. Misconfig? Re-run the steps; you never delete the Convex project.';
  const schema = jsonLdString({
    '@context': 'https://schema.org',
    ...breadcrumbList([
      { name: 'Home', path: '/' },
      { name: 'Setup guide', path: '/docs/setup' }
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
  <nav class="mb-8 text-sm text-muted-foreground">
    <a href="/" class="underline-offset-4 hover:underline">
      Home
    </a> <span aria-hidden="true">/</span> <span class="text-foreground">Setup</span>
  </nav>

  <header class="border-b border-border pb-8">
    <h1 class="text-3xl font-bold tracking-tight sm:text-4xl">
      Setup guide
    </h1>
    <p class="mt-4 text-lg text-muted-foreground">
      An idempotent, no-nuke setup. Five steps take you from a cloned
      template to a live, admin-controlled site backed by Convex.
    </p>
  </header>

  <!-- No-nuke emphasis -->
  <div class="mt-8 rounded-xl border border-primary/30 bg-primary/5 p-6">
    <h2 class="text-base font-semibold tracking-tight">
      You never delete the Convex project
    </h2>
    <p class="mt-2 text-muted-foreground">
      Every step here is safe to repeat. If something is misconfigured — a
      wrong env var, a missing key, a half-finished deploy — the fix is to <strong class="font-semibold text-foreground">
        re-run these steps
      </strong>, not to delete and recreate the Convex project. The build only writes
      what is missing, so re-running converges to a correct state instead of
      starting over.
    </p>
  </div>

  <!-- Steps -->
  <ol class="mt-12 space-y-12">
    <li class="flex gap-5">
      <div
        aria-hidden="true"
        class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
      >
        1
      </div>
      <div class="min-w-0 flex-1">
        <h2 class="text-xl font-semibold tracking-tight">
          Grab your Convex URL + a full-permission deploy key
        </h2>
        <div class="mt-3">
          <p class="text-muted-foreground">
            In the <a
              href="https://dashboard.convex.dev"
              target="_blank"
              rel="noopener noreferrer"
              class="text-primary underline-offset-4 hover:underline"
            >
              Convex dashboard
            </a>, open your project and copy the <strong class="font-semibold text-foreground">
              deployment URL
            </strong>. Then generate a <strong class="font-semibold text-foreground">
              production deploy key
            </strong> with full permissions:
          </p>
          <ul class="mt-3 list-disc space-y-1 pl-5 text-muted-foreground">
            <li>
              <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">deployment:deploy</code> — push functions &amp; schema
            </li>
            <li>
              <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">env:view</code> — read existing backend env vars
            </li>
            <li>
              <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">env:write</code> — let the build provision auth env vars for you
            </li>
          </ul>
          <p class="mt-3 text-muted-foreground">
            The <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">env:write</code> scope is what makes the auth bootstrap
            (step 4) zero-touch. A read-only key will make the build fail trying
            to write JWT keys.
          </p>
        </div>
      </div>
    </li>
    <li class="flex gap-5">
      <div
        aria-hidden="true"
        class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
      >
        2
      </div>
      <div class="min-w-0 flex-1">
        <h2 class="text-xl font-semibold tracking-tight">
          Set the two env vars in Vercel
        </h2>
        <div class="mt-3">
          <p class="text-muted-foreground">
            In your Vercel project → Settings → Environment Variables, add both
            for the Production environment:
          </p>
          <pre class="mt-4 overflow-x-auto rounded-lg border border-border bg-muted/60 p-4 text-sm leading-relaxed"><code class="font-mono text-foreground">{`NEXT_PUBLIC_CONVEX_URL=https://<your-deployment>.convex.cloud
CONVEX_DEPLOY_KEY=<your-full-permission-deploy-key>`}</code></pre>
          <p class="mt-3 text-muted-foreground">
            <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">NEXT_PUBLIC_CONVEX_URL</code> is what the browser uses to talk to
            Convex; <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">CONVEX_DEPLOY_KEY</code> is what the build uses to deploy
            the backend before <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">next build</code> runs.
          </p>
        </div>
      </div>
    </li>
    <li class="flex gap-5">
      <div
        aria-hidden="true"
        class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
      >
        3
      </div>
      <div class="min-w-0 flex-1">
        <h2 class="text-xl font-semibold tracking-tight">
          Pick how the first admin gets created
        </h2>
        <div class="mt-3">
          <p class="text-muted-foreground">
            A fresh Convex backend has an <strong class="font-semibold text-foreground">
              empty users table
            </strong>, so it needs exactly one first admin. Choose either path:
          </p>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div class="min-w-0 rounded-lg border border-border bg-background p-4">
              <h3 class="text-sm font-semibold">
                A. Zero-touch (set env vars)
              </h3>
              <p class="mt-2 text-sm text-muted-foreground">
                Set these in your <strong class="font-medium text-foreground">Convex</strong> env (dashboard → Settings → Environment Variables). The first
                admin is created automatically on deploy:
              </p>
              <pre class="mt-4 overflow-x-auto rounded-lg border border-border bg-muted/60 p-4 text-sm leading-relaxed"><code class="font-mono text-foreground">{`ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=<a-strong-password>`}</code></pre>
            </div>
            <div class="min-w-0 rounded-lg border border-border bg-background p-4">
              <h3 class="text-sm font-semibold">B. Claim ownership in-app</h3>
              <p class="mt-2 text-sm text-muted-foreground">
                Skip the env vars. After deploy, visit <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">/dashboard/admin</code> and click <strong class="font-medium text-foreground">
                  Claim ownership
                </strong> — the first account to sign up becomes the admin.
              </p>
            </div>
          </div>
        </div>
      </div>
    </li>
    <li class="flex gap-5">
      <div
        aria-hidden="true"
        class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
      >
        4
      </div>
      <div class="min-w-0 flex-1">
        <h2 class="text-xl font-semibold tracking-tight">
          Push — the build provisions auth and deploys
        </h2>
        <div class="mt-3">
          <p class="text-muted-foreground">
            Push to your default branch (or hit Deploy in Vercel). The build
            command runs three steps in order, all idempotent:
          </p>
          <pre class="mt-4 overflow-x-auto rounded-lg border border-border bg-muted/60 p-4 text-sm leading-relaxed"><code class="font-mono text-foreground">{`setup-auth   # provisions JWT_PRIVATE_KEY, JWKS, SITE_URL in Convex
convex deploy   # pushes schema + functions to your backend
next build      # builds the Next.js app with NEXT_PUBLIC_CONVEX_URL`}</code></pre>
          <p class="mt-3 text-muted-foreground">
            <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">setup-auth</code> only writes env vars that are missing, so
            re-running it never rotates keys or breaks existing sessions.
          </p>
        </div>
      </div>
    </li>
    <li class="flex gap-5">
      <div
        aria-hidden="true"
        class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
      >
        5
      </div>
      <div class="min-w-0 flex-1">
        <h2 class="text-xl font-semibold tracking-tight">
          Optional — load sample data
        </h2>
        <div class="mt-3">
          <p class="text-muted-foreground">
            Want content to look at before adding your own? Sign in as the admin
            and click <strong class="font-semibold text-foreground">
              Load sample data
            </strong> in the admin panel, or run the seed from your machine:
          </p>
          <pre class="mt-4 overflow-x-auto rounded-lg border border-border bg-muted/60 p-4 text-sm leading-relaxed"><code class="font-mono text-foreground">{`npx convex run seed:run`}</code></pre>
          <p class="mt-3 text-muted-foreground">
            The seed is idempotent too — re-running it tops up missing rows rather
            than duplicating everything.
          </p>
        </div>
      </div>
    </li>
  </ol>

  <!-- Read-only callout -->
  <div class="mt-16 rounded-xl border border-border bg-muted/40 p-6">
    <h2 class="text-base font-semibold tracking-tight">
      Why does my fresh clone look read-only?
    </h2>
    <p class="mt-2 text-muted-foreground">
      Because it is — on purpose. A fresh Convex backend ships with an <strong class="font-semibold text-foreground">
        empty users table
      </strong>. Until you become the first admin — by setting <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">ADMIN_EMAIL</code> / <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">ADMIN_PASSWORD</code> (step 3A) or by
      signing up and claiming ownership (step 3B) — there is no
      authenticated user, so every edit and mutation is blocked.
    </p>
    <p class="mt-3 text-muted-foreground">
      That locked-down state is <strong class="font-semibold text-foreground">
        expected, not a bug
      </strong>. As soon as the first admin exists, the dashboard becomes fully
      writable. Nothing to delete, nothing to recreate — just finish step 3.
    </p>
  </div>

  <footer class="mt-16 border-t border-border pt-8">
    <a
      href="/"
      class="text-sm font-medium text-primary underline-offset-4 hover:underline"
    >
      ← Back to templates
    </a>
  </footer>
</div>
