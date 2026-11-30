(() => {
  const loginView = document.getElementById("loginView");
  const dashboardView = document.getElementById("dashboardView");
  const loginForm = document.getElementById("loginForm");
  const loginError = document.getElementById("loginError");
  const logoutBtn = document.getElementById("logoutBtn");
  const panelTitle = document.getElementById("panelTitle");
  const panelSubtitle = document.getElementById("panelSubtitle");
  const videoForm = document.getElementById("videoForm");
  const songForm = document.getElementById("songForm");
  const videoList = document.getElementById("videoList");
  const songList = document.getElementById("songList");
  const videoMsg = document.getElementById("videoMsg");
  const songMsg = document.getElementById("songMsg");

  const feedbackList = document.getElementById("feedbackList");

  const imageSlotsEl = document.getElementById("imageSlots");

  const titles = {
    overview: ["Ringkasan", "Kelola konten media website"],
    videos: ["Video", "Unggah file video dari perangkatmu"],
    songs: ["Lagu", "Unggah file lagu / audio dari perangkatmu"],
    images: ["Gambar", "Ganti gambar yang tampil di website"],
    feedback: ["Saran & Kritik", "Lihat masukan dari pengunjung"],
  };

  function showDashboard(show) {
    if (show) {
      loginView.setAttribute("hidden", "");
      dashboardView.removeAttribute("hidden");
    } else {
      loginView.removeAttribute("hidden");
      dashboardView.setAttribute("hidden", "");
    }
  }

  function setPanel(name) {
    document.querySelectorAll(".admin-nav-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.panel === name);
    });
    document.querySelectorAll("[data-panel-view]").forEach((panel) => {
      const active = panel.dataset.panelView === name;
      if (active) {
        panel.removeAttribute("hidden");
      } else {
        panel.setAttribute("hidden", "");
      }
      panel.classList.toggle("is-active", active);
    });
    const [title, subtitle] = titles[name] || titles.overview;
    panelTitle.textContent = title;
    panelSubtitle.textContent = subtitle;

    if (name === "feedback" || name === "overview") {
      refreshStats();
      renderFeedback();
    }
    if (name === "images") {
      renderImages();
    }
  }

  function showMsg(el, text, isError = false) {
    el.hidden = false;
    el.textContent = text;
    el.classList.toggle("is-error", isError);
    setTimeout(() => {
      el.hidden = true;
    }, 3200);
  }

  function refreshStats() {
    const data = TasikMedia.read();
    const feedback = TasikMedia.readFeedback();
    document.getElementById("statVideos").textContent = String(data.videos.length);
    document.getElementById("statSongs").textContent = String(data.songs.length);
    document.getElementById("statTotal").textContent = String(data.videos.length + data.songs.length);
    document.getElementById("statFeedback").textContent = String(feedback.length);
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  async function renderVideos() {
    const { videos } = TasikMedia.read();
    if (!videos.length) {
      videoList.innerHTML = `<p class="empty-state">Belum ada video. Unggah file lewat formulir.</p>`;
      return;
    }

    const rows = await Promise.all(
      videos.map(async (video) => {
        const src = await TasikMedia.getObjectUrl(video.id);
        return `
          <article class="media-row media-row-video">
            <div class="media-preview">
              ${src ? `<video src="${src}" muted preload="metadata"></video>` : `<div class="media-thumb"></div>`}
            </div>
            <div class="media-meta">
              <strong>${escapeHtml(video.title)}</strong>
              <span>${escapeHtml(video.fileName || "video")} · ${TasikMedia.formatSize(video.size || 0)}</span>
            </div>
            <button type="button" class="btn-danger" data-delete-video="${video.id}">Hapus</button>
          </article>
        `;
      })
    );
    videoList.innerHTML = rows.join("");
  }

  async function renderSongs() {
    const { songs } = TasikMedia.read();
    if (!songs.length) {
      songList.innerHTML = `<p class="empty-state">Belum ada lagu. Unggah file lewat formulir.</p>`;
      return;
    }

    songList.innerHTML = songs
      .map(
        (song) => `
          <article class="media-row">
            <div class="media-thumb" style="display:grid;place-items:center;font-size:1.4rem;color:var(--amber)">♪</div>
            <div class="media-meta">
              <strong>${escapeHtml(song.title)}</strong>
              <span>${escapeHtml(song.artist || "Tanpa artis")} · ${escapeHtml(song.fileName || "audio")} · ${TasikMedia.formatSize(song.size || 0)}</span>
            </div>
            <button type="button" class="btn-danger" data-delete-song="${song.id}">Hapus</button>
          </article>
        `
      )
      .join("");
  }

  function formatDate(ts) {
    try {
      return new Date(ts).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  }

  function jenisLabel(jenis) {
    const map = { saran: "Saran", kritik: "Kritik", masukan: "Masukan umum" };
    return map[jenis] || jenis || "Saran";
  }

  function renderFeedback() {
    if (!feedbackList) return;
    const items = TasikMedia.readFeedback();
    const overviewBox = document.getElementById("feedbackPreview");

    if (!items.length) {
      feedbackList.innerHTML = `<p class="empty-state">Belum ada saran atau kritik dari pengunjung.</p>`;
      if (overviewBox) {
        overviewBox.innerHTML = `<p class="empty-state">Belum ada masukan.</p>`;
      }
      return;
    }

    feedbackList.innerHTML = items
      .map(
        (item) => `
          <article class="media-row feedback-row">
            <div class="media-meta">
              <strong>${escapeHtml(item.nama)} · ${escapeHtml(jenisLabel(item.jenis))}</strong>
              <span>${formatDate(item.createdAt)}</span>
              <p class="feedback-pesan">${escapeHtml(item.pesan)}</p>
            </div>
            <button type="button" class="btn-danger" data-delete-feedback="${item.id}">Hapus</button>
          </article>
        `
      )
      .join("");

    if (overviewBox) {
      overviewBox.innerHTML = items
        .slice(0, 3)
        .map(
          (item) => `
            <article class="feedback-preview-item">
              <strong>${escapeHtml(item.nama)}</strong>
              <span>${escapeHtml(jenisLabel(item.jenis))} · ${formatDate(item.createdAt)}</span>
              <p>${escapeHtml(item.pesan)}</p>
            </article>
          `
        )
        .join("");
    }
  }

  async function renderImages() {
    if (!imageSlotsEl) return;
    const meta = TasikMedia.readImageMeta();
    const slots = TasikMedia.IMAGE_SLOTS;

    const rows = await Promise.all(
      slots.map(async (slot) => {
        const info = meta[slot.id];
        const preview = info ? await TasikMedia.getImageUrl(slot.id) : null;
        return `
          <article class="image-slot-card" data-slot="${slot.id}">
            <div class="image-slot-preview" style="${preview ? `background-image:url('${preview}')` : ""}">
              ${preview ? "" : "<span>Default</span>"}
            </div>
            <div class="image-slot-body">
              <strong>${escapeHtml(slot.label)}</strong>
              <span>${info ? `${escapeHtml(info.fileName)} · ${TasikMedia.formatSize(info.size || 0)}` : "Belum diganti · memakai gambar bawaan"}</span>
              <div class="image-slot-actions">
                <label class="btn btn-outline btn-small">
                  Pilih gambar
                  <input type="file" accept="image/*" data-image-upload="${slot.id}" hidden />
                </label>
                ${info ? `<button type="button" class="btn-danger" data-image-reset="${slot.id}">Reset</button>` : ""}
              </div>
              <p class="form-msg" data-image-msg="${slot.id}" hidden></p>
            </div>
          </article>
        `;
      })
    );

    imageSlotsEl.innerHTML = rows.join("");
  }

  async function refreshAll() {
    refreshStats();
    renderFeedback();
    try {
      await renderImages();
    } catch (err) {
      console.error(err);
    }
    try {
      await renderVideos();
    } catch (err) {
      console.error(err);
    }
    try {
      await renderSongs();
    } catch (err) {
      console.error(err);
    }
  }

  if (TasikMedia.isLoggedIn()) {
    showDashboard(true);
    refreshAll();
  }

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const password = document.getElementById("password").value.trim();
    if (!window.TasikMedia) {
      loginError.hidden = false;
      loginError.textContent = "Script belum termuat. Refresh halaman.";
      return;
    }
    if (TasikMedia.login(password)) {
      loginError.hidden = true;
      showDashboard(true);
      refreshAll();
      setPanel("overview");
    } else {
      loginError.hidden = false;
      loginError.textContent = "Password salah. Pakai: admin123";
    }
  });

  logoutBtn.addEventListener("click", () => {
    TasikMedia.logout();
    showDashboard(false);
    loginForm.reset();
  });

  document.querySelectorAll(".admin-nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => setPanel(btn.dataset.panel));
  });

  document.querySelectorAll("[data-goto]").forEach((btn) => {
    btn.addEventListener("click", () => setPanel(btn.dataset.goto));
  });

  const reloadFeedback = () => {
    refreshStats();
    renderFeedback();
  };

  document.getElementById("refreshFeedbackBtn")?.addEventListener("click", reloadFeedback);
  document.getElementById("reloadFeedbackPanel")?.addEventListener("click", (e) => {
    e.preventDefault();
    reloadFeedback();
  });

  window.addEventListener("storage", (e) => {
    if (e.key === "tasik_feedback_v1") {
      refreshStats();
      renderFeedback();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && TasikMedia.isLoggedIn()) {
      refreshStats();
      renderFeedback();
    }
  });

  videoForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("videoTitle").value;
    const description = document.getElementById("videoDesc").value;
    const file = document.getElementById("videoFile").files[0];
    const submitBtn = videoForm.querySelector('button[type="submit"]');

    try {
      submitBtn.disabled = true;
      submitBtn.textContent = "Menyimpan…";
      await TasikMedia.addVideo({ title, description, file });
      videoForm.reset();
      showMsg(videoMsg, "Video berhasil diunggah.");
      await refreshAll();
    } catch (err) {
      showMsg(videoMsg, err.message || "Gagal menyimpan video.", true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Simpan Video";
    }
  });

  songForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("songTitle").value;
    const artist = document.getElementById("songArtist").value;
    const file = document.getElementById("songFile").files[0];
    const submitBtn = songForm.querySelector('button[type="submit"]');

    try {
      submitBtn.disabled = true;
      submitBtn.textContent = "Menyimpan…";
      await TasikMedia.addSong({ title, artist, file });
      songForm.reset();
      showMsg(songMsg, "Lagu berhasil diunggah.");
      await refreshAll();
    } catch (err) {
      showMsg(songMsg, err.message || "Gagal menyimpan lagu.", true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Simpan Lagu";
    }
  });

  videoList.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-delete-video]");
    if (!btn) return;
    if (!confirm("Hapus video ini?")) return;
    await TasikMedia.deleteVideo(btn.dataset.deleteVideo);
    await refreshAll();
  });

  songList.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-delete-song]");
    if (!btn) return;
    if (!confirm("Hapus lagu ini?")) return;
    await TasikMedia.deleteSong(btn.dataset.deleteSong);
    await refreshAll();
  });

  feedbackList?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-delete-feedback]");
    if (!btn) return;
    if (!confirm("Hapus masukan ini?")) return;
    TasikMedia.deleteFeedback(btn.dataset.deleteFeedback);
    await refreshAll();
  });

  document.getElementById("reloadImagesBtn")?.addEventListener("click", () => {
    renderImages();
  });

  imageSlotsEl?.addEventListener("change", async (e) => {
    const input = e.target.closest("[data-image-upload]");
    if (!input || !input.files?.[0]) return;
    const slotId = input.dataset.imageUpload;
    const msg = document.querySelector(`[data-image-msg="${slotId}"]`);
    try {
      await TasikMedia.setImage(slotId, input.files[0]);
      if (msg) {
        msg.hidden = false;
        msg.classList.remove("is-error");
        msg.textContent = "Gambar berhasil diganti.";
      }
      await renderImages();
    } catch (err) {
      if (msg) {
        msg.hidden = false;
        msg.classList.add("is-error");
        msg.textContent = err.message || "Gagal mengunggah gambar.";
      }
    } finally {
      input.value = "";
    }
  });

  imageSlotsEl?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-image-reset]");
    if (!btn) return;
    if (!confirm("Kembalikan ke gambar bawaan?")) return;
    await TasikMedia.resetImage(btn.dataset.imageReset);
    await renderImages();
  });
})();