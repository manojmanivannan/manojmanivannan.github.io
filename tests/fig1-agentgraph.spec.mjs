import { expect, test } from "@playwright/test";
import { contrastRatio } from "./helpers.mjs";

const EXPECTED_COMPONENTS = [
   "React Canvas / Chat UI",
   "FastAPI",
   "ws/conversations/:id/run",
   "BackgroundRunWorker",
   "ConversationRunCoordinator",
   "CanvasRunner",
   "Docker Sandbox",
   "llm-sandbox",
   "DSPy",
   "StreamingReAct Loop",
   "PostgreSQL +",
   "pgvector",
   "mem0 + Qdrant",
   "MLflow Tracing",
];

const EXPECTED_STEPS = [
   { n: 1, title: "Connect / Start / Reconnect" },
   { n: 2, title: "Create / Retrieve Durable Run" },
   { n: 3, title: "Kick Worker & Subscribe" },
   { n: 4, title: "Claim Lease & Fetch Graph" },
   { n: 5, title: "Delegate to coordinator" },
   { n: 6, title: "Initialize Runner" },
   { n: 7, title: "Sandboxed Tool Execution" },
   { n: 8, title: "Save Binary Plots" },
   { n: 9, title: "Multi-turn Agent Logic" },
   { n: 10, title: "Embeddings / RAG / Memory" },
   { n: 11, title: "Log Traces & Metrics" },
   { n: 12, title: "Persist Run Events & Messages" },
   { n: 13, title: "Publish to Event Broker" },
   { n: 14, title: "Stream Live & Replay Events" },
];

test.describe("Fig. 1 — AgentGraph Studio inline SVG plate", () => {
   test("renders as a crisp theme-aware inline SVG with all 10 components, 14 steps, zero clipping/overlap, and AA contrast in Light and Dark themes", async ({
      page,
   }) => {
      for (const scheme of ["light", "dark"]) {
         await page.emulateMedia({ colorScheme: scheme });
         await page.setViewportSize({ width: 1280, height: 900 });
         await page.goto("/");

         const fig1 = page.locator("#figures figure.figure").first();
         const trigger = fig1.locator(".plate__button");
         await expect(trigger).toBeVisible();
         await expect(trigger.locator("img")).toHaveCount(0);

         const svg = trigger.locator("svg");
         await expect(svg).toBeVisible();
         await expect(svg).toHaveAttribute("role", "img");

         const svgBox = await svg.boundingBox();
         expect(svgBox).not.toBeNull();
         expect(svgBox.width).toBeGreaterThan(500);
         expect(svgBox.height).toBeGreaterThan(350);

         const svgText = await svg.evaluate((el) => el.textContent.replace(/\s+/g, " ").trim());
         for (const componentLabel of EXPECTED_COMPONENTS) {
            expect(svgText, `missing component text "${componentLabel}" in ${scheme}`).toContain(
               componentLabel
            );
         }
         for (const step of EXPECTED_STEPS) {
            expect(svgText, `missing step ${step.n} label in ${scheme}`).toContain(
               `${step.n}.`
            );
            for (const word of step.title.split(" ")) {
               expect(svgText, `missing word "${word}" from step ${step.n} in ${scheme}`).toContain(
                  word
               );
            }
         }

         const geometry = await svg.evaluate((el) => {
            const svgRect = el.getBoundingClientRect();
            const plateRect = el.closest(".plate").getBoundingClientRect();
            const plateBg = window.getComputedStyle(el.closest(".plate")).backgroundColor;
            const boxes = [];

            const nodeEls = Array.from(el.querySelectorAll("[data-arch-node]"));
            const edgePillEls = Array.from(el.querySelectorAll("[data-arch-step-label]"));
            const textEls = Array.from(el.querySelectorAll("text"));

            for (const node of nodeEls) {
               const shape = node.querySelector("rect, path");
               const r = shape.getBoundingClientRect();
               boxes.push({ kind: "node", id: node.getAttribute("data-arch-node"), rect: r });
            }

            for (const pill of edgePillEls) {
               const shape = pill.querySelector("rect");
               const r = shape.getBoundingClientRect();
               boxes.push({ kind: "step", id: pill.getAttribute("data-arch-step-label"), rect: r });
            }

            const clippedTexts = [];
            for (const textEl of textEls) {
               const r = textEl.getBoundingClientRect();
               if (r.width === 0 || r.height === 0) continue;
               const outsideSvg =
                  r.left < svgRect.left - 1 ||
                  r.right > svgRect.right + 1 ||
                  r.top < svgRect.top - 1 ||
                  r.bottom > svgRect.bottom + 1;
               if (outsideSvg) {
                  clippedTexts.push(textEl.textContent.trim());
               }
               const parentContainer = textEl.closest("[data-arch-node], [data-arch-step-label]");
               if (parentContainer) {
                  const boxShape = parentContainer.querySelector("rect, path");
                  const boxR = boxShape.getBoundingClientRect();
                  const overflowsContainer =
                     r.left < boxR.left - 1 ||
                     r.right > boxR.right + 1 ||
                     r.top < boxR.top - 1 ||
                     r.bottom > boxR.bottom + 1;
                  if (overflowsContainer) {
                     clippedTexts.push(`overflow:${textEl.textContent.trim()}`);
                  }
               }
            }

            const overlaps = [];
            for (let i = 0; i < boxes.length; i += 1) {
               for (let j = i + 1; j < boxes.length; j += 1) {
                  const a = boxes[i].rect;
                  const b = boxes[j].rect;
                  const intersects =
                     a.left < b.right - 1 &&
                     a.right > b.left + 1 &&
                     a.top < b.bottom - 1 &&
                     a.bottom > b.top + 1;
                  if (intersects) {
                     overlaps.push(`${boxes[i].kind}:${boxes[i].id} <-> ${boxes[j].kind}:${boxes[j].id}`);
                  }
               }
            }

            const firstNodeFill = window.getComputedStyle(
               nodeEls[0].querySelector("rect, path")
            ).fill;
            const firstNodeTextFill = window.getComputedStyle(
               nodeEls[0].querySelector("text")
            ).fill;
            const firstStepPillFill = window.getComputedStyle(
               edgePillEls[0].querySelector("rect")
            ).fill;
            const firstStepTextFill = window.getComputedStyle(
               edgePillEls[0].querySelector("text")
            ).fill;

            return {
               nodeCount: nodeEls.length,
               stepLabelCount: edgePillEls.length,
               clippedTexts,
               overlaps,
               plateBg,
               firstNodeFill,
               firstNodeTextFill,
               firstStepPillFill,
               firstStepTextFill,
               svgInsidePlate:
                  svgRect.left >= plateRect.left - 1 && svgRect.right <= plateRect.right + 1,
            };
         });

         expect(geometry.nodeCount).toBe(10);
         expect(geometry.stepLabelCount).toBe(14);
         expect(geometry.svgInsidePlate).toBe(true);
         expect(geometry.clippedTexts, `clipped text in ${scheme}`).toEqual([]);
         expect(geometry.overlaps, `overlapping boxes in ${scheme}`).toEqual([]);

         // Token-driven fills and WCAG AA contrast in both Light and Dark themes
         const expectedPaper = scheme === "light" ? "rgb(236, 238, 235)" : "rgb(20, 25, 23)";
         const expectedInk = scheme === "light" ? "rgb(20, 23, 28)" : "rgb(233, 236, 231)";
         expect(geometry.firstNodeFill).toBe(expectedPaper);
         expect(geometry.firstNodeTextFill).toBe(expectedInk);

         const nodeContrast = contrastRatio(geometry.firstNodeTextFill, geometry.firstNodeFill);
         expect(nodeContrast, `node contrast in ${scheme}`).toBeGreaterThanOrEqual(4.5);

         const stepContrast = contrastRatio(geometry.firstStepTextFill, geometry.firstStepPillFill);
         expect(stepContrast, `step label contrast in ${scheme}`).toBeGreaterThanOrEqual(4.5);
      }
   });

   test("stepper controls highlight active nodes/edges in oxide red, dim inactive paths, and update step caption on pointer hover and click", async ({
      page,
   }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto("/");

      const fig1 = page.locator("#figures figure.figure").first();
      const plateButton = fig1.locator(".plate__button");
      const toolbar = fig1.getByRole("toolbar", { name: /execution stages/i });
      await expect(toolbar).toBeVisible();

      // Stepper controls must NEVER be nested inside .plate__button
      await expect(plateButton.locator("button")).toHaveCount(0);

      const stepButtons = toolbar.getByRole("button");
      await expect(stepButtons).toHaveCount(15);

      const allBtn = toolbar.getByRole("button", { name: /^All$/i });
      const step7Btn = toolbar.getByRole("button", { name: /Step 7:/i });
      const step10Btn = toolbar.getByRole("button", { name: /Step 10:/i });
      const caption = fig1.getByRole("status");

      await expect(allBtn).toHaveAttribute("aria-pressed", "true");
      await expect(step7Btn).toHaveAttribute("aria-pressed", "false");
      await expect(caption).toContainText(/all 14 stages/i);

      // Target size check (>= 24x24 CSS px per WCAG 2.5.8)
      const btnBox = await step7Btn.boundingBox();
      expect(btnBox.width).toBeGreaterThanOrEqual(24);
      expect(btnBox.height).toBeGreaterThanOrEqual(24);

      const svg = plateButton.locator("svg");
      const edge7Path = svg.locator('[data-arch-step="7"] path');
      const edge1 = svg.locator('[data-arch-step="1"]');
      const nodeRunner = svg.locator('[data-arch-node="runner"]');
      const nodeSandbox = svg.locator('[data-arch-node="sandbox"]');
      const nodeMlflow = svg.locator('[data-arch-node="mlflow"]');

      // Hovering step 7 previews active path in oxide red and dims inactive paths
      await step7Btn.hover();
      await expect(edge7Path).toHaveCSS("stroke", "rgb(176, 49, 27)");
      await expect(nodeRunner.locator("rect")).toHaveCSS("stroke", "rgb(176, 49, 27)");
      await expect(nodeSandbox.locator("rect")).toHaveCSS("stroke", "rgb(176, 49, 27)");
      await expect(nodeRunner).toHaveCSS("opacity", "1");
      expect(Number(await nodeMlflow.evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(0.5);
      expect(Number(await edge1.evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(0.5);
      await expect(caption).toContainText(/Step 7 of 14/i);
      await expect(caption).toContainText(/Sandboxed Tool Execution/i);

      // Leaving the toolbar reverts preview to the pinned resting state (All)
      await fig1.locator("figcaption").hover();
      await expect(nodeMlflow).toHaveCSS("opacity", "1");
      await expect(edge1).toHaveCSS("opacity", "1");
      await expect(caption).toContainText(/all 14 stages/i);

      // Clicking step 10 pins selection so moving the pointer away preserves the highlight
      await step10Btn.click();
      await expect(step10Btn).toHaveAttribute("aria-pressed", "true");
      await expect(allBtn).toHaveAttribute("aria-pressed", "false");

      await fig1.locator("figcaption").hover();
      const edge10Path = svg.locator('[data-arch-step="10"] path');
      const nodeDspy = svg.locator('[data-arch-node="dspy"]');
      const nodeQdrant = svg.locator('[data-arch-node="qdrant"]');
      await expect(edge10Path).toHaveCSS("stroke", "rgb(176, 49, 27)");
      await expect(nodeDspy.locator("rect")).toHaveCSS("stroke", "rgb(176, 49, 27)");
      await expect(nodeQdrant.locator("path").first()).toHaveCSS("stroke", "rgb(176, 49, 27)");
      expect(Number(await nodeRunner.evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(0.5);
      await expect(caption).toContainText(/Step 10 of 14/i);
      await expect(caption).toContainText(/Embeddings \/ RAG \/ Memory/i);

      // Clicking All restores the resting full diagram
      await allBtn.click();
      await expect(allBtn).toHaveAttribute("aria-pressed", "true");
      await expect(step10Btn).toHaveAttribute("aria-pressed", "false");
      await expect(nodeRunner).toHaveCSS("opacity", "1");
      await expect(edge1).toHaveCSS("opacity", "1");
      await expect(caption).toContainText(/all 14 stages/i);
   });

   test("stepper reserves oxide-red accent strictly for active numbered steps and maintains WCAG AA contrast in Light and Dark themes", async ({
      page,
   }) => {
      for (const { scheme, inkRgb, paperRgb, liftRgb, signalRgb } of [
         {
            scheme: "light",
            inkRgb: "rgb(20, 23, 28)",
            paperRgb: "rgb(236, 238, 235)",
            liftRgb: "rgb(244, 245, 242)",
            signalRgb: "rgb(176, 49, 27)",
         },
         {
            scheme: "dark",
            inkRgb: "rgb(233, 236, 231)",
            paperRgb: "rgb(20, 25, 23)",
            liftRgb: "rgb(28, 33, 30)",
            signalRgb: "rgb(223, 95, 60)",
         },
      ]) {
         await page.emulateMedia({ colorScheme: scheme });
         await page.setViewportSize({ width: 1280, height: 900 });
         await page.goto("/");

         const fig1 = page.locator("#figures figure.figure").first();
         const toolbar = fig1.getByRole("toolbar", { name: /execution stages/i });
         const allBtn = toolbar.getByRole("button", { name: /^All$/i });
         const step7Btn = toolbar.getByRole("button", { name: /Step 7:/i });

         // Resting "All" button uses restrained editorial ink styling (no --signal fill or border)
         await expect(allBtn).toHaveAttribute("aria-pressed", "true");
         const allStyles = await allBtn.evaluate((el) => {
            const cs = getComputedStyle(el);
            const plateBg = getComputedStyle(el.closest(".plate")).backgroundColor;
            return {
               color: cs.color,
               bg: cs.backgroundColor,
               borderBottomColor: cs.borderBottomColor,
               plateBg,
            };
         });

         expect(allStyles.color, `${scheme}: resting All text uses --ink`).toBe(inkRgb);
         expect(allStyles.borderBottomColor, `${scheme}: resting All border uses --ink`).toBe(inkRgb);
         expect(allStyles.bg, `${scheme}: resting All does not use solid --signal fill`).not.toBe(signalRgb);
         const effectiveAllBg =
            allStyles.bg === "rgba(0, 0, 0, 0)" || allStyles.bg === "transparent"
               ? allStyles.plateBg
               : allStyles.bg;
         expect(effectiveAllBg, `${scheme}: resting All sits on plate/paper surface`).toBe(liftRgb);
         expect(
            contrastRatio(allStyles.color, effectiveAllBg),
            `${scheme}: resting All button contrast >= 4.5`
         ).toBeGreaterThanOrEqual(4.5);

         // Activating a numbered step applies restrained --signal redline accent with WCAG AA text contrast
         await step7Btn.click();
         await expect(step7Btn).toHaveAttribute("aria-pressed", "true");
         await expect(step7Btn).toHaveCSS("background-color", paperRgb);
         await expect(step7Btn).toHaveCSS("color", inkRgb);
         await expect(step7Btn).toHaveCSS("border-bottom-color", signalRgb);

         const stepStyles = await step7Btn.evaluate((el) => {
            const cs = getComputedStyle(el);
            return {
               color: cs.color,
               bg: cs.backgroundColor,
               boxShadow: cs.boxShadow,
            };
         });

         expect(stepStyles.boxShadow, `${scheme}: active step includes --signal redline underline`).toContain(
            signalRgb
         );
         expect(
            contrastRatio(stepStyles.color, stepStyles.bg),
            `${scheme}: active step text contrast >= 4.5`
         ).toBeGreaterThanOrEqual(4.5);
      }
   });

   test("stepper supports keyboard arrow, Home/End, Escape navigation, visible focus rings, and dark-mode oxide-red highlights", async ({
      page,
   }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto("/");

      const fig1 = page.locator("#figures figure.figure").first();
      const toolbar = fig1.getByRole("toolbar", { name: /execution stages/i });
      const allBtn = toolbar.getByRole("button", { name: /^All$/i });
      const step1Btn = toolbar.getByRole("button", { name: /Step 1:/i });
      const step14Btn = toolbar.getByRole("button", { name: /Step 14:/i });
      const caption = fig1.getByRole("status");
      const svg = fig1.locator(".plate__button svg");

      // Tab from the plate button lands directly on the single toolbar tab stop (All)
      await fig1.locator(".plate__button").focus();
      await page.keyboard.press("Tab");
      await expect(allBtn).toBeFocused();

      // Visible focus ring in dark-mode oxide red
      const focusRing = await allBtn.evaluate((el) => {
         const style = getComputedStyle(el);
         return {
            style: style.outlineStyle,
            width: style.outlineWidth,
            color: style.outlineColor,
         };
      });
      expect(focusRing.style).toBe("solid");
      expect(focusRing.width).toBe("2px");
      expect(focusRing.color).toBe("rgb(223, 95, 60)");

      // ArrowRight moves to Step 1 and highlights UI -> FastAPI in dark oxide red
      await page.keyboard.press("ArrowRight");
      await expect(step1Btn).toBeFocused();
      await expect(step1Btn).toHaveAttribute("aria-pressed", "true");
      await expect(svg.locator('[data-arch-step="1"] path')).toHaveCSS("stroke", "rgb(223, 95, 60)");
      await expect(svg.locator('[data-arch-node="ui"] rect')).toHaveCSS("stroke", "rgb(223, 95, 60)");
      await expect(svg.locator('[data-arch-node="api"] rect')).toHaveCSS("stroke", "rgb(223, 95, 60)");
      await expect(caption).toContainText(/Step 1 of 14/i);
      await expect(caption).toContainText(/Connect \/ Start \/ Reconnect/i);

      // End jumps to Step 14
      await page.keyboard.press("End");
      await expect(step14Btn).toBeFocused();
      await expect(step14Btn).toHaveAttribute("aria-pressed", "true");
      await expect(svg.locator('[data-arch-step="14"] path')).toHaveCSS("stroke", "rgb(223, 95, 60)");
      await expect(caption).toContainText(/Step 14 of 14/i);
      await expect(caption).toContainText(/Stream Live & Replay Events/i);

      // ArrowRight from Step 14 wraps around to All
      await page.keyboard.press("ArrowRight");
      await expect(allBtn).toBeFocused();
      await expect(allBtn).toHaveAttribute("aria-pressed", "true");
      await expect(caption).toContainText(/all 14 stages/i);

      // ArrowLeft from All wraps around to Step 14
      await page.keyboard.press("ArrowLeft");
      await expect(step14Btn).toBeFocused();
      await expect(step14Btn).toHaveAttribute("aria-pressed", "true");

      // Home jumps back to All
      await page.keyboard.press("Home");
      await expect(allBtn).toBeFocused();
      await expect(allBtn).toHaveAttribute("aria-pressed", "true");

      // Escape from an active step resets to All
      await page.keyboard.press("ArrowRight");
      await expect(step1Btn).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(allBtn).toBeFocused();
      await expect(allBtn).toHaveAttribute("aria-pressed", "true");
   });

   test("clicking Fig. 1 opens the inline SVG cleanly inside the multi-plate lightbox without duplicate IDs or dimmed nodes", async ({
      page,
   }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto("/");

      const fig1 = page.locator("#figures figure.figure").first();
      const plateButton = fig1.locator(".plate__button");
      const toolbar = fig1.getByRole("toolbar", { name: /execution stages/i });

      // Pin step 5 on the page first, then open the lightbox
      await toolbar.getByRole("button", { name: /Step 5:/i }).click();
      await plateButton.click();

      const dialog = page.getByRole("dialog", { name: /enlarged figure/i });
      await expect(dialog).toBeVisible();
      await expect(dialog.locator(".lightbox__cap")).toHaveText(
         "AgentGraph Studio: one conversation run, end to end."
      );

      const modalSvg = dialog.locator(".lightbox__stage svg");
      await expect(modalSvg).toBeVisible();
      await expect(modalSvg).toHaveAttribute("viewBox", "0 0 980 776");

      const modalBox = await modalSvg.boundingBox();
      expect(modalBox).not.toBeNull();
      expect(modalBox.width).toBeGreaterThan(400);
      expect(modalBox.height).toBeGreaterThan(300);

      // Modal SVG renders completely un-dimmed with zero duplicate IDs and valid marker references
      const integrity = await page.evaluate(() => {
         const allIds = Array.from(document.querySelectorAll("[id]")).map((el) => el.id);
         const uniqueIds = new Set(allIds);
         const clone = document.querySelector("#lightbox-stage svg");
         const nodeOpacities = Array.from(clone.querySelectorAll("[data-arch-node]")).map((el) =>
            Number(getComputedStyle(el).opacity)
         );
         const edgeOpacities = Array.from(clone.querySelectorAll("[data-arch-step]")).map((el) =>
            Number(getComputedStyle(el).opacity)
         );
         const firstPath = clone.querySelector("[data-arch-step='1'] path");
         const markerAttr = firstPath ? firstPath.getAttribute("marker-end") || "" : "";
         const match = markerAttr.match(/url\(#([^)]+)\)/);
         const markerExistsInClone =
            Boolean(match) && Boolean(clone.querySelector(`#${CSS.escape(match[1])}`));

         return {
            duplicateIdCount: allIds.length - uniqueIds.size,
            allNodesFullOpacity: nodeOpacities.length === 10 && nodeOpacities.every((o) => o === 1),
            allEdgesFullOpacity: edgeOpacities.length === 14 && edgeOpacities.every((o) => o === 1),
            markerExistsInClone,
         };
      });

      expect(integrity.duplicateIdCount).toBe(0);
      expect(integrity.allNodesFullOpacity).toBe(true);
      expect(integrity.allEdgesFullOpacity).toBe(true);
      expect(integrity.markerExistsInClone).toBe(true);

      // Traverse to next (Fig. 2 raster) plate and back to Fig. 1 SVG
      await dialog.getByRole("button", { name: /next/i }).click();
      await expect(dialog.locator(".lightbox__stage img")).toBeVisible();
      await expect(dialog.locator(".lightbox__stage svg")).toHaveCount(0);

      await dialog.getByRole("button", { name: /previous/i }).click();
      await expect(dialog.locator(".lightbox__stage svg")).toBeVisible();
      await expect(dialog.locator(".lightbox__stage img")).toHaveCount(0);

      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
      await expect(plateButton).toBeFocused();
   });

   test("print output hides stepper chrome and renders the full diagram in light ink-on-paper even when Dark theme and a step were active", async ({
      page,
   }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto("/");

      // Explicitly switch to Dark theme and pin Step 8
      await page.locator("[data-theme-toggle]").click(); // Light
      await page.locator("[data-theme-toggle]").click(); // Dark
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

      const fig1 = page.locator("#figures figure.figure").first();
      await fig1.getByRole("button", { name: /Step 8:/i }).click();

      // Switch to print media
      await page.emulateMedia({ media: "print", colorScheme: "dark" });

      await expect(fig1.locator("[data-stepper]")).toBeHidden();
      await expect(fig1.locator(".plate__button svg")).toBeVisible();

      const printMetrics = await fig1.locator(".plate__button svg").evaluate((svg) => {
         const bodyBg = getComputedStyle(document.body).backgroundColor;
         const bodyColor = getComputedStyle(document.body).color;
         const node = svg.querySelector('[data-arch-node="ui"]');
         const nodeFill = getComputedStyle(node.querySelector("rect")).fill;
         const nodeTextFill = getComputedStyle(node.querySelector("text")).fill;
         const nodeOpacities = Array.from(svg.querySelectorAll("[data-arch-node]")).map((el) =>
            Number(getComputedStyle(el).opacity)
         );
         const edgeOpacities = Array.from(svg.querySelectorAll("[data-arch-step]")).map((el) =>
            Number(getComputedStyle(el).opacity)
         );

         return {
            bodyBg,
            bodyColor,
            nodeFill,
            nodeTextFill,
            allNodesVisible: nodeOpacities.every((o) => o === 1),
            allEdgesVisible: edgeOpacities.every((o) => o === 1),
         };
      });

      expect(printMetrics.bodyBg).toBe("rgb(255, 255, 255)");
      expect(printMetrics.bodyColor).toBe("rgb(0, 0, 0)");
      expect(printMetrics.nodeFill).toBe("rgb(255, 255, 255)");
      expect(printMetrics.nodeTextFill).toBe("rgb(0, 0, 0)");
      expect(printMetrics.allNodesVisible).toBe(true);
      expect(printMetrics.allEdgesVisible).toBe(true);
   });
});

test.describe("Fig. 1 — Zero-JS resting render", () => {
   test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });

   test("renders the complete 10-component, 14-step diagram in resting state without JavaScript and hides JS-only stepper chrome", async ({
      page,
   }) => {
      await page.goto("/");

      const fig1 = page.locator("#figures figure.figure").first();
      const svg = fig1.locator(".plate__button svg");
      await expect(svg).toBeVisible();
      await expect(fig1.locator("[data-stepper]")).toBeHidden();

      const resting = await svg.evaluate((el) => {
         const nodes = Array.from(el.querySelectorAll("[data-arch-node]"));
         const edges = Array.from(el.querySelectorAll("[data-arch-step]"));
         return {
            nodeCount: nodes.length,
            edgeCount: edges.length,
            allNodesFullOpacity: nodes.every((n) => Number(getComputedStyle(n).opacity) === 1),
            allEdgesFullOpacity: edges.every((e) => Number(getComputedStyle(e).opacity) === 1),
         };
      });

      expect(resting.nodeCount).toBe(10);
      expect(resting.edgeCount).toBe(14);
      expect(resting.allNodesFullOpacity).toBe(true);
      expect(resting.allEdgesFullOpacity).toBe(true);
   });
});
