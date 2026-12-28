import { expect } from "@playwright/test";

export const MIN_BREATHING_ROOM_PX = 12;

/**
 * Wait for window.scrollY to stop changing across consecutive polls.
 * Polls from Node rather than browser timers/rAF so it works identically when
 * JavaScript is disabled on the page.
 */
export async function waitForScrollToSettle(page) {
   let lastY = await page.evaluate(() => window.scrollY);
   let stablePolls = 0;

   while (stablePolls < 3) {
      await page.waitForTimeout(50);
      const currentY = await page.evaluate(() => window.scrollY);
      if (Math.abs(currentY - lastY) < 0.5) {
         stablePolls += 1;
      } else {
         stablePolls = 0;
         lastY = currentY;
      }
   }
}

/**
 * Assert that an anchor target and its heading sit cleanly below the sticky
 * masthead with visual breathing room and remain visible inside the viewport.
 */
export async function expectAnchorClearsMasthead(
   page,
   targetSelector,
   headingSelector,
   { settle = true } = {}
) {
   if (settle) {
      await waitForScrollToSettle(page);
   }

   const metrics = await page.evaluate(
      ({ targetSel, headingSel }) => {
         const masthead = document.querySelector(".masthead");
         const target = document.querySelector(targetSel);
         const heading = target ? target.querySelector(headingSel) : null;

         if (!masthead || !target || !heading) {
            return null;
         }

         const mastheadRect = masthead.getBoundingClientRect();
         const targetRect = target.getBoundingClientRect();
         const headingRect = heading.getBoundingClientRect();

         return {
            mastheadBottom: mastheadRect.bottom,
            targetTop: targetRect.top,
            headingTop: headingRect.top,
            headingBottom: headingRect.bottom,
            viewportHeight: window.innerHeight,
         };
      },
      { targetSel: targetSelector, headingSel: headingSelector }
   );

   expect(metrics, `missing elements for ${targetSelector}`).not.toBeNull();
   expect(
      metrics.targetTop,
      `${targetSelector} top should clear sticky masthead with breathing room`
   ).toBeGreaterThanOrEqual(metrics.mastheadBottom + MIN_BREATHING_ROOM_PX);
   expect(
      metrics.headingTop,
      `${targetSelector} heading should clear sticky masthead with breathing room`
   ).toBeGreaterThanOrEqual(metrics.mastheadBottom + MIN_BREATHING_ROOM_PX);
   expect(
      metrics.headingBottom,
      `${targetSelector} heading should remain visible in the viewport`
   ).toBeLessThanOrEqual(metrics.viewportHeight);
}
