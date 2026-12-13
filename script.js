(function () {
  // --- Statistics: GoatCounter (cookieless, no banner needed) -----------
  // Fill in your GoatCounter code (the part before .goatcounter.com). Empty = off.
  var GOATCOUNTER_CODE = "joelrydell";

  if (GOATCOUNTER_CODE) {
    var gc = document.createElement("script");
    gc.async = true;
    gc.src = "https://gc.zgo.at/count.js";
    gc.setAttribute("data-goatcounter", "https://" + GOATCOUNTER_CODE + ".goatcounter.com/count");
    document.head.appendChild(gc);
  }

  function track(path, title) {
    if (window.goatcounter && typeof window.goatcounter.count === "function") {
      window.goatcounter.count({ path: path, title: title, event: true });
    }
  }

  // --- Language switch -------------------------------------------------
  var meta = {
    sv: {
      title: "Joel Rydell — Foto & film",
      desc: "Joel Rydell är frilansande fotograf och filmare. Dokumentärt, event, reklam och digitala kampanjer – i Sverige såväl som internationellt.",
      play: "Spela"
    },
    en: {
      title: "Joel Rydell — Photography & film",
      desc: "Joel Rydell is a freelance photographer and filmmaker. Documentary, events, commercials and digital campaigns – in Sweden as well as internationally.",
      play: "Play"
    }
  };

  function saved() {
    try { return localStorage.getItem("lang"); } catch (e) { return null; }
  }

  function setLang(lang, remember) {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-" + lang + "]").forEach(function (el) {
      el.textContent = el.getAttribute("data-" + lang);
    });
    document.querySelectorAll(".lang span").forEach(function (el) {
      el.classList.toggle("on", el.getAttribute("data-lang") === lang);
    });
    document.title = meta[lang].title;
    var d = document.querySelector('meta[name="description"]');
    if (d) d.setAttribute("content", meta[lang].desc);
    document.querySelectorAll(".frame").forEach(function (b) {
      var title = b.parentNode.querySelector("h3").lastChild.textContent;
      b.setAttribute("aria-label", meta[lang].play + ": " + title);
    });
    if (remember) { try { localStorage.setItem("lang", lang); } catch (e) {} }
  }

  // Swedish by default; English for visitors whose browser isn't set to Swedish.
  var initial = saved() || (/^sv/i.test(navigator.language || "sv") ? "sv" : "en");
  setLang(initial, false);

  document.querySelector(".lang").addEventListener("click", function () {
    var next = document.documentElement.lang === "sv" ? "en" : "sv";
    setLang(next, true);
    track("language/" + next, "Language: " + next);
  });

  // --- Films: the YouTube player loads only when clicked ------------------
  // The cover image stays on top until the film is actually playing, and comes
  // back when it ends, so YouTube's own thumbnail and end screen never show.
  var ytApi;
  function loadYT() {
    if (ytApi) return ytApi;
    ytApi = new Promise(function (resolve, reject) {
      if (window.YT && window.YT.Player) return resolve(window.YT);
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () {
        if (typeof prev === "function") prev();
        resolve(window.YT);
      };
      var t = document.createElement("script");
      t.src = "https://www.youtube.com/iframe_api";
      t.onerror = reject;
      document.head.appendChild(t);
      setTimeout(reject, 8000);
    });
    return ytApi;
  }

  function startFilm(btn) {
    var id = btn.getAttribute("data-yt");
    var label = btn.getAttribute("aria-label") || "Film";
    var filmTitle = btn.parentNode.querySelector("h3").lastChild.textContent;
    track("play/" + id, "Play: " + filmTitle);

    var wrap = document.createElement("div");
    wrap.className = "frame live";
    var mount = document.createElement("div");
    wrap.appendChild(mount);

    var cover = document.createElement("button");
    cover.type = "button";
    cover.className = "cover busy";
    cover.setAttribute("aria-label", label);
    cover.appendChild(btn.querySelector("img").cloneNode());
    wrap.appendChild(cover);
    btn.replaceWith(wrap);

    function plainIframe() {
      var f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&playsinline=1";
      f.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
      f.allowFullscreen = true;
      f.referrerPolicy = "strict-origin-when-cross-origin";
      f.title = label;
      wrap.insertBefore(f, cover);
      cover.classList.add("hide");
    }

    loadYT().then(function (YT) {
      var vars = { autoplay: 1, rel: 0, playsinline: 1, modestbranding: 1, iv_load_policy: 3 };
      if (/^https?:$/.test(location.protocol)) vars.origin = location.origin;
      var player = new YT.Player(mount, {
        host: "https://www.youtube-nocookie.com",
        videoId: id,
        width: "100%",
        height: "100%",
        playerVars: vars,
        events: {
          onReady: function (e) { e.target.playVideo(); },
          onError: function (e) {                     // e.g. embedding switched off on YouTube
            cover.classList.remove("hide", "busy");
            cover.setAttribute("data-fallback", "1");
            e.target.destroy();                       // a click on the cover now opens YouTube
          },
          onStateChange: function (e) {
            if (e.data === 1) {                       // playing: reveal the film
              cover.classList.add("hide");
              cover.classList.remove("busy");
            } else if (e.data === 0) {                // ended: cover back, no end screen
              e.target.stopVideo();
              cover.classList.remove("hide", "busy");
            }
          }
        }
      });
      cover.addEventListener("click", function () {  // replay from the cover
        if (cover.getAttribute("data-fallback")) {   // embedding not allowed: open on YouTube
          window.open("https://www.youtube.com/watch?v=" + id, "_blank", "noopener");
          return;
        }
        cover.classList.add("busy");
        player.seekTo(0);
        player.playVideo();
      });
    }).catch(plainIframe);
  }

  document.querySelectorAll("button.frame").forEach(function (b) {
    b.addEventListener("click", function () { startFilm(b); });
  });

  // --- Header name appears once the hero title has scrolled away ----------
  var hero = document.querySelector(".hero");
  function onScroll() {
    document.body.classList.toggle("at-top", window.scrollY < hero.offsetHeight * 0.6);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  document.querySelectorAll(".mail, .ig").forEach(function (a) {
    a.addEventListener("click", function () {
      var kind = a.classList.contains("mail") ? "email" : "instagram";
      track("click/" + kind, "Click: " + kind);
    });
  });

  document.getElementById("year").textContent = new Date().getFullYear();
})();
