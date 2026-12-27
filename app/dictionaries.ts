import { cookies } from "next/headers";

// Tiny cookie-based i18n. No routing/middleware/dep — the whole portal is a
// handful of pages, so a dictionary + a `lang` cookie (toggled client-side,
// read in Server Components) is the lazy correct fit. Default: English.
export type Lang = "en" | "id";
export const LANGS: Lang[] = ["en", "id"];

export async function getLang(): Promise<Lang> {
  const c = await cookies();
  return c.get("lang")?.value === "id" ? "id" : "en";
}

type Dict = {
  nav: { index: string; brandKit: string; setup: string; update: string };
  masthead: { issue: string; stack: string };
  hero: {
    eyebrow: string;
    title1: string;
    accent: string;
    standfirst: (n: number) => string;
    cta1: string;
    cta2: string;
    fig: string;
    liveDemo: string;
  };
  index: {
    eyebrow: (n: number) => string;
    title: string;
    aside: string;
    readEntry: string;
    viewList: string;
    viewGallery: string;
  };
  toolkit: {
    eyebrow: string;
    brandKitTitle: string;
    brandKitBody: string;
    brandKitCta: string;
    setupTitle: string;
    setupBody: string;
    setupCta: string;
  };
  colophon: {
    eyebrow: string;
    builtBy: string;
    role: string;
    portfolio: string;
    source: string;
    knowledge: string;
    bio: string;
    byline: string;
  };
  footer: {
    tagline: string;
    navigate: string;
    maker: string;
    colophon: (year: number, name: string) => string;
  };
  detail: {
    all: string;
    liveDemo: string;
    getRepo: string;
    ships: string;
    fig: string;
  };
  vibe: {
    eyebrow: string;
    title: string;
    body: string;
    tip: string;
    julesLabel: string;
    coderLabel: string;
    tutorial: string;
  };
};

const pad = (n: number) => String(n).padStart(2, "0");

const en: Dict = {
  nav: { index: "Index", brandKit: "Brand Kit", setup: "Setup", update: "Update" },
  masthead: { issue: "Free Templates — Issue Nº 01", stack: "Svelte · Rust · Convex" },
  hero: {
    eyebrow: "The curated index",
    title1: "Production templates you clone, brand &",
    accent: "ship.",
    standfirst: (n) =>
      `Browse templates across ${n} categories. Set up your Brand Kit once and reuse it across the collection.`,
    cta1: "Browse the index",
    cta2: "Build your Brand Kit",
    fig: "Fig. 01",
    liveDemo: "Live demo",
  },
  index: {
    eyebrow: (n) => `The Index — ${pad(n)} entries`,
    title: "Every template, one contents page",
    aside:
      "Production-ready · one vertical each · open an entry for features, live demo & repo",
    readEntry: "Read the entry",
    viewList: "List",
    viewGallery: "Gallery",
  },
  toolkit: {
    eyebrow: "The Toolkit",
    brandKitTitle: "Brand Kit",
    brandKitBody:
      "Define your colors, fonts, logo, and voice once. Export a portable Brand Kit and drop it into any template — entirely client-side, no account.",
    brandKitCta: "Open Brand Kit",
    setupTitle: "Setup in one command",
    setupBody:
      "Clone, install, run. Every template follows the same setup flow — follow the guide to go from repo to live site fast.",
    setupCta: "Read the setup guide",
  },
  colophon: {
    eyebrow: "Colophon — About the maker",
    builtBy: "Built by",
    role: "Full-stack builder · Svelte, Rust & Convex",
    portfolio: "Portfolio",
    source: "Source",
    knowledge: "Knowledge",
    bio: "I built this catalog with Svelte and Rust. You can use Convex to manage content. Choose a template, add your brand, and make it your own.",
    byline: "— Indie builder, shipping in public",
  },
  footer: {
    tagline:
      "A free collection of templates. Browse the source, apply your Brand Kit, and publish on your own account.",
    navigate: "Navigate",
    maker: "Maker",
    colophon: (year, name) =>
      `Set in Fraunces, Hanken Grotesk & IBM Plex Mono · © ${year} ${name} · Free & open templates.`,
  },
  detail: {
    all: "All templates",
    liveDemo: "Live demo",
    getRepo: "Get the repo",
    ships: "What it ships",
    fig: "Fig.",
  },
  vibe: {
    eyebrow: "Vibe-code it",
    title: "Make it yours with an AI coder",
    body: "Every template is a live GitHub repo. Connect it to an AI coding agent that can push commits — Google Jules, or any repo-aware vibe coder — and redesign or extend it in plain language, no local setup.",
    tip: 'One rule: tell the AI "don’t touch the CRUD" so your admin panel and data stay intact.',
    julesLabel: "Google Jules",
    coderLabel: "GPT / Claude / Gemini on GitHub",
    tutorial: "Full walkthrough on Threads",
  },
};

const id: Dict = {
  nav: { index: "Indeks", brandKit: "Brand Kit", setup: "Setup", update: "Update" },
  masthead: { issue: "Free Templates — Edisi Nº 01", stack: "Svelte · Rust · Convex" },
  hero: {
    eyebrow: "Indeks terkurasi",
    title1: "Template produksi untuk kamu klon, brand &",
    accent: "rilis.",
    standfirst: (n) =>
      `Jelajahi template dalam ${n} kategori. Susun Brand Kit sekali dan gunakan kembali di setiap template.`,
    cta1: "Jelajahi indeks",
    cta2: "Susun Brand Kit",
    fig: "Gbr. 01",
    liveDemo: "Demo langsung",
  },
  index: {
    eyebrow: (n) => `Indeks — ${pad(n)} entri`,
    title: "Semua template, satu halaman daftar isi",
    aside:
      "Siap produksi · satu vertikal tiap entri · buka entri untuk fitur, demo langsung & repo",
    readEntry: "Baca entri",
    viewList: "Daftar",
    viewGallery: "Galeri",
  },
  toolkit: {
    eyebrow: "Perkakas",
    brandKitTitle: "Brand Kit",
    brandKitBody:
      "Tetapkan warna, font, logo, dan suara brand-mu sekali. Ekspor Brand Kit portabel dan pasang ke template mana pun — sepenuhnya sisi klien, tanpa akun.",
    brandKitCta: "Buka Brand Kit",
    setupTitle: "Setup satu perintah",
    setupBody:
      "Klon, pasang, jalankan. Semua template mengikuti alur setup yang sama — ikuti panduannya untuk berpindah dari repo ke situs live dengan cepat.",
    setupCta: "Baca panduan setup",
  },
  colophon: {
    eyebrow: "Kolofon — Tentang pembuat",
    builtBy: "Dibuat oleh",
    role: "Full-stack builder · Svelte, Rust & Convex",
    portfolio: "Portofolio",
    source: "Kode sumber",
    knowledge: "Pengetahuan",
    bio: "Saya membuat katalog ini dengan Svelte dan Rust. Kamu bisa menggunakan Convex untuk mengelola konten. Pilih template dan sesuaikan dengan merekmu.",
    byline: "— Builder indie, berkarya terbuka",
  },
  footer: {
    tagline:
      "Koleksi template gratis. Lihat kode sumber, gunakan Brand Kit, lalu terbitkan di akunmu sendiri.",
    navigate: "Navigasi",
    maker: "Pembuat",
    colophon: (year, name) =>
      `Diset dengan Fraunces, Hanken Grotesk & IBM Plex Mono · © ${year} ${name} · Template gratis & terbuka.`,
  },
  detail: {
    all: "Semua template",
    liveDemo: "Demo langsung",
    getRepo: "Ambil repo",
    ships: "Yang disertakan",
    fig: "Gbr.",
  },
  vibe: {
    eyebrow: "Vibe-coding",
    title: "Jadikan milikmu dengan AI coder",
    body: "Setiap template adalah repo GitHub yang hidup. Hubungkan ke agen AI yang bisa push commit — Google Jules, atau vibe coder lain yang paham repo — lalu ubah desain atau tambah fitur cukup dengan bahasa biasa, tanpa setup lokal.",
    tip: 'Satu aturan: bilang ke AI "jangan sentuh CRUD-nya" biar panel admin dan datamu tetap aman.',
    julesLabel: "Google Jules",
    coderLabel: "GPT / Claude / Gemini di GitHub",
    tutorial: "Panduan lengkap di Threads",
  },
};

export const dictionaries: Record<Lang, Dict> = { en, id };
export const getDict = (lang: Lang): Dict => dictionaries[lang];
