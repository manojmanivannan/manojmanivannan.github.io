import { expect, test } from "@playwright/test";
import { expectAnchorClearsMasthead } from "./helpers.mjs";

const LIGHT_SIGNAL_RGB = "rgb(176, 49, 27)";
const DARK_SIGNAL_RGB = "rgb(223, 95, 60)";
const LIGHT_PAPER_LIFT_RGB = "rgb(244, 245, 242)";
const DARK_PAPER_LIFT_RGB = "rgb(28, 33, 30)";

const EXPECTED_MILESTONES = [
   {
      year: "2014",
      labelMatch: /MSc Energy Engineering.*Politecnico di Milano/i,
      target: "#education-polimi",
      span: "Sept 2014 – Oct 2017",
      lane: "study",
   },
   {
      year: "2016",
      labelMatch: /Research assistant.*Data Optima Lab/i,
      target: "#work-data-optima-lab",
      span: "Oct 2016 – Oct 2017",
      lane: "study",
   },
   {
      year: "2018",
      labelMatch: /Data analyst.*Empirix/i,
      target: "#work-empirix-infovista",
      span: "Feb 2018 – Apr 2021",
      lane: "work",
   },
   {
      year: "2020",
      labelMatch: /Scrum master/i,
      target: "#work-empirix-infovista",
      span: "2020 – Mar 2023",
      lane: "work",
   },
   {
      year: "2021",
      labelMatch: /Tech lead.*Infovista/i,
      target: "#work-empirix-infovista",
      span: "Apr 2021 – Mar 2023",
      lane: "work",
   },
   {
      year: "2023",
      labelMatch: /AI\/ML engineer.*Infovista/i,
      target: "#work-infovista-aiml",
      span: "Mar 2023 – May 2026",
      lane: "work",
   },
   {
      year: "2025",
      labelMatch: /Digital support volunteer.*Frimley Green Library/i,
      target: "#service-frimley-library",
      span: "May 2025 – present",
      lane: "service",
   },
   {
      year: "2026",
      labelMatch: /Research & innovation lead engineer/i,
      target: "#work-infovista-lead",
      span: "May 2026 – present",
      lane: "work",
   },
];

async function tabToFirstMilestone(page) {
   await page.locator("[data-theme-toggle]").focus();
   for (let step = 0; step < 10; step += 1) {
      await page.keyboard.press("Tab");
      const insideSvg = await page.evaluate(() =>
         Boolean(document.activeElement && document.activeElement.closest("#trace .trace__svg"))
      );
      if (insideSvg) return;
   }
   throw new Error("Could not reach first SVG Career Trace milestone via Tab");
}

test.describe("Interactive Career Trace milestones", () => {
   test.use({ viewport: { width: 1280, height: 800 } });

   for (const { theme, signalRgb } of [
      { theme: "light", signalRgb: LIGHT_SIGNAL_RGB },
      { theme: "dark", signalRgb: DARK_SIGNAL_RGB },
   ]) {
      test(`exposes all 8 SVG milestones as keyboard-focusable controls with metadata and visible focus ring in ${theme} theme`, async ({
         page,
      }) => {
         await page.emulateMedia({ colorScheme: theme });
         await page.goto("/");

         const milestones = page.locator("#trace .trace__svg a[data-target]");
         await expect(milestones).toHaveCount(EXPECTED_MILESTONES.length);

         // Tab into the first SVG milestone, then Tab through all 8 in chronological order
         await tabToFirstMilestone(page);

         for (let i = 0; i < EXPECTED_MILESTONES.length; i += 1) {
            const expected = EXPECTED_MILESTONES[i];
            if (i > 0) {
               await page.keyboard.press("Tab");
            }

            const focused = await page.evaluate(() => {
               const el = document.activeElement;
               if (!el) return null;
               const style = window.getComputedStyle(el);
               const ring = el.querySelector(".trace__focus-ring");
               const ringStyle = ring ? window.getComputedStyle(ring) : null;
               const rect = el.getBoundingClientRect();
               const targetSel = el.getAttribute("data-target") || "";
               const targetExists = Boolean(targetSel && document.querySelector(targetSel));
               return {
                  tag: el.tagName.toLowerCase(),
                  inSvg: Boolean(el.closest("#trace .trace__svg")),
                  ariaLabel: el.getAttribute("aria-label") || "",
                  href: el.getAttribute("href") || "",
                  dataTarget: targetSel,
                  dataSpan: el.getAttribute("data-span") || "",
                  dataSummary: el.getAttribute("data-summary") || "",
                  targetExists,
                  matchesFocusVisible: el.matches(":focus-visible"),
                  outlineStyle: style.outlineStyle,
                  outlineColor: style.outlineColor,
                  outlineWidth: parseFloat(style.outlineWidth) || 0,
                  ringOpacity: ringStyle ? Number(ringStyle.opacity) : 0,
                  ringStroke: ringStyle ? ringStyle.stroke : "",
                  width: rect.width,
                  height: rect.height,
               };
            });

            expect(focused, `milestone ${expected.year} should receive keyboard focus`).not.toBeNull();
            expect(focused.inSvg, `milestone ${expected.year} should be inside .trace__svg`).toBe(true);
            expect(focused.tag).toBe("a");
            expect(focused.ariaLabel).toContain(expected.year);
            expect(focused.ariaLabel).toMatch(expected.labelMatch);
            expect(focused.href).toBe(expected.target);
            expect(focused.dataTarget).toBe(expected.target);
            expect(focused.dataSpan).toBe(expected.span);
            expect(focused.dataSummary.length).toBeGreaterThan(15);
            expect(focused.targetExists, `target ${expected.target} must exist on page`).toBe(true);
            expect(focused.width, `milestone ${expected.year} target width >= 24px`).toBeGreaterThanOrEqual(24);
            expect(focused.height, `milestone ${expected.year} target height >= 24px`).toBeGreaterThanOrEqual(24);

            // Visible focus indicator using the design's oxide-red signal token
            const hasVisibleOutline =
               focused.outlineStyle !== "none" && focused.outlineWidth >= 2 && focused.outlineColor === signalRgb;
            const hasVisibleRing = focused.ringOpacity === 1 && focused.ringStroke === signalRgb;
            expect(
               hasVisibleOutline || hasVisibleRing,
               `milestone ${expected.year} should render a visible oxide-red focus indicator in ${theme} theme`
            ).toBe(true);
         }
      });
   }

   for (const { theme, signalRgb } of [
      { theme: "light", signalRgb: LIGHT_SIGNAL_RGB },
      { theme: "dark", signalRgb: DARK_SIGNAL_RGB },
   ]) {
      test(`pointer hover highlights only the matching lane segment and updates polite readout without stale state in ${theme} theme`, async ({
         page,
      }) => {
         await page.emulateMedia({ colorScheme: theme });
         await page.goto("/");

         const readout = page.locator('#trace [aria-live="polite"]');
         await expect(readout).toBeVisible();
         const idleText = (await readout.textContent())?.trim() || "";
         expect(idleText).not.toBe("");

         const getSegmentStates = () =>
            page.evaluate(() =>
               Array.from(document.querySelectorAll("#trace .trace__svg [data-segment]")).map((seg) => {
                  const s = window.getComputedStyle(seg);
                  return {
                     id: seg.getAttribute("data-segment"),
                     opacity: Number(s.opacity),
                     stroke: s.stroke,
                     dashArray: s.strokeDasharray,
                  };
               })
            );

         // Initially no segment is highlighted
         const initialSegments = await getSegmentStates();
         expect(initialSegments).toHaveLength(EXPECTED_MILESTONES.length);
         expect(initialSegments.every((seg) => seg.opacity === 0)).toBe(true);

         // Hover across study (2014), work (2023), and service (2025) milestones sequentially
         const sequence = [EXPECTED_MILESTONES[0], EXPECTED_MILESTONES[5], EXPECTED_MILESTONES[6]];
         let previousSpan = null;

         for (const milestone of sequence) {
            const control = page.locator(`#trace .trace__svg a[data-milestone="${milestone.year}"]`);
            const expectedSummary = (await control.getAttribute("data-summary")) || "";

            await control.hover();

            await expect(readout).toContainText(milestone.span);
            await expect(readout).toContainText(expectedSummary);
            if (previousSpan && previousSpan !== milestone.span) {
               await expect(readout).not.toContainText(previousSpan);
            }

            await expect
               .poll(async () => {
                  const segs = await getSegmentStates();
                  const active = segs.filter((s) => s.opacity > 0.9);
                  return active.map((s) => ({ id: s.id, stroke: s.stroke }));
               })
               .toEqual([{ id: milestone.year, stroke: signalRgb }]);

            previousSpan = milestone.span;
         }

         // Moving pointer away clears active highlights and restores idle readout
         await page.locator("#hero-name").hover();
         await expect
            .poll(async () => {
               const segs = await getSegmentStates();
               return segs.filter((s) => s.opacity > 0.01).length;
            })
            .toBe(0);
         await expect(readout).toHaveText(idleText);
      });
   }

   test("keyboard focus highlights the active segment, updates polite readout, and clears cleanly on blur", async ({
      page,
   }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto("/");

      const readout = page.locator('#trace [aria-live="polite"]');
      const idleText = (await readout.textContent())?.trim() || "";

      await tabToFirstMilestone(page);

      for (let i = 0; i < EXPECTED_MILESTONES.length; i += 1) {
         const milestone = EXPECTED_MILESTONES[i];
         if (i > 0) {
            await page.keyboard.press("Tab");
         }
         const control = page.locator(`#trace .trace__svg a[data-milestone="${milestone.year}"]`);
         const expectedSummary = (await control.getAttribute("data-summary")) || "";

         await expect(readout).toContainText(milestone.span);
         await expect(readout).toContainText(expectedSummary);

         await expect
            .poll(() =>
               page.evaluate(() =>
                  Array.from(document.querySelectorAll("#trace .trace__svg [data-segment]"))
                     .filter((seg) => Number(window.getComputedStyle(seg).opacity) > 0.9)
                     .map((seg) => seg.getAttribute("data-segment"))
               )
            )
            .toEqual([milestone.year]);
      }

      // Tabbing past the last milestone clears active segment and restores idle readout
      await page.keyboard.press("Tab");
      await expect
         .poll(() =>
            page.evaluate(() =>
               Array.from(document.querySelectorAll("#trace .trace__svg [data-segment]")).filter(
                  (seg) => Number(window.getComputedStyle(seg).opacity) > 0.01
               ).length
            )
         )
         .toBe(0);
      await expect(readout).toHaveText(idleText);
   });

   for (const { theme, signalRgb, paperLiftRgb } of [
      { theme: "light", signalRgb: LIGHT_SIGNAL_RGB, paperLiftRgb: LIGHT_PAPER_LIFT_RGB },
      { theme: "dark", signalRgb: DARK_SIGNAL_RGB, paperLiftRgb: DARK_PAPER_LIFT_RGB },
   ]) {
      test(`clicking SVG milestones jumps below sticky masthead and applies a momentary token highlight in ${theme} theme`, async ({
         page,
      }) => {
         await page.emulateMedia({ colorScheme: theme });
         await page.goto("/");
         await page.evaluate(() => document.fonts.ready);

         const targets = [
            { year: "2014", target: "#education-polimi" },
            { year: "2023", target: "#work-infovista-aiml" },
            { year: "2025", target: "#service-frimley-library" },
            { year: "2026", target: "#work-infovista-lead" },
         ];

         const getHighlightedEntries = () =>
            page.evaluate(
               ({ liftRgb, sigRgb }) =>
                  Array.from(document.querySelectorAll("article.role[id]"))
                     .map((article) => {
                        const style = window.getComputedStyle(article);
                        const before = window.getComputedStyle(article, "::before");
                        const hasLift = style.backgroundColor === liftRgb;
                        const hasSignalAccent =
                           before.backgroundColor === sigRgb && Number(before.opacity) > 0.9;
                        return {
                           id: "#" + article.id,
                           highlighted: hasLift && hasSignalAccent,
                        };
                     })
                     .filter((entry) => entry.highlighted)
                     .map((entry) => entry.id),
               { liftRgb: paperLiftRgb, sigRgb: signalRgb }
            );

         for (const { year, target } of targets) {
            await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
            await page.locator(`#trace .trace__svg a[data-milestone="${year}"]`).click();
            await expectAnchorClearsMasthead(page, target, "h3");

            const hash = await page.evaluate(() => window.location.hash);
            expect(hash).toBe(target);

            // Only the navigated target entry carries the momentary highlight
            await expect.poll(getHighlightedEntries).toEqual([target]);
         }

         // Momentary highlight clears automatically without leaving stale state
         await expect.poll(getHighlightedEntries, { timeout: 4000 }).toEqual([]);
      });
   }

   test("pressing Enter on a keyboard-focused SVG milestone navigates below the sticky masthead and highlights the target", async ({
      page,
   }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);

      const milestone = page.locator('#trace .trace__svg a[data-milestone="2016"]');
      await milestone.focus();
      await page.keyboard.press("Enter");

      await expectAnchorClearsMasthead(page, "#work-data-optima-lab", "h3");
      expect(await page.evaluate(() => window.location.hash)).toBe("#work-data-optima-lab");

      await expect
         .poll(() =>
            page.evaluate(() => {
               const el = document.querySelector("#work-data-optima-lab");
               const style = window.getComputedStyle(el);
               const before = window.getComputedStyle(el, "::before");
               return {
                  bg: style.backgroundColor,
                  accent: before.backgroundColor,
                  accentOpacity: Number(before.opacity),
               };
            })
         )
         .toEqual({
            bg: LIGHT_PAPER_LIFT_RGB,
            accent: LIGHT_SIGNAL_RGB,
            accentOpacity: 1,
         });
   });

   test("interleaving keyboard focus and pointer hover never leaks stale segment or readout state", async ({
      page,
   }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto("/");

      const readout = page.locator('#trace [aria-live="polite"]');
      const node2014 = page.locator('#trace .trace__svg a[data-milestone="2014"]');
      const label2023 = page.locator('#trace .trace__svg .trace__labels text[data-milestone="2023"]');

      const activeSegments = () =>
         page.evaluate(() =>
            Array.from(document.querySelectorAll("#trace .trace__svg [data-segment]"))
               .filter((seg) => Number(window.getComputedStyle(seg).opacity) > 0.9)
               .map((seg) => seg.getAttribute("data-segment"))
         );

      // Focus 2014 via keyboard
      await tabToFirstMilestone(page);
      await expect(node2014).toBeFocused();
      await expect(readout).toContainText("Sept 2014 – Oct 2017");
      await expect.poll(activeSegments).toEqual(["2014"]);

      // Hover 2023 text label while 2014 still holds focus -> only 2023 is active
      await label2023.hover();
      await expect(readout).toContainText("Mar 2023 – May 2026");
      await expect(readout).not.toContainText("Sept 2014 – Oct 2017");
      await expect.poll(activeSegments).toEqual(["2023"]);

      // Leaving pointer restores the focused 2014 state without leaving 2023 active
      await page.locator("#hero-name").hover();
      await expect(readout).toContainText("Sept 2014 – Oct 2017");
      await expect(readout).not.toContainText("Mar 2023 – May 2026");
      await expect.poll(activeSegments).toEqual(["2014"]);
   });

   test("under prefers-reduced-motion: reduce, settles immediately and performs instant anchor jumps", async ({
      page,
   }) => {
      await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);

      // Immediately settled without draw-in animation (observable visual state: all nodes, labels, and base paths visible at opacity 1)
      const settled = await page.locator("#trace .trace__svg").evaluate((svg) => {
         function effectiveOpacity(el) {
            let opacity = 1;
            for (let cur = el; cur && cur !== svg; cur = cur.parentElement) {
               opacity *= Number(window.getComputedStyle(cur).opacity);
            }
            return opacity;
         }

         const milestoneNodes = Array.from(svg.querySelectorAll("a[data-milestone]"));
         const labels = Array.from(svg.querySelectorAll("text"));
         const basePaths = Array.from(svg.querySelectorAll("path:not([data-segment])"));
         return {
            milestoneCount: milestoneNodes.length,
            allMilestonesOpaque: milestoneNodes.every((node) => {
               const visibleCircles = Array.from(node.querySelectorAll("circle")).filter((c) => {
                  const cs = window.getComputedStyle(c);
                  const hasVisiblePaint =
                     (cs.fill !== "none" && cs.fill !== "rgba(0, 0, 0, 0)") || cs.stroke !== "none";
                  return hasVisiblePaint && cs.pointerEvents !== "none";
               });
               return (
                  visibleCircles.length > 0 &&
                  visibleCircles.every((c) => effectiveOpacity(c) === 1)
               );
            }),
            allLabelsOpaque: labels.length >= 16 && labels.every((el) => effectiveOpacity(el) === 1),
            allBasePathsDrawn:
               basePaths.length > 0 &&
               basePaths.every((el) => {
                  const cs = window.getComputedStyle(el);
                  return effectiveOpacity(el) === 1 && parseFloat(cs.strokeDashoffset) === 0;
               }),
            scrollBehavior: window.getComputedStyle(document.documentElement).scrollBehavior,
         };
      });

      expect(settled).toEqual({
         milestoneCount: EXPECTED_MILESTONES.length,
         allMilestonesOpaque: true,
         allLabelsOpaque: true,
         allBasePathsDrawn: true,
         scrollBehavior: "auto",
      });

      // Click jump completes immediately (settle: false) and applies highlight right away
      await page.locator('#trace .trace__svg a[data-milestone="2025"]').click();
      await expectAnchorClearsMasthead(page, "#service-frimley-library", "h3", { settle: false });

      const instantClickHighlight = await page.evaluate(() => {
         const el = document.querySelector("#service-frimley-library");
         return {
            bg: window.getComputedStyle(el).backgroundColor,
            accent: window.getComputedStyle(el, "::before").backgroundColor,
         };
      });
      expect(instantClickHighlight).toEqual({
         bg: LIGHT_PAPER_LIFT_RGB,
         accent: LIGHT_SIGNAL_RGB,
      });

      // Keyboard Enter jump also completes immediately (settle: false)
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      const node2023 = page.locator('#trace .trace__svg a[data-milestone="2023"]');
      await node2023.focus();
      await page.keyboard.press("Enter");
      await expectAnchorClearsMasthead(page, "#work-infovista-aiml", "h3", { settle: false });
   });

   test("hides interactive readout chrome under print media while keeping completed trace visible", async ({
      page,
   }) => {
      await page.goto("/");
      await page.emulateMedia({ media: "print" });

      await expect(page.locator("#trace .trace__svg")).toBeVisible();
      await expect(page.locator("#trace .trace__legend")).toBeVisible();
      await expect(page.locator('#trace [aria-live="polite"]')).toBeHidden();
   });
});

test.describe("Mobile Career Trace hover readout & single source of truth", () => {
   test.use({ viewport: { width: 375, height: 812 } });

   test("hovering mobile vertical trace milestones updates the polite readout from canonical milestone metadata and clears on leave", async ({
      page,
   }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto("/");

      const list = page.locator("#trace .trace__list");
      const readout = page.locator('#trace [aria-live="polite"]');
      await expect(list).toBeVisible();
      await expect(readout).toBeVisible();
      const idleText = (await readout.textContent())?.trim() || "";
      expect(idleText).not.toBe("");

      // Mobile links do not duplicate canonical data-span/data-summary/data-target metadata
      const duplicateAttrCount = await list.locator("a[data-span], a[data-summary], a[data-target]").count();
      expect(duplicateAttrCount).toBe(0);

      const sequence = [EXPECTED_MILESTONES[0], EXPECTED_MILESTONES[5], EXPECTED_MILESTONES[6]];
      let previousSpan = null;

      for (const milestone of sequence) {
         const canonical = page.locator(`#trace .trace__svg a[data-milestone="${milestone.year}"]`);
         const expectedSummary = (await canonical.getAttribute("data-summary")) || "";
         const mobileLink = list.locator(`a[data-milestone="${milestone.year}"]`);

         await mobileLink.hover();
         await expect(readout).toContainText(milestone.span);
         await expect(readout).toContainText(expectedSummary);
         if (previousSpan && previousSpan !== milestone.span) {
            await expect(readout).not.toContainText(previousSpan);
         }
         previousSpan = milestone.span;
      }

      // Leaving mobile trace list restores idle readout cleanly
      await page.locator("#hero-name").hover();
      await expect(readout).toHaveText(idleText);
   });
});

test.describe("Interactive Career Trace progressive enhancement (no JS)", () => {
   test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });

   test("SVG milestone links navigate cleanly below sticky masthead and hide JS-only readout without JavaScript", async ({
      page,
   }) => {
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);

      await expect(page.locator('#trace [aria-live="polite"]')).toBeHidden();

      const milestone = page.locator('#trace .trace__svg a[href="#education-polimi"]');
      await expect(milestone).toBeVisible();
      await milestone.click();
      await expectAnchorClearsMasthead(page, "#education-polimi", "h3");

      // Mobile vertical trace anchors also stay visible & usable while readout remains hidden
      await page.setViewportSize({ width: 375, height: 812 });
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await expect(page.locator('#trace [aria-live="polite"]')).toBeHidden();
      const mobileLink = page.locator('#trace .trace__list a[href="#service-frimley-library"]');
      await expect(mobileLink).toBeVisible();
      await mobileLink.click();
      await expectAnchorClearsMasthead(page, "#service-frimley-library", "h3");
   });
});
