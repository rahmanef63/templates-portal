<script lang="ts">
 import './layout.css';
 import Sun from 'phosphor-svelte/lib/Sun';
import Moon from 'phosphor-svelte/lib/Moon';
 import { onMount } from 'svelte';
 import { getDict, LANGS, type Lang } from '#lib/dictionaries.ts';
 import { page } from '$app/state';
 import type { LayoutProps } from './$types';
 let {data,children}:LayoutProps=$props();
 let lang=$derived(data.lang);
 let t=$derived(getDict(lang));
 let s=$derived(data.settings);
 let light=$state(false);
 const year=new Date().getFullYear();
 const NAV = [
  { href: "/", key: "index" },
  { href: "/brand-kit", key: "brandKit" },
  { href: "/docs/setup", key: "setup" },
  { href: "/docs/update", key: "update" },
] as const;


 onMount(()=>{light=document.documentElement.dataset.theme==='light'});
 function toggleTheme(){
   light=!light;
   const theme=light?'light':'dark';
   document.documentElement.dataset.theme=theme;
   try{localStorage.setItem('theme',theme)}catch{}
 }
 function choose(value:Lang){
   if(value===lang)return;
   document.cookie='lang='+value+';Path=/;Max-Age=31536000;SameSite=Lax';
   location.reload();
 }
</script>
<svelte:head>
 {#if page.url.pathname !== '/brand-kit' && !page.url.pathname.startsWith('/docs/') && !page.url.pathname.startsWith('/t/') && page.url.pathname !== '/dashboard/admin'}
  <title>{s.siteName}</title>
  <meta name="description" content={s.siteDesc}/>
 {/if}
 <meta name="robots" content={data.indexable && page.status === 200 ? 'index, follow' : 'noindex, nofollow'} />
 <meta property="og:type" content="website"/>
 <meta name="author" content={s.makerName}/>
 <meta name="twitter:card" content="summary_large_image"/>
 <meta name="twitter:image" content={data.canonical+'/opengraph-image.png'}/>
 <meta name="twitter:title" content={s.siteName}/>
 <meta name="twitter:description" content={s.siteDesc}/>
 <meta property="og:site_name" content={s.siteName}/>
 <link rel="icon" href="/icon.svg"/>
 <link rel="canonical" href={data.canonical+page.url.pathname} />
 <meta property="og:url" content={data.canonical+page.url.pathname}/>
 <meta property="og:image" content={data.canonical+'/opengraph-image.png'} />
</svelte:head>
<div class="min-h-screen flex flex-col">
        <a
          href="#main"
          class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
        >
          {lang === "id" ? "Lewati ke konten" : "Skip to content"}
        </a>


        <header class="portal-header sticky top-0 z-40 border-b-2 border-[var(--rule)] bg-background">
          <div class="mx-auto max-w-6xl px-6 lg:px-10">
            <div class="flex items-center justify-center gap-4 border-b border-border py-2.5 sm:justify-between font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
              <span class="hidden sm:inline">{t.masthead.issue}</span>
              <span class="portal-stack">{#each t.masthead.stack.split(" · ") as part, i}<span>{i ? " · " : ""}{part}</span>{/each}</span>
              <span class="hidden md:inline">free-template.rahmanef.com</span>
            </div>
            <nav class="flex h-16 items-center justify-between gap-4">
              <a
                href="/"
                class="flex items-baseline gap-1.5 font-display text-xl tracking-tight"
              >
                <span class="align-super text-xs text-accent">Nº</span>
                <span>{s.siteName}</span>
              </a>
              <div class="flex items-center gap-3 sm:gap-5">
                <ul class="hidden items-center gap-4 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground sm:flex sm:gap-6">
                  {#each NAV as item (item.href)}
                    <li>
                      <a
                        href={item.href}
                        class="pb-1 transition-colors hover:border-b-2 hover:border-primary hover:text-foreground"
                      >
                        {t.nav[item.key]}
                      </a>
                    </li>
                  {/each}
                </ul>
                <span class="hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true"></span>
                <button type="button" onclick={toggleTheme} aria-label={light?'Switch to dark theme':'Switch to light theme'} class="grid size-8 place-items-center rounded-md border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground">
  {#if light}<Moon weight="bold" class="size-4" />{:else}<Sun weight="bold" class="size-4" />{/if}
</button>
                <div class="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em]">
{#each LANGS as option, i}
 {#if i > 0}<span class="text-border" aria-hidden="true">·</span>{/if}
 <button type="button" onclick={()=>choose(option)} aria-pressed={lang===option} class={lang===option?"text-primary":"text-muted-foreground transition-colors hover:text-foreground"}>{option}</button>
{/each}
</div>
              </div>
            </nav>
          </div>
        </header>

        <main id="main" class="flex-1">
          {@render children()}
        </main>


        <footer class="border-t-2 border-[var(--rule)] bg-muted/40">
          <div class="mx-auto max-w-6xl px-6 py-14 lg:px-10">
            <div class="grid gap-10 sm:grid-cols-[1.4fr_1fr_1fr] sm:gap-8">
              <div>
                <p class="font-display text-3xl italic leading-none tracking-tight">
                  {s.siteName}
                </p>
                <p class="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
                  {t.footer.tagline}
                </p>
              </div>
              <div>
                <p class="font-mono text-[11px] uppercase tracking-[0.22em] text-primary">
                  {t.footer.navigate}
                </p>
                <ul class="mt-4 space-y-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                  {#each NAV as item (item.href)}
                    <li>
                      <a href={item.href} class="transition-colors hover:text-foreground">
                        {t.nav[item.key]}
                      </a>
                    </li>
                  {/each}
                </ul>
              </div>
              <div>
                <p class="font-mono text-[11px] uppercase tracking-[0.22em] text-primary">
                  {t.footer.maker}
                </p>
                <ul class="mt-4 space-y-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                  <li>
                    <a href={s.makerSite} class="transition-colors hover:text-foreground">
                      rahmanef.com ↗
                    </a>
                  </li>
                  <li>
                    <a href={s.makerGithub} class="transition-colors hover:text-foreground">
                      github.com/{s.makerHandle} ↗
                    </a>
                  </li>
                  <li>
                    <a href={s.makerResources} class="transition-colors hover:text-foreground">
                      resource.rahmanef.com ↗
                    </a>
                  </li>
                </ul>
              </div>
            </div>
            <p class="mt-12 border-t border-border pt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              {t.footer.colophon(year, s.makerName)}
            </p>
          </div>
        </footer>
      </div>
