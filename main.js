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

   /* ---- Career trace interactivity -----------------------------------
      Hovering or focusing a milestone highlights its lane segment and
      updates the polite readout without leaking state between nodes. */
   if (trace) {
      var traceSvg = trace.querySelector(".trace__svg");
      var traceReadout = document.getElementById("trace-readout");
      var idleReadoutText = traceReadout ? traceReadout.textContent.trim() : "";
      var svgMilestones = Array.prototype.slice.call(
         trace.querySelectorAll(".trace__svg .trace__milestone[data-milestone]")
      );
      var mobileLinks = Array.prototype.slice.call(
         trace.querySelectorAll(".trace__list .trace__link[data-milestone]")
      );
      var svgLabels = Array.prototype.slice.call(
         trace.querySelectorAll(".trace__labels text[data-milestone]")
      );
      var traceSegments = Array.prototype.slice.call(
         trace.querySelectorAll(".trace__segments [data-segment]")
      );
      var traceLeaders = Array.prototype.slice.call(
         trace.querySelectorAll(".trace__leaders [data-milestone]")
      );

      var milestoneById = Object.create(null);
      svgMilestones.forEach(function (el) {
         milestoneById[el.getAttribute("data-milestone")] = el;
      });
      mobileLinks.forEach(function (el) {
         var id = el.getAttribute("data-milestone");
         if (!milestoneById[id]) {
            milestoneById[id] = el;
         }
      });

      var hoveredMilestone = null;
      var focusedMilestone = null;
      var activeMilestone = null;

      function setActiveMilestone(id) {
         var nextId = id && milestoneById[id] ? id : null;
         if (nextId === activeMilestone) return;
         activeMilestone = nextId;

         traceSegments.forEach(function (seg) {
            seg.classList.toggle("is-active", seg.getAttribute("data-segment") === nextId);
         });
         traceLeaders.forEach(function (leader) {
            leader.classList.toggle("is-active", leader.getAttribute("data-milestone") === nextId);
         });
         svgMilestones.forEach(function (node) {
            node.classList.toggle("is-active", node.getAttribute("data-milestone") === nextId);
         });
         svgLabels.forEach(function (label) {
            label.classList.toggle("is-active", label.getAttribute("data-milestone") === nextId);
         });

         if (!traceReadout) return;

         if (!nextId) {
            traceReadout.classList.remove("is-active");
            traceReadout.textContent = idleReadoutText;
            return;
         }

         var source = milestoneById[nextId];
         var span = source.getAttribute("data-span") || "";
         var summary = source.getAttribute("data-summary") || "";

         traceReadout.classList.add("is-active");
         traceReadout.textContent = "";

         if (span) {
            var spanEl = document.createElement("span");
            spanEl.className = "trace__readout-span";
            spanEl.textContent = span;
            traceReadout.appendChild(spanEl);
         }
         if (span && summary) {
            var sepEl = document.createElement("span");
            sepEl.setAttribute("aria-hidden", "true");
            sepEl.textContent = " · ";
            traceReadout.appendChild(sepEl);
         }
         if (summary) {
            var summaryEl = document.createElement("span");
            summaryEl.textContent = summary;
            traceReadout.appendChild(summaryEl);
         }
      }

      svgMilestones.forEach(function (node) {
         var id = node.getAttribute("data-milestone");
         node.addEventListener("mouseenter", function () {
            hoveredMilestone = id;
            setActiveMilestone(id);
         });
         node.addEventListener("mouseleave", function () {
            if (hoveredMilestone === id) {
               hoveredMilestone = null;
               setActiveMilestone(focusedMilestone);
            }
         });
         node.addEventListener("focus", function () {
            focusedMilestone = id;
            setActiveMilestone(id);
         });
         node.addEventListener("blur", function () {
            if (focusedMilestone === id) {
               focusedMilestone = null;
               setActiveMilestone(hoveredMilestone);
            }
         });
      });

      svgLabels.forEach(function (label) {
         var id = label.getAttribute("data-milestone");
         label.addEventListener("mouseenter", function () {
            hoveredMilestone = id;
            setActiveMilestone(id);
         });
         label.addEventListener("mouseleave", function () {
            if (hoveredMilestone === id) {
               hoveredMilestone = null;
               setActiveMilestone(focusedMilestone);
            }
         });
         label.addEventListener("click", function () {
            var paired = milestoneById[id];
            if (paired) paired.click();
         });
      });

      mobileLinks.forEach(function (link) {
         var id = link.getAttribute("data-milestone");
         link.addEventListener("focus", function () {
            focusedMilestone = id;
            setActiveMilestone(id);
         });
         link.addEventListener("blur", function () {
            if (focusedMilestone === id) {
               focusedMilestone = null;
               setActiveMilestone(hoveredMilestone);
            }
         });
      });

      if (traceSvg) {
         traceSvg.addEventListener("mouseleave", function () {
            hoveredMilestone = null;
            setActiveMilestone(focusedMilestone);
         });
      }

      var activeTarget = null;
      var targetHighlightTimer = null;
      var jumpToken = 0;

      function clearTargetHighlight() {
         if (targetHighlightTimer) {
            window.clearTimeout(targetHighlightTimer);
            targetHighlightTimer = null;
         }
         if (activeTarget) {
            activeTarget.classList.remove("is-trace-target");
            activeTarget = null;
         }
      }

      function applyTargetHighlight(target, focusHeading) {
         clearTargetHighlight();
         activeTarget = target;
         target.classList.add("is-trace-target");

         if (focusHeading) {
            var heading = target.querySelector("h3") || target;
            var hadTabIndex = heading.hasAttribute("tabindex");
            if (!hadTabIndex) {
               heading.setAttribute("tabindex", "-1");
               heading.addEventListener(
                  "blur",
                  function cleanupTabIndex() {
                     heading.removeAttribute("tabindex");
                  },
                  { once: true }
               );
            }
            heading.focus({ preventScroll: true });
         }

         targetHighlightTimer = window.setTimeout(function () {
            if (activeTarget === target) {
               target.classList.remove("is-trace-target");
               activeTarget = null;
            }
            targetHighlightTimer = null;
         }, 1800);
      }

      function whenScrollSettles(onSettled) {
         var done = false;
         var idleTimer = null;

         function finish() {
            if (done) return;
            done = true;
            window.clearTimeout(idleTimer);
            window.removeEventListener("scrollend", finish);
            window.removeEventListener("scroll", onScroll);
            onSettled();
         }

         function onScroll() {
            window.clearTimeout(idleTimer);
            idleTimer = window.setTimeout(finish, 120);
         }

         window.addEventListener("scrollend", finish, { once: true });
         window.addEventListener("scroll", onScroll, { passive: true });
         idleTimer = window.setTimeout(finish, 120);
      }

      function handleMilestoneJump(event, link) {
         if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
         ) {
            return;
         }

         var targetSelector = link.getAttribute("data-target") || link.getAttribute("href");
         if (!targetSelector || targetSelector.charAt(0) !== "#") return;

         var target = document.querySelector(targetSelector);
         if (!target) return;

         event.preventDefault();
         jumpToken += 1;
         var currentJump = jumpToken;
         var isKeyboard = event.detail === 0;
         var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

         clearTargetHighlight();

         if (window.location.hash !== targetSelector && window.history && window.history.pushState) {
            window.history.pushState(null, "", targetSelector);
         }

         if (prefersReduced) {
            target.scrollIntoView({ behavior: "instant", block: "start" });
            applyTargetHighlight(target, isKeyboard);
            return;
         }

         target.scrollIntoView({ behavior: "smooth", block: "start" });
         whenScrollSettles(function () {
            if (currentJump !== jumpToken) return;
            applyTargetHighlight(target, isKeyboard);
         });
      }

      svgMilestones.concat(mobileLinks).forEach(function (link) {
         link.addEventListener("click", function (event) {
            handleMilestoneJump(event, link);
         });
      });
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
