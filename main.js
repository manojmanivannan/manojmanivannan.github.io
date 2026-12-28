/* Career trace draw-in, section indicator, figure lightbox.
   Nothing here is required for the page to read; it all degrades. */
(function () {
   "use strict";

   var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

   /* ---- Career trace -------------------------------------------------
      Arm the lanes only when motion is welcome, then draw them once
      when the figure first enters the viewport. */
   var trace = document.getElementById("trace");

   if (trace && !reduceMotion && "IntersectionObserver" in window) {
      trace.classList.add("trace--armed");

      var traceObserver = new IntersectionObserver(
         function (entries) {
            entries.forEach(function (entry) {
               if (entry.isIntersecting) {
                  trace.classList.add("is-drawn");
                  traceObserver.disconnect();
               }
            });
         },
         { threshold: 0.2 }
      );

      traceObserver.observe(trace);
   }

   /* ---- Section indicator --------------------------------------------
      Mark the masthead link for the section under way. */
   var navLinks = Array.prototype.slice.call(
      document.querySelectorAll('.masthead__nav a[href^="#"]')
   );

   var sections = navLinks
      .map(function (link) {
         return document.querySelector(link.getAttribute("href"));
      })
      .filter(Boolean);

   if (sections.length && "requestAnimationFrame" in window) {
      var ticking = false;

      function markSection() {
         ticking = false;
         var marker = window.innerHeight * 0.35;
         var current = null;

         sections.forEach(function (section) {
            if (section.getBoundingClientRect().top <= marker) {
               current = section;
            }
         });

         navLinks.forEach(function (link) {
            if (current && link.getAttribute("href") === "#" + current.id) {
               link.setAttribute("aria-current", "true");
            } else {
               link.removeAttribute("aria-current");
            }
         });
      }

      function onScroll() {
         if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(markSection);
         }
      }

      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });
      markSection();
   }

   /* ---- Figure lightbox ---------------------------------------------- */
   var dialog = document.getElementById("lightbox");

   if (dialog && typeof dialog.showModal === "function") {
      var dialogImage = document.getElementById("lightbox-img");
      var dialogCaption = document.getElementById("lightbox-cap");
      var closeButton = dialog.querySelector(".lightbox__close");
      var plateButtons = document.querySelectorAll(".plate__button");

      Array.prototype.forEach.call(plateButtons, function (button) {
         button.addEventListener("click", function () {
            var image = button.querySelector("img");
            if (!image) return;

            dialogImage.src = image.currentSrc || image.src;
            dialogImage.alt = image.alt;
            dialogCaption.textContent = button.getAttribute("data-caption") || "";
            dialog.showModal();
            dialog.focus();
            document.documentElement.style.overflow = "hidden";
         });
      });

      function closeDialog() {
         dialog.close();
      }

      closeButton.addEventListener("click", closeDialog);

      dialog.addEventListener("click", function (event) {
         var box = dialog.getBoundingClientRect();
         var outside =
            event.clientX < box.left ||
            event.clientX > box.right ||
            event.clientY < box.top ||
            event.clientY > box.bottom;

         if (outside) closeDialog();
      });

      dialog.addEventListener("close", function () {
         document.documentElement.style.overflow = "";
         dialogImage.removeAttribute("src");
      });
   }

   /* ---- Theme ---------------------------------------------------------
      The page follows the system unless a choice is stored. The button
      cycles Auto, Light, Dark; a script in the head has already applied a
      stored choice before first paint, so nothing flashes. */
   var themeButton = document.querySelector("[data-theme-toggle]");

   if (themeButton) {
      var themeRoot = document.documentElement;
      var themeLabel = themeButton.querySelector("[data-theme-label]");
      var darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
      var themeOrder = ["auto", "light", "dark"];
      var themeColour = { light: "#ECEEEB", dark: "#141917" };
      var themeMetas = Array.prototype.slice.call(
         document.querySelectorAll('meta[name="theme-color"]')
      );
      var metaDefaults = themeMetas.map(function (meta) {
         return meta.getAttribute("content");
      });

      function currentTheme() {
         var chosen = themeRoot.getAttribute("data-theme");
         return chosen === "light" || chosen === "dark" ? chosen : "auto";
      }

      function capitalise(word) {
         return word.charAt(0).toUpperCase() + word.slice(1);
      }

      function paintTheme(theme) {
         var next = themeOrder[(themeOrder.indexOf(theme) + 1) % themeOrder.length];
         var scheme = theme === "auto" ? (darkQuery.matches ? "dark" : "light") : theme;

         themeLabel.textContent = capitalise(theme);
         themeButton.setAttribute(
            "aria-label",
            capitalise(theme) + " theme" + (theme === "auto" ? ", following the system" : "") +
            ". Switch to " + capitalise(next) + "."
         );

         /* Keep the browser's own chrome in step, including an override. */
         themeMetas.forEach(function (meta, index) {
            meta.setAttribute(
               "content",
               theme === "auto" ? metaDefaults[index] : themeColour[scheme]
            );
         });
      }

      themeButton.addEventListener("click", function () {
         var theme = currentTheme();
         var next = themeOrder[(themeOrder.indexOf(theme) + 1) % themeOrder.length];

         if (next === "auto") {
            themeRoot.removeAttribute("data-theme");
         } else {
            themeRoot.setAttribute("data-theme", next);
         }

         try {
            if (next === "auto") {
               localStorage.removeItem("theme");
            } else {
               localStorage.setItem("theme", next);
            }
         } catch (error) {
            /* storage blocked: the choice still holds for this page */
         }

         paintTheme(next);
      });

      /* While following the system, keep the chrome colour in step with it. */
      function onSchemeChange() {
         paintTheme(currentTheme());
      }

      if (darkQuery.addEventListener) {
         darkQuery.addEventListener("change", onSchemeChange);
      } else if (darkQuery.addListener) {
         darkQuery.addListener(onSchemeChange);
      }

      paintTheme(currentTheme());
   }

   /* ---- Declarative copy-to-clipboard ---------------------------------
      Invoker Commands (command="--copy" commandfor="...") with a single
      click-event fallback for browsers without CommandEvent. */
   var copyTimers = new WeakMap();
   var lastCopyAnnouncement = "";

   function reportCopy(button, ok, copiedText) {
      var container = button.parentElement;
      var status = container ? container.querySelector("[data-copy-status]") : null;
      var defaultLabel = button.getAttribute("data-copy-label") || "Copy";
      var copiedLabel = button.getAttribute("data-copied-label") || "Copied";
      var errorLabel = button.getAttribute("data-copy-error-label") || "Copy failed";

      window.clearTimeout(copyTimers.get(button));
      button.removeAttribute("data-copied");
      button.removeAttribute("data-failed");

      button.textContent = ok ? copiedLabel : errorLabel;
      button.setAttribute(ok ? "data-copied" : "data-failed", "");

      if (status) {
         var announcement = ok
            ? "Copied " + copiedText + " to clipboard."
            : "Could not copy " + copiedText + ". Please copy it manually.";
         if (announcement === lastCopyAnnouncement) {
            announcement += "\u00A0";
         }
         lastCopyAnnouncement = announcement;
         status.textContent = "";
         window.requestAnimationFrame(function () {
            status.textContent = announcement;
         });
      }

      copyTimers.set(
         button,
         window.setTimeout(function () {
            button.removeAttribute("data-copied");
            button.removeAttribute("data-failed");
            button.textContent = defaultLabel;
            if (status) {
               status.textContent = "";
            }
         }, 2000)
      );
   }

   async function copyFromTarget(button, target) {
      var text = target.matches("input, textarea")
         ? target.value
         : (target.innerText || target.textContent || "").trim();
      if (!text) return;

      try {
         if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
            throw new Error("Clipboard API unavailable");
         }
         await navigator.clipboard.writeText(text);
         reportCopy(button, true, text);
      } catch (error) {
         reportCopy(button, false, text);
      }
   }

   if ("CommandEvent" in window && "commandForElement" in HTMLButtonElement.prototype) {
      document.addEventListener(
         "command",
         function (event) {
            if (event.command === "--copy" && event.source && event.target) {
               copyFromTarget(event.source, event.target);
            }
         },
         true
      );
   } else {
      document.addEventListener("click", function (event) {
         if (event.defaultPrevented) return;
         var button = event.target.closest('button[command="--copy"]');
         if (!button) return;
         var targetId = button.getAttribute("commandfor");
         var target = targetId ? document.getElementById(targetId) : null;
         if (target) copyFromTarget(button, target);
      });
   }

   /* ---- Async contact form --------------------------------------------
      Progressively enhances standard HTML POST to submit JSON via fetch,
      prevent duplicate submissions, and announce outcomes inline. */
   var contactForm = document.querySelector("[data-contact-form]");

   if (contactForm && typeof window.fetch === "function") {
      var submitButton = contactForm.querySelector('button[type="submit"]');
      var formStatus = contactForm.querySelector("[data-form-status]");
      var emailAnchor = document.getElementById("contact-email");
      var fallbackEmail = emailAnchor ? emailAnchor.textContent.trim() : "manojm18@live.in";
      var fallbackHref = emailAnchor ? emailAnchor.getAttribute("href") : "mailto:" + fallbackEmail;
      var idleSubmitLabel = submitButton ? submitButton.textContent.trim() : "Send message";
      var isSubmitting = false;

      function showFormError(reason) {
         if (!formStatus) return;
         formStatus.setAttribute("data-state", "error");
         formStatus.textContent = "";
         formStatus.appendChild(
            document.createTextNode(
               "Could not send your message (" +
                  reason +
                  "). Your draft is preserved — try again, or email "
            )
         );
         var directLink = document.createElement("a");
         directLink.setAttribute("href", fallbackHref || "mailto:" + fallbackEmail);
         directLink.textContent = fallbackEmail;
         formStatus.appendChild(directLink);
         formStatus.appendChild(document.createTextNode(" directly."));
      }

      contactForm.addEventListener("submit", async function (event) {
         event.preventDefault();

         if (isSubmitting) return;
         if (typeof contactForm.checkValidity === "function" && !contactForm.checkValidity()) {
            contactForm.reportValidity();
            return;
         }

         isSubmitting = true;
         contactForm.setAttribute("aria-busy", "true");
         if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Sending…";
         }
         if (formStatus) {
            formStatus.setAttribute("data-state", "pending");
            formStatus.textContent = "Sending your message…";
         }

         var payload = {};
         var formData = new FormData(contactForm);
         formData.forEach(function (value, key) {
            payload[key] = typeof value === "string" ? value : "";
         });

         try {
            var response = await window.fetch(contactForm.action, {
               method: (contactForm.getAttribute("method") || "POST").toUpperCase(),
               headers: {
                  Accept: "application/json",
                  "Content-Type": "application/json",
               },
               body: JSON.stringify(payload),
            });

            var confirmed = response.status === 200;
            if (confirmed) {
               try {
                  var body = await response.json();
                  if (body && body.ok === false) {
                     confirmed = false;
                  }
               } catch (parseError) {
                  /* Non-JSON 200 response still counts as confirmed success */
               }
            }

            if (confirmed) {
               contactForm.reset();
               if (formStatus) {
                  formStatus.setAttribute("data-state", "success");
                  formStatus.textContent =
                     "Message sent. Thank you — I will get back to you soon.";
               }
            } else {
               showFormError("server returned " + response.status);
            }
         } catch (networkError) {
            showFormError("network error");
         } finally {
            isSubmitting = false;
            contactForm.removeAttribute("aria-busy");
            if (submitButton) {
               submitButton.disabled = false;
               submitButton.textContent = idleSubmitLabel;
            }
         }
      });
   }
})();
