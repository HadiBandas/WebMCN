(() => {
  const root = document.documentElement;
  const words = JSON.parse(document.getElementById('site-copy').textContent);
  const themeControl = document.getElementById('theme-choice');
  const storageKey = 'mazdi-theme';
  const manualThemes = ['light', 'dark'];
  const deviceTheme = matchMedia('(prefers-color-scheme: light)');
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function setTheme(value) {
    if (manualThemes.includes(value)) {
      root.dataset.theme = value;
    } else {
      delete root.dataset.theme;
    }
    const current = root.dataset.theme || (deviceTheme.matches ? 'light' : 'dark');
    themeColor.content = current === 'light' ? '#ffffff' : '#0a0a0a';
  }

  themeControl.hidden = false;
  themeControl.value = root.dataset.theme || 'system';
  setTheme(themeControl.value);
  themeControl.addEventListener('change', () => {
    setTheme(themeControl.value);
    try {
      localStorage.setItem(storageKey, themeControl.value);
    } catch {
      // The current page can still switch themes when storage is disabled.
    }
  });
  deviceTheme.addEventListener('change', () => setTheme(themeControl.value));

  const languageLink = document.querySelector('[data-preview-href]');
  function updateLanguageLink() {
    const destination = location.protocol === 'file:'
      ? languageLink.dataset.previewHref
      : languageLink.dataset.liveHref;
    languageLink.setAttribute('href', destination + location.hash);
  }
  updateLanguageLink();
  addEventListener('hashchange', updateLanguageLink);

  const clients = document.getElementById('client-logos');
  const clientsToggle = document.querySelector('.clients-toggle');
  const clientTrack = clients.querySelector('.clients-track');
  const repeatedClients = clientTrack.firstElementChild.cloneNode(true);
  repeatedClients.setAttribute('aria-hidden', 'true');
  clientTrack.append(repeatedClients);

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pauseClientsLabel = clientsToggle.textContent;

  function setClientAnimation(playing) {
    clients.toggleAttribute('data-playing', playing);
    clients.tabIndex = playing ? -1 : 0;
    clientsToggle.textContent = playing ? pauseClientsLabel : clientsToggle.dataset.playLabel;
    if (playing) clients.scrollLeft = 0;
  }

  function updateClientMotionPreference() {
    setClientAnimation(!reducedMotion.matches);
    clientsToggle.hidden = reducedMotion.matches;
  }

  updateClientMotionPreference();
  reducedMotion.addEventListener('change', updateClientMotionPreference);
  clientsToggle.addEventListener('click', () => setClientAnimation(!clients.hasAttribute('data-playing')));

  let clientDrag;
  clients.setAttribute('data-draggable', '');
  clients.addEventListener('dragstart', event => event.preventDefault());
  clients.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    if (event.pointerType === 'touch' && !clients.hasAttribute('data-playing')) return;
    clientDrag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  clients.addEventListener('pointermove', event => {
    if (event.pointerId !== clientDrag?.id) return;
    const distance = event.clientX - clientDrag.x;
    if (!clientDrag.active) {
      if (Math.abs(distance) < 6 || Math.abs(distance) < Math.abs(event.clientY - clientDrag.y)) return;
      clientDrag.active = true;
      clientDrag.animation = clientTrack.getAnimations()[0];
      clientDrag.start = clientDrag.animation?.currentTime ?? clients.scrollLeft;
      clientDrag.width = repeatedClients.offsetWidth;
      clients.setPointerCapture(event.pointerId);
      clients.setAttribute('data-dragging', '');
    }

    const { animation, start, width } = clientDrag;
    if (animation && width) {
      const duration = animation.effect.getTiming().duration;
      const time = start - distance * duration / width;
      animation.currentTime = ((time % duration) + duration) % duration;
    } else {
      clients.scrollLeft = start - distance;
    }
  });
  function finishClientDrag(event) {
    if (event.pointerId !== clientDrag?.id) return;
    clientDrag = undefined;
    clients.removeAttribute('data-dragging');
  }
  clients.addEventListener('pointerup', finishClientDrag);
  clients.addEventListener('pointercancel', finishClientDrag);
  clients.addEventListener('lostpointercapture', finishClientDrag);
  clients.addEventListener('pointerleave', event => {
    if (!clients.hasPointerCapture(event.pointerId)) finishClientDrag(event);
  });

  const mobileMenu = document.querySelector('.mobile-nav');
  mobileMenu.addEventListener('click', event => {
    if (event.target.closest('nav a')) mobileMenu.open = false;
  });
  mobileMenu.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !mobileMenu.open) return;
    mobileMenu.open = false;
    mobileMenu.querySelector('summary').focus();
  });

  const dialog = document.getElementById('photo-dialog');
  const largePhoto = document.getElementById('large-photo');
  document.querySelectorAll('.photo-btn').forEach(button => {
    button.addEventListener('click', () => {
      const thumbnail = button.querySelector('img');
      largePhoto.src = thumbnail.src;
      largePhoto.alt = thumbnail.alt;
      dialog.showModal();
    });
  });
  document.getElementById('close-photo').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });

  const filters = document.getElementById('portfolio-filters');
  const filterButtons = Array.from(filters.querySelectorAll('button[data-filter]'));
  const portfolioProjects = document.getElementById('portfolio-projects');
  const projects = portfolioProjects.querySelectorAll('.project[data-category]');
  const projectCount = document.getElementById('portfolio-count');
  const portfolioCta = document.getElementById('portfolio-cta');
  filters.hidden = false;
  filters.addEventListener('click', event => {
    const active = event.target.closest('button[data-filter]');
    if (!active) return;
    const category = active.dataset.filter;
    const filtered = category !== 'all';
    portfolioProjects.toggleAttribute('data-filtered', filtered);
    portfolioCta.hidden = filtered;
    filterButtons.forEach(button => button.setAttribute('aria-pressed', String(button === active)));
    let shown = 0;
    projects.forEach(project => {
      project.hidden = filtered && project.dataset.category !== category;
      if (!project.hidden) shown++;
    });
    projectCount.textContent = shown + ' ' + (shown === 1 ? words.project : words.projects);
  });

  const progressBar = document.querySelector('.bar');
  const steps = document.querySelector('.steps');
  const items = Array.from(steps.querySelectorAll('li'));
  function updateProgress() {
    progressBar.style.transform = 'scaleX(' + scrollY / ((root.scrollHeight - innerHeight) || 1) + ')';
    const rect = steps.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (innerHeight * .78 - rect.top) / (rect.height || 1)));
    items.forEach((item, index) => item.classList.toggle('on', progress > index / items.length + .02));
  }
  addEventListener('scroll', updateProgress, { passive: true });
  addEventListener('resize', updateProgress);
  updateProgress();

  const form = document.getElementById('f');
  const error = document.getElementById('er');
  const confirmation = document.getElementById('ok');
  const whatsappLink = document.getElementById('wl');

  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const name = data.get('n').trim();
    const services = data.getAll('k');
    confirmation.hidden = true;
    const nameField = form.elements.namedItem('n');
    if (!name) {
      error.textContent = words.required;
      error.hidden = false;
      nameField.setAttribute('aria-invalid', 'true');
      nameField.setAttribute('aria-describedby', 'er');
      nameField.focus();
      return;
    }
    error.hidden = true;
    nameField.removeAttribute('aria-invalid');
    nameField.removeAttribute('aria-describedby');
    const organization = data.get('c').trim();
    const details = [words.greeting + name + (organization ? words.from + organization : '') + '.'];
    if (services.length) details.push(words.services + ': ' + services.join(', '));
    for (const [field, label] of [['l', words.location], ['t', words.date], ['o', words.notes]]) {
      const value = data.get(field).trim();
      if (value) details.push(label + ': ' + value);
    }
    const url = 'https://wa.me/6287770172323?text=' + encodeURIComponent(details.join('\n'));
    whatsappLink.href = url;
    confirmation.hidden = false;
    window.open(url, '_blank', 'noopener');
  });
  form.elements.namedItem('n').addEventListener('input', event => {
    if (event.target.hasAttribute('aria-invalid') && event.target.value.trim()) {
      event.target.removeAttribute('aria-invalid');
      event.target.removeAttribute('aria-describedby');
      error.hidden = true;
    }
  });
})();
