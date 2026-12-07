// ── Home page interactions. Settings, cache and fetch helpers come from boot.js.
'use strict';

const { Nomad } = window;
Nomad.ready = true;
document.documentElement.classList.remove('fail');

(() => {
  // ── Observer fallback
  if (!('IntersectionObserver' in window)) {
    window.IntersectionObserver = class {
      constructor(callback) {
        this.callback = callback;
      }

      observe(target) {
        this.callback([{ isIntersecting: true, target, intersectionRatio: 1 }], this);
      }

      unobserve() {}
      disconnect() {}
    };
  }

  // ── Theme and navigation
  const root = document.documentElement;
  const themeButton = document.querySelector('.theme-toggle');
  const themeIcon = document.querySelector('.theme-icon');
  const menuButton = document.querySelector('.menu-toggle');
  const menu = document.querySelector('.mobile-menu');

  // Icon and label follow the active theme, including changes from the OS or the settings page.
  function syncTheme() {
    if (!themeButton || !themeIcon) return;

    const isDark = root.classList.contains('dark');
    themeIcon.textContent = isDark ? '☼' : '◐';
    themeButton.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  }

  function toggleTheme() {
    Nomad.settings.set('theme', root.classList.contains('dark') ? 'light' : 'dark');
  }

  syncTheme();
  window.addEventListener('nomad:settings', syncTheme);

  if (themeButton)
    themeButton.addEventListener('click', () => {
      const canAnimate = typeof document.startViewTransition === 'function' && !Nomad.calm;

      if (!canAnimate) {
        toggleTheme();
        return;
      }

      // Keep rapid taps from stacking transitions.
      if (root.classList.contains('theme-changing')) return;

      const isSwitchingToDark = !root.classList.contains('dark');
      root.dataset.themeDirection = isSwitchingToDark ? 'down' : 'up';
      root.classList.add('theme-changing');

      const finishTransition = () => {
        root.classList.remove('theme-changing');
        delete root.dataset.themeDirection;
      };

      try {
        const transition = document.startViewTransition(toggleTheme);
        transition.finished.then(finishTransition, finishTransition);
      } catch (error) {
        // If the browser cannot start a transition, still change the theme.
        finishTransition();
        toggleTheme();
      }
    });

  function closeMenu() {
    if (!menu || !menuButton) return;

    menu.classList.remove('open');
    menu.setAttribute('aria-hidden', 'true');
    menuButton.classList.remove('active');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open menu');
    document.body.classList.remove('menu-open');
  }

  if (menu && menuButton) {
    menuButton.addEventListener('click', () => {
      const isOpen = !menu.classList.contains('open');

      menu.classList.toggle('open', isOpen);
      menu.setAttribute('aria-hidden', String(!isOpen));
      menuButton.classList.toggle('active', isOpen);
      menuButton.setAttribute('aria-expanded', String(isOpen));
      menuButton.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
      document.body.classList.toggle('menu-open', isOpen);
    });

    menu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });

  const revealElements = document.querySelectorAll('.reveal');
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -35px 0px' },
  );

  revealElements.forEach((element) => revealObserver.observe(element));

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const contactForm = document.getElementById('contact-form');
  if (contactForm)
    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();

      const formData = new FormData(event.currentTarget);
      const name = formData.get('name');
      const email = formData.get('email');
      const message = formData.get('message');
      const subject = encodeURIComponent(`Hello from ${name}`);
      const body = encodeURIComponent(`${message}\n\nFrom: ${name} <${email}>`);

      window.location.href = `mailto:moqxcz@gmail.com?subject=${subject}&body=${body}`;
    });
})();

(() => {
  // ── Live project data
  const SNAPSHOT = {
    '14,10': 2,
    '14,11': 2,
    '14,5': 2,
    '14,6': 2,
    '14,7': 2,
    '14,8': 2,
    '14,9': 2,
    '15,6': 2,
    '15,7': 2,
    '16,8': 2,
    '17,10': 2,
    '17,9': 2,
    '18,10': 2,
    '18,11': 2,
    '18,5': 2,
    '18,6': 2,
    '18,7': 2,
    '18,8': 2,
    '18,9': 2,
  };

  const USER = Nomad.user;
  const REPOSITORIES_KEY = 'nomad-gh';
  const REPOSITORIES_TTL = 10 * 60 * 1000;
  const REPOSITORIES_URL = `https://api.github.com/users/${USER}/repos?per_page=100`;
  const CANVAS_URL = `https://raw.githubusercontent.com/${USER}/${USER}/main/data/canvas.json`;

  function timeAgo(dateValue) {
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return '';

    const days = (Date.now() - date.getTime()) / 864e5;

    if (days < 1) return 'today';
    if (days < 2) return 'yesterday';
    if (days < 30) return `${Math.floor(days)}d ago`;

    return date.toLocaleDateString('en', {
      month: 'short',
      day: 'numeric',
    });
  }

  function updateRepositoryElements(repositories) {
    if (!Array.isArray(repositories)) return;

    repositories.forEach((repository) => {
      if (!repository || typeof repository.name !== 'string') return;

      const selectorName = repository.name.toLowerCase();
      const matchingElements = Array.from(document.querySelectorAll('[data-repo]')).filter(
        (element) => element.dataset.repo === selectorName,
      );

      matchingElements.forEach((element) => {
        const pushed = timeAgo(repository.pushed_at);

        if (element.matches('.stats')) {
          const values = {
            language: (repository.language || '').toLowerCase(),
            stars: repository.stargazers_count,
            forks: repository.forks_count,
            pushed,
          };

          element.querySelectorAll('[data-k]').forEach((valueElement) => {
            const value = values[valueElement.dataset.k];
            if (value !== undefined && value !== null) {
              valueElement.textContent = value;
            }
          });

          return;
        }

        element.textContent = [
          repository.language,
          `★ ${repository.stargazers_count}`,
          `pushed ${pushed}`,
        ]
          .join(' · ')
          .toLowerCase();
      });
    });
  }

  async function loadRepositoryData() {
    const cached = Nomad.cache.read(REPOSITORIES_KEY, REPOSITORIES_TTL);

    if (cached) {
      updateRepositoryElements(cached);
      return;
    }

    try {
      const repositories = await Nomad.fetchJSON(REPOSITORIES_URL);
      if (!Array.isArray(repositories)) return;

      Nomad.cache.write(REPOSITORIES_KEY, repositories);
      updateRepositoryElements(repositories);
    } catch (error) {
      // The static content stays usable offline.
    }
  }
  loadRepositoryData();

  // ── Clipboard
  function copyTextFallback(value) {
    const temporaryInput = document.createElement('textarea');
    temporaryInput.value = value;
    temporaryInput.style.cssText = 'position:fixed;opacity:0';
    document.body.append(temporaryInput);
    temporaryInput.select();

    const copied = document.execCommand('copy');
    temporaryInput.remove();

    if (!copied) throw new Error('Clipboard copy failed');
  }

  document.querySelectorAll('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(button.dataset.copy);
        } else {
          copyTextFallback(button.dataset.copy);
        }

        const label = button.firstChild;
        if (!label) return;

        const originalText = label.textContent;
        label.textContent = 'copied ✓ ';

        window.setTimeout(() => {
          label.textContent = originalText;
        }, 1400);
      } catch (error) {
        // Clipboard access is optional.
      }
    });
  });

  function initializeCube() {
    const element = document.getElementById('cube');
    if (!element) return;

    const WIDTH = 56;
    const HEIGHT = 28;
    const SHADING = ' .,:;=+*#%@';
    let angleX = 0.5;
    let angleY = 0.7;
    let isVisible = true;

    // ── Prebuild the cube surface once
    const surface = [];
    for (let axis = 0; axis < 3; axis += 1) {
      for (let direction = -1; direction <= 1; direction += 2) {
        for (let u = -1; u <= 1; u += 0.04) {
          for (let v = -1; v <= 1; v += 0.04) {
            const point = [0, 0, 0];
            point[axis] = direction;
            point[(axis + 1) % 3] = u;
            point[(axis + 2) % 3] = v;
            surface.push({
              x: point[0],
              y: point[1],
              z: point[2],
              nx: axis === 0 ? direction : 0,
              ny: axis === 1 ? direction : 0,
              nz: axis === 2 ? direction : 0,
            });
          }
        }
      }
    }

    function renderFrame() {
      const characters = Array(WIDTH * HEIGHT).fill(' ');
      const depthBuffer = new Float32Array(WIDTH * HEIGHT);
      depthBuffer.fill(99);

      // ── Rotate and draw the visible faces
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);
      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);

      for (let i = 0; i < surface.length; i += 1) {
        const point = surface[i];
        const y1 = point.y * cosX - point.z * sinX;
        const z1 = point.y * sinX + point.z * cosX;
        const x2 = point.x * cosY + z1 * sinY;
        const z2 = -point.x * sinY + z1 * cosY;
        const distance = z2 + 5;
        const x = Math.round(WIDTH / 2 + (x2 * 70) / distance);
        const y = Math.round(HEIGHT / 2 + (y1 * 35) / distance);

        if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT) continue;

        const index = y * WIDTH + x;
        if (distance >= depthBuffer[index]) continue;
        depthBuffer[index] = distance;

        const normalY = point.ny * cosX - point.nz * sinX;
        const normalZ = point.ny * sinX + point.nz * cosX;
        const normalX = point.nx * cosY + normalZ * sinY;
        const rotatedNormalZ = -point.nx * sinY + normalZ * cosY;
        const brightness =
          0.3 + 0.7 * Math.max(0, normalX * -0.4 + normalY * -0.6 + rotatedNormalZ * -0.7);

        characters[index] = SHADING[Math.round(brightness * (SHADING.length - 1))];
      }

      element.textContent = characters
        .join('')
        .match(/.{1,56}/g)
        .join('\n');
    }

    renderFrame();

    if (Nomad.calm) return;

    new IntersectionObserver((entries) => {
      isVisible = entries[0].isIntersecting;
    }).observe(element);

    const frameInterval = Nomad.lite ? 110 : 50;

    window.setInterval(() => {
      if (!isVisible || document.hidden) return;

      angleX += 0.03;
      angleY += 0.02;
      renderFrame();
    }, frameInterval);
  }

  initializeCube();

  // ── Pixel wall
  function initializePixelWall() {
    const grid = document.getElementById('grid');
    if (!grid) return;

    const PALETTE = [
      ['Bone', '#efe9dc'],
      ['Ink', '#1b1a17'],
      ['Crimson', '#e8203a'],
      ['Orange', '#ff8a1f'],
      ['Yellow', '#f5d742'],
      ['Green', '#3ecf6e'],
      ['Blue', '#3a7bff'],
      ['Violet', '#9b5cff'],
    ];

    let pixels = SNAPSHOT;
    let selectedPixel = null;
    let selectedColour = 2;

    const cells = new Map();
    const swatches = document.getElementById('swatches');
    const paintLink = document.getElementById('paint');
    const wallCount = document.getElementById('wall-count');
    const positionLabel = document.getElementById('pos');

    if (!swatches || !paintLink || !wallCount || !positionLabel) return;

    function updateSelection() {
      Array.from(swatches.children).forEach((swatch, index) => {
        swatch.classList.toggle('on', index === selectedColour);
      });

      cells.forEach((cell, key) => {
        cell.classList.toggle('sel', Boolean(selectedPixel) && key === selectedPixel.join(','));
      });

      if (!selectedPixel) return;

      const [column, row] = selectedPixel;
      const colourName = PALETTE[selectedColour][0];

      paintLink.href =
        `https://github.com/${USER}/${USER}/issues/new?template=paint.yml` +
        '&title=' +
        encodeURIComponent('paint: pixel') +
        `&column=${column}&row=${row}&colour=${colourName}`;

      positionLabel.textContent = `paint ${column},${row} in ${colourName.toLowerCase()}`;
    }

    function drawPixels() {
      cells.forEach((cell, key) => {
        const colourIndex = pixels[key];
        cell.style.background =
          Number.isInteger(colourIndex) && PALETTE[colourIndex] ? PALETTE[colourIndex][1] : '';
      });

      wallCount.textContent = `${Object.keys(pixels).length} pixels`;
    }

    for (let row = 1; row <= 16; row += 1) {
      for (let column = 1; column <= 32; column += 1) {
        const cell = document.createElement('button');
        const key = `${column},${row}`;

        cell.type = 'button';
        cell.className = 'cell';
        cell.setAttribute('aria-label', `column ${column}, row ${row}`);

        cell.addEventListener('click', () => {
          selectedPixel = [column, row];
          updateSelection();
        });

        grid.append(cell);
        cells.set(key, cell);
      }
    }

    PALETTE.forEach(([name, colour], index) => {
      const swatch = document.createElement('button');

      swatch.type = 'button';
      swatch.style.background = colour;
      swatch.title = name;
      swatch.setAttribute('aria-label', name);

      swatch.addEventListener('click', () => {
        selectedColour = index;
        updateSelection();
      });

      swatches.append(swatch);
    });

    drawPixels();
    updateSelection();

    Nomad.fetchJSON(CANVAS_URL)
      .then((data) => {
        if (!data || !data.pixels || typeof data.pixels !== 'object') return;

        pixels = data.pixels;
        drawPixels();
      })
      .catch(() => {
        // Keep the local pixel snapshot.
      });
  }

  initializePixelWall();
})();

(() => {
  // ── Scroll navigation
  const root = document.documentElement;
  const scrollBehaviour = Nomad.calm ? 'auto' : 'smooth';
  const supportsScrollBehaviour = 'scrollBehavior' in document.documentElement.style;

  const collectSections = () =>
    [
      ...document.querySelectorAll(
        '.hero,.intro,.project-feature,.project-card,.about,.stack,.wide-statement,.wall,.links-section,.contact',
      ),
    ].filter((element) => !element.hidden);
  let sections = collectSections();
  window.addEventListener('nomad:projects', () => {
    sections = collectSections();
    updateDeck();
  });

  const deckNumber = document.getElementById('deck-n');
  const deckHint = document.getElementById('deck-h');
  const deckToggle = document.getElementById('deck-t');

  if (!sections.length || !deckNumber || !deckHint || !deckToggle) return;

  let tapModeEnabled = Nomad.settings.get('tap') === 'on';

  const scrollToPosition = (top) => {
    if (supportsScrollBehaviour) {
      window.scrollTo({ top, behavior: scrollBehaviour });
    } else {
      window.scrollTo(0, top);
    }
  };

  function currentSectionIndex() {
    let currentIndex = 0;

    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= window.innerHeight * 0.55) {
        currentIndex = index;
      }
    });

    return currentIndex;
  }

  function isAtPageEnd() {
    return window.scrollY + window.innerHeight >= root.scrollHeight - 4;
  }

  let scrollFrame = 0;

  function updateDeck() {
    scrollFrame = 0;

    deckNumber.textContent = `${String(currentSectionIndex() + 1).padStart(2, '0')} / ${sections.length}`;

    deckHint.textContent = !tapModeEnabled
      ? 'tap mode off'
      : isAtPageEnd()
        ? 'tap to restart'
        : 'tap anywhere to continue';

    deckToggle.textContent = tapModeEnabled ? 'on' : 'off';
    deckToggle.setAttribute('aria-pressed', String(tapModeEnabled));
    deckToggle.setAttribute('aria-label', `Tap to continue is ${tapModeEnabled ? 'on' : 'off'}`);
  }

  function goToSection(index) {
    const boundedIndex = Math.min(sections.length - 1, Math.max(0, index));
    const section = sections[boundedIndex];
    const bounds = section.getBoundingClientRect();
    const availableHeight = window.innerHeight - 72;

    [section, ...section.querySelectorAll('.reveal')].forEach((element) => {
      if (element.classList.contains('reveal')) {
        element.classList.add('is-visible');
      }
    });

    const targetTop =
      window.scrollY +
      bounds.top -
      72 -
      (bounds.height < availableHeight ? (availableHeight - bounds.height) / 2 : 0);

    scrollToPosition(Math.max(0, targetTop));
  }

  function goNext() {
    if (isAtPageEnd()) {
      goToSection(0);
      return;
    }

    const index = currentSectionIndex();
    const currentSection = sections[index];

    if (currentSection.getBoundingClientRect().bottom > window.innerHeight + 60) {
      scrollToPosition(window.scrollY + window.innerHeight * 0.8);
    } else if (index >= sections.length - 1) {
      scrollToPosition(root.scrollHeight);
    } else {
      goToSection(index + 1);
    }
  }

  function goPrevious() {
    const index = currentSectionIndex();
    const currentSection = sections[index];
    const targetIndex = currentSection.getBoundingClientRect().top < -20 ? index : index - 1;

    goToSection(targetIndex);
  }

  window.addEventListener(
    'scroll',
    () => {
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(updateDeck);
    },
    { passive: true },
  );

  window.addEventListener('resize', updateDeck);

  deckToggle.addEventListener('click', () => {
    tapModeEnabled = !tapModeEnabled;

    Nomad.settings.set('tap', tapModeEnabled ? 'on' : 'off');

    updateDeck();
  });

  document.addEventListener('click', (event) => {
    if (
      !tapModeEnabled ||
      event.target.closest('a,button,input,textarea,select,label,header,.mobile-menu,#deck') ||
      String(getSelection())
    ) {
      return;
    }

    if (event.clientX < window.innerWidth * 0.2) {
      goPrevious();
    } else {
      goNext();
    }
  });

  window.addEventListener('keydown', (event) => {
    if (
      !tapModeEnabled ||
      (event.target.closest && event.target.closest('input,textarea,select,button,a'))
    ) {
      return;
    }

    if (event.key === 'ArrowRight' || event.key === ' ') {
      event.preventDefault();
      goNext();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrevious();
    }
  });

  updateDeck();

  const motionBlurElement = document.getElementById('mb');

  if (!motionBlurElement || Nomad.calm || Nomad.lite || Nomad.settings.get('blur') === 'off') {
    return;
  }

  let lastScrollY = window.scrollY;
  let lastFrameTime = 0;
  let blurAmount = 0;
  let blurFrame = 0;

  function setMotionBlur(value) {
    motionBlurElement.style.backdropFilter = value;
    motionBlurElement.style.webkitBackdropFilter = value;
  }

  function updateMotionBlur(timestamp) {
    const currentScrollY = window.scrollY;
    const velocity =
      Math.abs(currentScrollY - lastScrollY) / Math.max(1, timestamp - lastFrameTime);

    lastScrollY = currentScrollY;
    lastFrameTime = timestamp;

    blurAmount += (Math.min(2.4, velocity * 1.2) - blurAmount) * 0.28;

    setMotionBlur(blurAmount > 0.3 ? `blur(${blurAmount.toFixed(1)}px)` : 'none');

    blurFrame =
      blurAmount > 0.3 || velocity > 0.02 ? window.requestAnimationFrame(updateMotionBlur) : 0;

    if (!blurFrame) setMotionBlur('none');
  }

  window.addEventListener(
    'scroll',
    () => {
      if (blurFrame) return;

      lastFrameTime = performance.now() - 16;
      blurFrame = window.requestAnimationFrame(updateMotionBlur);
    },
    { passive: true },
  );
})();

(() => {
  // ── Projects: order, numbering and the "pinned" tag follow the GitHub pinned repos.
  // GitHub has no public API for pins, so this asks community endpoints and falls back
  // to SNAPSHOT (update it if your pins change and the endpoints are down).
  const MAX = 4; // matches profile.json → projects_source.max
  const SNAPSHOT = ['cubicle', 'echostar'];
  const USER = Nomad.user;
  const PINNED_KEY = 'nomad-pinned';
  const PINNED_TTL = 6 * 60 * 60 * 1000;
  const SOURCES = [
    `https://pinned.berrysauce.dev/get/${USER}`,
    `https://gh-pinned-repos.egoist.dev/?username=${USER}`,
  ];

  const feature = document.querySelector('.project-feature');
  const grid = document.querySelector('.project-grid');
  const counter = document.getElementById('proj-count');
  if (!feature || !grid) return;
  const extra = grid.querySelector('.extra-card');
  const key = (name) => String(name || '').toLowerCase();
  const cards = () => [...grid.querySelectorAll('.project-card[data-project]')];

  const makeCard = (name, info = {}) => {
    const card = document.createElement('article');
    card.className = 'project-card reveal is-visible';
    card.dataset.project = name;
    card.innerHTML =
      '<div class="card-art generic-art"><div class="gen-mark"></div><div class="art-caption"><span class="pn"></span> / <span class="gl"></span></div></div>' +
      '<div class="card-meta"><p class="tiny-label"></p><h3></h3><p class="gd"></p><a class="text-link" target="_blank" rel="noreferrer">explore project <span>↗︎</span></a></div>';
    const set = (selector, text) => {
      card.querySelector(selector).textContent = text;
    };
    set('.gen-mark', name.charAt(0).toUpperCase());
    set('.gl', String(info.language || 'repository').toLowerCase());
    set(
      '.tiny-label',
      [info.language, Number.isFinite(info.stars) ? `★ ${info.stars}` : '']
        .filter(Boolean)
        .join(' · ')
        .toLowerCase(),
    );
    set('h3', name);
    set('.gd', info.description || 'A project from my GitHub.');
    card.querySelector('.tiny-label').dataset.repo = key(name);
    card.querySelector('a').href = `https://github.com/${USER}/${encodeURIComponent(name)}`;
    return card;
  };

  const apply = (rows) => {
    const pins = rows.map((row) => key(row.name));
    const info = {};
    rows.forEach((row) => {
      info[key(row.name)] = row;
    });

    pins.forEach((name) => {
      const known = [feature, ...cards()].some((el) => key(el.dataset.project) === name);
      if (!known) grid.insertBefore(makeCard(info[name].name, info[name]), extra);
    });

    const rank = (el) => {
      const i = pins.indexOf(key(el.dataset.project));
      return i < 0 ? 999 : i;
    };
    const ordered = cards()
      .map((el, index) => [el, index])
      .sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1])
      .map((pair) => pair[0]);
    ordered.forEach((el) => grid.insertBefore(el, extra));

    let number = 1;
    [feature, ...ordered].forEach((el) => {
      el.hidden = number > MAX;
      if (el.hidden) return;
      el.dataset.pinned = pins.includes(key(el.dataset.project)) ? '1' : '0';
      const slot = el.querySelector('.pn');
      if (slot) slot.textContent = String(number).padStart(2, '0');
      number += 1;
    });
    if (counter) counter.textContent = `01 — ${String(number - 1).padStart(2, '0')}`;
    window.dispatchEvent(new Event('nomad:projects'));
  };

  const fetchPinned = async () => {
    for (const url of SOURCES) {
      try {
        const data = await Nomad.fetchJSON(url, 4500);
        const list = Array.isArray(data) ? data : data && (data.data || data.pinned || data.repos);
        const rows = (Array.isArray(list) ? list : [])
          .map((o) => ({
            name: o.name || o.repo,
            description: o.description,
            language: o.language,
            stars: o.stars,
          }))
          .filter((o) => /^[\w.-]+$/.test(o.name || ''));
        if (rows.length) return rows;
      } catch (error) {
        /* try the next source */
      }
    }
    return null;
  };

  // Show the last answer (even a stale one) straight away, then refresh it when it is old.
  const stale = Nomad.cache.read(PINNED_KEY, Infinity);
  apply(stale || SNAPSHOT.map((name) => ({ name })));

  if (!Nomad.cache.read(PINNED_KEY, PINNED_TTL)) {
    fetchPinned().then((rows) => {
      if (!rows) return;

      Nomad.cache.write(PINNED_KEY, rows);
      apply(rows);
    });
  }
})();
