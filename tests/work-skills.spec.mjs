import { expect, test } from "@playwright/test";

function parseRgb(rgbString) {
   const match = rgbString.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
   if (!match) {
      throw new Error(`Unable to parse RGB color: ${rgbString}`);
   }
   return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function relativeLuminance([r, g, b]) {
   const channel = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
   };
   return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(fgRgb, bgRgb) {
   const l1 = relativeLuminance(parseRgb(fgRgb));
   const l2 = relativeLuminance(parseRgb(bgRgb));
   const lighter = Math.max(l1, l2);
   const darker = Math.min(l1, l2);
   return (lighter + 0.05) / (darker + 0.05);
}

test.describe("Work metadata strips & quantitative anchors", () => {
   test("every Work entry displays a compact monospace stack and outcome metadata strip", async ({
      page,
   }) => {
      await page.goto("/");

      const roles = page.locator("#work article");
      const roleCount = await roles.count();
      expect(roleCount).toBe(4);

      const expectedRoleIds = [
         "work-infovista-lead",
         "work-infovista-aiml",
         "work-empirix-infovista",
         "work-data-optima-lab",
      ];

      for (const roleId of expectedRoleIds) {
         const role = page.locator(`#${roleId}`);
         const strip = role.locator("dl");
         await expect(strip, `${roleId} should have a semantic metadata <dl>`).toHaveCount(1);
         await expect(strip).toBeVisible();

         const terms = await strip.locator("dt").allTextContents();
         expect(
            terms.map((t) => t.trim()),
            `${roleId} metadata strip should label Stack and Outcome`
         ).toEqual(["Stack", "Outcome"]);

         const descriptions = await strip.locator("dd").allTextContents();
         expect(descriptions).toHaveLength(2);
         for (const text of descriptions) {
            expect(text.trim().length, `${roleId} strip values must be non-empty`).toBeGreaterThan(8);
         }

         const fontFamily = await strip.evaluate((el) => getComputedStyle(el).fontFamily);
         expect(fontFamily.toLowerCase(), `${roleId} strip should use monospace typography`).toMatch(
            /mono/
         );
      }
   });

   test("key quantitative anchors inside Work bullets carry restrained typographic emphasis", async ({
      page,
   }) => {
      await page.goto("/");

      const expectedAnchors = [
         { roleId: "work-infovista-lead", pattern: /Virgin Media O2/i },
         { roleId: "work-infovista-aiml", pattern: /20[–-]30%/ },
         { roleId: "work-empirix-infovista", pattern: /\$2M in sales over 18 months/ },
         { roleId: "work-data-optima-lab", pattern: /85% accuracy/ },
      ];

      for (const { roleId, pattern } of expectedAnchors) {
         const anchors = page.locator(`#${roleId} ul li strong`);
         const texts = (await anchors.allTextContents()).map((t) => t.replace(/\s+/g, " ").trim());
         const matchIndex = texts.findIndex((text) => pattern.test(text));

         expect(
            matchIndex,
            `${roleId} should semantically emphasize anchor matching ${pattern}`
         ).toBeGreaterThanOrEqual(0);

         const anchor = anchors.nth(matchIndex);
         const styles = await anchor.evaluate((el) => {
            const strongStyle = getComputedStyle(el);
            const liStyle = getComputedStyle(el.closest("li"));
            return {
               strongWeight: Number(strongStyle.fontWeight),
               liWeight: Number(liStyle.fontWeight),
               textDecorationLine: strongStyle.textDecorationLine,
               color: strongStyle.color,
            };
         });

         expect(
            styles.strongWeight,
            `${roleId} emphasized anchor should have stronger weight than body prose`
         ).toBeGreaterThan(styles.liWeight);
         expect(styles.strongWeight).toBeLessThanOrEqual(600);
         expect(styles.textDecorationLine).toBe("none");
         expect(styles.color).not.toBe("rgb(176, 49, 27)");
         expect(styles.color).not.toBe("rgb(223, 95, 60)");
      }
   });
});

test.describe("Capability-domain Skills map", () => {
   test("organizes Skills into four senior capability domains and omits generic OS entries", async ({
      page,
   }) => {
      await page.goto("/");

      const skillsDl = page.locator("#skills dl");
      await expect(skillsDl).toHaveCount(1);
      await expect(skillsDl).toBeVisible();

      const terms = (await skillsDl.locator("dt").allTextContents()).map((t) =>
         t.replace(/\s+/g, " ").trim()
      );
      expect(terms).toEqual([
         "Agentic AI & Orchestration",
         "ML & Telecom Analytics",
         "Data & Platform Engineering",
         "Architecture & Delivery",
      ]);

      const descriptions = (await skillsDl.locator("dd").allTextContents()).map((t) =>
         t.replace(/\s+/g, " ").trim()
      );
      expect(descriptions).toHaveLength(4);
      for (const desc of descriptions) {
         expect(desc.length, "each capability domain should list substantive skills").toBeGreaterThan(
            20
         );
      }

      const fullSkillsText = ((await page.locator("#skills").textContent()) || "").replace(
         /\s+/g,
         " "
      );
      expect(fullSkillsText).not.toMatch(/\bSystems\b/i);
      expect(fullSkillsText).not.toMatch(/\bLinux\b/i);
      expect(fullSkillsText).not.toMatch(/\bWindows\b/i);
      expect(fullSkillsText).not.toMatch(/\bmacOS\b/i);
   });
});

test.describe("Work & Skills theme, contrast, and responsive rendering", () => {
   test("adapts across Auto, Light, and Dark schemes with WCAG AA contrast", async ({ page }) => {
      const verifyReadableContrast = async (schemeLabel, expectedSurfaceRgb) => {
         const samples = await page.evaluate(() => {
            const bodyBg = getComputedStyle(document.body).backgroundColor;
            const strip = document.querySelector("#work article dl");
            const stripBg = getComputedStyle(strip).backgroundColor;
            const stripDtColor = getComputedStyle(strip.querySelector("dt")).color;
            const stripDdColors = Array.from(strip.querySelectorAll("dd")).map(
               (el) => getComputedStyle(el).color
            );
            const metricColor = getComputedStyle(
               document.querySelector("#work article ul li strong")
            ).color;
            const skillDtColor = getComputedStyle(document.querySelector("#skills dl dt")).color;
            const skillDdColor = getComputedStyle(document.querySelector("#skills dl dd")).color;

            return {
               bodyBg,
               stripBg,
               stripDtColor,
               stripDdColors,
               metricColor,
               skillDtColor,
               skillDdColor,
            };
         });

         expect(samples.stripBg, `${schemeLabel}: metadata strip surface`).toBe(expectedSurfaceRgb);
         expect(
            contrastRatio(samples.stripDtColor, samples.stripBg),
            `${schemeLabel}: Work strip dt contrast >= 4.5`
         ).toBeGreaterThanOrEqual(4.5);
         for (const ddColor of samples.stripDdColors) {
            expect(
               contrastRatio(ddColor, samples.stripBg),
               `${schemeLabel}: Work strip dd contrast >= 4.5`
            ).toBeGreaterThanOrEqual(4.5);
         }
         expect(
            contrastRatio(samples.metricColor, samples.bodyBg),
            `${schemeLabel}: Work metric anchor contrast >= 4.5`
         ).toBeGreaterThanOrEqual(4.5);
         expect(
            contrastRatio(samples.skillDtColor, samples.bodyBg),
            `${schemeLabel}: Skills domain dt contrast >= 4.5`
         ).toBeGreaterThanOrEqual(4.5);
         expect(
            contrastRatio(samples.skillDdColor, samples.bodyBg),
            `${schemeLabel}: Skills domain dd contrast >= 4.5`
         ).toBeGreaterThanOrEqual(4.5);
      };

      const LIGHT_LIFT = "rgb(244, 245, 242)";
      const DARK_LIFT = "rgb(28, 33, 30)";

      // Auto following light system preference
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto("/");
      await verifyReadableContrast("Auto (light)", LIGHT_LIFT);

      // Auto following dark system preference
      await page.emulateMedia({ colorScheme: "dark" });
      await verifyReadableContrast("Auto (dark)", DARK_LIFT);

      // Explicit Light toggle (overrides dark system preference)
      const toggle = page.locator("[data-theme-toggle]");
      await toggle.click();
      await expect(page.locator("[data-theme-label]")).toHaveText("Light");
      await verifyReadableContrast("Explicit Light", LIGHT_LIFT);

      // Explicit Dark toggle (overrides light system preference)
      await page.emulateMedia({ colorScheme: "light" });
      await toggle.click();
      await expect(page.locator("[data-theme-label]")).toHaveText("Dark");
      await verifyReadableContrast("Explicit Dark", DARK_LIFT);
   });

   test("renders cleanly without horizontal overflow on desktop and mobile viewports", async ({
      page,
   }) => {
      // Desktop layout
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto("/");

      const desktopOverflow = await page.evaluate(
         () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(desktopOverflow, "desktop viewport should not overflow horizontally").toBe(false);

      const desktopSkillLayout = await page.evaluate(() => {
         const row = document.querySelector("#skills dl > div");
         const dt = row.querySelector("dt").getBoundingClientRect();
         const dd = row.querySelector("dd").getBoundingClientRect();
         return { dt, dd };
      });
      expect(
         desktopSkillLayout.dd.x,
         "desktop Skills descriptions should sit beside domain labels"
      ).toBeGreaterThan(desktopSkillLayout.dt.x + desktopSkillLayout.dt.width - 1);

      // Mobile layout
      await page.setViewportSize({ width: 375, height: 812 });

      const mobileOverflow = await page.evaluate(
         () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(mobileOverflow, "mobile viewport should not overflow horizontally").toBe(false);

      const mobileGeometry = await page.evaluate(() => {
         const vw = window.innerWidth;
         const strips = Array.from(document.querySelectorAll("#work article dl")).map((el) => {
            const rect = el.getBoundingClientRect();
            const firstRow = el.querySelector("div");
            const dt = firstRow.querySelector("dt").getBoundingClientRect();
            const dd = firstRow.querySelector("dd").getBoundingClientRect();
            return { width: rect.width, height: rect.height, right: rect.right, dt, dd };
         });
         const firstSkillRow = document.querySelector("#skills dl > div");
         const dt = firstSkillRow.querySelector("dt").getBoundingClientRect();
         const dd = firstSkillRow.querySelector("dd").getBoundingClientRect();
         return { vw, strips, dt, dd };
      });

      expect(mobileGeometry.strips).toHaveLength(4);
      for (const strip of mobileGeometry.strips) {
         expect(strip.height).toBeGreaterThan(0);
         expect(strip.right).toBeLessThanOrEqual(mobileGeometry.vw + 1);
         expect(
            strip.dd.y,
            "mobile Work strip values should stack cleanly below labels"
         ).toBeGreaterThanOrEqual(strip.dt.y + strip.dt.height - 1);
      }
      expect(
         mobileGeometry.dd.y,
         "mobile Skills descriptions should stack cleanly below domain labels"
      ).toBeGreaterThanOrEqual(mobileGeometry.dt.y + mobileGeometry.dt.height - 1);
   });
});

test.describe("Work & Skills without JavaScript", () => {
   test.use({ javaScriptEnabled: false });

   test("Work metadata strips, quantitative anchors, and capability Skills render without JS", async ({
      page,
   }) => {
      await page.goto("/");

      await expect(page.locator("#work article dl")).toHaveCount(4);
      await expect(page.locator("#work article ul li strong")).toHaveCount(4);
      await expect(page.locator("#skills dl dt")).toHaveCount(4);
      await expect(page.locator("#work article dl").first()).toBeVisible();
      await expect(page.locator("#skills dl")).toBeVisible();
   });
});
