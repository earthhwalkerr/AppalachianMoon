'use strict';

const qs = (s) => document.querySelector(s);
const qsa = (s) => Array.from(document.querySelectorAll(s));

const autoSize = (el) => {
  if (!el || el.tagName !== 'TEXTAREA') return;
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
};

const autoSizeAll = () => qsa('textarea').forEach(autoSize);

const syncRange = (el) => {
  if (!el || el.type !== 'range') return;
  const out = qs(`output[data-out="${el.dataset.output}"]`);
  if (out) out.textContent = `${Math.round(Number(el.value))}%`;
};

const syncAllRanges = () => qsa('input[type="range"]').forEach(syncRange);

const state = {
  content: {},
  gallery: [],
  videos: [],
  tracks: [],
  tour: [],
  socials: [],
  heroImages: [],
  epkGlance: [],
};

const statusEl = (key) => qs(`[data-status="${key}"]`);
const setStatus = (key, msg) => { const el = statusEl(key); if (el) el.textContent = msg || ''; };
const setInlineStatus = (key, msg) => { const el = qs(`[data-upload-status="${key}"]`); if (el) el.textContent = msg || ''; };

const showLoginGate = (message) => {
  if (loginGate) loginGate.hidden = false;
  setStatus('login', message || '');
};

const hideLoginGate = () => {
  if (loginGate) {
    loginGate.hidden = true;
    loginGate.style.display = 'none';
  }
  setStatus('login', '');
};

const loginGate = qs('#login-gate');
const loginForm = qs('#login-form');

const resolveAsset = (src) => {
  if (!src) return '';
  if (/^(https?:)?\/\//i.test(src) || src.startsWith('data:')) return src;
  const cleaned = src.replace(/^\//, '');
  const encoded = cleaned
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/');
  return `/${encoded}`;
};

const isVideoFile = (url = '') => /\.(mp4|mov|webm|ogg)$/i.test(url);
const youTubeId = (url = '') => {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{6,})/i);
  return match ? match[1] : null;
};
const autoVideoThumb = (item = {}) => {
  if (item.thumb) return item.thumb;
  if (isVideoFile(item.url)) return item.url;
  const yt = youTubeId(item.url || item.embed || '');
  if (yt) return `https://img.youtube.com/vi/${yt}/hqdefault.jpg`;
  return '';
};
const videoPlaceholder = (label = 'Video') => {
  const safe = encodeURIComponent(label);
  return `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 225' fill='none'><rect width='400' height='225' rx='12' fill='%23111'/><circle cx='200' cy='112' r='52' fill='%23fff' opacity='0.08'/><path d='M182 80l70 32-70 32V80z' fill='%23fff'/><text x='20' y='205' fill='%23ccc' font-family='Arial' font-size='20'>${safe}</text></svg>`;
};

const fetchJson = async (url, options = {}) => {
  const res = await fetch(url, { credentials: 'include', ...options });
  if (!res.ok) {
    const err = new Error(`Failed to load ${url}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
};

const apiGet = (url) => fetchJson(url);
const apiPost = (url, data) => fetch(url, {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
});

const loadWithFallback = async (primary, fallback) => {
  try {
    return await fetchJson(primary, { credentials: 'include' });
  } catch (err) {
    if (err.status === 401) throw err;
    if (!fallback) throw err;
    try {
      return await fetchJson(fallback);
    } catch (err2) {
      console.error('Failed to load both primary and fallback', primary, fallback, err2);
      return null;
    }
  }
};

const uploadInlineFile = async (inputEl, statusKey, onUrl, usePanelStatus = false) => {
  const set = usePanelStatus ? (msg) => setStatus(statusKey, msg) : (msg) => setInlineStatus(statusKey, msg);
  if (!inputEl || !inputEl.files || !inputEl.files.length) {
    set('Choose a file first');
    return;
  }
  const file = inputEl.files[0];
  set('Uploading...');
  const formData = new FormData();
  formData.append('file', file);
  try {
    const res = await fetch('/api/upload.php', {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });
    if (!res.ok) throw new Error('Upload failed');
    const data = await res.json();
    if (!data?.url) throw new Error('No URL returned');
    onUrl(data.url);
    set('Uploaded');
    inputEl.value = '';
  } catch (err) {
    console.error('Upload error', err);
    set('Upload failed. Check file type/size.');
  }
};

const getFromPath = (obj, path) => path.split('.').reduce((acc, key) => (acc ? acc[key] : undefined), obj);
const setAtPath = (obj, path, value) => {
  const parts = path.split('.');
  let ref = obj;
  parts.forEach((key, idx) => {
    if (idx === parts.length - 1) {
      ref[key] = value;
    } else {
      ref[key] = ref[key] || {};
      ref = ref[key];
    }
  });
};

const fillForm = (selector, source) => {
  const form = qs(selector);
  if (!form) return;
  qsa(`${selector} input, ${selector} textarea`).forEach((input) => {
    if (input.type === 'file') return;
    const val = getFromPath(source, input.name);
    if (typeof val === 'string') input.value = val;
  });
};

const collectForm = (selector) => {
  const form = qs(selector);
  const next = {};
  if (!form) return next;
  qsa(`${selector} input, ${selector} textarea`).forEach((input) => {
    setAtPath(next, input.name, input.value);
  });
  return next;
};

const row = (inner) => {
  const div = document.createElement('div');
  div.className = 'row';
  div.innerHTML = inner;
  return div;
};

// Tour
const renderTour = () => {
  const wrap = qs('#tour-list-admin');
  wrap.innerHTML = '';
  state.tour.forEach((item, idx) => {
    const r = row(`
      <div class="inline">
        <label>City/State <input data-key="city" data-idx="${idx}" value="${item.city || ''}"></label>
        <label>Venue <input data-key="venue" data-idx="${idx}" value="${item.venue || ''}"></label>
        <label>Date/Time <input data-key="datetime" data-idx="${idx}" value="${item.datetime || ''}"></label>
        <label>Link Label <input data-key="linkLabel" data-idx="${idx}" value="${item.linkLabel || ''}"></label>
        <label>Link URL <input data-key="linkUrl" data-idx="${idx}" value="${item.linkUrl || ''}"></label>
      </div>
      <div class="actions">
        <button class="remove" data-remove="tour" data-idx="${idx}">Remove</button>
      </div>
    `);
    wrap.appendChild(r);
  });
};

// Socials
const renderSocials = () => {
  const wrap = qs('#social-list-admin');
  wrap.innerHTML = '';
  state.socials.forEach((item, idx) => {
    const r = row(`
      <div class="inline">
        <label>Label <input data-key="label" data-idx="${idx}" value="${item.label || ''}"></label>
        <label>URL <input data-key="url" data-idx="${idx}" value="${item.url || ''}"></label>
      </div>
      <div class="actions">
        <button class="remove" data-remove="social" data-idx="${idx}">Remove</button>
      </div>
    `);
    wrap.appendChild(r);
  });
};

// Hero Images
const renderHeroImages = () => {
  const wrap = qs('#hero-images-admin');
  if (!wrap) return;
  wrap.innerHTML = '';
  state.heroImages.forEach((item, idx) => {
    const libraryOptions = [
      '<option value="">Select from library...</option>',
      ...state.gallery.map((g) => {
        const value = g?.src || '';
        const label = g?.title ? `${g.title} (${g.src})` : (g?.src || 'Untitled');
        const selected = value === item.src ? 'selected' : '';
        return `<option value="${value}" ${selected}>${label}</option>`;
      }),
    ].join('');

    const r = row(`
      <div class="thumb-row">
        <div class="thumb hero" style="${item.src ? `background-image:url('${resolveAsset(item.src)}')` : ''}">${item.src ? '' : '<span class="placeholder">No preview</span>'}</div>
        <div class="inline">
          <label>Choose from library
            <select data-kind="hero" data-key="src" data-idx="${idx}" data-select-src>
              ${libraryOptions}
            </select>
          </label>
          <label>Image URL <input data-kind="hero" data-key="src" data-idx="${idx}" value="${item.src || ''}"></label>
          <div class="inline upload-row">
            <label>Upload image
              <input type="file" accept="image/*" data-upload="hero" data-idx="${idx}">
            </label>
            <p class="status inline-status" data-upload-status="hero-${idx}"></p>
          </div>
          <label class="range-label">
            <div class="range-meta"><span>Pos X</span><output data-out="posX-${idx}">${item.posX ?? 50}%</output></div>
            <input type="range" min="0" max="100" step="1" data-output="posX-${idx}" data-kind="hero" data-key="posX" data-idx="${idx}" value="${item.posX ?? 50}">
          </label>
          <label class="range-label">
            <div class="range-meta"><span>Pos Y</span><output data-out="posY-${idx}">${item.posY ?? 50}%</output></div>
            <input type="range" min="0" max="100" step="1" data-output="posY-${idx}" data-kind="hero" data-key="posY" data-idx="${idx}" value="${item.posY ?? 50}">
          </label>
          <label class="range-label">
            <div class="range-meta"><span>Scale</span><output data-out="scale-${idx}">${item.scale ?? 115}%</output></div>
            <input type="range" min="80" max="150" step="1" data-output="scale-${idx}" data-kind="hero" data-key="scale" data-idx="${idx}" value="${item.scale ?? 115}">
          </label>
        </div>
      </div>
      <div class="actions">
        <button class="remove" data-remove="hero" data-idx="${idx}">Remove</button>
      </div>
    `);
    wrap.appendChild(r);
  });
  syncAllRanges();
};

const persistHeroImages = async () => {
  setStatus('content', 'Saving...');
  await apiPost('/api/content.php', { ...state.content, tour: state.tour, socials: state.socials, heroImages: state.heroImages });
  setStatus('content', 'Saved');
  dirty = false;
};

// Gallery
const renderGallery = () => {
  const wrap = qs('#gallery-list-admin');
  wrap.innerHTML = '';
  state.gallery.forEach((item, idx) => {
    const r = row(`
      <div class="thumb-row">
        <div class="thumb" style="${item.src ? `background-image:url('${resolveAsset(item.src)}')` : ''}">${item.src ? '' : '<span class="placeholder">No preview</span>'}</div>
        <div class="inline">
          <label>Src <input data-key="src" data-idx="${idx}" value="${item.src || ''}"></label>
          <label>Title <input data-key="title" data-idx="${idx}" value="${item.title || ''}"></label>
          <label>Caption <input data-key="caption" data-idx="${idx}" value="${item.caption || ''}"></label>
          <label>Alt <input data-key="alt" data-idx="${idx}" value="${item.alt || ''}"></label>
          <div class="inline upload-row">
            <label>Upload image
              <input type="file" accept="image/*" data-upload="gallery" data-idx="${idx}">
            </label>
            <p class="status inline-status" data-upload-status="gallery-${idx}"></p>
          </div>
        </div>
      </div>
      <div class="actions">
        <button class="remove" data-remove="gallery" data-idx="${idx}">Remove</button>
      </div>
    `);
    wrap.appendChild(r);
  });
};

// Videos
const renderVideos = () => {
  const wrap = qs('#video-list-admin');
  wrap.innerHTML = '';
  state.videos.forEach((item, idx) => {
    const thumbUrl = autoVideoThumb(item);
    const isFile = isVideoFile(item.url);
    const placeholder = videoPlaceholder(item.title || 'Video');
    let thumbHtml = `<div class="thumb" style="background-image:url('${placeholder}')"></div>`;
    if (thumbUrl && !isFile) {
      thumbHtml = `<div class="thumb" style="background-image:url('${resolveAsset(thumbUrl)}')"></div>`;
    } else if (thumbUrl && isFile) {
      thumbHtml = `<div class="thumb video-thumb"><video preload="metadata" muted playsinline src="${resolveAsset(thumbUrl)}#t=0.1"></video></div>`;
    }

    const r = row(`
      <div class="thumb-row">
        ${thumbHtml}
        <div class="inline">
          <label>Title <input data-key="title" data-idx="${idx}" value="${item.title || ''}"></label>
          <label>Description <input data-key="description" data-idx="${idx}" value="${item.description || ''}"></label>
          <label>Video URL <input data-key="url" data-idx="${idx}" value="${item.url || ''}"></label>
          <label>Thumb URL <input data-key="thumb" data-idx="${idx}" value="${item.thumb || ''}"></label>
          <div class="inline upload-row">
            <label>Upload thumbnail
              <input type="file" accept="image/*" data-upload="video-thumb" data-idx="${idx}">
            </label>
            <p class="status inline-status" data-upload-status="video-${idx}"></p>
          </div>
        </div>
      </div>
      <div class="inline">
        <label>Embed HTML (YouTube/Facebook iframe)
          <textarea data-key="embed" data-idx="${idx}" rows="3">${item.embed || ''}</textarea>
        </label>
      </div>
      <div class="actions">
        <button class="remove" data-remove="video" data-idx="${idx}">Remove</button>
      </div>
    `);
    wrap.appendChild(r);
  });
  autoSizeAll();
};

// EPK At a Glance
const renderEpkGlance = () => {
  const wrap = qs('#epk-glance-admin');
  if (!wrap) return;
  wrap.innerHTML = '';
  state.epkGlance.forEach((text, idx) => {
    const r = row(`
      <div class="inline">
        <label>Fact <input data-kind="epk-glance" data-idx="${idx}" value="${text || ''}"></label>
      </div>
      <div class="actions">
        <button class="remove" data-remove="epk-glance" data-idx="${idx}">Remove</button>
      </div>
    `);
    wrap.appendChild(r);
  });
};

// Tracks
const renderTracks = () => {
  const wrap = qs('#track-list-admin');
  if (!wrap) return;
  wrap.innerHTML = '';
  state.tracks.forEach((item, idx) => {
    const r = row(`
      <div class="inline">
        <label>Title <input data-key="title" data-idx="${idx}" value="${item.title || ''}"></label>
        <label>Platform <input data-key="platform" data-idx="${idx}" value="${item.platform || ''}"></label>
        <label>URL <input data-key="url" data-idx="${idx}" value="${item.url || ''}"></label>
      </div>
      <div class="inline">
        <label>Embed HTML (optional)
          <textarea data-key="embed" data-idx="${idx}" rows="3">${item.embed || ''}</textarea>
        </label>
        <div class="inline upload-row">
          <label>Upload audio
            <input type="file" accept="audio/*" data-upload="track" data-idx="${idx}">
          </label>
          <p class="status inline-status" data-upload-status="track-${idx}"></p>
        </div>
      </div>
      <div class="actions">
        <button class="remove" data-remove="track" data-idx="${idx}">Remove</button>
      </div>
    `);
    wrap.appendChild(r);
  });
  autoSizeAll();
};

const persistGallery = async () => {
  setStatus('gallery', 'Saving...');
  await apiPost('/api/gallery.php', state.gallery);
  setStatus('gallery', 'Saved');
  dirty = false;
};

const persistVideos = async () => {
  setStatus('video', 'Saving...');
  await apiPost('/api/videos.php', state.videos);
  setStatus('video', 'Saved');
  dirty = false;
};

const wireListInputs = () => {
  document.body.addEventListener('input', (e) => {
    const target = e.target;
    autoSize(target);
    syncRange(target);
    dirty = true;
    const idx = Number(target.dataset.idx);
    const key = target.dataset.key;
    const kind = target.dataset.kind;
    if (Number.isNaN(idx) || !key) return;
    if (kind === 'hero') {
      state.heroImages[idx][key] = key.startsWith('pos') ? Number(target.value) : target.value;
    } else if (kind === 'epk-glance') {
      state.epkGlance[idx] = target.value;
    } else if (target.closest('#tour-list-admin')) {
      state.tour[idx][key] = target.value;
    } else if (target.closest('#social-list-admin')) {
      state.socials[idx][key] = target.value;
    } else if (target.closest('#gallery-list-admin')) {
      state.gallery[idx][key] = target.value;
    } else if (target.closest('#video-list-admin')) {
      state.videos[idx][key] = target.value;
    } else if (target.closest('#track-list-admin')) {
      state.tracks[idx][key] = target.value;
    }
  });
    document.body.addEventListener('change', (e) => {
      const target = e.target;
      if (target.tagName === 'SELECT') {
        const idx = Number(target.dataset.idx);
        const key = target.dataset.key;
        const kind = target.dataset.kind;
        if (Number.isNaN(idx) || !key) return;
        if (kind === 'hero') {
          state.heroImages[idx][key] = target.value;
          renderHeroImages();
          persistHeroImages();
        }
        // Additional branches for other kinds can be added here
      }
    });

  document.body.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-remove]');
    if (!btn) return;
    if (!confirm('Remove this item?')) return;
    const idx = Number(btn.dataset.idx);
    const kind = btn.dataset.remove;
    if (kind === 'tour') state.tour.splice(idx, 1);
    if (kind === 'social') state.socials.splice(idx, 1);
    if (kind === 'gallery') state.gallery.splice(idx, 1);
    if (kind === 'video') state.videos.splice(idx, 1);
    if (kind === 'hero') state.heroImages.splice(idx, 1);
    if (kind === 'epk-glance') state.epkGlance.splice(idx, 1);
    dirty = true;
    renderTour();
    renderSocials();
    renderGallery();
    renderVideos();
    renderHeroImages();
    renderEpkGlance();
    syncAllRanges();

    // Persist removals immediately for media so they don't return on reload
    if (kind === 'gallery') await persistGallery();
    if (kind === 'video') await persistVideos();
    if (kind === 'hero') await persistHeroImages();
  });

  document.body.addEventListener('change', async (e) => {
    const input = e.target.closest('input[data-upload]');
    if (!input) return;
    const idx = Number(input.dataset.idx);
    const kind = input.dataset.upload;
    if (kind === 'epk') {
      const field = input.dataset.field;
      if (!field) return;
      await uploadInlineFile(input, `epk-${field.split('.').pop()}`, (url) => {
        setAtPath(state.content, field, url);
        const target = qs(`input[name="${field}"]`);
        if (target) target.value = url;
      }, true);
      await apiPost('/api/content.php', { ...state.content, tracks: state.tracks, tour: state.tour, socials: state.socials, heroImages: state.heroImages });
      setStatus('epk', 'Saved');
      return;
    }

    if (Number.isNaN(idx)) return;
    if (kind === 'gallery' && state.gallery[idx]) {
      await uploadInlineFile(input, `gallery-${idx}`, (url) => { state.gallery[idx].src = url; renderGallery(); });
      await persistGallery();
    }
    if (kind === 'video-thumb' && state.videos[idx]) {
      await uploadInlineFile(input, `video-${idx}`, (url) => { state.videos[idx].thumb = url; renderVideos(); });
      await persistVideos();
    }
    if (kind === 'hero' && state.heroImages[idx]) {
      await uploadInlineFile(input, `hero-${idx}`, (url) => { state.heroImages[idx].src = url; renderHeroImages(); });
      await persistHeroImages();
    }
    if (kind === 'track' && state.tracks[idx]) {
      await uploadInlineFile(input, `track-${idx}`, (url) => { state.tracks[idx].url = url; renderTracks(); });
      await apiPost('/api/content.php', { ...state.content, tracks: state.tracks, tour: state.tour, socials: state.socials, heroImages: state.heroImages });
      setStatus('tracks', 'Saved');
    }
  });
};

const bindButtons = () => {
  qs('#add-tour')?.addEventListener('click', () => { state.tour.push({ city: '', venue: '', datetime: '', linkLabel: 'Tickets', linkUrl: '#' }); renderTour(); });
  qs('#add-social')?.addEventListener('click', () => { state.socials.push({ label: '', url: '' }); renderSocials(); });
  qs('#add-gallery')?.addEventListener('click', () => { state.gallery.push({ src: '', title: '', caption: '', alt: '' }); renderGallery(); });
  qs('#add-video')?.addEventListener('click', () => { state.videos.push({ title: '', description: '', url: '', thumb: '', embed: '' }); renderVideos(); });
  qs('#add-track')?.addEventListener('click', () => { state.tracks.push({ title: '', platform: '', url: '', embed: '' }); renderTracks(); });
  qs('#add-hero-image')?.addEventListener('click', () => { state.heroImages.push({ src: '', posX: 50, posY: 50 }); renderHeroImages(); });
  qs('#add-epk-glance')?.addEventListener('click', () => { state.epkGlance.push(''); renderEpkGlance(); });

  qs('#save-tour')?.addEventListener('click', async () => {
    setStatus('tour', 'Saving...');
    await apiPost('/api/content.php', { ...state.content, tour: state.tour });
    setStatus('tour', 'Saved');
    dirty = false;
  });

  qs('#save-social')?.addEventListener('click', async () => {
    setStatus('social', 'Saving...');
    await apiPost('/api/content.php', { ...state.content, socials: state.socials });
    setStatus('social', 'Saved');
    dirty = false;
  });

  qs('#content-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    setStatus('content', 'Saving...');
    const update = collectForm('#content-form');
    state.content = { ...state.content, ...update };
    await apiPost('/api/content.php', { ...state.content, tour: state.tour, socials: state.socials, heroImages: state.heroImages });
    setStatus('content', 'Saved');
    dirty = false;
  });

  qs('#payments-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    setStatus('support', 'Saving...');
    const update = collectForm('#payments-form');
    state.content = { ...state.content, ...update };
    await apiPost('/api/content.php', { ...state.content, tour: state.tour, socials: state.socials, heroImages: state.heroImages });
    setStatus('support', 'Saved');
    dirty = false;
  });

  qs('#save-gallery')?.addEventListener('click', async () => {
    setStatus('gallery', 'Saving...');
    await apiPost('/api/gallery.php', state.gallery);
    setStatus('gallery', 'Saved');
    dirty = false;
  });

  qs('#save-video')?.addEventListener('click', async () => {
    setStatus('video', 'Saving...');
    await apiPost('/api/videos.php', state.videos);
    setStatus('video', 'Saved');
    dirty = false;
  });

  qs('#creds-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    setStatus('creds', 'Saving...');
    const form = e.target;
    const user = form.user?.value || '';
    const password = form.password?.value || '';
    const recoveryCode = form.recovery?.value || '';
    const payload = { user, password };
    if (recoveryCode) payload.recoveryCode = recoveryCode;
    await apiPost('/api/admin/credentials.php', payload);
    setStatus('creds', 'Saved');
    dirty = false;
  });

  qs('#save-tracks')?.addEventListener('click', async () => {
    setStatus('tracks', 'Saving...');
    state.content = { ...state.content, tracks: state.tracks };
    await apiPost('/api/content.php', { ...state.content, tour: state.tour, socials: state.socials, heroImages: state.heroImages });
    setStatus('tracks', 'Saved');
    dirty = false;
  });

  qs('#epk-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    setStatus('epk', 'Saving...');
    const update = collectForm('#epk-form');
    state.content = {
      ...state.content,
      ...update,
      epk: { ...(state.content.epk || {}), ...(update.epk || {}), atAGlance: state.epkGlance },
    };
    await apiPost('/api/content.php', { ...state.content, tour: state.tour, socials: state.socials, heroImages: state.heroImages });
    setStatus('epk', 'Saved');
    dirty = false;
  });
};

const bindLogin = () => {
  if (!loginForm) return;
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    setStatus('login', 'Signing in...');
    const payload = {
      user: loginForm.user?.value || '',
      password: loginForm.password?.value || '',
      recoveryCode: loginForm.recovery?.value || '',
    };
    try {
      await fetchJson('/api/admin/login.php', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      setStatus('login', '');
      hideLoginGate();
      await loadData();
    } catch (err) {
      console.error('Login failed', err);
      setStatus('login', 'Login failed. Check credentials or recovery code.');
    }
  });
};

const bindNavLinks = () => {
  qsa('.nav-link').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const id = btn.dataset.nav;
      const panel = document.getElementById(id);
      if (!panel) return;
      panel.setAttribute('open', 'open');
      panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      qsa('.nav-link').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });
};

const bindDirtyWarning = () => {
  window.addEventListener('beforeunload', (e) => {
    if (!dirty) return;
    e.preventDefault();
    e.returnValue = '';
  });
};

let dirty = false;

const loadData = async () => {
  const [content, gallery, videos, creds] = await Promise.all([
    loadWithFallback('/api/content.php', '/assets/data/content.json'),
    loadWithFallback('/api/gallery.php', '/assets/data/gallery.json'),
    loadWithFallback('/api/videos.php', '/assets/data/videos.json'),
    apiGet('/api/admin/credentials.php').catch(() => null),
  ]);

  state.content = content || {};
  state.gallery = Array.isArray(gallery) ? gallery : [];
  state.videos = Array.isArray(videos) ? videos : [];
  state.tracks = Array.isArray(content?.tracks) ? content.tracks : [];
  state.tour = Array.isArray(content?.tour) ? content.tour : [];
  state.socials = Array.isArray(content?.socials) ? content.socials : [];
  state.epkGlance = Array.isArray(content?.epk?.atAGlance) ? content.epk.atAGlance : [];
  state.heroImages = Array.isArray(content?.heroImages)
    ? content.heroImages.map((h) => {
      if (typeof h === 'string') return { src: h, posX: 50, posY: 50, scale: 115 };
      return { src: h.src, posX: h.posX ?? 50, posY: h.posY ?? 50, scale: h.scale ?? 115 };
    })
    : [];

  fillForm('#content-form', state.content);
  fillForm('#payments-form', state.content);
  fillForm('#epk-form', state.content);
  renderTracks();
  renderTour();
  renderSocials();
  renderGallery();
  renderVideos();
  renderEpkGlance();
  renderHeroImages();
  autoSizeAll();
  syncAllRanges();

  const credsForm = qs('#creds-form');
  if (credsForm && creds?.user) {
    credsForm.user.value = creds.user;
    credsForm.password.value = '';
    if (creds.hasRecovery) {
      credsForm.recovery.placeholder = 'Recovery code set (leave blank to keep)';
    }
  }
};

const bootstrap = async () => {
  wireListInputs();
  bindButtons();
  bindNavLinks();
  bindDirtyWarning();
  bindLogin();

  try {
    await loadData();
    hideLoginGate();
  } catch (err) {
    if (err.status === 401) {
      showLoginGate('Please log in to continue.');
      return;
    }
    console.error('Failed to load admin data', err);
    setStatus('content', 'Load failed');
  }
};

document.addEventListener('DOMContentLoaded', bootstrap);
