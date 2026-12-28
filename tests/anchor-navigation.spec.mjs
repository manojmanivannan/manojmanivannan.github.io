import { expect, test } from "@playwright/test";
import { expectAnchorClearsMasthead } from "./helpers.mjs";

test.describe("Sticky-masthead anchor navigation & scroll offsets", () => {
   test.use({ viewport: { width: 1280, height: 720 } });

   test("clicking every sticky masthead section link lands below the masthead with breathing room", async ({
      page,
   }) => {
      await page.goto("/");

      const sectionLinks = [
         { label: "Work", href: "#work" },
         { label: "Figures", href: "#figures" },
         { label: "Skills", href: "#skills" },
         { label: "Contact", href: "#contact" },
      ];

      for (const { label, href } of sectionLinks) {
         await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
         await page.locator(`.masthead__nav a[href="${href}"]`, { hasText: label }).click();
         await expectAnchorClearsMasthead(page, href, "h2");
      }
   });

   test("every Work, Education, and Service entry has a unique anchor ID that lands below the masthead", async ({
      page,
   }) => {
      await page.goto("/");

      const entries = await page.evaluate(() => {
         const sections = ["work", "education", "service"];
         return sections.flatMap((sectionId) =>
            Array.from(document.querySelectorAll(`#${sectionId} article.role`)).map((article, index) => ({
               sectionId,
               index,
               id: article.getAttribute("id") || "",
               title: article.querySelector("h3")?.textContent?.trim() || "",
            }))
         );
      });

      expect(entries.filter((entry) => entry.sectionId === "work").length).toBeGreaterThan(0);
      expect(entries.filter((entry) => entry.sectionId === "education").length).toBeGreaterThan(0);
      expect(entries.filter((entry) => entry.sectionId === "service").length).toBeGreaterThan(0);

      for (const entry of entries) {
         expect(entry.id, `entry "${entry.title}" in #${entry.sectionId} must have an id`).not.toBe("");
      }

      const uniqueIds = new Set(entries.map((entry) => entry.id));
      expect(uniqueIds.size, "entry anchor IDs must be unique").toBe(entries.length);

      for (const entry of entries) {
         await page.goto(`/#${entry.id}`);
         await expectAnchorClearsMasthead(page, `#${entry.id}`, "h3");
      }
   });

   test("enables smooth scrolling only when prefers-reduced-motion is not reduce", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto("/");

      const defaultBehavior = await page.evaluate(
         () => window.getComputedStyle(document.documentElement).scrollBehavior
      );
      expect(defaultBehavior).toBe("smooth");

      await page.emulateMedia({ reducedMotion: "reduce" });
      const reducedBehavior = await page.evaluate(
         () => window.getComputedStyle(document.documentElement).scrollBehavior
      );
      expect(reducedBehavior).toBe("auto");

      await page.locator('.masthead__nav a[href="#skills"]').click();
      // Under reduced motion, the jump completes immediately without waiting for smooth-scroll frames.
      await expectAnchorClearsMasthead(page, "#skills", "h2", { settle: false });
   });
});

test.describe("Mobile sticky-masthead clearance", () => {
   test.use({ viewport: { width: 375, height: 812 } });

   test("anchor jumps clear the compact mobile masthead with breathing room", async ({ page }) => {
      await page.goto("/");

      await page.locator('.masthead__nav a[href="#work"]').click();
      await expectAnchorClearsMasthead(page, "#work", "h2");

      await page.goto("/#work-infovista-lead");
      await expectAnchorClearsMasthead(page, "#work-infovista-lead", "h3");
   });
});
