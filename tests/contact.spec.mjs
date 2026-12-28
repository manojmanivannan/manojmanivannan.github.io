import { expect, test } from "@playwright/test";

const CONTACT_EMAIL = "manojm18@live.in";

test.describe("Contact email copy", () => {
   test("copies email address to clipboard, shows Copied confirmation with polite live announcement, and resets cleanly", async ({
      context,
      page,
   }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.goto("/");

      const contactSection = page.locator("#contact");
      const emailLink = contactSection.getByRole("link", { name: CONTACT_EMAIL });
      await expect(emailLink).toBeVisible();
      await expect(emailLink).toHaveAttribute("href", `mailto:${CONTACT_EMAIL}`);

      const copyButton = contactSection.getByRole("button", {
         name: /^(Copy|Copied|Copy failed)$/i,
      });
      await expect(copyButton).toBeVisible();
      await expect(copyButton).toHaveText("Copy");

      const liveRegion = contactSection.locator('[role="status"]').first();
      await expect(liveRegion).toHaveAttribute("aria-live", "polite");
      await expect(liveRegion).toHaveText("");

      await copyButton.click();

      // Clipboard receives the email address
      const clipboardText = await page.evaluate(() => navigator.clipboard.readText());
      expect(clipboardText).toBe(CONTACT_EMAIL);

      // Visible label switches to Copied, button stays enabled, polite live region announces copy
      await expect(copyButton).toHaveText("Copied");
      await expect(copyButton).toBeEnabled();
      await expect(liveRegion).toContainText(/copied/i);

      // Resets cleanly back to Copy and clears the live region
      await expect(copyButton).toHaveText("Copy", { timeout: 5000 });
      await expect(liveRegion).toHaveText("", { timeout: 5000 });
   });

   test("announces failure politely and resets when clipboard write is rejected", async ({ page }) => {
      await page.addInitScript(() => {
         Object.defineProperty(navigator, "clipboard", {
            configurable: true,
            value: {
               writeText: () => Promise.reject(new DOMException("Permission denied", "NotAllowedError")),
            },
         });
      });

      await page.goto("/");

      const contactSection = page.locator("#contact");
      const copyButton = contactSection.getByRole("button", {
         name: /^(Copy|Copied|Copy failed)$/i,
      });
      const liveRegion = contactSection.locator('[role="status"]').first();

      await copyButton.click();

      await expect(copyButton).toHaveText("Copy failed");
      await expect(copyButton).toBeEnabled();
      await expect(liveRegion).toContainText(/could not copy|failed/i);

      await expect(copyButton).toHaveText("Copy", { timeout: 5000 });
      await expect(liveRegion).toHaveText("", { timeout: 5000 });
   });
});

test.describe("Async contact form submission", () => {
   test("posts JSON asynchronously, prevents duplicate submits while pending, announces 200 OK success, and clears fields", async ({
      page,
   }) => {
      const capturedRequests = [];
      let releaseResponse;
      const responseGate = new Promise((resolve) => {
         releaseResponse = resolve;
      });

      await page.route("https://formspree.io/**", async (route) => {
         const request = route.request();
         capturedRequests.push({
            method: request.method(),
            url: request.url(),
            accept: request.headers()["accept"] || "",
            contentType: request.headers()["content-type"] || "",
            body: request.postDataJSON(),
         });
         await responseGate;
         await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ ok: true }),
         });
      });

      await page.goto("/");
      const initialUrl = page.url();

      const form = page.locator("#contact form");
      const emailInput = form.getByLabel("Your email");
      const messageInput = form.getByLabel("Message");
      const submitButton = form.locator('button[type="submit"]');
      const statusRegion = form.locator('[role="status"]');

      await expect(statusRegion).toHaveAttribute("aria-live", "polite");

      await emailInput.fill("visitor@example.com");
      await messageInput.fill("Interested in discussing agentic telecom systems.");

      await submitButton.click();

      // Pending state: stays on page, button disabled, polite status announces pending
      await expect(submitButton).toBeDisabled();
      await expect(statusRegion).toContainText(/sending/i);
      expect(page.url()).toBe(initialUrl);

      // Attempt duplicate submit while pending (both click with force and programmatic dispatch)
      await submitButton.click({ force: true });
      await form.evaluate((el) => el.dispatchEvent(new Event("submit", { cancelable: true })));
      expect(capturedRequests).toHaveLength(1);

      // Verify JSON request contract
      expect(capturedRequests[0].method).toBe("POST");
      expect(capturedRequests[0].accept).toContain("application/json");
      expect(capturedRequests[0].contentType).toContain("application/json");
      expect(capturedRequests[0].body).toEqual({
         email: "visitor@example.com",
         message: "Interested in discussing agentic telecom systems.",
      });

      // Release 200 OK response
      releaseResponse();

      // Confirmed success: inline confirmation appears, fields reset, button re-enabled, URL unchanged
      await expect(statusRegion).toContainText(/sent|thank you/i);
      await expect(emailInput).toHaveValue("");
      await expect(messageInput).toHaveValue("");
      await expect(submitButton).toBeEnabled();
      expect(page.url()).toBe(initialUrl);
   });

   test("preserves inputs and shows actionable error with direct email fallback on 500 server error", async ({
      page,
   }) => {
      await page.route("https://formspree.io/**", async (route) => {
         await route.fulfill({
            status: 500,
            contentType: "application/json",
            body: JSON.stringify({ error: "Internal Server Error" }),
         });
      });

      await page.goto("/");
      const initialUrl = page.url();

      const form = page.locator("#contact form");
      const emailInput = form.getByLabel("Your email");
      const messageInput = form.getByLabel("Message");
      const submitButton = form.locator('button[type="submit"]');
      const statusRegion = form.locator('[role="status"]');

      const typedEmail = "architect@telecom.example";
      const typedMessage = "Please keep this draft intact on server failure.";
      await emailInput.fill(typedEmail);
      await messageInput.fill(typedMessage);

      await submitButton.click();

      await expect(statusRegion).toContainText(/could not send/i);
      const fallbackLink = statusRegion.getByRole("link", { name: CONTACT_EMAIL });
      await expect(fallbackLink).toBeVisible();
      await expect(fallbackLink).toHaveAttribute("href", `mailto:${CONTACT_EMAIL}`);

      await expect(emailInput).toHaveValue(typedEmail);
      await expect(messageInput).toHaveValue(typedMessage);
      await expect(submitButton).toBeEnabled();
      expect(page.url()).toBe(initialUrl);
   });

   test("preserves inputs and shows actionable error with direct email fallback on network abort", async ({
      page,
   }) => {
      await page.route("https://formspree.io/**", async (route) => {
         await route.abort("failed");
      });

      await page.goto("/");
      const initialUrl = page.url();

      const form = page.locator("#contact form");
      const emailInput = form.getByLabel("Your email");
      const messageInput = form.getByLabel("Message");
      const submitButton = form.locator('button[type="submit"]');
      const statusRegion = form.locator('[role="status"]');

      const typedEmail = "offline@telecom.example";
      const typedMessage = "Network dropped mid-request; draft must stay preserved.";
      await emailInput.fill(typedEmail);
      await messageInput.fill(typedMessage);

      await submitButton.click();

      await expect(statusRegion).toContainText(/could not send/i);
      const fallbackLink = statusRegion.getByRole("link", { name: CONTACT_EMAIL });
      await expect(fallbackLink).toBeVisible();
      await expect(fallbackLink).toHaveAttribute("href", `mailto:${CONTACT_EMAIL}`);

      await expect(emailInput).toHaveValue(typedEmail);
      await expect(messageInput).toHaveValue(typedMessage);
      await expect(submitButton).toBeEnabled();
      expect(page.url()).toBe(initialUrl);
   });
});

test.describe("Contact styling, themes, and print output", () => {
   test("copy and form controls adapt to Light and Dark design tokens and hide in print output", async ({
      page,
   }) => {
      await page.route("https://formspree.io/**", async (route) => {
         await route.fulfill({ status: 500, body: "{}" });
      });

      // Light scheme
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto("/");

      const contactSection = page.locator("#contact");
      const emailLink = contactSection.getByRole("link", { name: CONTACT_EMAIL });
      const copyButton = contactSection.getByRole("button", {
         name: /^(Copy|Copied|Copy failed)$/i,
      });
      const form = contactSection.locator("form");
      const submitButton = form.locator('button[type="submit"]');
      const statusRegion = form.locator('[role="status"]');

      // Trigger error state so status styling is also verified across both themes
      await form.getByLabel("Your email").fill("theme@example.com");
      await form.getByLabel("Message").fill("Checking light/dark token fidelity.");
      await submitButton.click();
      await expect(statusRegion).toContainText(/could not send/i);

      // Light tokens: --ink-2 = #474E54 (71,78,84), --ink = #14171C (20,23,28), --signal = #B0311B (176,49,27)
      await expect(copyButton).toHaveCSS("color", "rgb(71, 78, 84)");
      await expect(submitButton).toHaveCSS("background-color", "rgb(20, 23, 28)");
      await expect(statusRegion).toHaveCSS("border-left-color", "rgb(176, 49, 27)");
      await expect(statusRegion.getByRole("link", { name: CONTACT_EMAIL })).toHaveCSS(
         "color",
         "rgb(176, 49, 27)"
      );

      // Switch to Dark scheme via theme toggle (Auto -> Light -> Dark)
      const themeToggle = page.locator("[data-theme-toggle]");
      await themeToggle.click();
      await themeToggle.click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

      // Dark tokens: --ink-2 = #ADB5B0 (173,181,176), --ink = #E9ECE7 (233,236,231), --signal = #DF5F3C (223,95,60)
      await expect(copyButton).toHaveCSS("color", "rgb(173, 181, 176)");
      await expect(submitButton).toHaveCSS("color", "rgb(233, 236, 231)");
      await expect(submitButton).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(statusRegion).toHaveCSS("border-left-color", "rgb(223, 95, 60)");
      await expect(statusRegion.getByRole("link", { name: CONTACT_EMAIL })).toHaveCSS(
         "color",
         "rgb(223, 95, 60)"
      );

      // Print media hides interactive copy & form controls while keeping the email address visible
      await page.emulateMedia({ media: "print" });
      await expect(copyButton).toBeHidden();
      await expect(form).toBeHidden();
      await expect(emailLink).toBeVisible();
   });
});

test.describe("Contact zero-JS progressive enhancement", () => {
   test.use({ javaScriptEnabled: false });

   test("preserves direct email link and standard HTML POST form without dead JS-only controls", async ({
      page,
   }) => {
      await page.goto("/");

      const contactSection = page.locator("#contact");
      const emailLink = contactSection.getByRole("link", { name: CONTACT_EMAIL });
      await expect(emailLink).toBeVisible();
      await expect(emailLink).toHaveAttribute("href", `mailto:${CONTACT_EMAIL}`);

      // Copy button requires JS and stays hidden when scripting is unavailable
      await expect(contactSection.locator('button[command="--copy"]')).toBeHidden();

      // Standard HTML POST form remains intact and usable
      const form = contactSection.locator("form");
      await expect(form).toBeVisible();
      await expect(form).toHaveAttribute("method", /^POST$/i);
      await expect(form).toHaveAttribute("action", /^https:\/\/formspree\.io\/f\/.+/);

      const emailInput = form.getByLabel("Your email");
      const messageInput = form.getByLabel("Message");
      const submitButton = form.getByRole("button", { name: /Send message/i });

      await expect(emailInput).toHaveAttribute("name", "email");
      await expect(emailInput).toHaveAttribute("type", "email");
      await expect(emailInput).toHaveAttribute("required", "");
      await expect(messageInput).toHaveAttribute("name", "message");
      await expect(messageInput).toHaveAttribute("required", "");
      await expect(submitButton).toBeVisible();
      await expect(submitButton).toBeEnabled();
   });
});
