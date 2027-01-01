<script lang="ts">
 import ArrowLeft from 'phosphor-svelte/lib/ArrowLeft';
import ArrowUpRight from 'phosphor-svelte/lib/ArrowUpRight';
import GithubLogo from 'phosphor-svelte/lib/GithubLogo';
import Check from 'phosphor-svelte/lib/Check';
 import { getDict } from '#lib/dictionaries.ts';
 import { breadcrumbList, jsonLdString, schemaGraph } from '#lib/seo.ts';
 import type { PageProps } from './$types';
 let {data}:PageProps=$props();
 let t=$derived(data.selected);
 let lang=$derived(data.lang);
 let slug=$derived(t.slug);
 let d=$derived(getDict(lang).detail);
 let schema=$derived(jsonLdString(schemaGraph(
  breadcrumbList([
   { name: 'Home', path: '/' },
   { name: t.title, path: '/t/' + t.slug }
  ]),
  {
   '@type': 'SoftwareApplication',
   name: t.title,
   description: t.blurb,
   url: data.canonical + '/t/' + t.slug,
   image: data.canonical + t.thumb,
   applicationCategory: t.vertical,
   operatingSystem: 'Any',
   featureList: t.features,
   isAccessibleForFree: true,
   ...(t.repo ? { sameAs: [t.repo] } : {})
  }
 )));
</script>
<svelte:head>
 <title>{t.title} — {data.settings.siteName}</title>
 <meta name="description" content={t.blurb}/>
 <meta property="og:title" content={t.title}/>
 <meta property="og:description" content={t.blurb}/>
 {@html '<script type="application/ld+json">'+schema+'<\/script>'}
</svelte:head>
<div class="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <a
        href="/#index"
        class="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft weight="bold" class="size-4" />
        {d.all}
      </a>

      <div class="mt-8 grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-start lg:gap-14">
        <div>
          <p class="font-mono text-[11px] uppercase tracking-wider text-primary">{t.vertical}</p>
          <h1 class="mt-3 font-display text-4xl font-medium tracking-[-0.02em] sm:text-6xl">
            {t.title}
          </h1>
          <p class="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">{t.blurb}</p>

          <div class="mt-8 flex flex-wrap gap-3">
            {#if t.demo && data.catalogOnly}
              <span class="inline-flex items-center border border-border px-4 py-3 font-mono text-xs text-muted-foreground">
                {lang === 'id' ? 'Demo sedang diverifikasi' : 'Demo under review'}
              </span>
            {:else if t.demo}
              <a
                href={t.demo}
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-2 bg-primary px-6 py-3.5 font-mono text-xs font-medium uppercase tracking-[0.18em] text-primary-foreground transition-transform hover:-translate-y-0.5"
              >
                {d.liveDemo}
                <ArrowUpRight weight="bold" class="size-4" />
              </a>
            {/if}
            {#if t.repo}
              <a
                href={t.repo}
                target="_blank"
                rel="noopener noreferrer"
                class="group inline-flex items-center gap-2 border-b border-primary pb-1 font-mono text-xs uppercase tracking-[0.18em] text-foreground"
              >
                <GithubLogo weight="bold" class="size-4 text-primary" />
                {d.getRepo}
              </a>
            {/if}
            {#if slug === "personal-brand-os"}
              <a
                href="/personal-brand-assets.html"
                class="inline-flex min-h-11 items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-foreground underline underline-offset-4 hover:text-primary"
              >
                {lang === "id" ? "Siapkan aset lama" : "Prepare legacy images (ID)"}
                <ArrowUpRight weight="bold" class="size-4" />
              </a>
            {/if}
          </div>

          <h2 class="mt-14 border-t border-border pt-6 text-xs font-mono uppercase tracking-[0.22em] text-primary">
            {d.ships}
          </h2>
          <ul class="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {#each t.features as f}
              <li class="flex items-start gap-2.5 text-sm">
                <Check weight="bold" class="mt-0.5 size-4 shrink-0 text-primary" />
                {f}
              </li>
            {/each}
          </ul>
        </div>

        <figure class="lg:sticky lg:top-28">
          <div class="overflow-hidden border border-[var(--rule)] bg-muted">
            <img
              src={t.thumb}
              alt={`${t.title} preview`}
              width={1600}
              height={840}
              fetchpriority="high"
              class="w-full contrast-[1.02]"
            />
          </div>
          <figcaption class="mt-3 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            {d.fig} — {t.vertical}
          </figcaption>
        </figure>
      </div>
    </div>
