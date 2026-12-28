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

   /* ---- Print / Save CV ---------------------------------------------- */
   var printTriggers = document.querySelectorAll("[data-print-trigger]");

   if (printTriggers.length) {
      Array.prototype.forEach.call(printTriggers, function (trigger) {
         trigger.addEventListener("click", function () {
            if (typeof window.print === "function") {
               window.print();
            }
         });
      });
   }
})();
