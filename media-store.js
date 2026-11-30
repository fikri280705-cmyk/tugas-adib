(() => {
  const META_KEY = "tasik_media_v2";
  const FEEDBACK_KEY = "tasik_feedback_v1";
  const IMAGES_KEY = "tasik_images_v1";
  const AUTH_KEY = "tasik_admin_auth";
  const ADMIN_PASSWORD = "admin123";
  const DB_NAME = "tasik_media_files_v2";
  const DB_STORE = "files";
  const MAX_VIDEO_BYTES = 80 * 1024 * 1024;
  const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
  const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

  const IMAGE_SLOTS = [
    { id: "hero", label: "Hero beranda", selector: '[data-image-slot="hero"]', group: "Umum" },
    { id: "budaya-payung", label: "Budaya — Payung Geulis", selector: '[data-image-slot="budaya-payung"]', group: "Budaya" },
    { id: "budaya-kelom", label: "Budaya — Kelom Geulis", selector: '[data-image-slot="budaya-kelom"]', group: "Budaya" },
    { id: "budaya-bordir", label: "Budaya — Bordir & Batik", selector: '[data-image-slot="budaya-bordir"]', group: "Budaya" },
    { id: "budaya-naga", label: "Budaya — Kampung Naga", selector: '[data-image-slot="budaya-naga"]', group: "Budaya" },
    { id: "wisata-galunggung", label: "Wisata — Gunung Galunggung", selector: '[data-image-slot="wisata-galunggung"]', group: "Wisata" },
    { id: "wisata-kampung-naga", label: "Wisata — Kampung Naga", selector: '[data-image-slot="wisata-kampung-naga"]', group: "Wisata" },
    { id: "wisata-situ", label: "Wisata — Situ Gede", selector: '[data-image-slot="wisata-situ"]', group: "Wisata" },
    { id: "wisata-cipanas", label: "Wisata — Cipanas Galunggung", selector: '[data-image-slot="wisata-cipanas"]', group: "Wisata" },
    { id: "wisata-masjid", label: "Wisata — Masjid Agung", selector: '[data-image-slot="wisata-masjid"]', group: "Wisata" },
    { id: "wisata-kerajinan", label: "Wisata — Sentra Kerajinan", selector: '[data-image-slot="wisata-kerajinan"]', group: "Wisata" },
    { id: "jelajah", label: "Panel Jelajah", selector: '[data-image-slot="jelajah"]', group: "Umum" },
  ];

  function imageFileId(slotId) {
    return `img-${slotId}`;
  }

  let dbPromise = null;
  const objectUrls = new Map();

  function emptyData() {
    return { videos: [], songs: [] };
  }

  function readMeta() {
    try {
      localStorage.removeItem("tasik_media_v1");
      const raw = localStorage.getItem(META_KEY);
      if (!raw) {
        const data = emptyData();
        writeMeta(data);
        return data;
      }
      const parsed = JSON.parse(raw);
      return {
        videos: Array.isArray(parsed.videos) ? parsed.videos : [],
        songs: Array.isArray(parsed.songs) ? parsed.songs : [],
      };
    } catch {
      const data = emptyData();
      writeMeta(data);
      return data;
    }
  }

  function writeMeta(data) {
    localStorage.setItem(META_KEY, JSON.stringify(data));
  }

  function uid(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("IndexedDB gagal dibuka."));
    });
    return dbPromise;
  }

  async function putFile(id, blob, mime, fileName) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).put({ id, blob, mime, fileName });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("Gagal menyimpan file."));
    });
  }

  async function getFile(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readonly");
      const req = tx.objectStore(DB_STORE).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error("Gagal membaca file."));
    });
  }

  async function deleteFile(id) {
    revokeUrl(id);
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("Gagal menghapus file."));
    });
  }

  function revokeUrl(id) {
    const url = objectUrls.get(id);
    if (url) {
      URL.revokeObjectURL(url);
      objectUrls.delete(id);
    }
  }

  async function getObjectUrl(id) {
    if (objectUrls.has(id)) return objectUrls.get(id);
    const record = await getFile(id);
    if (!record || !record.blob) return null;
    const url = URL.createObjectURL(record.blob);
    objectUrls.set(id, url);
    return url;
  }

  function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function validateFile(file, kind) {
    if (!file) throw new Error("Pilih file dulu.");
    if (kind === "video") {
      if (!file.type.startsWith("video/")) {
        throw new Error("File harus berupa video (MP4, WebM, dll).");
      }
      if (file.size > MAX_VIDEO_BYTES) {
        throw new Error(`Video terlalu besar (maks ${formatSize(MAX_VIDEO_BYTES)}).`);
      }
    }
    if (kind === "song") {
      if (!file.type.startsWith("audio/")) {
        throw new Error("File harus berupa audio (MP3, WAV, dll).");
      }
      if (file.size > MAX_AUDIO_BYTES) {
        throw new Error(`Audio terlalu besar (maks ${formatSize(MAX_AUDIO_BYTES)}).`);
      }
    }
    if (kind === "image") {
      if (!file.type.startsWith("image/")) {
        throw new Error("File harus berupa gambar (JPG, PNG, WebP, dll).");
      }
      if (file.size > MAX_IMAGE_BYTES) {
        throw new Error(`Gambar terlalu besar (maks ${formatSize(MAX_IMAGE_BYTES)}).`);
      }
    }
  }

  function readImageMeta() {
    try {
      const raw = localStorage.getItem(IMAGES_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function writeImageMeta(meta) {
    localStorage.setItem(IMAGES_KEY, JSON.stringify(meta));
  }

  function readFeedback() {
    try {
      const raw = localStorage.getItem(FEEDBACK_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeFeedback(list) {
    localStorage.setItem(FEEDBACK_KEY, JSON.stringify(list));
  }

  window.TasikMedia = {
    ADMIN_PASSWORD,
    AUTH_KEY,
    IMAGE_SLOTS,
    formatSize,
    read: readMeta,
    uid,
    readFeedback,
    readImageMeta,
    async setImage(slotId, file) {
      const slot = IMAGE_SLOTS.find((s) => s.id === slotId);
      if (!slot) throw new Error("Slot gambar tidak ditemukan.");
      validateFile(file, "image");
      const fileId = imageFileId(slotId);
      revokeUrl(fileId);
      await putFile(fileId, file, file.type, file.name);
      const meta = readImageMeta();
      meta[slotId] = {
        fileName: file.name,
        mime: file.type,
        size: file.size,
        updatedAt: Date.now(),
      };
      writeImageMeta(meta);
      return meta[slotId];
    },
    async resetImage(slotId) {
      const fileId = imageFileId(slotId);
      await deleteFile(fileId);
      const meta = readImageMeta();
      delete meta[slotId];
      writeImageMeta(meta);
    },
    async getImageUrl(slotId) {
      const meta = readImageMeta();
      if (!meta[slotId]) return null;
      return getObjectUrl(imageFileId(slotId));
    },
    async applyImagesToPage(root = document) {
      const meta = readImageMeta();
      await Promise.all(
        IMAGE_SLOTS.map(async (slot) => {
          const el = root.querySelector(slot.selector);
          if (!el) return;
          if (!meta[slot.id]) {
            el.style.removeProperty("background-image");
            el.style.removeProperty("background-size");
            el.style.removeProperty("background-position");
            el.classList.remove("has-custom-image");
            return;
          }
          const url = await getObjectUrl(imageFileId(slot.id));
          if (!url) return;
          if (slot.id === "hero") {
            el.style.backgroundImage = `linear-gradient(180deg, rgba(15, 42, 33, 0.35) 0%, rgba(15, 42, 33, 0.55) 45%, rgba(15, 42, 33, 0.88) 100%), url("${url}")`;
          } else if (slot.id === "jelajah") {
            el.style.backgroundImage = `linear-gradient(135deg, rgba(22, 58, 46, 0.94), rgba(15, 42, 33, 0.98)), url("${url}")`;
          } else {
            el.style.backgroundImage = `url("${url}")`;
          }
          el.style.backgroundSize = "cover";
          el.style.backgroundPosition = "center";
          el.classList.add("has-custom-image");
        })
      );
    },
    addFeedback({ nama, jenis, pesan }) {
      const list = readFeedback();
      const item = {
        id: uid("f"),
        nama: String(nama || "").trim(),
        jenis: String(jenis || "saran").trim(),
        pesan: String(pesan || "").trim(),
        createdAt: Date.now(),
      };
      if (!item.nama || !item.pesan) {
        throw new Error("Nama dan pesan wajib diisi.");
      }
      list.unshift(item);
      writeFeedback(list);
      return item;
    },
    deleteFeedback(id) {
      writeFeedback(readFeedback().filter((item) => item.id !== id));
    },
    async addVideo({ title, description, file }) {
      validateFile(file, "video");
      const id = uid("v");
      await putFile(id, file, file.type, file.name);
      const data = readMeta();
      const item = {
        id,
        title: title.trim(),
        description: (description || "").trim(),
        fileName: file.name,
        mime: file.type,
        size: file.size,
        createdAt: Date.now(),
      };
      data.videos.unshift(item);
      writeMeta(data);
      return item;
    },
    async addSong({ title, artist, file }) {
      validateFile(file, "song");
      const id = uid("s");
      await putFile(id, file, file.type, file.name);
      const data = readMeta();
      const item = {
        id,
        title: title.trim(),
        artist: (artist || "").trim(),
        fileName: file.name,
        mime: file.type,
        size: file.size,
        createdAt: Date.now(),
      };
      data.songs.unshift(item);
      writeMeta(data);
      return item;
    },
    async deleteVideo(id) {
      const data = readMeta();
      data.videos = data.videos.filter((v) => v.id !== id);
      writeMeta(data);
      await deleteFile(id);
    },
    async deleteSong(id) {
      const data = readMeta();
      data.songs = data.songs.filter((s) => s.id !== id);
      writeMeta(data);
      await deleteFile(id);
    },
    getObjectUrl,
    isLoggedIn() {
      try {
        if (sessionStorage.getItem(AUTH_KEY) === "1") return true;
      } catch {
        /* ignore */
      }
      return this._sessionOk === true;
    },
    login(password) {
      const input = String(password || "").trim();
      if (input === ADMIN_PASSWORD) {
        try {
          sessionStorage.setItem(AUTH_KEY, "1");
        } catch {
          /* ignore */
        }
        this._sessionOk = true;
        return true;
      }
      return false;
    },
    _sessionOk: false,
    logout() {
      try {
        sessionStorage.removeItem(AUTH_KEY);
      } catch {
        /* ignore */
      }
      this._sessionOk = false;
    },
  };
})();
