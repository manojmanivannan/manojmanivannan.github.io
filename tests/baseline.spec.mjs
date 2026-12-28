import { expect, test } from "@playwright/test";
import { expectAnchorClearsMasthead } from "./helpers.mjs";

const LIGHT_PAPER_RGB = "rgb(236, 238, 235)";
const DARK_PAPER_RGB = "rgb(20, 25, 23)";

async function expectThemeState(page, { label, dataTheme, background }) {
   await expect(page.locator("[data-theme-label]")).toHaveText(label);
   if (dataTheme === null) {
      await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.+/);
   } else {
      await expect(page.locator("html")).toHaveAttribute("data-theme", dataTheme);
   }
   await expect(page.locator("body")).toHaveCSS("background-color", background);
}

test.describe("Baseline portfolio contracts", () => {
   test("Auto / Light / Dark theme cycles and persists across reloads", async ({ page }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto("/");

      const toggle = page.locator("[data-theme-toggle]");

      // Default: Auto following light system scheme
      await expectThemeState(page, { label: "Auto", dataTheme: null, background: LIGHT_PAPER_RGB });

      // Auto -> Light, persists across reload even when system prefers dark
      await toggle.click();
      await expectThemeState(page, { label: "Light", dataTheme: "light", background: LIGHT_PAPER_RGB });

      await page.emulateMedia({ colorScheme: "dark" });
      await page.reload();
      await expectThemeState(page, { label: "Light", dataTheme: "light", background: LIGHT_PAPER_RGB });

      // Light -> Dark, persists across reload even when system prefers light
      await toggle.click();
      await expectThemeState(page, { label: "Dark", dataTheme: "dark", background: DARK_PAPER_RGB });

      await page.emulateMedia({ colorScheme: "light" });
      await page.reload();
      await expectThemeState(page, { label: "Dark", dataTheme: "dark", background: DARK_PAPER_RGB });

      // Dark -> Auto, persists across reload and follows system preference again
      await toggle.click();
      await expectThemeState(page, { label: "Auto", dataTheme: null, background: LIGHT_PAPER_RGB });

      await page.emulateMedia({ colorScheme: "dark" });
      await page.reload();
      await expectThemeState(page, { label: "Auto", dataTheme: null, background: DARK_PAPER_RGB });
   });

   test("maintains a valid semantic heading hierarchy", async ({ page }) => {
      await page.goto("/");

      const headings = await page.evaluate(() =>
         Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6")).map((el) => ({
            level: Number(el.tagName.slice(1)),
            text: el.textContent?.replace(/\s+/g, " ").trim() || "",
         }))
      );

      expect(headings.length).toBeGreaterThan(0);

      const h1s = headings.filter((h) => h.level === 1);
      expect(h1s).toHaveLength(1);
      expect(headings[0].level).toBe(1);
      expect(headings[0].text).toContain("Manoj Manivannan");

      for (let i = 0; i < headings.length; i += 1) {
         expect(headings[i].text, `heading at index ${i} must have visible text`).not.toBe("");
         if (i > 0) {
            expect(
               headings[i].level,
               `heading "${headings[i].text}" (h${headings[i].level}) should not skip levels after h${headings[i - 1].level}`
            ).toBeLessThanOrEqual(headings[i - 1].level + 1);
         }
      }

      const h2Texts = headings.filter((h) => h.level === 2).map((h) => h.text);
      expect(h2Texts).toEqual(["Work", "Figures", "Skills", "Education", "Service", "Contact"]);
   });
});

test.describe("Zero-JS readability", () => {
   test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 720 } });

   test("page content, career trace, sections, and contact form remain fully readable without JavaScript", async ({
      page,
   }) => {
      await page.goto("/");

      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator(".hero__role")).toBeVisible();
      await expect(page.locator(".hero__lede")).toBeVisible();

      // Career trace must remain fully visible (never stuck hidden behind JS-armed classes)
      const trace = page.locator("#trace");
      await expect(trace).not.toHaveClass(/trace--armed/);
      await expect(page.locator(".trace__svg")).toBeVisible();
      await expect(page.locator(".trace__svg .trace__label").first()).toHaveCSS("opacity", "1");

      // All sections and entry headings remain visible
      for (const sectionId of ["work", "figures", "skills", "education", "service", "contact"]) {
         await expect(page.locator(`#${sectionId} h2`)).toBeVisible();
      }
      await expect(page.locator("#work article.role h3").first()).toBeVisible();
      await expect(page.locator("#education article.role h3").first()).toBeVisible();
      await expect(page.locator("#service article.role h3").first()).toBeVisible();

      // Contact form retains standard HTML submission attributes
      const form = page.locator("#contact form.form");
      await expect(form).toBeVisible();
      await expect(form).toHaveAttribute("method", /post/i);
      await expect(form).toHaveAttribute("action", /^https?:\/\//);

      // Anchor navigation still lands in view and clears the sticky masthead without JS
      await page.goto("/#work-infovista-lead");
      await expectAnchorClearsMasthead(page, "#work-infovista-lead", "h3");
   });
});
