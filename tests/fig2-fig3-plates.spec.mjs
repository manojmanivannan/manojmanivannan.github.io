import { expect, test } from "@playwright/test";
import { contrastRatio } from "./helpers.mjs";

test.describe("Fig. 2 — MDPI HVAC forecasting plate", () => {
   test("mounts both published MDPI charts harmoniously with equal-height frames and an outcome-led caption", async ({
      page,
   }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto("/");

      const fig2 = page.locator("#figures figure.figure").nth(1);
      await fig2.scrollIntoViewIfNeeded();
      await expect(fig2).toBeVisible();

      // Outcome-led caption foregrounding ~85% accuracy, smart-grid value, and MDPI Energies link
      const caption = fig2.locator("figcaption");
      await expect(caption).toContainText("Fig. 2");
      await expect(caption).toContainText(/85%/);
      await expect(caption).toContainText(/smart[- ]grid/i);
      const mdpiLink = caption.getByRole("link", { name: /Energies \(MDPI\)/i });
      await expect(mdpiLink).toHaveAttribute("href", "https://www.mdpi.com/1996-1073/10/11/1905");

      // Both published charts remain present, loaded, and framed at matching heights on desktop
      const buttons = fig2.locator(".plate__button");
      await expect(buttons).toHaveCount(2);

      const firstImg = buttons.nth(0).locator("img");
      const secondImg = buttons.nth(1).locator("img");
      await expect(firstImg).toHaveAttribute("src", "images/hourAheadPred.PNG");
      await expect(secondImg).toHaveAttribute("src", "images/tempVsAc.PNG");

      await expect
         .poll(() =>
            fig2.evaluate((el) =>
               Array.from(el.querySelectorAll(".plate__button img")).every(
                  (img) => img.complete && img.naturalWidth > 0
               )
            )
         )
         .toBe(true);

      const frameMetrics = await fig2.evaluate((el) => {
         const btns = Array.from(el.querySelectorAll(".plate__button"));
         const sheets = btns.map((btn) => btn.querySelector(".plate__sheet") || btn);
         return sheets.map((sheet) => {
            const rect = sheet.getBoundingClientRect();
            const style = getComputedStyle(sheet);
            const img = sheet.querySelector("img");
            return {
               width: rect.width,
               height: rect.height,
               borderTopWidth: parseFloat(style.borderTopWidth),
               borderTopStyle: style.borderTopStyle,
               naturalWidth: img ? img.naturalWidth : 0,
               complete: img ? img.complete : false,
            };
         });
      });

      expect(frameMetrics).toHaveLength(2);
      for (const m of frameMetrics) {
         expect(m.complete).toBe(true);
         expect(m.naturalWidth).toBeGreaterThan(1000);
         expect(m.width).toBeGreaterThan(200);
         expect(m.height).toBeGreaterThan(100);
         expect(m.borderTopStyle).toBe("solid");
         expect(m.borderTopWidth).toBeGreaterThanOrEqual(1);
      }

      // Paired journal frames align to matching outer heights on desktop
      expect(Math.abs(frameMetrics[0].height - frameMetrics[1].height)).toBeLessThanOrEqual(2);

      // Sub-labels identify 2a and 2b clearly
      const subLabels = fig2.locator(".plate__label");
      await expect(subLabels).toHaveCount(2);
      await expect(subLabels.nth(0)).toContainText(/2a/i);
      await expect(subLabels.nth(1)).toContainText(/2b/i);

      // Lightbox opens the second Fig. 2 chart with the factually accurate "Outdoor temperature" caption
      await buttons.nth(1).click();
      const dialog = page.getByRole("dialog", { name: /enlarged figure/i });
      await expect(dialog).toBeVisible();
      await expect(dialog.locator(".lightbox__cap")).toContainText(/outdoor temperature/i);
      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
   });
});

test.describe("Fig. 3 — Sanitized Multi-Agent Telecom Signalling inline SVG plate", () => {
   test("retires UCI Bike Sharing completely and renders an NDA-safe inline SVG architecture plate", async ({
      page,
   }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto("/");

      // Confirmed owner decision: UCI Bike Sharing retired completely with no archive link
      const figuresHtml = await page.locator("#figures").innerHTML();
      const figuresText = ((await page.locator("#figures").textContent()) || "").replace(/\s+/g, " ");
      expect(figuresHtml).not.toMatch(/spearman\.png|sklean_Linear_bike\.png|BikeSharing/i);
      expect(figuresText).not.toMatch(/\b(bike[- ]sharing|UCI|Spearman|TPOT)\b/i);

      const fig3 = page.locator("#figures figure.figure").nth(2);
      await fig3.scrollIntoViewIfNeeded();
      await expect(fig3).toBeVisible();

      // Fig. 3 has a single inline SVG trigger (not raster images)
      const fig3Button = fig3.locator(".plate__button");
      await expect(fig3Button).toHaveCount(1);
      await expect(fig3.locator("img")).toHaveCount(0);

      const svg = fig3Button.locator("svg");
      await expect(svg).toHaveCount(1);
      await expect(svg).toBeVisible();
      await expect(svg).toHaveAttribute("role", "img");
      await expect(svg).toHaveAttribute("aria-labelledby", /\S+/);

      const titleText = (await svg.locator("title").textContent())?.trim() || "";
      const descText = (await svg.locator("desc").textContent())?.trim() || "";
      expect(titleText.length).toBeGreaterThan(10);
      expect(descText.length).toBeGreaterThan(40);

      // Required generalized concepts across SVG + caption
      const fig3FullText = ((await fig3.textContent()) || "").replace(/\s+/g, " ");
      expect(fig3FullText).toMatch(/Fig\.\s*3/);
      expect(fig3FullText).toMatch(/call ladder/i);
      expect(fig3FullText).toMatch(/packet capture|PCAP/i);
      expect(fig3FullText).toMatch(/orchestrat/i);
      expect(fig3FullText).toMatch(/RFC/i);
      expect(fig3FullText).toMatch(/deterministic/i);
      expect(fig3FullText).toMatch(/sandbox/i);
      expect(fig3FullText).toMatch(/fault report/i);

      // Strict NDA boundary: zero employer/customer names or proprietary product labels inside Fig. 3
      expect(fig3FullText).not.toMatch(
         /\b(Infovista|Empirix|Diagnostix|Virgin Media|Vodafone|Telef[oó]nica|O2)\b/i
      );
   });

   test("renders Fig. 3 inline SVG with zero clipped or overlapping text across desktop, tablet, and mobile viewports", async ({
      page,
   }) => {
      const viewports = [
         { name: "desktop", width: 1280, height: 720 },
         { name: "tablet", width: 768, height: 1024 },
         { name: "mobile", width: 375, height: 812 },
      ];

      for (const vp of viewports) {
         await page.setViewportSize({ width: vp.width, height: vp.height });
         await page.goto("/");

         const svg = page.locator("#figures figure.figure").nth(2).locator(".plate__button svg");
         await svg.scrollIntoViewIfNeeded();
         await expect(svg).toBeVisible();

         const geometry = await svg.evaluate((svgEl) => {
            const svgRect = svgEl.getBoundingClientRect();
            const textEls = Array.from(svgEl.querySelectorAll("text"));
            const boxes = textEls.map((el, index) => {
               const r = el.getBoundingClientRect();
               return {
                  index,
                  text: (el.textContent || "").replace(/\s+/g, " ").trim(),
                  left: r.left,
                  right: r.right,
                  top: r.top,
                  bottom: r.bottom,
                  width: r.width,
                  height: r.height,
               };
            });

            const clipped = boxes.filter(
               (b) =>
                  b.width <= 0 ||
                  b.height <= 0 ||
                  b.left < svgRect.left - 1 ||
                  b.right > svgRect.right + 1 ||
                  b.top < svgRect.top - 1 ||
                  b.bottom > svgRect.bottom + 1
            );

            const overlaps = [];
            for (let i = 0; i < boxes.length; i += 1) {
               for (let j = i + 1; j < boxes.length; j += 1) {
                  const a = boxes[i];
                  const b = boxes[j];
                  const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                  const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                  if (overlapX > 0.5 && overlapY > 0.5) {
                     overlaps.push({ a: a.text, b: b.text, overlapX, overlapY });
                  }
               }
            }

            return {
               svgWidth: svgRect.width,
               svgHeight: svgRect.height,
               textCount: boxes.length,
               clipped,
               overlaps,
               docOverflows: document.documentElement.scrollWidth > window.innerWidth,
            };
         });

         expect(geometry.svgWidth, `${vp.name}: SVG renders at positive width`).toBeGreaterThan(250);
         expect(geometry.svgHeight, `${vp.name}: SVG renders at positive height`).toBeGreaterThan(120);
         expect(geometry.textCount, `${vp.name}: SVG contains labelled architecture nodes`).toBeGreaterThan(15);
         expect(geometry.clipped, `${vp.name}: zero clipped SVG text labels`).toEqual([]);
         expect(geometry.overlaps, `${vp.name}: zero overlapping SVG text labels`).toEqual([]);
         expect(geometry.docOverflows, `${vp.name}: no horizontal page overflow`).toBe(false);
      }
   });
});

test.describe("Fig. 2 & Fig. 3 — Light/Dark themes, Lightbox, Print, and Zero-JS", () => {
   test("adapts Fig. 2 and Fig. 3 across Auto, Light, and Dark schemes with WCAG AA contrast", async ({
      page,
   }) => {
      const LIGHT_LIFT = "rgb(244, 245, 242)";
      const DARK_LIFT = "rgb(28, 33, 30)";
      const LIGHT_PAPER = "rgb(236, 238, 235)";
      const DARK_PAPER = "rgb(20, 25, 23)";
      const LIGHT_SIGNAL = "rgb(176, 49, 27)";
      const DARK_SIGNAL = "rgb(223, 95, 60)";

      const checkScheme = async (label, { expectedLift, expectedPaper, expectedSignal, isDark }) => {
         const styles = await page.evaluate(() => {
            const fig2 = document.querySelectorAll("#figures figure.figure")[1];
            const fig3 = document.querySelectorAll("#figures figure.figure")[2];
            const fig2PlateBg = getComputedStyle(fig2.querySelector(".plate")).backgroundColor;
            const fig2Sheet = fig2.querySelector(".plate__sheet");
            const fig2SheetBg = getComputedStyle(fig2Sheet).backgroundColor;
            const fig2SheetFilter = getComputedStyle(fig2Sheet).filter;
            const fig2ImgFilter = getComputedStyle(fig2Sheet.querySelector("img")).filter;
            const fig2LabelColor = getComputedStyle(fig2.querySelector(".plate__label")).color;

            const svg = fig3.querySelector("svg");
            const svgBgFill = getComputedStyle(svg.querySelector(".sig-plate__bg")).fill;
            const boxFill = getComputedStyle(svg.querySelector(".sig-plate__box")).fill;
            const titleFill = getComputedStyle(svg.querySelector(".sig-plate__title")).fill;
            const subFill = getComputedStyle(svg.querySelector(".sig-plate__sub")).fill;
            const metaFill = getComputedStyle(svg.querySelector(".sig-plate__meta")).fill;
            const eyebrowFill = getComputedStyle(svg.querySelector(".sig-plate__eyebrow")).fill;
            const legendFill = getComputedStyle(svg.querySelector(".sig-plate__legend")).fill;
            const signalEdge = svg.querySelector("path.sig-plate__edge--signal");
            const signalStroke = signalEdge ? getComputedStyle(signalEdge).stroke : "";

            // Audit rendered elements outside <defs> for --signal scarcity
            const renderedEls = Array.from(svg.querySelectorAll("*")).filter(
               (el) => !el.closest("defs") && el.tagName.toLowerCase() !== "title" && el.tagName.toLowerCase() !== "desc"
            );
            const renderedPaints = renderedEls.map((el) => {
               const cs = getComputedStyle(el);
               return {
                  tag: el.tagName.toLowerCase(),
                  cls: el.getAttribute("class") || "",
                  fill: cs.fill,
                  stroke: cs.stroke,
               };
            });

            return {
               fig2PlateBg,
               fig2SheetBg,
               fig2SheetFilter,
               fig2ImgFilter,
               fig2LabelColor,
               svgBgFill,
               boxFill,
               titleFill,
               subFill,
               metaFill,
               eyebrowFill,
               legendFill,
               signalStroke,
               renderedPaints,
            };
         });

         expect(styles.fig2PlateBg, `${label}: Fig. 2 plate surface`).toBe(expectedLift);
         expect(styles.fig2SheetBg, `${label}: Fig. 2 sheet derives strictly from --paper-lift`).toBe(
            expectedLift
         );
         expect(styles.fig2SheetFilter, `${label}: Fig. 2 sheet itself is not filtered`).toBe("none");
         if (isDark) {
            expect(styles.fig2ImgFilter, `${label}: Fig. 2 dark raster chart dim filter`).toMatch(/brightness/);
         } else {
            expect(styles.fig2ImgFilter, `${label}: Fig. 2 light raster chart has no dim filter`).toBe("none");
         }
         expect(
            contrastRatio(styles.fig2LabelColor, styles.fig2PlateBg),
            `${label}: Fig. 2 sub-label contrast >= 4.5`
         ).toBeGreaterThanOrEqual(4.5);

         expect(styles.svgBgFill, `${label}: Fig. 3 SVG backdrop token`).toBe(expectedLift);
         expect(styles.boxFill, `${label}: Fig. 3 card surface token`).toBe(expectedPaper);
         expect(styles.signalStroke, `${label}: Fig. 3 core fault-verdict trace arrow uses --signal`).toBe(
            expectedSignal
         );

         // Strict --signal scarcity on Fig. 3: zero boxes, text labels, or eyebrows in --signal; <= 2 trace elements
         const signalElements = styles.renderedPaints.filter(
            (p) => p.fill === expectedSignal || p.stroke === expectedSignal
         );
         const signalTextOrBoxes = signalElements.filter(
            (p) => p.tag === "rect" || p.tag === "text" || p.cls.includes("accent-bar")
         );
         expect(
            signalTextOrBoxes,
            `${label}: Fig. 3 resting boxes, eyebrows, labels, and accent bars must not use --signal`
         ).toEqual([]);
         expect(
            signalElements.length,
            `${label}: Fig. 3 must reserve --signal to 1-2 restrained trace elements`
         ).toBeGreaterThanOrEqual(1);
         expect(
            signalElements.length,
            `${label}: Fig. 3 must reserve --signal to 1-2 restrained trace elements`
         ).toBeLessThanOrEqual(2);

         expect(
            contrastRatio(styles.titleFill, styles.boxFill),
            `${label}: Fig. 3 card title contrast >= 4.5`
         ).toBeGreaterThanOrEqual(4.5);
         expect(
            contrastRatio(styles.subFill, styles.boxFill),
            `${label}: Fig. 3 card body contrast >= 4.5`
         ).toBeGreaterThanOrEqual(4.5);
         expect(
            contrastRatio(styles.eyebrowFill, styles.boxFill),
            `${label}: Fig. 3 eyebrow contrast >= 4.5`
         ).toBeGreaterThanOrEqual(4.5);
         expect(
            contrastRatio(styles.metaFill, styles.svgBgFill),
            `${label}: Fig. 3 header meta contrast >= 4.5`
         ).toBeGreaterThanOrEqual(4.5);
         expect(
            contrastRatio(styles.signalStroke, styles.svgBgFill),
            `${label}: Fig. 3 signal trace arrow non-text contrast >= 3`
         ).toBeGreaterThanOrEqual(3);
         expect(
            contrastRatio(styles.legendFill, styles.svgBgFill),
            `${label}: Fig. 3 legend contrast >= 4.5`
         ).toBeGreaterThanOrEqual(4.5);
      };

      await page.emulateMedia({ colorScheme: "light" });
      await page.goto("/");
      await checkScheme("Auto (light)", {
         expectedLift: LIGHT_LIFT,
         expectedPaper: LIGHT_PAPER,
         expectedSignal: LIGHT_SIGNAL,
         isDark: false,
      });

      await page.emulateMedia({ colorScheme: "dark" });
      await checkScheme("Auto (dark)", {
         expectedLift: DARK_LIFT,
         expectedPaper: DARK_PAPER,
         expectedSignal: DARK_SIGNAL,
         isDark: true,
      });

      const toggle = page.locator("[data-theme-toggle]");
      await toggle.click();
      await expect(page.locator("[data-theme-label]")).toHaveText("Light");
      await checkScheme("Explicit Light", {
         expectedLift: LIGHT_LIFT,
         expectedPaper: LIGHT_PAPER,
         expectedSignal: LIGHT_SIGNAL,
         isDark: false,
      });

      await page.emulateMedia({ colorScheme: "light" });
      await toggle.click();
      await expect(page.locator("[data-theme-label]")).toHaveText("Dark");
      await checkScheme("Explicit Dark", {
         expectedLift: DARK_LIFT,
         expectedPaper: DARK_PAPER,
         expectedSignal: DARK_SIGNAL,
         isDark: true,
      });
   });

   test("enlarges Fig. 3 inline SVG in the multi-plate lightbox with intact markers and traverses cleanly to Fig. 2", async ({
      page,
   }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto("/");

      const triggers = page.locator("#figures .plate__button");
      const total = await triggers.count();
      const fig3Trigger = page.locator("#figures figure.figure").nth(2).locator(".plate__button");
      await fig3Trigger.scrollIntoViewIfNeeded();
      await fig3Trigger.click();

      const dialog = page.getByRole("dialog", { name: /enlarged figure/i });
      await expect(dialog).toBeVisible();
      await expect(dialog.locator(".lightbox__counter")).toHaveText(`${total} / ${total}`);
      await expect(dialog.locator(".lightbox__cap")).toContainText(/telecom signalling/i);

      const modalSvg = dialog.locator(".lightbox__stage svg");
      await expect(modalSvg).toBeVisible();
      await expect(modalSvg).toHaveAttribute("viewBox", "0 0 960 520");

      const svgBox = await modalSvg.boundingBox();
      expect(svgBox).not.toBeNull();
      expect(svgBox.width).toBeGreaterThan(450);
      expect(svgBox.height).toBeGreaterThan(220);

      // Verify zero duplicate IDs and working rewritten marker references in the cloned SVG
      const integrity = await page.evaluate(() => {
         const allIds = Array.from(document.querySelectorAll("[id]")).map((el) => el.id);
         const uniqueIds = new Set(allIds);
         const clone = document.querySelector("#lightbox-stage svg");
         const markedPaths = Array.from(clone.querySelectorAll("path[marker-end]"));
         const allMarkersResolve =
            markedPaths.length > 0 &&
            markedPaths.every((p) => {
               const m = (p.getAttribute("marker-end") || "").match(/url\(#([^)]+)\)/);
               return Boolean(m) && Boolean(clone.querySelector(`#${CSS.escape(m[1])}`));
            });
         return {
            duplicateIds: allIds.length - uniqueIds.size,
            allMarkersResolve,
         };
      });
      expect(integrity.duplicateIds).toBe(0);
      expect(integrity.allMarkersResolve).toBe(true);

      // Step backward via ArrowLeft to Fig. 2b (raster) and forward via ArrowRight back to Fig. 3 (SVG)
      await page.keyboard.press("ArrowLeft");
      await expect(dialog.locator(".lightbox__counter")).toHaveText(`${total - 1} / ${total}`);
      await expect(dialog.locator(".lightbox__stage img")).toBeVisible();
      await expect(dialog.locator(".lightbox__cap")).toContainText(/outdoor temperature/i);

      await page.keyboard.press("ArrowRight");
      await expect(dialog.locator(".lightbox__counter")).toHaveText(`${total} / ${total}`);
      await expect(dialog.locator(".lightbox__stage svg")).toBeVisible();

      // Dismiss and verify focus returns to Fig. 3 trigger
      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
      await expect(fig3Trigger).toBeFocused();
   });

   test("renders Fig. 2 and Fig. 3 in crisp ink-on-paper styling under print media even when Dark mode is toggled", async ({
      page,
   }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto("/");

      // Explicitly switch to Dark theme first (Auto -> Light -> Dark)
      const toggle = page.locator("[data-theme-toggle]");
      await toggle.click();
      await toggle.click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

      // Emulate print media: must override Dark theme to white paper & black ink
      await page.emulateMedia({ media: "print" });

      await expect(
         page.locator("#figures figure.figure").nth(1).locator(".plate__sheet").first()
      ).toHaveCSS("border-top-color", "rgb(204, 204, 204)");

      const printStyles = await page.evaluate(() => {
         const fig2 = document.querySelectorAll("#figures figure.figure")[1];
         const fig3 = document.querySelectorAll("#figures figure.figure")[2];
         const svg = fig3.querySelector("svg");
         const fig2Sheet = fig2.querySelector(".plate__sheet");
         const fig2Img = fig2Sheet.querySelector("img");
         return {
            colorScheme: getComputedStyle(document.documentElement).colorScheme,
            bodyBg: getComputedStyle(document.body).backgroundColor,
            bodyColor: getComputedStyle(document.body).color,
            fig2SheetBg: getComputedStyle(fig2Sheet).backgroundColor,
            fig2SheetFilter: getComputedStyle(fig2Sheet).filter,
            fig2ImgFilter: getComputedStyle(fig2Img).filter,
            svgBgFill: getComputedStyle(svg.querySelector(".sig-plate__bg")).fill,
            svgTitleFill: getComputedStyle(svg.querySelector(".sig-plate__title")).fill,
            svgSignalStroke: getComputedStyle(svg.querySelector("path.sig-plate__edge--signal")).stroke,
         };
      });

      expect(printStyles.colorScheme).toBe("light");
      expect(printStyles.bodyBg).toBe("rgb(255, 255, 255)");
      expect(printStyles.bodyColor).toBe("rgb(0, 0, 0)");
      expect(printStyles.fig2SheetBg).toBe("rgb(255, 255, 255)");
      expect(printStyles.fig2SheetFilter).toBe("none");
      expect(printStyles.fig2ImgFilter).toBe("none");
      expect(printStyles.svgBgFill).toBe("rgb(255, 255, 255)");
      expect(printStyles.svgTitleFill).toBe("rgb(0, 0, 0)");
      expect(printStyles.svgSignalStroke).toBe("rgb(176, 49, 27)");
   });
});

test.describe("Fig. 2 & Fig. 3 without JavaScript", () => {
   test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 720 } });

   test("renders Fig. 2 journal pair and Fig. 3 inline SVG plate completely with JavaScript disabled", async ({
      page,
   }) => {
      await page.goto("/");

      const fig2 = page.locator("#figures figure.figure").nth(1);
      const fig3 = page.locator("#figures figure.figure").nth(2);

      await fig2.scrollIntoViewIfNeeded();
      await expect(fig2.locator("img")).toHaveCount(2);
      await expect(fig2.locator("figcaption")).toContainText(/85%/);
      await expect(fig2.locator("figcaption")).toContainText(/smart[- ]grid/i);

      await fig3.scrollIntoViewIfNeeded();
      const svg = fig3.locator("svg");
      await expect(svg).toBeVisible();
      const box = await svg.boundingBox();
      expect(box).not.toBeNull();
      expect(box.width).toBeGreaterThan(400);
      expect(box.height).toBeGreaterThan(200);
      await expect(fig3.locator("figcaption")).toContainText(/telecom signalling/i);
   });
});
