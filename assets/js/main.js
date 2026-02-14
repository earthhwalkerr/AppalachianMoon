// Client-side interactions and data loading for Appalachian Moon
const select = (q) => document.querySelector(q);
const siteHeader = select('.site-header');
const featuredTrackEmbed = select('#featured-track-embed');
const featuredTrackLink = select('#featured-track-link');
const trackList = select('#track-list');
const galleryPreview = select('#gallery-preview');
const galleryPreviewMedia = select('#gallery-preview-media');
const galleryThumbs = select('#gallery-thumbs');
const galleryThumbPrev = select('#gallery-thumb-prev');
const galleryThumbNext = select('#gallery-thumb-next');
const galleryFullscreenBtn = select('#gallery-fullscreen');
const videoPreview = select('#video-preview');
const videoPreviewMedia = select('#video-preview-media');
const videoThumbs = select('#video-thumbs');
const videoThumbPrev = select('#video-thumb-prev');
const videoThumbNext = select('#video-thumb-next');
const tourList = select('#tour-list');
const socialList = select('#social-list');
const supportList = select('#support-links');
const epkDownloads = select('#epk-downloads');
const epkFacts = select('#epk-facts');
const emptyTracks = document.querySelector('[data-empty-tracks]');
const emptyGallery = document.querySelector('[data-empty-gallery]');
const emptyVideos = document.querySelector('[data-empty-videos]');
const emptyTour = document.querySelector('[data-empty-tour]');
const emptySupport = document.querySelector('[data-empty-support]');
const emptyEpk = document.querySelector('[data-empty-epk]');
const heroMedia = select('.hero-media');
const heroPrev = select('#hero-prev');
const heroNext = select('#hero-next');
const lightbox = select('#lightbox');
const lightboxImg = lightbox ? lightbox.querySelector('img') : null;
const lightboxTitle = lightbox ? lightbox.querySelector('.lightbox-title') : null;
const lightboxCaption = lightbox ? lightbox.querySelector('.lightbox-caption') : null;

let heroTimer = null;

const resolveAsset = (src = '') => {
  if (!src) return '';
  if (/^(https?:)?\/\//i.test(src) || src.startsWith('data:')) return src;
  const cleaned = src.replace(/^\//, '');
  const encoded = cleaned
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/');
  return `/${encoded}`;
};

const loadJSON = async (path, fallback = null) => {
  try {
    const res = await fetch(path);
    if (!res.ok) return fallback;
    return await res.json();
  } catch (err) {
    console.error('Failed to load', path, err);
    return fallback;
  }
};

const isVideoFile = (url = '') => /\.(mp4|mov|webm|ogg)$/i.test(url);
const videoMime = (url = '') => {
  const ext = url.split('.').pop()?.toLowerCase();
  if (ext === 'mov') return 'quicktime';
  return ext || 'mp4';
};

const isAudioFile = (url = '') => /\.(wav|mp3|m4a|aac|flac)$/i.test(url);

const youTubeId = (url = '') => {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{6,})/i);
  return match ? match[1] : null;
};

const autoVideoThumb = (item = {}) => {
  if (item.thumb) return item.thumb;
  if (isVideoFile(item.url)) return item.url;
  const yt = youTubeId(item.url || item.embed || '');
  if (yt) return `https://img.youtube.com/vi/${yt}/hqdefault.jpg`;
  return null;
};

const videoPlaceholder = (label = 'Video') => {
  const safe = encodeURIComponent(label);
  return `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 225' fill='none'><rect width='400' height='225' rx='12' fill='%23111'/><circle cx='200' cy='112' r='52' fill='%23fff' opacity='0.08'/><path d='M182 80l70 32-70 32V80z' fill='%23fff'/><text x='20' y='205' fill='%23ccc' font-family='Arial' font-size='20'>${safe}</text></svg>`;
};

let galleryItems = [];
let galleryCurrent = 0;

const showLightbox = () => {
  if (!lightbox || !lightboxImg) return;
  const item = galleryItems[galleryCurrent];
  if (!item?.src) return;
  lightboxImg.src = resolveAsset(item.src);
  lightboxImg.alt = item.alt || item.title || '';
  if (lightboxTitle) lightboxTitle.textContent = item.title || '';
  if (lightboxCaption) lightboxCaption.textContent = item.caption || '';
  lightbox.hidden = false;
};

const setGalleryPreview = (idx) => {
  if (!galleryPreview || !galleryPreviewMedia) return;
  const item = galleryItems[idx];
  if (!item) return;
  galleryCurrent = idx;
  const resolved = resolveAsset(item.src);
  galleryPreviewMedia.innerHTML = item.src
    ? `<img src="${resolved}" alt="${item.alt || item.title || 'Gallery image'}">`
    : '<div class="thumb-fallback">Image</div>';
  const titleEl = galleryPreview.querySelector('.preview-title');
  const captionEl = galleryPreview.querySelector('.preview-caption');
  if (titleEl) titleEl.textContent = item.title || '';
  if (captionEl) captionEl.textContent = item.caption || '';
  galleryThumbs?.querySelectorAll('.thumb-btn').forEach((btn, i) => btn.classList.toggle('active', i === idx));
};

const renderGallery = (items = []) => {
  galleryItems = Array.isArray(items) ? items : [];
  if (!galleryItems.length) {
    if (emptyGallery) emptyGallery.hidden = false;
    if (galleryPreviewMedia) galleryPreviewMedia.innerHTML = '';
    if (galleryThumbs) galleryThumbs.innerHTML = '';
    return;
  }

  if (emptyGallery) emptyGallery.hidden = true;
  if (galleryThumbs) {
    galleryThumbs.innerHTML = galleryItems.map((item, idx) => `
      <button class="thumb-btn ${idx === 0 ? 'active' : ''}" data-gallery-idx="${idx}">
        ${item.src ? `<img src="${resolveAsset(item.src)}" alt="${item.alt || item.title || 'Gallery image'}" loading="lazy">` : '<div class="thumb-fallback">Image</div>'}
      </button>
    `).join('');
  }

  setGalleryPreview(0);
};

let videoItems = [];
let videoCurrent = 0;

const buildVideoShell = (item, idx) => {
  const thumb = autoVideoThumb(item) || videoPlaceholder(item.title || 'Video');
  return `
    <button class="video-shell" data-video-load="true" data-video-idx="${idx}">
      <div class="video-shell-thumb">
        ${isVideoFile(item.url)
          ? `<video preload="metadata" muted playsinline src="${thumb}#t=0.1"></video>`
          : `<img src="${thumb}" alt="${item.title || 'Video thumbnail'}" loading="lazy">`}
        <span class="video-shell-play">▶</span>
      </div>
    </button>
  `;
};

const buildVideoEmbed = (item) => {
  const thumb = item.thumb;

  if (item.embed) {
    return `<div class="video-frame embed">${item.embed}</div>`;
  }

  if (isVideoFile(item.url)) {
    const posterAttr = thumb ? ` poster="${thumb}"` : '';
    const mime = videoMime(item.url);
    return `
      <div class="video-frame">
        <video controls preload="metadata"${posterAttr}>
          <source src="${item.url}" type="video/${mime}">
          Your browser does not support video playback.
        </video>
      </div>
    `;
  }

  const fallbackThumb = thumb
    ? `<img src="${thumb}" alt="${item.title || 'Video thumbnail'}">`
    : '<div class="thumb-fallback">Video</div>';

  return `
    <div class="video-frame embed">
      ${fallbackThumb}
      <a class="btn small" href="${item.url || '#'}" target="_blank" rel="noreferrer">Open video</a>
    </div>
  `;
};

const setVideoPreview = (idx) => {
  if (!videoPreview || !videoPreviewMedia) return;
  const item = videoItems[idx];
  if (!item) return;
  videoCurrent = idx;
  videoPreviewMedia.innerHTML = buildVideoShell(item, idx);
  const titleEl = videoPreview.querySelector('.preview-title');
  const captionEl = videoPreview.querySelector('.preview-caption');
  if (titleEl) titleEl.textContent = item.title || '';
  if (captionEl) captionEl.textContent = item.description || '';
  videoThumbs?.querySelectorAll('.thumb-btn').forEach((btn, i) => btn.classList.toggle('active', i === idx));
};

const renderVideos = (items = []) => {
  videoItems = Array.isArray(items) ? items : [];
  if (!videoItems.length) {
    if (emptyVideos) emptyVideos.hidden = false;
    if (videoPreviewMedia) videoPreviewMedia.innerHTML = '';
    if (videoThumbs) videoThumbs.innerHTML = '';
    return;
  }

  if (emptyVideos) emptyVideos.hidden = true;
  if (videoThumbs) {
    videoThumbs.innerHTML = videoItems.map((item, idx) => {
      const thumb = autoVideoThumb(item);
      const isFile = isVideoFile(item.url);
      const placeholder = videoPlaceholder(item.title || 'Video');
      let thumbMarkup = `<img src="${placeholder}" alt="${item.title || 'Video thumbnail'}" loading="lazy">`;

      if (thumb && !isFile) {
        thumbMarkup = `<img src="${thumb}" alt="${item.title || 'Video thumbnail'}" loading="lazy">`;
      } else if (thumb && isFile) {
        thumbMarkup = `<video class="thumb-video" preload="metadata" muted playsinline src="${thumb}#t=0.1"></video>`;
      }

      return `<button class="thumb-btn ${idx === 0 ? 'active' : ''}" data-video-idx="${idx}">${thumbMarkup}</button>`;
    }).join('');
  }

  setVideoPreview(0);
};

if (videoPreviewMedia) {
  videoPreviewMedia.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-video-load]');
    if (!btn) return;
    const idx = Number(btn.dataset.videoIdx ?? videoCurrent);
    const item = videoItems[idx];
    if (!item) return;
    videoPreviewMedia.innerHTML = buildVideoEmbed(item);
  });
}

const renderTour = (items = []) => {
  if (!tourList || !emptyTour) return;
  if (!items.length) {
    tourList.innerHTML = '';
    emptyTour.hidden = false;
    return;
  }
  emptyTour.hidden = true;
  tourList.innerHTML = items.map((item) => `
    <article class="tour-item">
      <div>
        <p class="muted">${item.city || ''}</p>
        <h3>${item.venue || ''}</h3>
        <p class="muted">${item.datetime || ''}</p>
      </div>
      <a class="btn small" href="${item.linkUrl || '#'}">${item.linkLabel || 'Tickets'}</a>
    </article>
  `).join('');
};

const renderSocials = (items = []) => {
  if (!socialList) return;
  socialList.innerHTML = items.map((item) => `
    <li><a href="${item.url || '#'}" target="_blank" rel="noreferrer">${item.label || item.url}</a></li>
  `).join('');
};

const renderSupport = (support = {}) => {
  if (!supportList || !emptySupport) return;
  const entries = [
    { label: 'Cash App', url: support.cashapp },
    { label: 'Venmo', url: support.venmo },
    { label: 'PayPal', url: support.paypal },
  ].filter((item) => item.url);

  if (!entries.length) {
    supportList.innerHTML = '';
    emptySupport.hidden = false;
    return;
  }

  emptySupport.hidden = true;
  supportList.innerHTML = entries.map((item) => `
    <article class="pay-card">
      <h4>${item.label}</h4>
      <p>Send a quick tip via ${item.label}.</p>
      <a class="btn ghost" href="${item.url}" target="_blank" rel="noreferrer">Open ${item.label}</a>
    </article>
  `).join('');
};

const renderEpk = (epk = {}) => {
  if (!epkDownloads || !emptyEpk) return;
  const entries = [
    { label: 'One-sheet', url: epk.onesheet },
    { label: 'Stage plot', url: epk.stagePlot },
    { label: 'Tech rider', url: epk.techRider },
    { label: 'Press photos', url: epk.pressPhotos },
  ].filter((x) => x.url);

  const facts = Array.isArray(epk.atAGlance) ? epk.atAGlance.filter(Boolean) : [];
  if (epkFacts) {
    epkFacts.innerHTML = facts.length
      ? facts.map((f) => `<li>${f}</li>`).join('')
      : '<li class="muted">Add quick facts in the admin.</li>';
  }

  if (!entries.length) {
    epkDownloads.innerHTML = '';
    emptyEpk.hidden = false;
    return;
  }

  emptyEpk.hidden = true;
  epkDownloads.innerHTML = entries.map((item) => `<li><a href="${item.url}" target="_blank" rel="noreferrer">${item.label}</a></li>`).join('');
};

const renderTracks = (tracks = []) => {
  if (!trackList) return;
  const items = Array.isArray(tracks) ? tracks : [];
  if (!items.length) {
    trackList.innerHTML = '';
    if (emptyTracks) emptyTracks.hidden = false;
    if (featuredTrackEmbed) featuredTrackEmbed.innerHTML = '<p class="muted">Add a track in the dashboard to feature it here.</p>';
    if (featuredTrackLink) featuredTrackLink.hidden = true;
    return;
  }
  if (emptyTracks) emptyTracks.hidden = true;

  const [first, ...rest] = items;
  if (featuredTrackEmbed) {
    if (first.embed) {
      featuredTrackEmbed.innerHTML = first.embed;
    } else if (first.url) {
      const src = resolveAsset(first.url);
      if (isAudioFile(src)) {
        featuredTrackEmbed.innerHTML = `
          <audio controls preload="metadata" style="width:100%">
            <source src="${src}">
            Your browser does not support audio playback.
          </audio>`;
      } else {
        featuredTrackEmbed.innerHTML = `<a class="btn ghost" href="${src}" target="_blank" rel="noreferrer">Open ${first.title || 'Track'}</a>`;
      }
    }
  }
  if (featuredTrackLink) {
    featuredTrackLink.hidden = true;
  }

  const listItems = [first, ...rest].map((item) => {
    const src = resolveAsset(item.url || '');
    const isAudio = isAudioFile(src);
    const action = item.embed
      ? ''
      : isAudio && src
        ? `<audio controls preload="metadata"><source src="${src}">Your browser does not support audio playback.</audio>`
        : (src ? `<a class="btn small ghost" href="${src}" target="_blank" rel="noreferrer">Open</a>` : '');

    return `
      <div class="track-row">
        <div>
          <p class="track-title">${item.title || 'Untitled track'}</p>
          <p class="muted">${item.platform || ''}</p>
        </div>
        ${action}
      </div>`;
  }).join('');
  trackList.innerHTML = listItems;
};

const applyContent = (content = {}) => {
  const get = (path) => path.split('.').reduce((acc, key) => (acc ? acc[key] : undefined), content);

  document.querySelectorAll('[data-content]').forEach((node) => {
    const value = get(node.getAttribute('data-content'));
    if (typeof value === 'string') node.textContent = value;
  });

  const primaryCta = select('[data-content="hero.primaryCta.label"]');
  const secondaryCta = select('[data-content="hero.secondaryCta.label"]');
  const heroPrimaryHref = get('hero.primaryCta.href');
  const heroSecondaryHref = get('hero.secondaryCta.href');
  if (primaryCta && heroPrimaryHref) primaryCta.setAttribute('href', heroPrimaryHref);
  if (secondaryCta && heroSecondaryHref) secondaryCta.setAttribute('href', heroSecondaryHref);

  const form = select('#contact-form');
  const formAction = get('contact.formAction');
  if (formAction && form) form.setAttribute('action', formAction);

  renderTour(get('tour') || []);
  renderSocials(get('socials') || []);
  renderSupport(get('support') || {});
  renderEpk(get('epk') || {});
  renderTracks(get('tracks') || []);

  const heroImages = get('heroImages');
  if (heroMedia && Array.isArray(heroImages) && heroImages.length) {
    const normalized = heroImages.map((h) => {
      if (typeof h === 'string') return { src: h, posX: 50, posY: 50, scale: 115 };
      return { src: h.src, posX: h.posX ?? 50, posY: h.posY ?? 50, scale: h.scale ?? 115 };
    });
    let idx = 0;
    const showHero = (nextIdx) => {
      idx = (nextIdx + normalized.length) % normalized.length;
      const item = normalized[idx];
      if (!item?.src) return;
      const posX = item.posX ?? 50;
      const posY = item.posY ?? 50;
      const scale = item.scale ?? 115;
      const src = resolveAsset(item.src);
      heroMedia.style.backgroundImage = `linear-gradient(rgba(0,0,0,0.35), rgba(0,0,0,0.6)), url('${src}')`;
      heroMedia.style.backgroundPosition = `${posX}% ${posY}%`;
      heroMedia.style.backgroundSize = `${scale}%`;
    };

    const schedule = () => {
      if (heroTimer) clearInterval(heroTimer);
      heroTimer = null;
      if (normalized.length > 1) {
        heroTimer = setInterval(() => showHero(idx + 1), 8000);
      }
    };

    showHero(0);
    schedule();

    if (heroPrev) {
      heroPrev.onclick = () => {
        showHero(idx - 1);
        schedule();
      };
    }
    if (heroNext) {
      heroNext.onclick = () => {
        showHero(idx + 1);
        schedule();
      };
    }
  }
};

const initLightbox = () => {
  if (!lightbox || !lightboxImg) return;

  galleryPreview?.addEventListener('click', showLightbox);
  galleryFullscreenBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    showLightbox();
  });

  const close = () => { lightbox.hidden = true; };
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox || e.target.classList.contains('lightbox-close')) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !lightbox.hidden) close();
  });
};

const initNav = () => {
  const toggle = select('.nav-toggle');
  const menu = select('#nav-menu');
  if (!toggle || !menu) return;
  toggle.addEventListener('click', () => {
    const isOpen = menu.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });
};

const initContactForm = () => {
  const form = select('#contact-form');
  const status = select('.form-status');
  if (!form || !status) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    status.textContent = 'Sending…';

    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
      });

      if (res.ok) {
        status.textContent = 'Thanks! We will get back to you soon.';
        form.reset();
      } else {
        status.textContent = 'Something went wrong. Please email us directly.';
      }
    } catch (err) {
      console.error(err);
      status.textContent = 'Network error. Try again in a moment.';
    }
  });
};

const initHeaderScroll = () => {
  if (!siteHeader) return;
  const onScroll = () => {
    siteHeader.classList.toggle('scrolled', window.scrollY > 10);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
};

const initRevealAnimations = () => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const targets = document.querySelectorAll('.panel, .card, .preview, .thumb-nav, .hero-content, .music-grid, .contact-grid, .support-grid, .epk-grid');
  targets.forEach((el) => el.classList.add('animate-in'));
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  targets.forEach((el) => observer.observe(el));
};

const initYear = () => {
  const yearEl = select('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
};

const bootstrap = async () => {
  initNav();
  initHeaderScroll();
  initRevealAnimations();
  initContactForm();
  initYear();
  initLightbox();

  const [content, galleryData, videoData] = await Promise.all([
    loadJSON('/api/content.php', {}),
    loadJSON('/api/gallery.php', []),
    loadJSON('/api/videos.php', []),
  ]);

  applyContent(content || {});
  renderGallery(galleryData || []);
  renderVideos(videoData || []);

  galleryThumbs?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-gallery-idx]');
    if (!btn) return;
    const idx = Number(btn.dataset.galleryIdx);
    if (!Number.isNaN(idx)) setGalleryPreview(idx);
  });

  videoThumbs?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-video-idx]');
    if (!btn) return;
    const idx = Number(btn.dataset.videoIdx);
    if (!Number.isNaN(idx)) setVideoPreview(idx);
  });

  const attachHoverScroll = (container, btn, dir = 1) => {
    if (!container || !btn) return;
    let rafId = null;
    const speedPerMs = container.clientWidth * 0.0015; // smooth + slower

    const step = (tsPrev) => (tsCurr) => {
      const delta = tsCurr - tsPrev;
      container.scrollLeft += dir * speedPerMs * delta;
      rafId = requestAnimationFrame(step(tsCurr));
    };

    const start = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(step(performance.now()));
    };

    const stop = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    };

    btn.addEventListener('pointerenter', start);
    btn.addEventListener('pointerleave', stop);
    btn.addEventListener('pointercancel', stop);
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); container.scrollLeft += dir * (container.clientWidth * 0.1); });
    btn.addEventListener('pointerup', stop);
  };

  attachHoverScroll(galleryThumbs, galleryThumbPrev, -1);
  attachHoverScroll(galleryThumbs, galleryThumbNext, 1);
  attachHoverScroll(videoThumbs, videoThumbPrev, -1);
  attachHoverScroll(videoThumbs, videoThumbNext, 1);
};

document.addEventListener('DOMContentLoaded', bootstrap);
