(() => {
  const header = document.getElementById("header");
  const nav = document.getElementById("nav");
  const navToggle = document.getElementById("navToggle");
  const yearEl = document.getElementById("year");
  const filterBtns = document.querySelectorAll(".filter-bar .filter-btn");
  const wisataItems = document.querySelectorAll(".wisata-item");
  const tipForm = document.getElementById("tipForm");
  const tipResult = document.getElementById("tipResult");
  const sections = document.querySelectorAll("main section[id]");
  const navLinks = document.querySelectorAll(".nav a");
  const publicVideos = document.getElementById("publicVideos");
  const publicSongs = document.getElementById("publicSongs");

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  const onScrollHeader = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 40);
  };

  window.addEventListener("scroll", onScrollHeader, { passive: true });
  onScrollHeader();

  navToggle?.addEventListener("click", () => {
    const open = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!open));
    nav.classList.toggle("is-open", !open);
    header.classList.toggle("menu-open", !open);
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      header.classList.remove("menu-open");
      navToggle?.setAttribute("aria-expanded", "false");
    });
  });

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );

  document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;

      filterBtns.forEach((b) => {
        b.classList.remove("is-active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("is-active");
      btn.setAttribute("aria-selected", "true");

      wisataItems.forEach((item) => {
        const category = item.dataset.category;
        const show = filter === "semua" || category === filter;
        item.classList.toggle("is-hidden", !show);
      });
    });
  });

  const saran = {
    alam: "Mulai dari Gunung Galunggung dan Cipanas, lalu istirahat sore di Situ Gede. Bawa jaket tipis untuk udara pegunungan.",
    budaya: "Kunjungi Kampung Naga di pagi hari, hormati aturan adat, dan lanjutkan ke sentra kerajinan untuk melihat proses pembuatan langsung.",
    kerajinan: "Datangi bengkel Payung Geulis dan Kelom Geulis. Tanya pengrajin tentang motif — banyak yang senang berbagi cerita di balik karyanya.",
    kuliner: "Coba olahan khas Sunda di warung lokal sekitar pusat kota, lalu lengkapi dengan oleh-oleh bordir atau batik sebagai kenang-kenangan.",
  };

  tipForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const minat = document.getElementById("minat").value;
    if (!minat || !saran[minat]) {
      tipResult.hidden = true;
      return;
    }
    tipResult.hidden = false;
    tipResult.textContent = saran[minat];
  });

  const saranForm = document.getElementById("saranForm");
  const saranStatus = document.getElementById("saranStatus");

  saranForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!window.TasikMedia) return;

    try {
      TasikMedia.addFeedback({
        nama: document.getElementById("saranNama").value,
        jenis: document.getElementById("saranJenis").value,
        pesan: document.getElementById("saranPesan").value,
      });
      saranForm.reset();
      saranStatus.hidden = false;
      saranStatus.classList.remove("is-error");
      saranStatus.textContent = "Terima kasih! Saran & kritikmu sudah terkirim.";
      setTimeout(() => {
        saranStatus.hidden = true;
      }, 3500);
    } catch (err) {
      saranStatus.hidden = false;
      saranStatus.classList.add("is-error");
      saranStatus.textContent = err.message || "Gagal mengirim. Coba lagi.";
    }
  });

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navLinks.forEach((link) => {
          const active = link.getAttribute("href") === `#${id}`;
          link.classList.toggle("is-active", active);
        });
      });
    },
    { rootMargin: "-40% 0px -50% 0px", threshold: 0 }
  );

  sections.forEach((section) => sectionObserver.observe(section));

  const mapModal = document.getElementById("mapModal");
  const mapFrame = document.getElementById("mapFrame");
  const mapModalTitle = document.getElementById("mapModalTitle");
  const mapModalAddress = document.getElementById("mapModalAddress");
  const mapOpenExternal = document.getElementById("mapOpenExternal");
  let lastMapTrigger = null;

  const buildOsmEmbed = (lat, lng) => {
    const delta = 0.02;
    const minLon = Number(lng) - delta;
    const minLat = Number(lat) - delta;
    const maxLon = Number(lng) + delta;
    const maxLat = Number(lat) + delta;
    const marker = `${lat}%2C${lng}`;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${minLon}%2C${minLat}%2C${maxLon}%2C${maxLat}&layer=mapnik&marker=${marker}`;
  };

  const openMap = (item, trigger) => {
    const name = item.dataset.name || "Lokasi wisata";
    const address = item.dataset.address || "";
    const lat = item.dataset.lat;
    const lng = item.dataset.lng;

    if (!lat || !lng) return;

    lastMapTrigger = trigger;
    mapModalTitle.textContent = name;
    mapModalAddress.textContent = address;
    mapFrame.src = buildOsmEmbed(lat, lng);
    mapOpenExternal.href = `https://www.google.com/maps?q=${lat},${lng}&z=15`;
    mapModal.hidden = false;
    document.body.classList.add("map-open");
    mapModal.querySelector(".map-modal-close")?.focus();
  };

  const closeMap = () => {
    mapModal.hidden = true;
    document.body.classList.remove("map-open");
    mapFrame.src = "";
    lastMapTrigger?.focus();
    lastMapTrigger = null;
  };

  document.querySelectorAll("[data-map-trigger]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const item = btn.closest(".wisata-item");
      if (item) openMap(item, btn);
    });
  });

  wisataItems.forEach((item) => {
    item.addEventListener("click", (e) => {
      if (e.target.closest("[data-map-trigger]")) return;
      const btn = item.querySelector("[data-map-trigger]");
      openMap(item, btn);
    });
    item.style.cursor = "pointer";
  });

  mapModal?.querySelectorAll("[data-map-close]").forEach((el) => {
    el.addEventListener("click", closeMap);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mapModal && !mapModal.hidden) {
      closeMap();
    }
  });

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  async function renderPublicMedia() {
    if (!window.TasikMedia || !publicVideos || !publicSongs) return;
    const { videos, songs } = TasikMedia.read();

    if (!videos.length) {
      publicVideos.innerHTML = `<div class="media-empty">Belum ada video</div>`;
    } else {
      const cards = await Promise.all(
        videos.map(async (video) => {
          const src = await TasikMedia.getObjectUrl(video.id);
          if (!src) return "";
          return `
            <article class="video-card reveal is-visible">
              <div class="video-frame">
                <video controls preload="metadata" playsinline src="${src}" title="${escapeHtml(video.title)}"></video>
              </div>
              <div class="video-card-body">
                <h3>${escapeHtml(video.title)}</h3>
                <p>${escapeHtml(video.description || "Video budaya & wisata Tasikmalaya.")}</p>
              </div>
            </article>`;
        })
      );
      const html = cards.filter(Boolean).join("");
      publicVideos.innerHTML = html
        ? `<div class="video-grid">${html}</div>`
        : `<div class="media-empty">Belum ada video</div>`;
    }

    if (!songs.length) {
      publicSongs.innerHTML = `<div class="media-empty">Belum ada lagu</div>`;
    } else {
      const cards = await Promise.all(
        songs.map(async (song) => {
          const src = await TasikMedia.getObjectUrl(song.id);
          if (!src) return "";
          return `
            <article class="song-card reveal is-visible">
              <div class="song-icon" aria-hidden="true">♪</div>
              <div class="song-info">
                <h3>${escapeHtml(song.title)}</h3>
                <p class="song-artist">${escapeHtml(song.artist || "Lagu daerah")}</p>
                <audio controls preload="metadata" src="${src}"></audio>
              </div>
            </article>`;
        })
      );
      const html = cards.filter(Boolean).join("");
      publicSongs.innerHTML = html
        ? `<div class="song-list-public">${html}</div>`
        : `<div class="media-empty">Belum ada lagu</div>`;
    }
  }

  const musicPlayer = document.getElementById("musicPlayer");
  const bgMusic = document.getElementById("bgMusic");
  const musicToggle = document.getElementById("musicToggle");
  const musicIcon = document.getElementById("musicIcon");
  const musicLabel = document.getElementById("musicLabel");
  const DEFAULT_BGM =
    "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3";

  let musicReady = false;
  let unlockBound = null;

  function setMusicUi(playing, blocked = false) {
    if (!musicPlayer) return;
    musicPlayer.hidden = false;
    musicPlayer.classList.toggle("is-playing", playing);
    musicPlayer.classList.toggle("is-blocked", blocked);
    if (musicIcon) musicIcon.textContent = playing ? "♪" : "▶";
    if (musicLabel) {
      if (blocked) musicLabel.textContent = "Klik untuk putar lagu";
      else if (playing) musicLabel.textContent = "Musik diputar";
      else musicLabel.textContent = "Musik dijeda";
    }
  }

  async function tryPlayMusic() {
    if (!bgMusic || !musicReady) return false;
    try {
      bgMusic.muted = false;
      bgMusic.volume = 0.45;
      await bgMusic.play();
      setMusicUi(true, false);
      if (unlockBound) {
        document.removeEventListener("pointerdown", unlockBound);
        document.removeEventListener("keydown", unlockBound);
        unlockBound = null;
      }
      return true;
    } catch {
      setMusicUi(false, true);
      return false;
    }
  }

  function armMusicUnlock() {
    if (unlockBound) return;
    unlockBound = () => {
      tryPlayMusic();
    };
    document.addEventListener("pointerdown", unlockBound, { once: true });
    document.addEventListener("keydown", unlockBound, { once: true });
  }

  async function setupAutoplayMusic() {
    if (!bgMusic || !window.TasikMedia) return;

    let src = DEFAULT_BGM;
    let title = "Lagu latar";
    const { songs } = TasikMedia.read();

    if (songs.length) {
      const first = songs[0];
      const url = await TasikMedia.getObjectUrl(first.id);
      if (url) {
        src = url;
        title = first.title || title;
      }
    }

    bgMusic.src = src;
    bgMusic.setAttribute("data-title", title);
    musicReady = true;

    const played = await tryPlayMusic();
    if (!played) armMusicUnlock();
  }

  musicToggle?.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (!bgMusic || !musicReady) return;
    if (bgMusic.paused) {
      await tryPlayMusic();
    } else {
      bgMusic.pause();
      setMusicUi(false, false);
    }
  });

  bgMusic?.addEventListener("play", () => setMusicUi(true, false));
  bgMusic?.addEventListener("pause", () => {
    if (!musicPlayer?.classList.contains("is-blocked")) {
      setMusicUi(false, false);
    }
  });

  renderPublicMedia().then(() => setupAutoplayMusic());

  if (window.TasikMedia?.applyImagesToPage) {
    TasikMedia.applyImagesToPage().catch((err) => console.error(err));
  }
})();
