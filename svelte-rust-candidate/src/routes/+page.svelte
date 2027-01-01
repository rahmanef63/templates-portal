<script lang="ts">
 import ArrowRight from 'phosphor-svelte/lib/ArrowRight';
import ArrowUpRight from 'phosphor-svelte/lib/ArrowUpRight';
import GithubLogo from 'phosphor-svelte/lib/GithubLogo';
import Sparkle from 'phosphor-svelte/lib/Sparkle';
import Rows from 'phosphor-svelte/lib/Rows';
import GridFour from 'phosphor-svelte/lib/GridFour';
 import {getDict} from '#lib/dictionaries.ts';
 import {JULES_URL, TUTORIAL_URL} from '#lib/site.ts';
 import type { PageProps } from './$types';
 let {data}:PageProps=$props();
 let t=$derived(getDict(data.lang));
 let s=$derived(data.settings);
 let templates=$derived(data.templates);
 let view=$state("list");
 let labels=$derived({...t.index,eyebrow:t.index.eyebrow(templates.length)});
 let schema=$derived(JSON.stringify({
  "@context":"https://schema.org","@type":"CollectionPage",name:s.siteName,description:s.siteDesc,url:data.canonical,
  author:{"@type":"Person",name:"Rahman Fakhru",url:"https://rahmanef.com"},
  mainEntity:{
   "@type":"ItemList",name:s.siteName,numberOfItems:templates.length,
   itemListElement:templates.map((tpl,i)=>({"@type":"ListItem",position:i+1,
    name:tpl.title,description:tpl.blurb,url:(!data.catalogOnly && tpl.demo)||data.canonical+'/t/'+tpl.slug}))
  }
 }).replaceAll('<','\\u003c'));
</script>
<svelte:head>
 <meta property="og:title" content={s.siteName}/>
 <meta property="og:description" content={s.siteDesc}/>
 {@html '<script type="application/ld+json">'+schema+'<\/script>'}
</svelte:head>
<div data-catalog-source={data.source}><section id="index" class="mx-auto max-w-6xl px-6 py-16 lg:px-10 lg:py-24">
      <div class="flex flex-col gap-4 border-t-2 border-[var(--rule)] pt-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="font-mono text-[11px] uppercase tracking-[0.28em] text-gold">{labels.eyebrow}</p>
          <h1 class="mt-3 font-display text-3xl tracking-[-0.01em] sm:text-4xl">{labels.title}</h1>
        </div>
        <div class="flex flex-col gap-4 sm:items-end">
          <p class="max-w-sm font-mono text-[11px] uppercase leading-relaxed tracking-[0.14em] text-muted-foreground">
            {labels.aside}
          </p>
          <div class="inline-flex self-start border border-border sm:self-end" role="group" aria-label={`${labels.viewList} / ${labels.viewGallery}`}>
            {#each ['list','gallery'] as mode}
 <button type="button" onclick={()=>{view=mode}} aria-pressed={view===mode}
 class={'inline-flex items-center gap-1.5 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.16em] transition-colors '+(mode==='gallery'?'border-l border-border ':'')+(view===mode?'bg-primary text-primary-foreground':'text-muted-foreground hover:text-foreground')}>
 {#if mode==='list'}<Rows weight="bold" class="size-3.5" />{labels.viewList}
 {:else}<GridFour weight="bold" class="size-3.5" />{labels.viewGallery}{/if}
 </button>
{/each}
          </div>
        </div>
      </div>

      {#if view === "list"}
        <div class="index-list mt-8">
          {#each templates as tpl, index (tpl.slug)}
            <a
              href={`/t/${tpl.slug}`}
              class="index-row reveal group grid grid-cols-[auto_1fr] items-start gap-x-6 gap-y-5 border-t border-border py-8 transition-[padding] duration-300 hover:pl-3 sm:grid-cols-[auto_1fr_auto] sm:gap-x-10 sm:py-10"
            >
              <span class="index-num font-display text-4xl italic leading-none text-muted-foreground transition-colors group-hover:text-primary sm:text-6xl"></span>

              <div class="min-w-0">
                <div class="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <h3 class="font-display text-2xl font-medium tracking-[-0.01em] text-foreground sm:text-4xl">
                    {tpl.title}
                  </h3>
                  <span class="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                    {tpl.vertical}
                  </span>
                </div>
                <ul class="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  {#each tpl.features.slice(0, 3) as f}
                    <li class="before:mr-2 before:text-accent before:content-['/']">
                      {f}
                    </li>
                  {/each}
                </ul>
                <span class="mt-5 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
                  {labels.readEntry}
                  <ArrowRight weight="bold" class="size-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>

              <figure class="plate col-span-2 overflow-hidden border border-border bg-muted sm:col-span-1 sm:w-64">
                <div class="relative aspect-[40/21]">
                  <img
                    src={tpl.thumb}
                    alt={`${tpl.title} preview`}
                    width="1600" height="840" loading={index===0?'eager':'lazy'} decoding="async"
                    class="absolute inset-0 w-full h-full object-cover grayscale transition-all duration-500 group-hover:scale-[1.03] group-hover:grayscale-0"
                  />
                </div>
              </figure>
            </a>
          {/each}
        </div>
      {:else}
        <div class="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {#each templates as tpl, index (tpl.slug)}
            <a
              href={`/t/${tpl.slug}`}
              class="reveal group flex flex-col border border-border bg-background transition-transform duration-300 hover:-translate-y-1"
            >
              <figure class="plate overflow-hidden border-b border-border bg-muted">
                <div class="relative aspect-[40/21]">
                  <img
                    src={tpl.thumb}
                    alt={`${tpl.title} preview`}
                    width="1600" height="840" loading={index===0?'eager':'lazy'} decoding="async"
                    class="absolute inset-0 w-full h-full object-cover grayscale transition-all duration-500 group-hover:scale-[1.03] group-hover:grayscale-0"
                  />
                </div>
              </figure>
              <div class="flex flex-1 flex-col p-5">
                <h3 class="font-display text-xl font-medium tracking-[-0.01em] text-foreground sm:text-2xl">
                  {tpl.title}
                </h3>
                <span class="mt-1 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  {tpl.vertical}
                </span>
                <span class="mt-auto pt-5 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
                  {labels.readEntry}
                  <ArrowRight weight="bold" class="size-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </a>
          {/each}
        </div>
      {/if}
    </section>
      <section class="border-t-2 border-[var(--rule)] bg-muted/30">
        <div class="mx-auto max-w-6xl px-6 py-16 lg:px-10 lg:py-24">
          <p class="font-mono text-[11px] uppercase tracking-[0.28em] text-gold">
            {t.toolkit.eyebrow}
          </p>
          <div class="mt-8 grid gap-px overflow-hidden border border-border bg-border sm:grid-cols-2">
            <div class="flex flex-col bg-background p-8 lg:p-10">
              <h3 class="font-display text-2xl tracking-[-0.01em] sm:text-3xl">
                {t.toolkit.brandKitTitle}
              </h3>
              <p class="mt-4 flex-1 leading-relaxed text-muted-foreground">
                {t.toolkit.brandKitBody}
              </p>
              <a
                href="/brand-kit"
                class="mt-8 inline-flex w-fit items-center gap-2 bg-primary px-5 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-primary-foreground transition-transform hover:-translate-y-0.5"
              >
                {t.toolkit.brandKitCta}
                <ArrowRight weight="bold" class="size-4" />
              </a>
            </div>
            <div class="flex flex-col bg-background p-8 lg:p-10">
              <h3 class="font-display text-2xl tracking-[-0.01em] sm:text-3xl">
                {t.toolkit.setupTitle}
              </h3>
              <p class="mt-4 flex-1 leading-relaxed text-muted-foreground">
                {t.toolkit.setupBody}
              </p>
              <a
                href="/docs/setup"
                class="group mt-8 inline-flex w-fit items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-foreground"
              >
                <span class="border-b border-primary pb-1">{t.toolkit.setupCta}</span>
                <ArrowUpRight
                  weight="bold"
                  class="size-4 text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </a>
            </div>
          </div>
        </div>
      </section>


      <section class="border-t-2 border-[var(--rule)]">
        <div class="mx-auto max-w-6xl px-6 py-16 lg:px-10 lg:py-24">
          <div class="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
            <div>
              <p class="font-mono text-[11px] uppercase tracking-[0.28em] text-gold">
                {t.vibe.eyebrow}
              </p>
              <h2 class="mt-3 font-display text-3xl leading-[1.05] tracking-[-0.02em] sm:text-4xl">
                {t.vibe.title}
              </h2>
              <div class="mt-8 flex flex-wrap gap-2.5">
                <a
                  href={JULES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-2 border border-border-strong px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.16em] transition-colors hover:border-primary hover:text-primary"
                >
                  <Sparkle weight="fill" class="size-3.5 text-primary" />
                  {t.vibe.julesLabel} ↗
                </a>
                <span class="inline-flex items-center gap-2 border border-border px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                  <GithubLogo weight="bold" class="size-3.5" />
                  {t.vibe.coderLabel}
                </span>
              </div>
            </div>
            <div class="lg:border-l lg:border-border lg:pl-20">
              <p class="text-lg leading-relaxed text-muted-foreground">{t.vibe.body}</p>
              <p class="mt-6 border-l-2 border-primary bg-muted/40 py-3 pl-4 pr-3 text-sm leading-relaxed">
                {t.vibe.tip}
              </p>
              <a
                href={TUTORIAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                class="mt-6 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-primary"
              >
                <span class="border-b border-primary pb-1">{t.vibe.tutorial}</span>
                <ArrowUpRight weight="bold" class="size-4" />
              </a>
            </div>
          </div>
        </div>
      </section>


      <section class="border-t-2 border-[var(--rule)]">
        <div class="mx-auto max-w-6xl px-6 py-20 lg:px-10 lg:py-28">
          <p class="font-mono text-[11px] uppercase tracking-[0.28em] text-gold">
            {t.colophon.eyebrow}
          </p>
          <div class="mt-10 grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
            <div>
              <h2 class="font-display text-4xl leading-[1.05] tracking-[-0.02em] sm:text-5xl">
                {t.colophon.builtBy} <span class="italic text-primary">{s.makerName}</span>
              </h2>
              <p class="mt-5 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                {t.colophon.role}
              </p>
              <dl class="mt-10 space-y-4 border-t border-border pt-6 font-mono text-xs uppercase tracking-[0.14em]">
                <div class="flex justify-between gap-4">
                  <dt class="text-muted-foreground">{t.colophon.portfolio}</dt>
                  <dd>
                    <a href={s.makerSite} class="border-b border-primary pb-0.5 hover:text-primary">
                      rahmanef.com ↗
                    </a>
                  </dd>
                </div>
                <div class="flex justify-between gap-4">
                  <dt class="text-muted-foreground">{t.colophon.source}</dt>
                  <dd>
                    <a href={s.makerGithub} class="border-b border-primary pb-0.5 hover:text-primary">
                      github.com/{s.makerHandle} ↗
                    </a>
                  </dd>
                </div>
                <div class="flex justify-between gap-4">
                  <dt class="text-muted-foreground">{t.colophon.knowledge}</dt>
                  <dd>
                    <a href={s.makerResources} class="border-b border-primary pb-0.5 hover:text-primary">
                      resource.rahmanef.com ↗
                    </a>
                  </dd>
                </div>
              </dl>
            </div>
            <div class="lg:border-l lg:border-border lg:pl-20">
              <p class="font-display text-2xl leading-[1.5] text-foreground first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-7xl first-letter:font-medium first-letter:leading-[0.7] first-letter:text-primary sm:text-[1.7rem]">
                {t.colophon.bio}
              </p>
              <p class="mt-8 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                {t.colophon.byline}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
