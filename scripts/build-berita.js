#!/usr/bin/env node
/**
 * Generator halaman HTML statis untuk setiap berita di assets/js/berita.json.
 * Dijalankan otomatis oleh GitHub Actions saat berita.json diperbarui via Pages CMS.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const BERITA_JSON = path.join(ROOT, "assets", "js", "berita.json");
const BERITA_DIR = path.join(ROOT, "berita");
const SITE_URL = "https://baitulquranalhidayah-sudo.github.io/tpa-alhidayah";

function esc(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function formatTanggal(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatIsi(text) {
  if (!text) return "";
  if (/<[a-z][\s\S]*>/i.test(text)) {
    return text;
  }
  return text
    .split(/\n{2,}/)
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return "";
      if (trimmed.startsWith("## ")) {
        return `<h2 class="mt-8 mb-3 font-display text-2xl font-bold text-brand-900">${esc(trimmed.slice(3))}</h2>`;
      }
      const lines = trimmed.split("\n");
      if (lines.every((l) => l.trim().startsWith("- "))) {
        const items = lines
          .map((l) => `<li>${esc(l.trim().slice(2))}</li>`)
          .join("");
        return `<ul class="my-4 list-disc space-y-2 pl-6 text-brand-700">${items}</ul>`;
      }
      return `<p class="my-4 leading-relaxed text-brand-700">${esc(trimmed).replace(/\n/g, "<br>")}</p>`;
    })
    .join("\n");
}

function renderHtml(b, slug) {
  const judul = b.judul || "Berita";
  const ringkasan = b.ringkasan || b.ringkas || "";
  const kategori = b.kategori || "Informasi";
  const tanggal = formatTanggal(b.tanggal);
  const gambar = b.gambar || "";
  const canonical = `${SITE_URL}/berita/${encodeURIComponent(slug)}/`;
  const ogImage = gambar ? `${SITE_URL}/${gambar.replace(/^\/+/, "")}` : "";

  return `<!DOCTYPE html>
<html lang="id" class="scroll-smooth">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <base href="../../">
  <title>${esc(judul)} — Baitul Qur'an Al-Hidayah</title>
  <meta name="description" content="${esc(ringkasan)}">
  <link rel="canonical" href="${esc(canonical)}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${esc(judul)}">
  <meta property="og:description" content="${esc(ringkasan)}">
  <meta property="og:url" content="${esc(canonical)}">
  ${ogImage ? `<meta property="og:image" content="${esc(ogImage)}">` : ""}
  <link rel="icon" type="image/png" href="assets/img/logo.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            brand: {
              50: "#f2f7f4",
              100: "#dfece4",
              200: "#c0d9ca",
              300: "#95bfa6",
              400: "#679f7f",
              500: "#43815f",
              600: "#31674a",
              700: "#28533c",
              800: "#224332",
              900: "#1d372a",
              950: "#0f1f17",
            },
            gold: {
              300: "#f3d57a",
              400: "#ecc048",
              500: "#e2ab27",
            },
          },
          fontFamily: {
            sans: ["Inter", "system-ui", "sans-serif"],
            display: ["Plus Jakarta Sans", "system-ui", "sans-serif"],
          },
        },
      },
    };
  </script>
  <link rel="stylesheet" href="assets/css/style.css">
</head>
<body class="flex min-h-screen flex-col bg-brand-50 font-sans text-brand-900 antialiased">
  <header class="sticky top-0 z-40 border-b border-brand-100 bg-white/95 backdrop-blur">
    <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
      <a href="./" class="flex items-center gap-3">
        <img src="assets/img/logo.png" alt="Logo Baitul Qur'an Al-Hidayah" class="h-10 w-10 rounded-full object-cover">
        <div>
          <p class="font-display text-sm font-bold leading-tight text-brand-900 sm:text-base">Baitul Qur'an Al-Hidayah</p>
          <p class="text-[11px] text-brand-500">Desa Keluang, Kec. Kuaro, Kab. Paser</p>
        </div>
      </a>
      <a href="berita/" class="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-4 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-50 sm:text-sm">
        <i class="fa-solid fa-arrow-left text-xs"></i> Semua Berita
      </a>
    </div>
  </header>

  <main id="artikel" class="flex-grow">
    <article class="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div class="flex flex-wrap items-center gap-3">
        <span class="rounded-full bg-gold-500 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-900">${esc(kategori)}</span>
        ${tanggal ? `<span class="text-sm text-brand-400"><i class="fa-regular fa-calendar mr-1.5"></i>${esc(tanggal)}</span>` : ""}
      </div>
      <h1 class="mt-4 font-display text-3xl font-bold leading-tight text-brand-900 sm:text-4xl">${esc(judul)}</h1>
      ${
        gambar
          ? `<figure class="mt-8 overflow-hidden rounded-2xl shadow-soft"><img src="${esc(gambar)}" alt="${esc(judul)}" class="w-full object-cover"><figcaption class="bg-white px-4 py-3 text-center text-xs text-brand-400">Dokumentasi Baitul Qur'an Al-Hidayah</figcaption></figure>`
          : ""
      }
      <div class="mt-8 text-base leading-relaxed text-brand-700">
        ${formatIsi(b.isi || ringkasan)}
      </div>
    </article>
  </main>

  <footer class="border-t border-brand-100 bg-white py-6 text-center text-xs text-brand-500">
    &copy; ${new Date().getFullYear()} Baitul Qur'an Al-Hidayah.
  </footer>
</body>
</html>
`;
}

function main() {
  if (!fs.existsSync(BERITA_JSON)) {
    console.error("berita.json tidak ditemukan:", BERITA_JSON);
    process.exit(1);
  }
  const data = JSON.parse(fs.readFileSync(BERITA_JSON, "utf8"));
  const items = Array.isArray(data.items) ? data.items : [];
  let count = 0;

  for (const item of items) {
    const slug = item.slug ? slugify(item.slug) : slugify(item.judul);
    if (!slug) continue;
    const outDir = path.join(BERITA_DIR, slug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, "index.html"), renderHtml(item, slug), "utf8");
    count++;
    console.log("Generated:", `berita/${slug}/index.html`);
  }
  console.log(`Selesai: ${count} halaman berita dibuat.`);
}

main();
