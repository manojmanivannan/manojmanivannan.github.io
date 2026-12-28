import { expect, test } from "@playwright/test";

test.describe("Architecture Field Notes — Zero-JS native disclosure", () => {
   test.use({ javaScriptEnabled: false });

   test("replaces the legacy NDA footnote with 2–3 native HTML disclosures that toggle without JavaScript", async ({
      page,
   }) => {
      await page.goto("/");

      const workSection = page.locator("#work");
      await expect(workSection.locator("p.note")).toHaveCount(0);

      const details = workSection.locator("details");
      const count = await details.count();
      expect(count).toBeGreaterThanOrEqual(2);
      expect(count).toBeLessThanOrEqual(3);

      // Verify the three required architectural trade-off topics are represented
      const summariesText = (await workSection.locator("details > summary").allTextContents())
         .join(" ")
         .toLowerCase();
      expect(summariesText).toMatch(/lease|durable/);
      expect(summariesText).toMatch(/sandbox/);
      expect(summariesText).toMatch(/rfc|deterministic/);

      // All notes start collapsed; clicking expands and collapses natively without JS
      for (let i = 0; i < count; i += 1) {
         const item = details.nth(i);
         const summary = item.locator(":scope > summary");
         const body = item.locator(":scope > summary + *");

         await expect(item).not.toHaveAttribute("open", "");
         await expect(summary).toBeVisible();
         await expect(body).not.toBeVisible();

         await summary.click();
         await expect(item).toHaveAttribute("open", "");
         await expect(body).toBeVisible();
         expect((await body.textContent())?.trim().length ?? 0).toBeGreaterThan(80);
      }

      // Multiple notes can remain open simultaneously (non-exclusive)
      for (let i = 0; i < count; i += 1) {
         await expect(details.nth(i)).toHaveAttribute("open", "");
      }

      // Clicking an open summary collapses it again
      const firstItem = details.first();
      await firstItem.locator(":scope > summary").click();
      await expect(firstItem).not.toHaveAttribute("open", "");
      await expect(firstItem.locator(":scope > summary + *")).not.toBeVisible();
   });
});

test.describe("Architecture Field Notes — Keyboard, semantics & editorial styling", () => {
   test("supports Enter and Space toggling with visible signal focus ring and clean ARIA semantics", async ({
      page,
   }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto("/");

      const workSection = page.locator("#work");
      const details = workSection.locator("details");
      const summaries = workSection.locator("details > summary");
      const count = await details.count();
      expect(count).toBe(3);

      // No headings nested inside <summary> (preserves screen-reader button semantics)
      await expect(summaries.locator("h1, h2, h3, h4, h5, h6")).toHaveCount(0);

      // First summary is reachable via keyboard focus, exposes clean accessible name, and shows signal outline
      const firstDetails = details.first();
      const firstSummary = summaries.first();

      // Move focus via Tab from preceding link or direct keyboard navigation onto first summary
      await firstSummary.focus();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Shift+Tab");
      await expect(firstSummary).toBeFocused();

      const focusStyles = await firstSummary.evaluate((el) => {
         const cs = getComputedStyle(el);
         return {
            outlineStyle: cs.outlineStyle,
            outlineWidth: parseFloat(cs.outlineWidth),
            outlineColor: cs.outlineColor,
            cursor: cs.cursor,
            listStyleType: cs.listStyleType,
         };
      });
      expect(focusStyles.outlineStyle).toBe("solid");
      expect(focusStyles.outlineWidth).toBeGreaterThanOrEqual(2);
      expect(focusStyles.outlineColor).toBe("rgb(176, 49, 27)");
      expect(focusStyles.cursor).toBe("pointer");
      expect(focusStyles.listStyleType).toBe("none");

      // Enter expands, Space collapses
      await page.keyboard.press("Enter");
      await expect(firstDetails).toHaveAttribute("open", "");
      await expect(firstDetails.locator(":scope > summary + *")).toBeVisible();

      await page.keyboard.press("Space");
      await expect(firstDetails).not.toHaveAttribute("open", "");
      await expect(firstDetails.locator(":scope > summary + *")).not.toBeVisible();

      // Accessible snapshot exposes disclosure summaries with clean titles (no "01" index noise)
      const secondSummary = workSection.getByRole("group").nth(1).locator(":scope > summary");
      await expect(secondSummary).toBeVisible();
      const secondDetails = details.nth(1);
      await secondSummary.focus();
      await page.keyboard.press("Space");
      await expect(secondDetails).toHaveAttribute("open", "");

      // Editorial hairline rules and typography tokens are applied
      const layoutMetrics = await secondDetails.evaluate((el) => {
         const detailsStyle = getComputedStyle(el);
         const indexEl = el.querySelector("summary > span:first-child");
         const indicatorEl = el.querySelector("summary > span:last-child");
         const bodyEl = el.querySelector("summary + *");
         return {
            borderBottomWidth: parseFloat(detailsStyle.borderBottomWidth),
            borderBottomStyle: detailsStyle.borderBottomStyle,
            indexFont: indexEl ? getComputedStyle(indexEl).fontFamily : "",
            bodyFont: bodyEl ? getComputedStyle(bodyEl).fontFamily : "",
            indicatorBox: indicatorEl ? indicatorEl.getBoundingClientRect() : null,
         };
      });
      expect(layoutMetrics.borderBottomStyle).toBe("solid");
      expect(layoutMetrics.borderBottomWidth).toBe(1);
      expect(layoutMetrics.indexFont).toMatch(/IBM Plex Mono|monospace/i);
      expect(layoutMetrics.bodyFont).toMatch(/Newsreader|Georgia|serif/i);
      expect(layoutMetrics.indicatorBox).not.toBeNull();
      expect(layoutMetrics.indicatorBox.width).toBeGreaterThanOrEqual(10);
      expect(layoutMetrics.indicatorBox.height).toBeGreaterThanOrEqual(10);
   });
});

function parseRgb(rgbString) {
   const match = rgbString.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
   if (!match) {
      throw new Error(`Unexpected RGB color: ${rgbString}`);
   }
   return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function relativeLuminance([r, g, b]) {
   const linear = [r, g, b].map((channel) => {
      const s = channel / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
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

test.describe("Architecture Field Notes — Light & Dark themes and WCAG AA contrast", () => {
   for (const theme of [
      {
         scheme: "light",
         expectedBg: "rgb(236, 238, 235)",
         expectedSignal: "rgb(176, 49, 27)",
         expectedRule: "rgb(201, 206, 200)",
      },
      {
         scheme: "dark",
         expectedBg: "rgb(20, 25, 23)",
         expectedSignal: "rgb(223, 95, 60)",
         expectedRule: "rgb(51, 58, 55)",
      },
   ]) {
      test(`adapts design tokens and maintains WCAG AA contrast in ${theme.scheme} scheme`, async ({
         page,
      }) => {
         await page.emulateMedia({ colorScheme: theme.scheme });
         await page.goto("/");

         const firstNote = page.locator("#work details").first();
         const firstSummary = firstNote.locator(":scope > summary");
         await firstSummary.click();
         await expect(firstNote).toHaveAttribute("open", "");
         await expect(firstSummary.locator(":scope > span:first-child")).toHaveCSS(
            "color",
            theme.expectedSignal
         );

         // Trigger keyboard focus-visible state on the second note summary
         const secondSummary = page.locator("#work details > summary").nth(1);
         await secondSummary.focus();
         await page.keyboard.press("Tab");
         await page.keyboard.press("Shift+Tab");
         await expect(secondSummary).toBeFocused();

         const colors = await page.evaluate(() => {
            const bg = getComputedStyle(document.body).backgroundColor;
            const container = document.querySelector("#work #field-notes");
            const heading = container?.querySelector("h3");
            const intro = container?.querySelector("header p");
            const openDetails = container?.querySelector("details[open]");
            const openSummary = openDetails?.querySelector(":scope > summary");
            const openIndex = openSummary?.querySelector(":scope > span:first-child");
            const openBody = openDetails?.querySelector(":scope > summary + *");
            const focusedSummary = container?.querySelectorAll("details > summary")[1];

            return {
               bg,
               headingColor: heading ? getComputedStyle(heading).color : "",
               introColor: intro ? getComputedStyle(intro).color : "",
               summaryColor: openSummary ? getComputedStyle(openSummary).color : "",
               openIndexColor: openIndex ? getComputedStyle(openIndex).color : "",
               bodyColor: openBody ? getComputedStyle(openBody).color : "",
               ruleColor: openDetails ? getComputedStyle(openDetails).borderBottomColor : "",
               focusOutlineColor: focusedSummary ? getComputedStyle(focusedSummary).outlineColor : "",
            };
         });

         expect(colors.bg).toBe(theme.expectedBg);
         expect(colors.ruleColor).toBe(theme.expectedRule);
         expect(colors.openIndexColor).toBe(theme.expectedSignal);
         expect(colors.focusOutlineColor).toBe(theme.expectedSignal);

         expect(contrastRatio(colors.headingColor, colors.bg)).toBeGreaterThanOrEqual(4.5);
         expect(contrastRatio(colors.introColor, colors.bg)).toBeGreaterThanOrEqual(4.5);
         expect(contrastRatio(colors.summaryColor, colors.bg)).toBeGreaterThanOrEqual(4.5);
         expect(contrastRatio(colors.openIndexColor, colors.bg)).toBeGreaterThanOrEqual(4.5);
         expect(contrastRatio(colors.bodyColor, colors.bg)).toBeGreaterThanOrEqual(4.5);
      });
   }
});

test.describe("Architecture Field Notes — Print & reduced motion", () => {
   test("renders all notes cleanly in light ink-on-paper print output even from Dark mode", async ({
      page,
   }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await page.goto("/");

      // Explicitly switch to Dark theme via toggle (Auto -> Light -> Dark)
      const toggle = page.locator("[data-theme-toggle]");
      await toggle.click();
      await toggle.click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

      // Leave all notes closed, then emulate print media
      await page.emulateMedia({ media: "print" });

      const details = page.locator("#work details");
      const count = await details.count();
      expect(count).toBe(3);

      await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");

      for (let i = 0; i < count; i += 1) {
         const item = details.nth(i);
         const summary = item.locator(":scope > summary");
         const indicator = summary.locator(":scope > span:last-child");
         const body = item.locator(":scope > summary + *");

         await expect(item).toHaveCSS("break-inside", "avoid");
         await expect(summary).toHaveCSS("color", "rgb(0, 0, 0)");
         await expect(indicator).toHaveCSS("display", "none");
         await expect(body).toBeVisible();
         const itemBox = await item.boundingBox();
         const bodyBox = await body.boundingBox();
         expect(itemBox, `note ${i + 1} should have a bounding box in print`).not.toBeNull();
         expect(bodyBox, `note ${i + 1} body should have non-zero height in print`).not.toBeNull();
         expect(bodyBox.height).toBeGreaterThan(20);
         expect(
            itemBox.y + itemBox.height,
            `note ${i + 1} container must enclose its printed prose without overlapping the next note`
         ).toBeGreaterThanOrEqual(bodyBox.y + bodyBox.height - 1);
      }
   });

   test("toggles cleanly under prefers-reduced-motion: reduce", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");

      const firstNote = page.locator("#work details").first();
      const firstSummary = firstNote.locator(":scope > summary");
      const firstBody = firstNote.locator(":scope > summary + *");

      await expect(firstBody).not.toBeVisible();
      await firstSummary.click();
      await expect(firstNote).toHaveAttribute("open", "");
      await expect(firstBody).toBeVisible();

      const bodyBox = await firstBody.boundingBox();
      expect(bodyBox).not.toBeNull();
      expect(bodyBox.height).toBeGreaterThan(20);

      await firstSummary.click();
      await expect(firstNote).not.toHaveAttribute("open", "");
      await expect(firstBody).not.toBeVisible();
   });
});
