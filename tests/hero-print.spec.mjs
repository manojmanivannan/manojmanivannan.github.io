import { expect, test } from "@playwright/test";

test.describe("Hero proof ledger", () => {
   test("surfaces 4 quantified career anchors near the fold while preserving asymmetric hero balance", async ({
      page,
   }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto("/");

      const hero = page.locator("section.hero");
      const heroText = hero.locator(".hero__text");
      const docmeta = hero.locator(".docmeta");
      const proof = hero.locator("[data-proof-ledger]");
      const items = proof.locator("dt");

      await expect(proof).toBeVisible();
      await expect(items).toHaveCount(4);

      const proofText = (await proof.textContent())?.replace(/\s+/g, " ").trim() || "";
      expect(proofText).toMatch(/\b(8\+|10)\s*yrs?\b/i);
      expect(proofText).toMatch(/\$2M/i);
      expect(proofText).toMatch(/STIR\/SHAKEN/i);
      expect(proofText).toMatch(/20[–-]30%/);
      expect(proofText).toMatch(/triage|call-failure/i);
      expect(proofText).toMatch(/MDPI/i);

      // Asymmetric two-column hero balance preserved on desktop: text on the left, docmeta on the right
      const [textBox, metaBox, proofBox, traceBox] = await Promise.all([
         heroText.boundingBox(),
         docmeta.boundingBox(),
         proof.boundingBox(),
         page.locator("#trace").boundingBox(),
      ]);

      expect(textBox).not.toBeNull();
      expect(metaBox).not.toBeNull();
      expect(proofBox).not.toBeNull();
      expect(traceBox).not.toBeNull();

      expect(metaBox.x).toBeGreaterThan(textBox.x + textBox.width * 0.5);
      // Proof ledger sits cleanly near the fold (inside initial 720px viewport) and above the career trace
      expect(proofBox.y + proofBox.height).toBeLessThanOrEqual(720);
      expect(proofBox.y + proofBox.height).toBeLessThanOrEqual(traceBox.y + 1);

      // No horizontal overflow across desktop, tablet, and mobile viewports
      for (const viewport of [
         { width: 1280, height: 720 },
         { width: 768, height: 900 },
         { width: 375, height: 812 },
      ]) {
         await page.setViewportSize(viewport);
         const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth
         );
         expect(overflow, `no horizontal overflow at ${viewport.width}px`).toBeLessThanOrEqual(1);
      }
   });
});

test.describe("Hero proof ledger without JavaScript", () => {
   test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 720 } });

   test("remains visible and readable with JavaScript disabled", async ({ page }) => {
      await page.goto("/");

      const proof = page.locator("section.hero [data-proof-ledger]");
      await expect(proof).toBeVisible();
      await expect(proof.locator("dt")).toHaveCount(4);
   });
});

test.describe("Print / Save CV trigger", () => {
   test("invokes browser printing when activated by pointer or keyboard", async ({ page }) => {
      await page.addInitScript(() => {
         window.__printCalls = 0;
         window.print = () => {
            window.__printCalls += 1;
         };
      });

      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto("/");

      const hero = page.locator("section.hero");
      const printButton = hero.getByRole("button", { name: /print\s*\/\s*save cv/i });

      await expect(printButton).toBeVisible();

      // Target size meets WCAG 2.5.8 minimum 24px block height
      const box = await printButton.boundingBox();
      expect(box).not.toBeNull();
      expect(box.height).toBeGreaterThanOrEqual(24);
      expect(box.width).toBeGreaterThanOrEqual(24);

      // Positioned in the hero metadata area (aligned with docmeta on desktop)
      const metaBox = await hero.locator(".docmeta").boundingBox();
      expect(metaBox).not.toBeNull();
      expect(box.x).toBeGreaterThanOrEqual(metaBox.x - 2);
      expect(box.x + box.width).toBeLessThanOrEqual(metaBox.x + metaBox.width + 2);

      // Pointer click
      await printButton.click();
      expect(await page.evaluate(() => window.__printCalls)).toBe(1);

      // Keyboard Enter
      await printButton.focus();
      await expect(printButton).toBeFocused();
      await page.keyboard.press("Enter");
      expect(await page.evaluate(() => window.__printCalls)).toBe(2);

      // Keyboard Space
      await page.keyboard.press("Space");
      expect(await page.evaluate(() => window.__printCalls)).toBe(3);
   });
});

function parseRgb(rgbString) {
   const match = rgbString.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/);
   if (!match) {
      throw new Error(`Unable to parse RGB color: ${rgbString}`);
   }
   return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function relativeLuminance([r, g, b]) {
   const linear = [r, g, b].map((channel) => {
      const s = channel / 255;
      return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
   });
   return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(fgRgb, bgRgb) {
   const l1 = relativeLuminance(parseRgb(fgRgb));
   const l2 = relativeLuminance(parseRgb(bgRgb));
   const lighter = Math.max(l1, l2);
   const darker = Math.min(l1, l2);
   return (lighter + 0.05) / (darker + 0.05);
}

test.describe("Hero theme adaptation & WCAG AA contrast", () => {
   test("proof ledger and Print / Save CV adapt across Auto, Light, and Dark with WCAG AA contrast", async ({
      page,
   }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto("/");

      const toggle = page.locator("[data-theme-toggle]");
      const proof = page.locator("[data-proof-ledger]");
      const firstValue = proof.locator("dt").first();
      const firstLabel = proof.locator("dd").first();
      const printButton = page.locator("section.hero").getByRole("button", { name: /print\s*\/\s*save cv/i });

      async function readPalette() {
         return {
            bg: await page.locator("body").evaluate((el) => getComputedStyle(el).backgroundColor),
            valueColor: await firstValue.evaluate((el) => getComputedStyle(el).color),
            labelColor: await firstLabel.evaluate((el) => getComputedStyle(el).color),
            borderColor: await proof.evaluate((el) => getComputedStyle(el).borderTopColor),
            printColor: await printButton.evaluate((el) => getComputedStyle(el).color),
         };
      }

      // 1. Auto (system light)
      const autoLight = await readPalette();
      expect(autoLight.bg).toBe("rgb(236, 238, 235)");
      expect(contrastRatio(autoLight.valueColor, autoLight.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(autoLight.labelColor, autoLight.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(autoLight.printColor, autoLight.bg)).toBeGreaterThanOrEqual(4.5);

      // 2. Auto (system dark)
      await page.emulateMedia({ colorScheme: "dark" });
      await expect(printButton).toHaveCSS("color", "rgb(173, 181, 176)");
      const autoDark = await readPalette();
      expect(autoDark.bg).toBe("rgb(20, 25, 23)");
      expect(autoDark.valueColor).not.toBe(autoLight.valueColor);
      expect(autoDark.labelColor).not.toBe(autoLight.labelColor);
      expect(autoDark.borderColor).not.toBe(autoLight.borderColor);
      expect(autoDark.printColor).not.toBe(autoLight.printColor);
      expect(contrastRatio(autoDark.valueColor, autoDark.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(autoDark.labelColor, autoDark.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(autoDark.printColor, autoDark.bg)).toBeGreaterThanOrEqual(4.5);

      // 3. Explicit Light (while system prefers dark)
      await toggle.click();
      await expect(page.locator("[data-theme-label]")).toHaveText("Light");
      await expect(printButton).toHaveCSS("color", autoLight.printColor);
      const explicitLight = await readPalette();
      expect(explicitLight).toEqual(autoLight);

      // 4. Explicit Dark (while system prefers light)
      await page.emulateMedia({ colorScheme: "light" });
      await toggle.click();
      await expect(page.locator("[data-theme-label]")).toHaveText("Dark");
      await expect(printButton).toHaveCSS("color", autoDark.printColor);
      const explicitDark = await readPalette();
      expect(explicitDark).toEqual(autoDark);
   });
});

test.describe("Print-media emulation", () => {
   test("forces light ink-on-paper even in Dark theme, hides interactive chrome, renders completed Career Trace, and avoids awkward page breaks", async ({
      page,
   }) => {
      // Typical printable page width (~8in / 768px) where screen responsive rules would otherwise hide .trace__svg
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.emulateMedia({ colorScheme: "dark" });
      await page.goto("/");

      // Explicitly activate Dark theme (Auto -> Light -> Dark) so :root[data-theme="dark"] is set
      const toggle = page.locator("[data-theme-toggle]");
      await toggle.click();
      await toggle.click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      await expect(page.locator("body")).toHaveCSS("background-color", "rgb(20, 25, 23)");

      // Open lightbox before printing to confirm even an open dialog is hidden in print
      await page.locator(".plate__button").first().click();
      await expect(page.locator("#lightbox")).toBeVisible();

      // Switch to print media while keeping dark system colorScheme + data-theme="dark"
      await page.emulateMedia({ media: "print", colorScheme: "dark" });

      // 1. Light ink-on-paper overrides :root[data-theme="dark"] specificity
      const printScheme = await page.locator("html").evaluate((el) => getComputedStyle(el).colorScheme);
      expect(printScheme).toBe("light");

      await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
      await expect(page.locator("body")).toHaveCSS("color", "rgb(0, 0, 0)");
      await expect(page.locator(".plate").first()).toHaveCSS("background-color", "rgb(255, 255, 255)");
      await expect(page.locator(".plate__button img").first()).toHaveCSS("filter", "none");

      const proof = page.locator("[data-proof-ledger]");
      await expect(proof).toBeVisible();
      const proofValueColor = await proof.locator("dt").first().evaluate((el) => getComputedStyle(el).color);
      const proofLabelColor = await proof.locator("dd").first().evaluate((el) => getComputedStyle(el).color);
      expect(contrastRatio(proofValueColor, "rgb(255, 255, 255)")).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(proofLabelColor, "rgb(255, 255, 255)")).toBeGreaterThanOrEqual(4.5);

      // 2. Interactive chrome is hidden
      await expect(page.locator(".masthead")).toBeHidden();
      await expect(page.locator(".skip")).toBeHidden();
      await expect(page.locator("[data-print-trigger]")).toBeHidden();
      await expect(page.locator("#contact form.form")).toBeHidden();
      await expect(page.locator("#lightbox")).toBeHidden();

      // 3. Completed Career Trace renders cleanly (even at 768px print width and even if armed-but-undrawn)
      await page.locator("#trace").evaluate((el) => {
         el.classList.add("trace--armed");
         el.classList.remove("is-drawn");
      });

      const traceSvg = page.locator("#trace .trace__svg");
      const traceList = page.locator("#trace .trace__list");
      await expect(traceSvg).toBeVisible();
      await expect(traceList).toBeHidden();
      await expect(traceSvg.locator(".trace__line").first()).toHaveCSS("stroke-dashoffset", "0px");
      await expect(traceSvg.locator(".trace__label").first()).toHaveCSS("opacity", "1");
      await expect(traceSvg.locator(".trace__present")).toHaveCSS("opacity", "1");

      // 4. Page-break protection on roles, figures, proof ledger, trace, and headings
      for (const selector of [".role", ".figure", "[data-proof-ledger]", "#trace"]) {
         const breakInside = await page
            .locator(selector)
            .first()
            .evaluate((el) => getComputedStyle(el).breakInside);
         expect(breakInside, `${selector} should avoid mid-block page breaks`).toBe("avoid");
      }

      for (const selector of [".section h2", ".role h3"]) {
         const breakAfter = await page
            .locator(selector)
            .first()
            .evaluate((el) => getComputedStyle(el).breakAfter);
         expect(breakAfter, `${selector} should avoid orphaned headings`).toBe("avoid");
      }
   });
});



