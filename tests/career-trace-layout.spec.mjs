import { expect, test } from "@playwright/test";
import { expectAnchorClearsMasthead } from "./helpers.mjs";

const LIGHT_SIGNAL_RGB = "rgb(176, 49, 27)";
const DARK_SIGNAL_RGB = "rgb(223, 95, 60)";

const EXPECTED_VERTICAL_MILESTONES = [
   { year: "2014", label: "MSc Energy Engineering, Politecnico di Milano", lane: "study", href: "#education-polimi" },
   { year: "2016", label: "Research assistant, Data Optima Lab", lane: "study", href: "#work-data-optima-lab" },
   { year: "2018", label: "Data analyst, Empirix", lane: "work", href: "#work-empirix-infovista" },
   { year: "2020", label: "Scrum master", lane: "work", href: "#work-empirix-infovista" },
   { year: "2021", label: "Tech lead, Infovista", lane: "work", href: "#work-empirix-infovista" },
   { year: "2023", label: "AI/ML engineer, Infovista", lane: "work", href: "#work-infovista-aiml" },
   {
      year: "2025",
      label: "Digital support volunteer, Frimley Green Library",
      lane: "service",
      href: "#service-frimley-library",
   },
   {
      year: "2026",
      label: "Research & innovation lead engineer",
      lane: "work",
      href: "#work-infovista-lead",
      present: true,
   },
];

/**
 * Parse an rgb(...) or rgba(...) CSS color string into [r, g, b] (0..255).
 */
function parseRgb(colorStr) {
   const match = colorStr.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
   if (!match) {
      throw new Error(`Unable to parse RGB color: "${colorStr}"`);
   }
   return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function relativeLuminance([r, g, b]) {
   const toLinear = (channel) => {
      const s = channel / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
   };
   return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(fgColor, bgColor) {
   const l1 = relativeLuminance(parseRgb(fgColor));
   const l2 = relativeLuminance(parseRgb(bgColor));
   const lighter = Math.max(l1, l2);
   const darker = Math.min(l1, l2);
   return (lighter + 0.05) / (darker + 0.05);
}

test.describe("Career Trace texture legend", () => {
   for (const theme of ["light", "dark"]) {
      test(`displays a legible three-item texture legend with WCAG AA contrast in ${theme} theme`, async ({
         page,
      }) => {
         await page.emulateMedia({ colorScheme: theme });
         await page.goto("/");

         const legend = page.locator("#trace .trace__legend");
         await expect(legend).toBeVisible();

         const items = legend.locator("li");
         await expect(items).toHaveCount(3);
         await expect(items).toHaveText(["Study", "Paid work", "Service"]);

         // Each legend item renders a visible swatch with distinct line texture
         const swatches = await legend.evaluate((el) => {
            const bg = window.getComputedStyle(document.body).backgroundColor;
            return Array.from(el.querySelectorAll("li")).map((li) => {
               const labelText = li.textContent?.trim() || "";
               const labelStyle = window.getComputedStyle(li);
               const strokeEl = li.querySelector("svg path, svg line");
               const strokeStyle = strokeEl ? window.getComputedStyle(strokeEl) : null;
               const rect = strokeEl ? strokeEl.getBoundingClientRect() : null;
               return {
                  labelText,
                  bg,
                  textColor: labelStyle.color,
                  strokeColor: strokeStyle?.stroke || "",
                  dashArray: strokeStyle?.strokeDasharray || "",
                  lineCap: strokeStyle?.strokeLinecap || "",
                  width: rect?.width || 0,
               };
            });
         });

         expect(swatches).toHaveLength(3);

         for (const swatch of swatches) {
            expect(swatch.width, `${swatch.labelText} swatch should have visible width`).toBeGreaterThanOrEqual(16);
            expect(
               contrastRatio(swatch.textColor, swatch.bg),
               `${swatch.labelText} legend text should meet WCAG AA 4.5:1 contrast in ${theme} theme`
            ).toBeGreaterThanOrEqual(4.5);
            expect(
               contrastRatio(swatch.strokeColor, swatch.bg),
               `${swatch.labelText} legend stroke should meet WCAG AA 3:1 non-text contrast in ${theme} theme`
            ).toBeGreaterThanOrEqual(3);
         }

         const [study, work, service] = swatches;
         // Dotted (Study), solid (Paid work), dashed (Service) must be visually distinct
         expect(study.dashArray, "Study swatch should be dotted").not.toBe("none");
         expect(study.lineCap, "Study dots should use round linecap").toBe("round");
         expect(work.dashArray, "Paid work swatch should be solid").toBe("none");
         expect(service.dashArray, "Service swatch should be dashed").not.toBe("none");
         expect(service.dashArray, "Service dashes should differ from Study dots").not.toBe(study.dashArray);
      });
   }
});

test.describe("Career Trace responsive breakpoints", () => {
   for (const width of [1280, 900, 768]) {
      test(`keeps the horizontal Career Trace SVG visible and legible at ${width}px`, async ({ page }) => {
         await page.setViewportSize({ width, height: 800 });
         await page.goto("/");

         const svg = page.locator("#trace .trace__svg");
         const list = page.locator("#trace .trace__list");
         const legend = page.locator("#trace .trace__legend");

         await expect(svg).toBeVisible();
         await expect(list).toBeHidden();
         await expect(legend).toBeVisible();

         // Verify geometry: fits container cleanly, zero clipped labels, zero label collisions
         const geometry = await page.evaluate(() => {
            const fig = document.querySelector("#trace");
            const svgEl = fig.querySelector(".trace__svg");
            const svgRect = svgEl.getBoundingClientRect();
            const figRect = fig.getBoundingClientRect();

            const labels = Array.from(svgEl.querySelectorAll(".trace__labels text")).map((textEl) => {
               const r = textEl.getBoundingClientRect();
               return {
                  text: textEl.textContent?.replace(/\s+/g, " ").trim() || "",
                  left: r.left,
                  right: r.right,
                  top: r.top,
                  bottom: r.bottom,
                  width: r.width,
                  height: r.height,
               };
            });

            const overlaps = [];
            for (let i = 0; i < labels.length; i += 1) {
               for (let j = i + 1; j < labels.length; j += 1) {
                  const a = labels[i];
                  const b = labels[j];
                  const horizOverlap = a.left < b.right - 1 && a.right > b.left + 1;
                  const vertOverlap = a.top < b.bottom - 1 && a.bottom > b.top + 1;
                  if (horizOverlap && vertOverlap) {
                     overlaps.push([a.text, b.text]);
                  }
               }
            }

            const clipped = labels.filter(
               (l) => l.left < svgRect.left - 2 || l.right > svgRect.right + 2 || l.top < svgRect.top - 2
            );

            return {
               svgWidth: svgRect.width,
               svgHeight: svgRect.height,
               figWidth: figRect.width,
               docOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
               labelCount: labels.length,
               overlaps,
               clipped,
            };
         });

         expect(geometry.svgWidth).toBeGreaterThan(width * 0.75);
         expect(geometry.svgWidth).toBeLessThanOrEqual(geometry.figWidth + 1);
         expect(geometry.svgHeight).toBeGreaterThan(100);
         expect(geometry.docOverflow, `page should not horizontally overflow at ${width}px`).toBe(false);
         expect(geometry.labelCount).toBe(8);
         expect(geometry.overlaps, `SVG labels should not overlap at ${width}px`).toEqual([]);
         expect(geometry.clipped, `SVG labels should not clip outside viewBox at ${width}px`).toEqual([]);
      });
   }

   test("switches to the vertical hairline trace without overflow at 375px", async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto("/");

      await expect(page.locator("#trace .trace__svg")).toBeHidden();
      await expect(page.locator("#trace .trace__list")).toBeVisible();
      await expect(page.locator("#trace .trace__legend")).toBeVisible();

      const hasOverflow = await page.evaluate(
         () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(hasOverflow, "375px layout should not horizontally overflow").toBe(false);
   });
});

test.describe("Vertical mobile hairline trace", () => {
   test.use({ viewport: { width: 375, height: 812 } });

   for (const { theme, signalRgb } of [
      { theme: "light", signalRgb: LIGHT_SIGNAL_RGB },
      { theme: "dark", signalRgb: DARK_SIGNAL_RGB },
   ]) {
      test(`renders dotted, solid, and dashed lane hairlines and oxide-red present marker in ${theme} theme`, async ({
         page,
      }) => {
         await page.emulateMedia({ colorScheme: theme });
         await page.goto("/");

         const list = page.locator("#trace .trace__list");
         await expect(list).toBeVisible();

         const items = await list.evaluate((ol) =>
            Array.from(ol.querySelectorAll("li")).map((li) => {
               const link = li.querySelector("a[href]");
               const rail = li.querySelector(".trace__rail");
               const marker = li.querySelector(".trace__marker");
               const railBefore = rail ? window.getComputedStyle(rail, "::before") : null;
               const markerStyle = marker ? window.getComputedStyle(marker) : null;
               const markerAfter = marker ? window.getComputedStyle(marker, "::after") : null;
               const linkRect = link ? link.getBoundingClientRect() : null;
               return {
                  text: li.textContent?.replace(/\s+/g, " ").trim() || "",
                  lane: li.getAttribute("data-lane") || "",
                  href: link?.getAttribute("href") || "",
                  linkHeight: linkRect?.height || 0,
                  railBorderStyle: railBefore?.borderLeftStyle || "",
                  railHeight: rail ? rail.getBoundingClientRect().height : 0,
                  markerBorderColor: markerStyle?.borderTopColor || "",
                  markerBgColor: markerStyle?.backgroundColor || "",
                  markerDotBgColor: markerAfter?.backgroundColor || "",
               };
            })
         );

         expect(items).toHaveLength(EXPECTED_VERTICAL_MILESTONES.length);

         const expectedBorderByLane = {
            study: "dotted",
            work: "solid",
            service: "dashed",
         };

         for (let i = 0; i < EXPECTED_VERTICAL_MILESTONES.length; i += 1) {
            const expected = EXPECTED_VERTICAL_MILESTONES[i];
            const actual = items[i];

            expect(actual.text).toContain(expected.year);
            expect(actual.text).toContain(expected.label);
            expect(actual.href).toBe(expected.href);
            expect(actual.linkHeight, `milestone ${expected.year} touch target should be at least 36px`).toBeGreaterThanOrEqual(
               36
            );
            expect(actual.railHeight, `milestone ${expected.year} rail should be visible`).toBeGreaterThan(10);
            expect(actual.railBorderStyle, `milestone ${expected.year} (${expected.lane}) rail texture`).toBe(
               expectedBorderByLane[expected.lane]
            );

            if (expected.present) {
               expect(actual.markerBorderColor, `present marker outer ring should use oxide-red in ${theme}`).toBe(
                  signalRgb
               );
               expect(actual.markerDotBgColor, `present marker inner dot should use oxide-red in ${theme}`).toBe(
                  signalRgb
               );
            } else {
               expect(actual.markerBorderColor, `non-present node ${expected.year} should not use oxide-red`).not.toBe(
                  signalRgb
               );
            }
         }
      });
   }

   test("clicking vertical mobile trace milestones navigates cleanly to Work, Education, and Service entries", async ({
      page,
   }) => {
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);

      // Representative anchors spanning Education, Service, and Work
      const targets = [
         { year: "2014", href: "#education-polimi" },
         { year: "2016", href: "#work-data-optima-lab" },
         { year: "2021", href: "#work-empirix-infovista" },
         { year: "2023", href: "#work-infovista-aiml" },
         { year: "2025", href: "#service-frimley-library" },
         { year: "2026", href: "#work-infovista-lead" },
      ];

      for (const { year, href } of targets) {
         await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
         const link = page.locator("#trace .trace__list a", { hasText: year });
         await expect(link).toHaveAttribute("href", href);
         await link.click();
         await expectAnchorClearsMasthead(page, href, "h3");
      }
   });
});

test.describe("Career Trace accessibility, reduced motion, no-JS, and print", () => {
   test("SVG accessible title and description stay synchronized with all 8 milestones and 3 textures", async ({
      page,
   }) => {
      await page.goto("/");

      const svg = page.locator("#trace .trace__svg");
      await expect(svg).toHaveAttribute("role", "img");
      await expect(svg).toHaveAttribute("aria-labelledby", "trace-title trace-desc");

      const titleText = await page.locator("#trace-title").textContent();
      const descText = (await page.locator("#trace-desc").textContent())?.replace(/\s+/g, " ").trim() || "";

      expect(titleText).toContain("2014");
      expect(titleText).toContain("2026");

      // Synchronized with three textures and all 8 milestones
      for (const expectedFragment of [
         /three/i,
         /dotted/i,
         /solid/i,
         /dashed/i,
         /2014/,
         /Politecnico di Milano/,
         /2016/,
         /Data Optima Lab/,
         /2018/,
         /Empirix/,
         /2020/,
         /scrum master/i,
         /2021/,
         /Infovista/,
         /tech lead/i,
         /2023/,
         /AI\/ML engineer/i,
         /2025/,
         /Frimley Green Library/,
         /2026/,
         /research and innovation lead engineer/i,
      ]) {
         expect(descText, `trace-desc should include ${expectedFragment}`).toMatch(expectedFragment);
      }
   });

   test("renders immediately in completed state under prefers-reduced-motion: reduce", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto("/");

      const trace = page.locator("#trace");
      await expect(trace).not.toHaveClass(/trace--armed/);
      await expect(trace.locator(".trace__svg")).toBeVisible();
      await expect(trace.locator(".trace__legend")).toBeVisible();

      const completed = await trace.evaluate((fig) => {
         const faded = Array.from(
            fig.querySelectorAll(
               ".trace__fade, .trace__leaders, .trace__node, .trace__label, .trace__note, .trace__present"
            )
         );
         const lines = Array.from(fig.querySelectorAll(".trace__line"));
         return {
            allOpaque: faded.every((el) => Number(window.getComputedStyle(el).opacity) === 1),
            allDrawn: lines.every((el) => parseFloat(window.getComputedStyle(el).strokeDashoffset) === 0),
         };
      });

      expect(completed.allOpaque, "all SVG elements should be immediately opaque under reduced motion").toBe(true);
      expect(completed.allDrawn, "all SVG trace lines should be immediately drawn under reduced motion").toBe(true);
   });

   test("renders completed horizontal trace and legend in light ink-on-paper under print emulation even from Dark theme", async ({
      page,
   }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await page.setViewportSize({ width: 640, height: 900 });
      await page.goto("/");

      // Explicitly switch to Dark theme override (data-theme="dark")
      const toggle = page.locator("[data-theme-toggle]");
      await toggle.click(); // Auto -> Light
      await toggle.click(); // Light -> Dark
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

      // Emulate print at typical printable paper width (~640px)
      await page.emulateMedia({ media: "print" });

      await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
      await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
      await expect(page.locator("#trace .trace__svg")).toBeVisible();
      await expect(page.locator("#trace .trace__list")).toBeHidden();
      await expect(page.locator("#trace .trace__legend")).toBeVisible();

      const printState = await page.locator("#trace").evaluate((fig) => {
         const faded = Array.from(
            fig.querySelectorAll(
               ".trace__fade, .trace__leaders, .trace__node, .trace__label, .trace__note, .trace__present"
            )
         );
         const lines = Array.from(fig.querySelectorAll(".trace__line"));
         return {
            allOpaque: faded.every((el) => Number(window.getComputedStyle(el).opacity) === 1),
            allDrawn: lines.every((el) => parseFloat(window.getComputedStyle(el).strokeDashoffset) === 0),
         };
      });

      expect(printState.allOpaque, "all SVG labels and nodes should be opaque in print").toBe(true);
      expect(printState.allDrawn, "all SVG trace lines should be fully drawn in print").toBe(true);
   });
});

test.describe("Vertical mobile trace with JavaScript disabled", () => {
   test.use({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });

   test("renders vertical hairline trace and legend immediately and navigates anchors without JS", async ({ page }) => {
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);

      await expect(page.locator("#trace .trace__svg")).toBeHidden();
      await expect(page.locator("#trace .trace__list")).toBeVisible();
      await expect(page.locator("#trace .trace__legend")).toBeVisible();

      const serviceLink = page.locator('#trace .trace__list a[href="#service-frimley-library"]');
      await expect(serviceLink).toBeVisible();
      await serviceLink.click();
      await expectAnchorClearsMasthead(page, "#service-frimley-library", "h3");
   });
});
