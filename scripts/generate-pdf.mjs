#!/usr/bin/env node
/**
 * Renders the Vendelo360 article to a print-ready PDF via Playwright.
 *
 * Usage:
 *   node scripts/generate-pdf.mjs              # starts astro preview if needed
 *   PDF_URL=http://127.0.0.1:4321 node scripts/generate-pdf.mjs
 */
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const outPath = join(root, "public/media/proyectos/vendelo360/vendelo360.pdf");
const articlePath = "/posts/vendelo360-plataforma-de-ventas";
const defaultPort = 4321;

const externalUrl = process.env.PDF_URL?.replace(/\/$/, "");

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServer(baseUrl, attempts = 60) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(baseUrl, { redirect: "manual" });
      if (res.status >= 200 && res.status < 500) return;
    } catch {
      // not ready
    }
    await sleep(500);
  }
  throw new Error(`Preview server did not become ready at ${baseUrl}`);
}

async function startPreview() {
  const child = spawn(
    "npx",
    ["astro", "preview", "--host", "127.0.0.1", "--port", String(defaultPort)],
    {
      cwd: root,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env },
    },
  );

  let stderr = "";
  child.stderr?.on("data", (chunk) => {
    stderr += chunk.toString();
  });
  child.stdout?.on("data", () => {});

  const baseUrl = `http://127.0.0.1:${defaultPort}`;
  try {
    await waitForServer(baseUrl);
  } catch (err) {
    child.kill("SIGTERM");
    throw new Error(`${err.message}\n${stderr}`);
  }

  return { child, baseUrl };
}

async function renderPdf(baseUrl) {
  await mkdir(dirname(outPath), { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage();
  const url = `${baseUrl}${articlePath}`;

  console.log(`Opening ${url}`);
  await page.goto(url, { waitUntil: "networkidle" });

  // Wait for Mermaid SVGs (client-side render).
  await page.waitForFunction(
    () => {
      const nodes = Array.from(document.querySelectorAll(".mermaid"));
      if (!nodes.length) return true;
      return nodes.every((n) => n.querySelector("svg"));
    },
    { timeout: 30_000 },
  );

  // Extra beat so layout settles after SVG injection.
  await sleep(500);

  await page.emulateMedia({ media: "print" });
  // Reinforce contrast after print media switch (Tailwind prose-invert fights print CSS).
  await page.addStyleTag({
    content: `
      @media print {
        article, article p, article li, article td, article th, article span,
        .prose, .prose p, .prose li, .prose td, .prose th {
          color: #18181b !important;
        }
        article h1, .prose h1, .prose h2, .prose h3, .prose strong {
          color: #09090b !important;
        }
        .article-hero { max-height: 220px !important; overflow: hidden !important; }
        .article-hero img, .prose img {
          max-height: 220px !important;
          width: auto !important;
          max-width: 100% !important;
          object-fit: cover !important;
          object-position: top !important;
        }
      }
    `,
  });
  await sleep(300);

  await page.pdf({
    path: outPath,
    format: "A4",
    printBackground: true,
    margin: { top: "16mm", right: "14mm", bottom: "16mm", left: "14mm" },
  });

  await browser.close();
  console.log(`Wrote ${outPath}`);
}

let preview = null;
try {
  if (!externalUrl) {
    preview = await startPreview();
  }
  const baseUrl = externalUrl ?? preview.baseUrl;
  if (!externalUrl) {
    console.log(`Started preview at ${baseUrl}`);
  }
  await renderPdf(baseUrl);
} finally {
  if (preview?.child && !preview.child.killed) {
    preview.child.kill("SIGTERM");
  }
}
