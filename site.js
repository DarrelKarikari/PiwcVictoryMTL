/* Shared Header */

const headerContainer = document.getElementById("siteHeader");

if (headerContainer) {
  headerContainer.innerHTML = `
    <header class="header">
      <div class="container header-inner">

        <a class="logo"
           href="index.html#home"
           aria-label="PIWC Victory Montréal home">

          <img src="top-logo1.webp"
               class="logo-mark"
               alt="PIWC Victory Montréal"
               width="320"
               height="95"
               fetchpriority="high">

        </a>

        <button class="menu-button"
                id="menuButton"
                aria-label="Open navigation"
                aria-expanded="false"
                aria-controls="menuOverlay">

          <span class="menu-word" id="menuWord">MENU</span>

          <span class="hamburger" aria-hidden="true">
            <span></span>
            <span></span>
          </span>

        </button>

      </div>
    </header>

    <nav class="menu-overlay"
         id="menuOverlay"
         aria-label="Main navigation"
         inert>

      <div class="menu-list">

        <a href="index.html#home">HOME</a>
        <a href="about.html">ABOUT US</a>
        <a href="theme.html">2027 THEME</a>
        <a href="ministries.html">MINISTRIES</a>
        <a href="leadership.html">LEADERSHIP</a>
        <a href="plan-my-visit.html">PLAN MY VISIT</a>
        <a href="index.html#media">MEDIA</a>
        <a href="index.html#giving">GIVING</a>
        <a href="index.html#contact">CONTACT</a>

      </div>

    </nav>
  `;
}


/* Shared Footer */

const footerContainer = document.getElementById("siteFooter");

if (footerContainer) {
  footerContainer.innerHTML = `
    <footer>

      <div class="container">

        <div class="footer-top">

          <div>

            <p class="small-label">QUICK LINKS</p>

            <a href="about.html">About Us</a>
            <a href="about.html#beliefs">Our Beliefs</a>
            <a href="ministries.html">Ministries</a>
            <a href="leadership.html">Leadership</a>
            <a href="index.html#giving">Give</a>

          </div>

          <div>

            <p class="small-label">CONNECT</p>

            <a href="theme.html">2027 Theme</a>
            <a href="plan-my-visit.html">Plan Your Visit</a>
            <a href="index.html#media">Media</a>
            <a href="index.html#contact">Contact</a>

          </div>

          <div>

            <p class="small-label">SOCIALS</p>

            <a href="https://www.facebook.com/101355061618367/"
               target="_blank"
               rel="noopener noreferrer">
              Facebook
            </a>

            <a href="https://www.youtube.com/@piwcvictorymtl"
               target="_blank"
               rel="noopener noreferrer">
              YouTube
            </a>

            <a href="https://www.instagram.com/piwcvictorymtl/"
               target="_blank"
               rel="noopener noreferrer">
              Instagram
            </a>

          </div>

        </div>

        <div class="footer-brand">VICTORY.</div>

        <div class="footer-bottom">

          <a class="footer-logo"
             href="#"
             aria-label="Back to top">

            <img src="piwc-logo2.webp"
                 alt="PIWC Victory Montréal"
                 width="300"
                 height="240"
                 loading="lazy">

          </a>

          <span>FUEL THE FIRE AND WALK IN VICTORY.</span>

          <span>© ${new Date().getFullYear()}</span>

        </div>

      </div>

    </footer>
  `;
}


/* Back to Top */

(() => {

  const link = footerContainer?.querySelector(".footer-logo");

  if (!link) return;

  const root = document.documentElement;

  let frame = 0;
  let restore = null;

  function stopScrolling() {

    if (frame) cancelAnimationFrame(frame);

    frame = 0;

    if (restore) {
      restore();
      restore = null;
    }

  }

  link.addEventListener("click", event => {

    event.preventDefault();

    stopScrolling();

    const start = Math.max(0, window.scrollY);

    const previous =
      root.style.getPropertyValue("scroll-behavior");

    const priority =
      root.style.getPropertyPriority("scroll-behavior");

    root.style.setProperty(
      "scroll-behavior",
      "auto",
      "important"
    );

    restore = () => {

      if (previous) {

        root.style.setProperty(
          "scroll-behavior",
          previous,
          priority
        );

      } else {

        root.style.removeProperty("scroll-behavior");

      }

    };

    function finish() {

      window.scrollTo(0, 0);

      document.querySelector(".header")?.classList.remove(
        "header-hidden",
        "header-scrolled"
      );

      stopScrolling();

      if (event.detail === 0) {

        document.querySelector(".header .logo")
          ?.focus({ preventScroll: true });

      }

    }

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      start === 0
    ) {

      finish();
      return;

    }

    const duration = 950;
    const started = performance.now();

    function step(now) {

      const progress = Math.max(
        0,
        Math.min((now - started) / duration, 1)
      );

      const eased = 1 - Math.pow(1 - progress, 3);

      if (progress < 1) {

        window.scrollTo(
          0,
          Math.round(start * (1 - eased))
        );

        frame = requestAnimationFrame(step);

      } else {

        finish();

      }

    }

    frame = requestAnimationFrame(step);

  });

  window.addEventListener(
    "wheel",
    stopScrolling,
    { passive: true }
  );

  window.addEventListener(
    "touchstart",
    stopScrolling,
    { passive: true }
  );

  window.addEventListener(
    "keydown",
    stopScrolling
  );

})();


/* Navigation */

const menuButton = document.getElementById("menuButton");
const menuOverlay = document.getElementById("menuOverlay");
const menuWord = document.getElementById("menuWord");

if (menuButton && menuOverlay && menuWord) {

  function setMenu(open) {

    menuOverlay.classList.toggle("open", open);
    document.body.classList.toggle("menu-open", open);

    menuWord.textContent = open ? "CLOSE" : "MENU";

    menuButton.setAttribute(
      "aria-expanded",
      String(open)
    );

    menuButton.setAttribute(
      "aria-label",
      open ? "Close navigation" : "Open navigation"
    );

    if (open) {
      menuOverlay.removeAttribute("inert");
    } else {
      menuOverlay.setAttribute("inert", "");
    }

  }

  menuButton.addEventListener("click", () => {

    setMenu(!menuOverlay.classList.contains("open"));

  });

  menuOverlay.querySelectorAll("a").forEach(link => {

    link.addEventListener("click", () => setMenu(false));

  });

  document.addEventListener("keydown", event => {

    if (event.key === "Escape") setMenu(false);

  });

}


/* Auto-hide Header */

const header = document.querySelector(".header");

if (header) {

  let lastScroll = window.scrollY;

  window.addEventListener("scroll", () => {

    const currentScroll = Math.max(0, window.scrollY);

    header.classList.toggle(
      "header-scrolled",
      currentScroll > 80
    );

    if (
      currentScroll <= 80 ||
      document.body.classList.contains("menu-open")
    ) {

      header.classList.remove("header-hidden");

      lastScroll = currentScroll;

      return;

    }

    if (Math.abs(currentScroll - lastScroll) < 10) return;

    header.classList.toggle(
      "header-hidden",
      currentScroll > lastScroll
    );

    lastScroll = currentScroll;

  }, { passive: true });

}


/* Active Navigation */

const normalize = path =>
  path.replace(/\.html$/, "")
      .replace(/\/index$/, "/")
      .replace(/\/$/, "") || "/";

function updateActiveMenu() {

  document.querySelectorAll(".menu-list a").forEach(link => {

    const url = new URL(link.href);

    const samePage =
      normalize(url.pathname) ===
      normalize(window.location.pathname);

    const sameSection =
      !url.hash ||
      url.hash === (window.location.hash || "#home");

    if (samePage && sameSection) {

      link.setAttribute("aria-current", "page");

    } else {

      link.removeAttribute("aria-current");

    }

  });

}

updateActiveMenu();

window.addEventListener("hashchange", updateActiveMenu);


/* YouTube */

const youtubeState = document.getElementById("youtubeState");
const youtubeVideo = document.getElementById("youtubeVideo");
const youtubeCaption = document.getElementById("youtubeCaption");

if (youtubeState && youtubeVideo && youtubeCaption) {

  let currentYoutubeId = "";

  function showYouTubeFallback() {

    if (currentYoutubeId) return;

    youtubeState.textContent = "WATCH OUR SERMONS";

    youtubeCaption.textContent =
      "Visit our channel for the latest messages and live services.";

    youtubeVideo.innerHTML = `
      <div class="youtube-placeholder">

        <p>Watch our sermons and live services on YouTube.</p>

        <p style="margin-top:16px;">

          <a href="https://www.youtube.com/@piwcvictorymtl"
             target="_blank"
             rel="noopener noreferrer">

            OPEN YOUTUBE ↗

          </a>

        </p>

      </div>
    `;

  }

  async function updateYouTube() {

    try {

      const response = await fetch("/api/youtube", {
        cache: "no-store"
      });

      if (!response.ok) {
        throw new Error("YouTube service unavailable");
      }

      const data = await response.json();

      if (
        !data.videoId ||
        !/^[a-zA-Z0-9_-]{11}$/.test(data.videoId)
      ) {

        throw new Error("Invalid YouTube video");

      }

      youtubeState.textContent =
        data.isLive ? "● LIVE NOW" : "LATEST VIDEO";

      youtubeState.classList.toggle(
        "live-label",
        Boolean(data.isLive)
      );

      youtubeCaption.textContent =
        data.title || "Watch our latest Church service.";

      if (currentYoutubeId !== data.videoId) {

        const iframe = document.createElement("iframe");

        iframe.src =
          "https://www.youtube-nocookie.com/embed/" + data.videoId;

        iframe.title =
          data.title || "PIWC Victory Montréal service";

        iframe.allow =
          "accelerometer; autoplay; clipboard-write; " +
          "encrypted-media; gyroscope; picture-in-picture; web-share";

        iframe.allowFullscreen = true;
        iframe.loading = "lazy";

        youtubeVideo.replaceChildren(iframe);

        currentYoutubeId = data.videoId;

      }

    } catch (error) {

      showYouTubeFallback();

    }

  }

  updateYouTube();

  setInterval(updateYouTube, 5 * 60 * 1000);

}


/* Giving */

const givingEmail = document.getElementById("givingEmail");
const givingCopyStatus = document.getElementById("givingCopyStatus");

if (givingEmail && givingCopyStatus) {

  givingEmail.addEventListener("click", async event => {

    event.preventDefault();

    const email = givingEmail.textContent.trim();

    try {

      await navigator.clipboard.writeText(email);

      givingCopyStatus.textContent = "✓ Email copied!";

      window.setTimeout(() => {

        givingCopyStatus.textContent = "";

      }, 2200);

    } catch (error) {

      givingCopyStatus.textContent =
        "Select the email to copy it.";

      const range = document.createRange();

      range.selectNodeContents(givingEmail);

      const selection = window.getSelection();

      selection.removeAllRanges();
      selection.addRange(range);

    }

  });

}


/* Portrait Animation */

const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

if (!reduceMotion) {

  document.querySelectorAll(".pastoral-portrait").forEach(portrait => {

    const img = portrait.querySelector("img");

    if (!img) return;

    portrait.addEventListener("pointerup", event => {

      if (
        event.pointerType !== "touch" &&
        event.pointerType !== "pen"
      ) return;

      portrait.classList.remove("is-tapped");

      void img.offsetWidth;

      portrait.classList.add("is-tapped");

    });

    img.addEventListener("animationend", event => {

      if (event.animationName === "portraitTapBounce") {

        portrait.classList.remove("is-tapped");

      }

    });

  });

}


/* PIWC Curtain Menu */

(() => {

  function installCurtain() {

    const menu = document.getElementById("menuOverlay");
    const button = document.getElementById("menuButton");
    const list = menu?.querySelector(".menu-list");

    if (!menu || !button || !list) return false;

    if (menu.classList.contains("curtain-menu")) return true;

    const hover = matchMedia(
      "(min-width: 1050px) and (hover: hover) and (pointer: fine)"
    );

    const reduced = matchMedia(
      "(prefers-reduced-motion: reduce)"
    );


    /* Navigation Links */

    const pages = [

      ["HOME", "index.html#home", []],

      ["ABOUT US", "about.html", [

        ["Our Beliefs & Tenets", "about.html#beliefs"],
        ["Leadership", "leadership.html"],
        ["2027 Theme", "theme.html"]

      ]],

      ["MINISTRIES", "ministries.html", [

        ["Men’s Ministry", "ministries.html#men"],
        ["Women’s Ministry", "ministries.html#women"],
        ["Youth & PENSA", "ministries.html#youth"],
        ["Children’s Ministry", "ministries.html#children"],
        ["Evangelism & Outreach", "ministries.html#evangelism"]

      ]],

      ["PLAN MY VISIT", "plan-my-visit.html", [

        ["What to Expect", "plan-my-visit.html#what-to-expect"],
        ["Parking & Accessibility", "plan-my-visit.html#visit-details"]

      ]],

      ["MEDIA", "index.html#media", [

        ["YouTube Channel", "https://www.youtube.com/@piwcvictorymtl"]

      ]],

      ["GIVING", "index.html#giving", []],

      ["CONTACT", "index.html#contact", [

        ["Email the Church", "mailto:victoryassembly@pentecost.ca"],
        ["Church Office", "tel:+15142789716"],
        ["WhatsApp", "https://wa.me/15147271147"]

      ]]

    ];


    /* Preserve Existing Navigation Links */

    const oldLinks = new Map(

      [...list.querySelectorAll("a")].map(
        a => [a.getAttribute("href"), a]
      )

    );

    function makeLink(label, href) {

      const a = oldLinks.get(href) ||
        document.createElement("a");

      a.href = href;
      a.textContent = label;

      if (href.startsWith("https://")) {

        a.target = "_blank";
        a.rel = "noopener noreferrer";

      }

      return a;

    }

    list.replaceChildren();

    menu.classList.add("curtain-menu");


    /* Build Navigation */

    const entries = pages.map(([title, href, subpages], i) => {

      const entry = document.createElement("div");

      entry.className = "curtain-entry";

      entry.style.setProperty(
        "--enter",
        (160 + i * 100) + "ms"
      );

      entry.style.setProperty(
        "--leave",
        (235 + (pages.length - 1 - i) * 38) + "ms"
      );

      const mask = document.createElement("div");

      mask.className = "curtain-mask";

      const head = document.createElement("div");

      head.className = "curtain-head";

      const primary = makeLink(title, href);

      primary.classList.add("curtain-primary");

      head.append(primary);
      mask.append(head);
      entry.append(mask);


      /* Secondary Links */

      if (subpages.length) {

        const toggle = document.createElement("button");

        toggle.type = "button";
        toggle.className = "curtain-toggle";

        toggle.setAttribute(
          "aria-label",
          title + " submenu"
        );

        toggle.setAttribute("aria-expanded", "false");

        toggle.setAttribute(
          "aria-controls",
          "curtain-subnav-" + i
        );

        toggle.innerHTML =
          '<span aria-hidden="true">+</span>';

        head.append(toggle);

        const subnav = document.createElement("div");

        subnav.className = "curtain-subnav";
        subnav.id = "curtain-subnav-" + i;
        subnav.inert = true;

        subpages.forEach(([label, url]) => {

          subnav.append(makeLink(label, url));

        });

        entry.append(subnav);

        toggle.addEventListener("click", () => {

          expand(
            entry.classList.contains("is-expanded")
              ? null
              : entry
          );

        });

      }


      /* Desktop Hover */

      entry.addEventListener("pointerenter", e => {

        if (hover.matches && e.pointerType === "mouse") {

          expand(subpages.length ? entry : null);

        }

      });

      entry.addEventListener("pointerleave", e => {

        if (
          hover.matches &&
          e.pointerType === "mouse" &&
          !entry.contains(document.activeElement)
        ) {

          if (entry.classList.contains("is-expanded")) {

            expand(null);

          }

        }

      });

      entry.addEventListener("focusout", e => {

        if (
          hover.matches &&
          !entry.contains(e.relatedTarget) &&
          !entry.matches(":hover") &&
          entry.classList.contains("is-expanded")
        ) {

          expand(null);

        }

      });

      list.append(entry);

      return entry;

    });


    /* Expand One Submenu */

    function expand(target) {

      entries.forEach(entry => {

        const subnav = entry.querySelector(".curtain-subnav");

        const toggle = entry.querySelector(".curtain-toggle");

        const expanded = Boolean(subnav && entry === target);

        entry.classList.toggle("is-expanded", expanded);

        if (subnav) subnav.inert = !expanded;

        if (toggle) {

          toggle.setAttribute(
            "aria-expanded",
            String(expanded)
          );

        }

      });

    }

    hover.addEventListener("change", () => expand(null));


    /* Social Media Icons */

    const socials = document.createElement("div");

    socials.className = "curtain-socials";

    socials.innerHTML = `

      <a href="https://www.instagram.com/piwcvictorymtl/"
         target="_blank"
         rel="noopener noreferrer"
         aria-label="Instagram (opens in a new tab)">

        <svg viewBox="0 0 24 24" aria-hidden="true">

          <rect x="3" y="3"
                width="18" height="18" rx="5"
                fill="none"
                stroke="currentColor"
                stroke-width="2"/>

          <circle cx="12" cy="12" r="4"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"/>

          <circle cx="17.5" cy="6.5" r="1.3"/>

        </svg>

      </a>

      <a href="https://www.youtube.com/@piwcvictorymtl/"
         target="_blank"
         rel="noopener noreferrer"
         aria-label="YouTube (opens in a new tab)">

        <svg viewBox="0 0 24 24" aria-hidden="true">

          <rect x="2" y="5"
                width="20" height="14" rx="4"/>

          <path d="m10 8.5 6 3.5-6 3.5Z"
                fill="var(--icon-cutout, var(--navy))"/>

        </svg>

      </a>

      <a href="https://www.facebook.com/101355061618367/"
         target="_blank"
         rel="noopener noreferrer"
         aria-label="Facebook (opens in a new tab)">

        <svg viewBox="0 0 24 24" aria-hidden="true">

          <path d="M14 22v-9h3l.5-4H14V7c0-1.2.4-2
                   2-2h2V1.4A23 23 0 0 0 15 1c-3.1
                   0-5 1.9-5 5.4V9H7v4h3v9Z"/>

        </svg>

      </a>

    `;

    const socialStart =
      160 + (pages.length - 1) * 100 + 380 + 40;

    socials.querySelectorAll("a").forEach((a, i, links) => {

      a.style.setProperty(
        "--enter",
        (socialStart + i * 80) + "ms"
      );

      a.style.setProperty(
        "--leave",
        ((links.length - 1 - i) * 35) + "ms"
      );

    });

    menu.querySelector(".menu-socials")?.remove();

    menu.append(socials);


    /* Active Page Highlighting */

    function route(value) {

      const url = new URL(value, location.href);

      if (url.origin !== location.origin) return null;

      const path = url.pathname
        .replace(/\/index(?:\.html)?$/i, "/")
        .replace(/\.html$/i, "")
        .replace(/\/+$/, "") || "/";

      return {

        path,

        hash: url.hash || (path === "/" ? "#home" : "")

      };

    }

    function updateCurrent() {

      const current = route(location.href);

      const links = [...list.querySelectorAll("a")];

      const local = links
        .map(a => ({ a, r: route(a.href) }))
        .filter(x => x.r);

      const match = local.find(x =>

        x.r.path === current.path &&
        x.r.hash === current.hash

      ) || local.find(x =>

        x.r.path === current.path &&
        x.a.classList.contains("curtain-primary")

      );

      links.forEach(a => a.removeAttribute("aria-current"));

      entries.forEach(entry => {

        entry.classList.remove("has-current");

      });

      if (match) {

        match.a.setAttribute("aria-current", "page");

        match.a.closest(".curtain-entry")
          ?.classList.add("has-current");

      }

    }

    updateCurrent();

    window.addEventListener("hashchange", updateCurrent);


    /* Close Menu on Navigation */

    menu.addEventListener("click", e => {

      if (
        e.target.closest("a[href]") &&
        menu.classList.contains("open")
      ) {

        button.click();

      }

    });


    /* Replay and Reverse Animations */

    let wasOpen = menu.classList.contains("open");

    let closeTimer;

    function syncMenu(first = false) {

      const open = menu.classList.contains("open");

      if (!first && open === wasOpen) return;

      wasOpen = open;

      clearTimeout(closeTimer);

      expand(null);

      if (open) {

        menu.classList.remove("is-closing");

        updateCurrent();

        menu.scrollTop = 0;
        list.scrollTop = 0;

        if (!reduced.matches) {

          menu.classList.add("is-resetting");

          void menu.offsetHeight;

          menu.classList.remove("is-resetting");

        }

      } else if (!first && !reduced.matches) {

        menu.classList.add("is-closing");

        closeTimer = setTimeout(() => {

          menu.classList.remove("is-closing");

        }, 1110);

      } else {

        menu.classList.remove("is-closing");

      }

    }

    new MutationObserver(() => syncMenu()).observe(menu, {

      attributes: true,

      attributeFilter: ["class"]

    });

    syncMenu(true);


    /* Keyboard Accessibility */

    document.addEventListener("keydown", e => {

      if (
        e.key !== "Tab" ||
        !menu.classList.contains("open")
      ) return;

      const items = [

        document.querySelector(".header .logo"),

        button,

        ...menu.querySelectorAll("a[href], button")

      ].filter(el =>

        el &&
        !el.closest("[inert]") &&
        el.getClientRects().length

      );

      if (!items.length) return;

      const i = items.indexOf(document.activeElement);

      const next = i < 0

        ? (e.shiftKey ? items.length - 1 : 0)

        : (
            i +
            (e.shiftKey ? -1 : 1) +
            items.length
          ) % items.length;

      e.preventDefault();
      e.stopImmediatePropagation();

      items[next].focus();

    }, true);

    return true;

  }

  if (!installCurtain()) {

    document.addEventListener(
      "DOMContentLoaded",
      installCurtain,
      { once: true }
    );

  }

})();