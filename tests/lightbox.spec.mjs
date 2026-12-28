import { expect, test } from "@playwright/test";

test.describe("Multi-plate lightbox", () => {
   test("opening a raster figure trigger displays the enlarged image, caption, counter, and controls", async ({
      page,
   }) => {
      await page.goto("/");

      const triggers = page.locator("#figures .plate__button");
      const total = await triggers.count();
      expect(total).toBeGreaterThanOrEqual(2);

      const secondTrigger = triggers.nth(1);
      const expectedCaption = await secondTrigger.getAttribute("data-caption");
      const expectedSrc = await secondTrigger.locator("img").getAttribute("src");

      await secondTrigger.click();

      const dialog = page.getByRole("dialog", { name: /enlarged figure/i });
      await expect(dialog).toBeVisible();

      const modalImg = dialog.locator("img");
      await expect(modalImg).toBeVisible();
      await expect(modalImg).toHaveAttribute("src", new RegExp(expectedSrc.replace(".", "\\.")));

      const imgBox = await modalImg.boundingBox();
      expect(imgBox).not.toBeNull();
      expect(imgBox.width).toBeGreaterThan(100);
      expect(imgBox.height).toBeGreaterThan(60);

      await expect(dialog.locator(".lightbox__cap")).toHaveText(expectedCaption);
      await expect(dialog.locator(".lightbox__counter")).toHaveText(`2 / ${total}`);

      await expect(dialog.getByRole("button", { name: /previous/i })).toBeVisible();
      await expect(dialog.getByRole("button", { name: /next/i })).toBeVisible();
      await expect(dialog.getByRole("button", { name: /close/i })).toBeVisible();
   });

   test("cycles through all figures via Previous/Next buttons and ArrowLeft/ArrowRight keys with wrap-around", async ({
      page,
   }) => {
      await page.goto("/");

      const triggers = page.locator("#figures .plate__button");
      const total = await triggers.count();
      expect(total).toBeGreaterThanOrEqual(3);

      const captions = [];
      for (let i = 0; i < total; i += 1) {
         captions.push(await triggers.nth(i).getAttribute("data-caption"));
      }

      // Open on first figure
      await triggers.first().click();

      const dialog = page.getByRole("dialog", { name: /enlarged figure/i });
      const counter = dialog.locator(".lightbox__counter");
      const captionEl = dialog.locator(".lightbox__cap");
      const status = dialog.getByRole("status");
      const nextBtn = dialog.getByRole("button", { name: /next/i });
      const prevBtn = dialog.getByRole("button", { name: /previous/i });

      await expect(counter).toHaveText(`1 / ${total}`);
      await expect(captionEl).toHaveText(captions[0]);
      await expect(status).toContainText(`Figure 1 of ${total}`);

      // Next button moves forward to 2 / total
      await nextBtn.click();
      await expect(counter).toHaveText(`2 / ${total}`);
      await expect(captionEl).toHaveText(captions[1]);
      await expect(status).toContainText(`Figure 2 of ${total}`);

      // Previous button moves back to 1 / total, then wraps around to total / total
      await prevBtn.click();
      await expect(counter).toHaveText(`1 / ${total}`);
      await expect(captionEl).toHaveText(captions[0]);

      await prevBtn.click();
      await expect(counter).toHaveText(`${total} / ${total}`);
      await expect(captionEl).toHaveText(captions[total - 1]);

      // ArrowRight wraps from last figure back to 1 / total
      await page.keyboard.press("ArrowRight");
      await expect(counter).toHaveText(`1 / ${total}`);
      await expect(captionEl).toHaveText(captions[0]);

      // ArrowRight advances again to 2 / total
      await page.keyboard.press("ArrowRight");
      await expect(counter).toHaveText(`2 / ${total}`);
      await expect(captionEl).toHaveText(captions[1]);

      // Modified arrow key (e.g. Alt+ArrowLeft) does not navigate plates
      await page.keyboard.press("Alt+ArrowLeft");
      await expect(counter).toHaveText(`2 / ${total}`);

      // ArrowLeft returns to 1 / total
      await page.keyboard.press("ArrowLeft");
      await expect(counter).toHaveText(`1 / ${total}`);
      await expect(captionEl).toHaveText(captions[0]);
   });

   test("renders inline SVG plates cleanly without duplicate IDs and switches seamlessly between SVG and raster plates", async ({
      page,
   }) => {
      await page.goto("/");

      // Inject an inline SVG plate trigger right before the first raster figure so Next traverses directly into a raster plate
      const injectedIndex = await page.evaluate(() => {
         const figuresBody = document.querySelector("#figures .section__body");
         const firstRasterFigure = Array.from(figuresBody.querySelectorAll("figure.figure")).find(
            (fig) => Boolean(fig.querySelector(".plate__button img"))
         );
         const figure = document.createElement("figure");
         figure.className = "figure";
         figure.innerHTML = `
            <div class="plate">
               <button class="plate__button" type="button" id="test-svg-trigger"
                  data-caption="Sanitized inline SVG architecture plate."
                  aria-label="Enlarge figure: architecture plate">
                  <svg viewBox="0 0 800 450" role="img" aria-labelledby="arch-title arch-desc">
                     <title id="arch-title">Architecture Plate</title>
                     <desc id="arch-desc">Two nodes connected by a directed edge.</desc>
                     <defs>
                        <marker id="arch-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                           <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--ink)" />
                        </marker>
                     </defs>
                     <rect x="40" y="160" width="220" height="120" fill="var(--paper)" stroke="var(--ink)" tabindex="0" />
                     <line x1="260" y1="220" x2="540" y2="220" stroke="var(--signal)" stroke-width="2" marker-end="url(#arch-arrow)" />
                     <rect x="540" y="160" width="220" height="120" fill="var(--paper)" stroke="var(--ink)" />
                  </svg>
               </button>
            </div>
         `;
         if (firstRasterFigure) {
            figuresBody.insertBefore(figure, firstRasterFigure);
         } else {
            figuresBody.prepend(figure);
         }
         const allButtons = Array.from(document.querySelectorAll("#figures .plate__button"));
         return allButtons.findIndex((btn) => btn.id === "test-svg-trigger") + 1;
      });

      const triggers = page.locator("#figures .plate__button");
      const total = await triggers.count();

      await page.locator("#test-svg-trigger").click();

      const dialog = page.getByRole("dialog", { name: /enlarged figure/i });
      await expect(dialog).toBeVisible();
      await expect(dialog.locator(".lightbox__counter")).toHaveText(`${injectedIndex} / ${total}`);
      await expect(dialog.locator(".lightbox__cap")).toHaveText("Sanitized inline SVG architecture plate.");

      const modalSvg = dialog.locator(".lightbox__stage svg");
      await expect(modalSvg).toBeVisible();
      await expect(modalSvg).toHaveAttribute("viewBox", "0 0 800 450");

      const svgBox = await modalSvg.boundingBox();
      expect(svgBox).not.toBeNull();
      expect(svgBox.width).toBeGreaterThan(300);
      expect(svgBox.height).toBeGreaterThan(150);

      // Verify zero duplicate IDs in document while internal references remain intact,
      // and descendant tabindex attributes are stripped from the cloned modal SVG.
      const svgIntegrity = await page.evaluate(() => {
         const allIds = Array.from(document.querySelectorAll("[id]")).map((el) => el.id);
         const uniqueIds = new Set(allIds);

         const clone = document.querySelector("#lightbox-stage svg");
         const labelledBy = (clone.getAttribute("aria-labelledby") || "").trim().split(/\s+/).filter(Boolean);
         const labelledByTargetsResolveInsideClone =
            labelledBy.length === 2 &&
            labelledBy.every((id) => Boolean(clone.querySelector(`#${CSS.escape(id)}`)));

         const line = clone.querySelector("line");
         const markerAttr = line ? line.getAttribute("marker-end") || "" : "";
         const markerMatch = markerAttr.match(/url\(#([^)]+)\)/);
         const markerTargetResolvesInsideClone =
            Boolean(markerMatch) && Boolean(clone.querySelector(`#${CSS.escape(markerMatch[1])}`));

         const focusableDescendants = clone.querySelectorAll("[tabindex]").length;

         return {
            duplicateIdCount: allIds.length - uniqueIds.size,
            labelledByTargetsResolveInsideClone,
            markerTargetResolvesInsideClone,
            focusableDescendants,
         };
      });

      expect(svgIntegrity.duplicateIdCount).toBe(0);
      expect(svgIntegrity.labelledByTargetsResolveInsideClone).toBe(true);
      expect(svgIntegrity.markerTargetResolvesInsideClone).toBe(true);
      expect(svgIntegrity.focusableDescendants).toBe(0);

      // Traverse to next (raster) plate and back to inline SVG plate
      await dialog.getByRole("button", { name: /next/i }).click();
      await expect(dialog.locator(".lightbox__counter")).toHaveText(`${injectedIndex + 1} / ${total}`);
      await expect(dialog.locator(".lightbox__stage img")).toBeVisible();
      await expect(dialog.locator(".lightbox__stage svg")).toHaveCount(0);

      await dialog.getByRole("button", { name: /previous/i }).click();
      await expect(dialog.locator(".lightbox__counter")).toHaveText(`${injectedIndex} / ${total}`);
      await expect(dialog.locator(".lightbox__stage svg")).toBeVisible();
      await expect(dialog.locator(".lightbox__stage img")).toHaveCount(0);
   });

   test("dismissal via Escape, Close button, and backdrop click unlocks scroll and restores focus to the opening trigger", async ({
      page,
   }) => {
      await page.goto("/");

      const triggers = page.locator("#figures .plate__button");
      const dialog = page.getByRole("dialog", { name: /enlarged figure/i });

      // 1. Open second trigger via keyboard Enter, traverse forward, then dismiss via Escape
      const secondTrigger = triggers.nth(1);
      await secondTrigger.focus();
      await page.keyboard.press("Enter");
      await expect(dialog).toBeVisible();
      await expect(page.locator("html")).toHaveCSS("overflow", "hidden");

      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Escape");

      await expect(dialog).not.toBeVisible();
      await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
      await expect(secondTrigger).toBeFocused();
      await expect(dialog.locator(".lightbox__stage *")).toHaveCount(0);

      // 2. Open third trigger via click, traverse backward, then dismiss via Close button
      const thirdTrigger = triggers.nth(2);
      await thirdTrigger.click();
      await expect(dialog).toBeVisible();
      await expect(page.locator("html")).toHaveCSS("overflow", "hidden");

      await dialog.getByRole("button", { name: /previous/i }).click();
      await dialog.getByRole("button", { name: /close/i }).click();

      await expect(dialog).not.toBeVisible();
      await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
      await expect(thirdTrigger).toBeFocused();

      // 3. Open first trigger, click inside dialog (must stay open), then click backdrop (must close & restore focus)
      const firstTrigger = triggers.first();
      await firstTrigger.click();
      await expect(dialog).toBeVisible();

      const dialogBox = await dialog.boundingBox();
      expect(dialogBox).not.toBeNull();
      // Click inside the dialog caption area (must NOT close)
      await dialog.locator(".lightbox__cap").click();
      await expect(dialog).toBeVisible();

      // Click outside the dialog on the backdrop
      await page.mouse.click(4, 4);
      await expect(dialog).not.toBeVisible();
      await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
      await expect(firstTrigger).toBeFocused();
   });

   test("lightbox controls expose visible focus rings and token-driven Light/Dark styling", async ({
      page,
   }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto("/");

      const dialog = page.getByRole("dialog", { name: /enlarged figure/i });
      const prevBtn = dialog.getByRole("button", { name: /previous/i });
      const nextBtn = dialog.getByRole("button", { name: /next/i });
      const closeBtn = dialog.getByRole("button", { name: /close/i });

      // Light scheme token check (open via keyboard so initial focus is keyboard-visible)
      const firstTrigger = page.locator("#figures .plate__button").first();
      await firstTrigger.focus();
      await page.keyboard.press("Enter");
      await expect(dialog).toBeVisible();

      await expect(dialog).toHaveCSS("background-color", "rgb(244, 245, 242)");
      await expect(dialog).toHaveCSS("color", "rgb(20, 23, 28)");
      await expect(prevBtn).toHaveCSS("background-color", "rgb(236, 238, 235)");
      await expect(prevBtn).toHaveCSS("color", "rgb(20, 23, 28)");

      // Check initial focus and keyboard Tab order across all 3 controls with visible oxide-red focus ring
      const expectedLabels = ["Previous figure", "Next figure", "Close enlarged figure"];
      for (let i = 0; i < expectedLabels.length; i += 1) {
         if (i > 0) {
            await page.keyboard.press("Tab");
         }
         const focusedInfo = await page.evaluate(() => {
            const el = document.activeElement;
            if (!el) return null;
            const style = window.getComputedStyle(el);
            return {
               label: el.getAttribute("aria-label") || el.textContent?.trim() || "",
               outlineStyle: style.outlineStyle,
               outlineWidth: style.outlineWidth,
               outlineColor: style.outlineColor,
            };
         });
         expect(focusedInfo).not.toBeNull();
         expect(focusedInfo.label).toBe(expectedLabels[i]);
         expect(focusedInfo.outlineStyle).toBe("solid");
         expect(focusedInfo.outlineWidth).toBe("2px");
         expect(focusedInfo.outlineColor).toBe("rgb(176, 49, 27)");
      }

      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();

      // Switch to Dark theme and verify dark token styling + dark oxide-red focus ring
      await page.emulateMedia({ colorScheme: "dark" });
      await firstTrigger.focus();
      await page.keyboard.press("Enter");
      await expect(dialog).toBeVisible();

      await expect(dialog).toHaveCSS("background-color", "rgb(28, 33, 30)");
      await expect(dialog).toHaveCSS("color", "rgb(233, 236, 231)");
      await expect(nextBtn).toHaveCSS("background-color", "rgb(20, 25, 23)");
      await expect(nextBtn).toHaveCSS("color", "rgb(233, 236, 231)");

      await page.keyboard.press("Tab");
      const darkOutline = await page.evaluate(() => {
         const style = window.getComputedStyle(document.activeElement);
         return {
            label: document.activeElement?.getAttribute("aria-label") || "",
            outlineStyle: style.outlineStyle,
            outlineWidth: style.outlineWidth,
            outlineColor: style.outlineColor,
         };
      });
      expect(darkOutline.label).toBe("Next figure");
      expect(darkOutline.outlineStyle).toBe("solid");
      expect(darkOutline.outlineWidth).toBe("2px");
      expect(darkOutline.outlineColor).toBe("rgb(223, 95, 60)");

      await closeBtn.click();
      await expect(dialog).not.toBeVisible();
   });

   test("lightbox layout fits cleanly on narrow mobile viewports without horizontal overflow", async ({
      page,
   }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto("/");

      await page.locator("#figures .plate__button").first().click();
      const dialog = page.getByRole("dialog", { name: /enlarged figure/i });
      await expect(dialog).toBeVisible();

      const metrics = await page.evaluate(() => {
         const dlg = document.getElementById("lightbox");
         const rect = dlg.getBoundingClientRect();
         return {
            dialogWidth: rect.width,
            dialogScrollWidth: dlg.scrollWidth,
            viewportWidth: window.innerWidth,
         };
      });

      expect(metrics.dialogWidth).toBeLessThanOrEqual(metrics.viewportWidth);
      expect(metrics.dialogScrollWidth).toBeLessThanOrEqual(Math.ceil(metrics.dialogWidth) + 1);
   });
});
