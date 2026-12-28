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

   /* ---- Plate execution stepper ---------------------------------------
      Declarative progressive enhancement for interactive architecture
      plates. Without JS the stepper stays hidden and the full SVG renders
      in its resting state. */
   var stepperPlates = Array.prototype.slice.call(
      document.querySelectorAll("[data-stepper-plate]")
   );

   stepperPlates.forEach(function (figure) {
      var plate = figure.querySelector(".plate");
      var stepper = figure.querySelector("[data-stepper]");
      var toolbar = stepper ? stepper.querySelector('[role="toolbar"]') : null;
      var captionEl = stepper ? stepper.querySelector("[data-stepper-caption]") : null;
      var svg = plate ? plate.querySelector("svg") : null;

      if (!plate || !stepper || !toolbar || !svg) return;

      var buttons = Array.prototype.slice.call(toolbar.querySelectorAll("button[data-step]"));
      if (!buttons.length) return;

      var edges = Array.prototype.slice.call(svg.querySelectorAll("[data-arch-step]"));
      var nodes = Array.prototype.slice.call(svg.querySelectorAll("[data-arch-node]"));
      var buttonByStep = Object.create(null);

      buttons.forEach(function (btn) {
         buttonByStep[btn.getAttribute("data-step")] = btn;
      });

      var pinnedStep = "all";
      var hasNativeFocusGroup = "focusGroup" in HTMLElement.prototype;

      function renderStep(stepKey) {
         var key = buttonByStep[stepKey] ? stepKey : "all";
         var activeButton = buttonByStep[key];

         if (key === "all") {
            plate.removeAttribute("data-step-active");
            edges.forEach(function (edge) {
               edge.classList.remove("is-active");
            });
            nodes.forEach(function (node) {
               node.classList.remove("is-active");
            });
         } else {
            var activeNodeSet = Object.create(null);
            plate.setAttribute("data-step-active", "true");

            edges.forEach(function (edge) {
               var match = edge.getAttribute("data-arch-step") === key;
               edge.classList.toggle("is-active", match);
               if (match) {
                  var nodeList = (edge.getAttribute("data-nodes") || "").trim().split(/\s+/);
                  nodeList.forEach(function (name) {
                     if (name) activeNodeSet[name] = true;
                  });
               }
            });

            nodes.forEach(function (node) {
               var name = node.getAttribute("data-arch-node");
               node.classList.toggle("is-active", Boolean(activeNodeSet[name]));
            });
         }

         if (captionEl && activeButton) {
            var text = activeButton.getAttribute("data-step-caption");
            if (text) captionEl.textContent = text;
         }
      }

      function syncRovingTabindex(targetBtn) {
         if (hasNativeFocusGroup) return;
         buttons.forEach(function (btn) {
            btn.tabIndex = btn === targetBtn ? 0 : -1;
         });
      }

      function pinStep(stepKey) {
         var key = buttonByStep[stepKey] ? stepKey : "all";
         pinnedStep = key;

         buttons.forEach(function (btn) {
            btn.setAttribute("aria-pressed", btn.getAttribute("data-step") === key ? "true" : "false");
         });

         syncRovingTabindex(buttonByStep[key]);
         renderStep(key);
      }

      if (!hasNativeFocusGroup) {
         buttons.forEach(function (btn, idx) {
            btn.tabIndex = idx === 0 ? 0 : -1;
         });
      }

      buttons.forEach(function (btn) {
         var stepKey = btn.getAttribute("data-step");

         btn.addEventListener("mouseenter", function () {
            renderStep(stepKey);
         });

         btn.addEventListener("click", function () {
            pinStep(stepKey);
         });
      });

      toolbar.addEventListener("mouseleave", function () {
         renderStep(pinnedStep);
      });

      toolbar.addEventListener("focusin", function (event) {
         var btn = event.target.closest ? event.target.closest("button[data-step]") : null;
         if (!btn || buttons.indexOf(btn) === -1) return;
         pinStep(btn.getAttribute("data-step"));
      });

      toolbar.addEventListener("keydown", function (event) {
         if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

         if (event.key === "Escape") {
            if (pinnedStep !== "all" && buttonByStep.all) {
               event.preventDefault();
               pinStep("all");
               buttonByStep.all.focus();
            }
            return;
         }

         if (hasNativeFocusGroup) return;

         var currentBtn = event.target.closest ? event.target.closest("button[data-step]") : null;
         var currentIdx = buttons.indexOf(currentBtn);
         if (currentIdx === -1) return;

         var rtl = window.getComputedStyle(toolbar).direction === "rtl";
         var nextIdx = -1;

         if (event.key === "ArrowRight") {
            nextIdx = (currentIdx + (rtl ? -1 : 1) + buttons.length) % buttons.length;
         } else if (event.key === "ArrowLeft") {
            nextIdx = (currentIdx + (rtl ? 1 : -1) + buttons.length) % buttons.length;
         } else if (event.key === "Home") {
            nextIdx = 0;
         } else if (event.key === "End") {
            nextIdx = buttons.length - 1;
         }

         if (nextIdx !== -1) {
            event.preventDefault();
            syncRovingTabindex(buttons[nextIdx]);
            buttons[nextIdx].focus();
         }
      });

      stepper.hidden = false;
      pinStep("all");
   });

   /* ---- Figure lightbox ---------------------------------------------- */
   var dialog = document.getElementById("lightbox");

   if (dialog && typeof dialog.showModal === "function") {
      var dialogStage = document.getElementById("lightbox-stage");
      var dialogCaption = document.getElementById("lightbox-cap");
      var dialogCounter = document.getElementById("lightbox-counter");
      var dialogStatus = document.getElementById("lightbox-status");
      var prevButton = dialog.querySelector("[data-lightbox-prev]");
      var nextButton = dialog.querySelector("[data-lightbox-next]");
      var closeButton = dialog.querySelector(".lightbox__close");

      var activePlates = [];
      var activeIndex = -1;
      var openingTrigger = null;
      var svgCloneSeq = 0;

      function discoverPlates() {
         return Array.prototype.slice
            .call(document.querySelectorAll(".plate__button"))
            .filter(function (button) {
               return Boolean(button.querySelector("img, svg"));
            });
      }

      function plateCaption(button) {
         var caption = button.getAttribute("data-caption");
         if (caption) return caption;
         var img = button.querySelector("img");
         if (img && img.alt) return img.alt;
         var svgTitle = button.querySelector("svg title");
         if (svgTitle && svgTitle.textContent) return svgTitle.textContent.trim();
         return button.getAttribute("aria-label") || "";
      }

      function clonePlateSvg(sourceSvg, caption) {
         svgCloneSeq += 1;
         var prefix = "lb-svg-" + svgCloneSeq + "-";
         var clone = sourceSvg.cloneNode(true);
         var nodes = [clone].concat(Array.prototype.slice.call(clone.querySelectorAll("*")));
         var idMap = Object.create(null);

         nodes.forEach(function (node) {
            if (node.id) {
               var nextId = prefix + node.id;
               idMap[node.id] = nextId;
               node.id = nextId;
            }
            if (node.hasAttribute("tabindex")) {
               node.removeAttribute("tabindex");
            }
         });

         nodes.forEach(function (node) {
            Array.prototype.slice.call(node.attributes).forEach(function (attr) {
               var name = attr.name;
               var value = attr.value;

               if (name === "aria-labelledby" || name === "aria-describedby") {
                  var mapped = value
                     .trim()
                     .split(/\s+/)
                     .map(function (token) {
                        return idMap[token] || token;
                     })
                     .join(" ");
                  if (mapped !== value) node.setAttribute(name, mapped);
               } else if ((name === "href" || name === "xlink:href") && value.charAt(0) === "#") {
                  var refId = value.slice(1);
                  if (idMap[refId]) {
                     node.setAttribute(name, "#" + idMap[refId]);
                  }
               } else if (value.indexOf("url(#") !== -1 || value.indexOf('url("#') !== -1 || value.indexOf("url('#") !== -1) {
                  var rewritten = value.replace(/url\(\s*(['"]?)#([^)'"]+)\1\s*\)/g, function (match, quote, refId) {
                     return idMap[refId] ? "url(#" + idMap[refId] + ")" : match;
                  });
                  if (rewritten !== value) node.setAttribute(name, rewritten);
               }
            });
         });

         if (!clone.hasAttribute("viewBox")) {
            var attrW = parseFloat(sourceSvg.getAttribute("width"));
            var attrH = parseFloat(sourceSvg.getAttribute("height"));
            if (attrW > 0 && attrH > 0) {
               clone.setAttribute("viewBox", "0 0 " + attrW + " " + attrH);
            } else {
               var rect = sourceSvg.getBoundingClientRect();
               if (rect.width > 0 && rect.height > 0) {
                  clone.setAttribute("viewBox", "0 0 " + rect.width + " " + rect.height);
               }
            }
         }

         clone.removeAttribute("width");
         clone.removeAttribute("height");
         if (!clone.hasAttribute("preserveAspectRatio")) {
            clone.setAttribute("preserveAspectRatio", "xMidYMid meet");
         }
         if (!clone.hasAttribute("aria-label") && !clone.hasAttribute("aria-labelledby") && caption) {
            clone.setAttribute("role", "img");
            clone.setAttribute("aria-label", caption);
         }

         return clone;
      }

      function renderPlate(index) {
         if (!activePlates.length) return;
         activeIndex = ((index % activePlates.length) + activePlates.length) % activePlates.length;
         var button = activePlates[activeIndex];
         var caption = plateCaption(button);

         dialogStage.textContent = "";

         var sourceSvg = button.querySelector("svg");
         var image = button.querySelector("img");
         if (sourceSvg) {
            dialogStage.appendChild(clonePlateSvg(sourceSvg, caption));
         } else if (image) {
            var modalImg = document.createElement("img");
            modalImg.src = image.currentSrc || image.getAttribute("src") || image.src;
            modalImg.alt = image.getAttribute("alt") || "";
            dialogStage.appendChild(modalImg);
         }

         dialogCaption.textContent = caption;
         dialogCaption.hidden = !caption;
         dialogCounter.textContent = (activeIndex + 1) + " / " + activePlates.length;
         if (dialogStatus) {
            dialogStatus.textContent =
               "Figure " + (activeIndex + 1) + " of " + activePlates.length +
               (caption ? ": " + caption : "");
         }

         var multiple = activePlates.length > 1;
         if (prevButton) prevButton.disabled = !multiple;
         if (nextButton) nextButton.disabled = !multiple;
      }

      function openPlate(button) {
         activePlates = discoverPlates();
         var idx = activePlates.indexOf(button);
         if (idx === -1) return;

         openingTrigger = button;
         renderPlate(idx);
         dialog.showModal();
         document.documentElement.style.overflow = "hidden";
      }

      function stepPlate(delta) {
         if (activePlates.length < 2) return;
         renderPlate(activeIndex + delta);
      }

      function closeDialog() {
         if (dialog.open) {
            dialog.close();
         }
      }

      document.addEventListener("click", function (event) {
         var button = event.target.closest ? event.target.closest(".plate__button") : null;
         if (!button || dialog.open) return;
         openPlate(button);
      });

      if (prevButton) {
         prevButton.addEventListener("click", function () {
            stepPlate(-1);
         });
      }

      if (nextButton) {
         nextButton.addEventListener("click", function () {
            stepPlate(1);
         });
      }

      dialog.addEventListener("keydown", function (event) {
         if (!dialog.open || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
            return;
         }
         if (event.key === "ArrowLeft") {
            event.preventDefault();
            stepPlate(-1);
         } else if (event.key === "ArrowRight") {
            event.preventDefault();
            stepPlate(1);
         }
      });

      closeButton.addEventListener("click", closeDialog);

      if (!("closedBy" in HTMLDialogElement.prototype)) {
         var pressedOutside = false;

         function isOutsideDialog(event) {
            var box = dialog.getBoundingClientRect();
            return (
               event.clientX < box.left ||
               event.clientX > box.right ||
               event.clientY < box.top ||
               event.clientY > box.bottom
            );
         }

         dialog.addEventListener("pointerdown", function (event) {
            pressedOutside = isOutsideDialog(event);
         });

         dialog.addEventListener("pointerup", function (event) {
            if (pressedOutside && isOutsideDialog(event)) {
               closeDialog();
            }
            pressedOutside = false;
         });
      }

      dialog.addEventListener("close", function () {
         document.documentElement.style.overflow = "";
         dialogStage.textContent = "";
         dialogCaption.textContent = "";
         dialogCounter.textContent = "";
         if (dialogStatus) dialogStatus.textContent = "";
         activePlates = [];
         activeIndex = -1;
         if (openingTrigger && openingTrigger.isConnected) {
            openingTrigger.focus();
         }
         openingTrigger = null;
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
})();
