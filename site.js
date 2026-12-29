
/* Shared Header */

const headerContainer = document.getElementById("siteHeader");

if (headerContainer) {

  headerContainer.innerHTML = `
    <header class="header">
      <div class="container header-inner">

        <a class="logo"
           href="index.html#home"
           aria-label="PIWC Victory Montréal home">

          <img src="top-logo1.png"
               class="logo-mark"
               alt="Church of Pentecost and PIWC Victory Montréal logo"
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
             href="index.html#home"
             aria-label="PIWC Victory Montréal home">

            <img src="piwc-logo2.png"
                 alt="Original PIWC Montréal logo"
                 width="300"
                 height="130"
                 loading="lazy">

          </a>

          <span>FUEL THE FIRE AND WALK IN VICTORY.</span>

          <span>© ${new Date().getFullYear()}</span>

        </div>

      </div>

    </footer>
  `;

}


/* Navigation */

const menuButton = document.getElementById("menuButton");
const menuOverlay = document.getElementById("menuOverlay");
const menuWord = document.getElementById("menuWord");

if (menuButton && menuOverlay && menuWord) {

  function setMenu(open) {

    menuOverlay.classList.toggle("open",open);
    document.body.classList.toggle("menu-open",open);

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
      menuOverlay.setAttribute("inert","");
    }

  }

  menuButton.addEventListener("click",() => {

    setMenu(!menuOverlay.classList.contains("open"));

  });

  menuOverlay.querySelectorAll("a").forEach(link => {

    link.addEventListener("click",() => setMenu(false));

  });

  document.addEventListener("keydown",event => {

    if (event.key === "Escape") setMenu(false);

  });

}


/* Auto-hide Header */

const header = document.querySelector(".header");

if (header) {

  let lastScroll = window.scrollY;

  window.addEventListener("scroll",() => {

    const currentScroll = Math.max(0,window.scrollY);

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

    if (Math.abs(currentScroll-lastScroll)<10) return;

    header.classList.toggle(
      "header-hidden",
      currentScroll > lastScroll
    );

    lastScroll = currentScroll;

  },{passive:true});

}


/* Active Navigation */

const normalize = path =>
  path.replace(/\.html$/,"")
      .replace(/\/index$/,"/")
      .replace(/\/$/,"") || "/";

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

      link.setAttribute("aria-current","page");

    } else {

      link.removeAttribute("aria-current");

    }

  });

}

updateActiveMenu();

window.addEventListener("hashchange",updateActiveMenu);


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

      const response = await fetch("/api/youtube",{
        cache:"no-store"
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
          "https://www.youtube-nocookie.com/embed/"+data.videoId;

        iframe.title =
          data.title || "PIWC Victory Montréal service";

        iframe.allow =
          "accelerometer; autoplay; clipboard-write; "+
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

  setInterval(updateYouTube,5*60*1000);

}


/* Giving */

const givingEmail = document.getElementById("givingEmail");
const givingCopyStatus = document.getElementById("givingCopyStatus");

if (givingEmail && givingCopyStatus) {

  givingEmail.addEventListener("click",async event => {

    event.preventDefault();

    const email = givingEmail.textContent.trim();

    try {

      await navigator.clipboard.writeText(email);

      givingCopyStatus.textContent = "✓ Email copied!";

      window.setTimeout(() => {

        givingCopyStatus.textContent = "";

      },2200);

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

    portrait.addEventListener("pointerup",event => {

      if (
        event.pointerType !== "touch" &&
        event.pointerType !== "pen"
      ) return;

      portrait.classList.remove("is-tapped");

      void img.offsetWidth;

      portrait.classList.add("is-tapped");

    });

    img.addEventListener("animationend",event => {

      if (event.animationName === "portraitTapBounce") {

        portrait.classList.remove("is-tapped");

      }

    });

  });

}
