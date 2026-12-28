import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const REPO_ROOT = process.cwd();

test.describe("Contact privacy and canonical profile links", () => {
   test("omits personal phone number and exposed PDF resumes while keeping canonical profile links", async ({
      page,
   }) => {
      await page.goto("/");

      // No tel: links or exposed phone number anywhere on the page
      await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
      const bodyText = await page.locator("body").innerText();
      expect(bodyText).not.toMatch(/7341\s*230742|\+44\s*7341/);

      // No PDF resume links on the page or PDF files exposed at the repository root/images
      await expect(page.locator('a[href$=".pdf" i]')).toHaveCount(0);
      const rootEntries = fs.readdirSync(REPO_ROOT);
      expect(rootEntries.filter((name) => /\.pdf$/i.test(name))).toEqual([]);
      const imageEntries = fs.readdirSync(path.join(REPO_ROOT, "images"));
      expect(imageEntries.filter((name) => /\.pdf$/i.test(name))).toEqual([]);

      // Canonical profile links in Contact and Masthead
      const contact = page.locator("#contact");
      await expect(contact.locator('a[href="mailto:manojm18@live.in"]')).toBeVisible();

      const contactLinks = contact.locator(".links a");
      await expect(contactLinks).toHaveCount(2);
      await expect(contactLinks.nth(0)).toHaveText("LinkedIn");
      await expect(contactLinks.nth(0)).toHaveAttribute(
         "href",
         "https://www.linkedin.com/in/manojmanivannan/"
      );
      await expect(contactLinks.nth(0)).toHaveAttribute("rel", /\bnoopener\b/);
      await expect(contactLinks.nth(0)).toHaveAttribute("rel", /\bnoreferrer\b/);

      await expect(contactLinks.nth(1)).toHaveText("GitHub");
      await expect(contactLinks.nth(1)).toHaveAttribute("href", "https://github.com/manojmanivannan");
      await expect(contactLinks.nth(1)).toHaveAttribute("rel", /\bnoopener\b/);
      await expect(contactLinks.nth(1)).toHaveAttribute("rel", /\bnoreferrer\b/);

      const mastheadGithub = page.locator('.masthead__nav a[href="https://github.com/manojmanivannan"]');
      await expect(mastheadGithub).toHaveText("GitHub");
      await expect(mastheadGithub).toHaveAttribute("rel", /\bnoopener\b/);
      await expect(mastheadGithub).toHaveAttribute("rel", /\bnoreferrer\b/);
   });
});

test.describe("Factual reconciliation and Career Trace consistency", () => {
   test("reflects canonical Milan location, split Infovista roles, and 2014 Career Trace origin", async ({
      page,
   }) => {
      await page.goto("/");

      // Empirix / Infovista Italy keeps canonical Milan location (not Modena)
      const empirixEntry = page.locator("#work-empirix-infovista");
      await expect(empirixEntry).toContainText("Empirix Italy S.R.L., then Infovista Italy S.R.L., Milan");
      await expect(empirixEntry).toContainText("21 April 2021");
      await expect(page.locator("body")).not.toContainText(/\bModena\b/i);

      // Split Infovista roles and dates stay canonical
      const leadRole = page.locator("#work-infovista-lead");
      await expect(leadRole.locator(".role__title")).toHaveText("Research & Innovation Lead Engineer");
      await expect(leadRole.locator(".role__dates")).toHaveText("May 2026 – present");

      const aimlRole = page.locator("#work-infovista-aiml");
      await expect(aimlRole.locator(".role__title")).toHaveText("AI/ML Engineer, GenAI Solutions");
      await expect(aimlRole.locator(".role__dates")).toHaveText("Mar 2023 – May 2026");

      // Career Trace starts at 2014 (Politecnico di Milano) and stays aligned with Work roles
      await expect(page.locator("#trace-title")).toHaveText("Career trace, 2014 to 2026");
      const traceDesc = await page.locator("#trace-desc").textContent();
      expect(traceDesc).toContain("from 2014");
      expect(traceDesc).toContain("Politecnico di Milano");
      expect(traceDesc).toContain("21 April 2021");
      expect(traceDesc).toContain("AI/ML engineer at Infovista in 2023");
      expect(traceDesc).toContain("research and innovation lead engineer in 2026");

      const firstSvgMilestone = page.locator(".trace__svg .trace__milestone").first();
      await expect(firstSvgMilestone).toHaveAttribute("data-milestone", "2014");
      await expect(firstSvgMilestone).toHaveAttribute("href", "#education-polimi");

      const firstListLink = page.locator(".trace__list .trace__link").first();
      await expect(firstListLink).toHaveAttribute("data-milestone", "2014");
      await expect(firstListLink).toContainText("Politecnico di Milano");
   });
});

test.describe("Local assets, internal links, and retired repository files", () => {
   test("loads all referenced local assets and images cleanly with zero 404s or broken anchors", async ({
      page,
   }) => {
      const failedSameOrigin = [];
      const pageErrors = [];

      page.on("pageerror", (error) => {
         pageErrors.push(error.message);
      });

      page.on("response", (response) => {
         const url = new URL(response.url());
         if (url.origin === new URL(page.url() || "http://127.0.0.1").origin && response.status() >= 400) {
            failedSameOrigin.push(`${response.status()} ${url.pathname}`);
         }
      });

      await page.goto("/");

      // Trigger any lazy-loaded images so they load and decode
      const images = page.locator("img");
      const imageCount = await images.count();
      expect(imageCount).toBeGreaterThan(0);

      for (let i = 0; i < imageCount; i += 1) {
         const img = images.nth(i);
         await img.scrollIntoViewIfNeeded();
         await expect
            .poll(() =>
               img.evaluate((el) => ({
                  complete: el.complete,
                  naturalWidth: el.naturalWidth,
               }))
            )
            .toEqual(expect.objectContaining({ complete: true }));
         const naturalWidth = await img.evaluate((el) => el.naturalWidth);
         expect(naturalWidth, `image ${i} should decode with naturalWidth > 0`).toBeGreaterThan(0);
      }

      // Explicitly verify every local <link>, <script>, and <img> asset returns HTTP 200
      const localAssetUrls = await page.evaluate(() => {
         const origin = window.location.origin;
         const urls = new Set();

         document.querySelectorAll("link[href]").forEach((el) => {
            const raw = el.getAttribute("href");
            if (!raw || raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("//")) {
               return;
            }
            const resolved = new URL(raw, window.location.href);
            if (resolved.origin === origin) urls.add(resolved.pathname);
         });

         document.querySelectorAll("script[src], img[src]").forEach((el) => {
            const raw = el.getAttribute("src");
            if (!raw) return;
            const resolved = new URL(raw, window.location.href);
            if (resolved.origin === origin) urls.add(resolved.pathname);
         });

         return Array.from(urls);
      });

      expect(localAssetUrls).toEqual(
         expect.arrayContaining([
            "/styles.css",
            "/main.js",
            "/images/favicon.ico",
            "/images/hourAheadPred.PNG",
            "/images/tempVsAc.PNG",
         ])
      );

      for (const assetPath of localAssetUrls) {
         const response = await page.request.get(assetPath);
         expect(response.status(), `local asset ${assetPath} should return 200`).toBe(200);
      }

      // Every internal hash link points to an existing DOM ID
      const brokenAnchors = await page.evaluate(() => {
         const missing = [];
         document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
            const href = anchor.getAttribute("href");
            if (!href || href === "#") return;
            const id = href.slice(1);
            if (!document.getElementById(id)) {
               missing.push(href);
            }
         });
         return missing;
      });
      expect(brokenAnchors).toEqual([]);
      expect(failedSameOrigin).toEqual([]);
      expect(pageErrors).toEqual([]);
   });

   test("retires unused legacy scribbler template files and unreferenced images", async ({ page }) => {
      await page.goto("/");

      const retiredPaths = [
         "/doc.html",
         "/gallery.js",
         "/logo.svg",
         "/scribbler-doc.css",
         "/scribbler-global.css",
         "/scribbler-landing.css",
         "/scribbler.js",
         "/scroll.css",
         "/show-on-scroll.js",
         "/sketch/scribbler.sketch",
         "/images/agentGraphStudio.png",
         "/images/spearman.png",
         "/images/sklean_Linear_bike.png",
         "/images/tpot_Linear_bike.png",
      ];

      for (const retiredPath of retiredPaths) {
         const response = await page.request.get(retiredPath);
         expect(response.status(), `retired asset ${retiredPath} should be removed (404)`).toBe(404);
      }

      // Every file left in images/ must be referenced by the rendered page (img, link, or social meta)
      const referencedImages = await page.evaluate(() => {
         const found = new Set();
         const collect = (raw) => {
            if (!raw) return;
            const match = raw.match(/(?:^|\/)images\/([^?#"' )]+)/);
            if (match) found.add(match[1]);
         };

         document.querySelectorAll("img[src]").forEach((el) => collect(el.getAttribute("src")));
         document.querySelectorAll("link[href]").forEach((el) => collect(el.getAttribute("href")));
         document
            .querySelectorAll('meta[property="og:image"], meta[name="twitter:image"]')
            .forEach((el) => collect(el.getAttribute("content")));

         return Array.from(found);
      });

      const diskImages = fs
         .readdirSync(path.join(REPO_ROOT, "images"))
         .filter((name) => !name.startsWith("."));

      const unreferencedImages = diskImages.filter((name) => !referencedImages.includes(name));
      expect(unreferencedImages).toEqual([]);
   });
});
