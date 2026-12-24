/* archxwud.com: navigation, index preview, lightbox, video facade, reveal, project tools. No dependencies. */
(function () {
  document.documentElement.classList.add('js');
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Header: hairline on scroll, hide on scroll down, show on scroll up */
  var header = $('#site-header');
  var lastY = window.scrollY, ticking = false;
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 8);
    if (!document.body.classList.contains('nav-open')) {
      if (y > lastY + 6 && y > 160) header.classList.add('is-hidden');
      else if (y < lastY - 6 || y < 160) header.classList.remove('is-hidden');
    }
    lastY = y; ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
  onScroll();
  // Keyboard users: never hide the header while focus is inside it
  header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });

  /* Mobile navigation overlay */
  var toggle = $('.nav-toggle'), nav = $('#site-nav');
  var inertTargets = function () { return [$('#main'), $('.site-footer'), $('#pager-bar')].filter(Boolean); };
  function closeNav() { toggle.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); document.body.classList.remove('nav-open'); $('.nav-toggle__label').textContent = 'Menu'; inertTargets().forEach(function (el) { el.removeAttribute('inert'); }); }
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      if (open) return closeNav();
      toggle.setAttribute('aria-expanded', 'true'); nav.classList.add('is-open'); document.body.classList.add('nav-open');
      header.classList.remove('is-hidden'); $('.nav-toggle__label').textContent = 'Close';
      if (window.matchMedia('(max-width: 859px)').matches) inertTargets().forEach(function (el) { el.setAttribute('inert', ''); });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeNav(); toggle.focus(); } });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) closeNav(); });
  }

  /* Work panel (desktop): toggle button, hover preview */
  var workToggle = $('.work-toggle'), panel = $('#work-panel');
  if (workToggle && panel) {
    workToggle.addEventListener('click', function () {
      var open = workToggle.getAttribute('aria-expanded') === 'true';
      workToggle.setAttribute('aria-expanded', String(!open)); panel.classList.toggle('is-open', !open);
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.has-panel')) { workToggle.setAttribute('aria-expanded', 'false'); panel.classList.remove('is-open'); } });
    var setPanel = function (open) { workToggle.setAttribute('aria-expanded', String(open)); panel.classList.toggle('is-open', open); };
    var holder = workToggle.closest('.has-panel');
    holder.addEventListener('focusin', function () { if (!window.matchMedia('(max-width: 859px)').matches) setPanel(true); });
    holder.addEventListener('focusout', function (e) { if (!holder.contains(e.relatedTarget)) setPanel(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('is-open')) { $('a', holder).focus(); setPanel(false); } });
    var previews = $$('.work-panel__preview img');
    $$('.work-panel__list a').forEach(function (a) {
      var show = function () { previews.forEach(function (img, i) { img.classList.toggle('is-active', String(i) === a.getAttribute('data-preview')); }); };
      a.addEventListener('mouseenter', show); a.addEventListener('focus', show);
    });
  }

  /* Home index: hovered/focused/centred row drives the sticky preview sheet */
  var index = $('#index');
  if (index) {
    var rows = $$('.index__row', index), stage = $$('.index-preview__stage img');
    var fields = { title: $('[data-preview-field="title"]'), term: $('[data-preview-field="term"]') };
    var setActive = function (row) {
      if (row.classList.contains('is-active')) return;
      rows.forEach(function (r) { r.classList.toggle('is-active', r === row); });
      var i = row.getAttribute('data-preview');
      stage.forEach(function (img, k) { img.classList.toggle('is-active', String(k) === i); });
      fields.title.textContent = $('.index__title', row).textContent;
      fields.term.textContent = $('a', row).getAttribute('data-term') || '';
    };
    rows.forEach(function (row) {
      row.addEventListener('mouseenter', function () { setActive(row); });
      $('a', row).addEventListener('focus', function () { setActive(row); });
    });
    // Without a pointer (touch, keyboard scrolling): the row nearest the viewport centre is active
    // Touch devices: the sticky preview only exists on wide screens, so only highlight rows there.
    if ('IntersectionObserver' in window && !window.matchMedia('(hover: hover)').matches && window.matchMedia('(min-width: 900px)').matches) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) setActive(en.target); });
      }, { rootMargin: '-45% 0px -45% 0px' });
      rows.forEach(function (r) { io.observe(r); });
    }
  }

  /* Lightbox */
  var dialog = $('#lightbox'), links = $$('a[data-lightbox]');
  if (dialog && links.length && typeof dialog.showModal === 'function') {
    var img = $('.lightbox__img', dialog), cap = $('.lightbox__caption', dialog), counter = $('.lightbox__counter', dialog);
    var prevBtn = $('[data-lb-prev]', dialog), nextBtn = $('[data-lb-next]', dialog);
    var current = 0, opener = null;
    var show = function (i) {
      current = (i + links.length) % links.length;
      var a = links[current], thumb = $('img', a);
      img.src = a.getAttribute('href'); img.alt = thumb ? thumb.alt : '';
      cap.textContent = a.getAttribute('data-caption') || '';
      counter.textContent = (current + 1) + ' / ' + links.length;
      var status = $('.lightbox__status', dialog); if (status) status.textContent = 'Image ' + (current + 1) + ' of ' + links.length + (cap.textContent ? ': ' + cap.textContent : '');
      prevBtn.hidden = nextBtn.hidden = links.length < 2;
      // Warm the next image
      var n = links[(current + 1) % links.length]; if (n) { var pre = new Image(); pre.src = n.getAttribute('href'); }
    };
    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) { e.preventDefault(); opener = a; show(i); document.body.classList.add('has-dialog'); dialog.showModal(); });
    });
    prevBtn.addEventListener('click', function () { show(current - 1); });
    nextBtn.addEventListener('click', function () { show(current + 1); });
    $('[data-lb-close]', dialog).addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog || e.target === img.parentNode) dialog.close(); });
    dialog.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(current - 1); if (e.key === 'ArrowRight') show(current + 1); });
    dialog.addEventListener('close', function () { document.body.classList.remove('has-dialog'); img.src = ''; if (opener) opener.focus(); });
    var startX = null;
    dialog.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    dialog.addEventListener('touchend', function (e) { if (startX === null) return; var dx = e.changedTouches[0].clientX - startX; startX = null; if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1)); });
  }

  /* YouTube facade: load the iframe only on click */
  $$('.video[data-youtube]').forEach(function (box) {
    var btn = $('.video__play', box);
    btn.addEventListener('click', function () {
      var iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + box.getAttribute('data-youtube') + '?autoplay=1&rel=0';
      iframe.title = box.getAttribute('data-title') || 'Video';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.setAttribute('allowfullscreen', ''); iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.tabIndex = 0; btn.replaceWith(iframe); iframe.focus();
    });
  });

  /* Scroll reveal: only elements below the fold are ever hidden, and only when IO exists */
  if (!reduce && 'IntersectionObserver' in window) {
    var vh = window.innerHeight;
    var targets = $$('.fig, .project__text, .project__heading, .index__row, .sheet-card, .about-sheet, .contact__inner > *, .section__head');
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); ro.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (t) {
      if (t.classList.contains('section__head')) { ro.observe(t); return; }
      if (t.getBoundingClientRect().top > vh) {
        var sib = t.parentNode ? Array.prototype.indexOf.call(t.parentNode.children, t) : 0;
        t.style.setProperty('--d', Math.min(sib, 6) * 60 + 'ms');
        t.classList.add('reveal'); ro.observe(t);
      }
    });
    // Safety net: anything still hidden after a while is shown
    setTimeout(function () { $$('.reveal:not(.is-in)').forEach(function (t) { if (t.getBoundingClientRect().top < vh) t.classList.add('is-in'); }); }, 2500);
  }

  /* Project pages: reading progress, contents highlight, sticky pager bar, [ and ] keys */
  var article = $('article.project');
  if (article) {
    var bar = $('#progress');
    var pagerBar = $('#pager-bar'), endPager = $('#next');
    var update = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      if (bar) bar.style.transform = 'scaleX(' + p + ')';
      if (pagerBar) {
        var endVisible = endPager && endPager.getBoundingClientRect().top < window.innerHeight;
        var vis = p > 0.55 && !endVisible;
        pagerBar.classList.toggle('is-visible', vis); pagerBar.setAttribute('aria-hidden', String(!vis));
        $$('a', pagerBar).forEach(function (a) { a.tabIndex = vis ? 0 : -1; });
      }
    };
    window.addEventListener('scroll', function () { requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update); update();

    var tocLinks = $$('.toc a');
    if (tocLinks.length) {
      var sections = tocLinks.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
      var setCurrent = function () {
        var line = window.innerHeight * 0.3, cur = 0;
        sections.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= line) cur = i; });
        tocLinks.forEach(function (a, i) { if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      };
      window.addEventListener('scroll', function () { requestAnimationFrame(setCurrent); }, { passive: true });
      setCurrent();
    }
    var toc = $('#toc');
    if (toc && window.matchMedia('(max-width: 999px)').matches) toc.removeAttribute('open');

    document.addEventListener('keydown', function (e) {
      if (!e.altKey || e.metaKey || e.ctrlKey) return;
      var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (dialog && dialog.open) return;
      var to = e.code === 'BracketRight' ? article.getAttribute('data-next') : e.code === 'BracketLeft' ? article.getAttribute('data-prev') : '';
      if (to) window.location.href = to;
    });
  }

  /* Copy-to-clipboard for the email address: no mail client is ever opened */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy]'); if (!btn) return;
    var text = btn.getAttribute('data-copy');
    var done = function () {
      var hint = btn.querySelector('.copy-hint'); btn.classList.add('is-copied'); if (hint) hint.textContent = 'Copied';
      clearTimeout(btn._t); btn._t = setTimeout(function () { btn.classList.remove('is-copied'); if (hint) hint.textContent = 'Copy'; }, 2200);
    };
    var fallback = function () {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (err) { window.prompt('Copy this address', text); } document.body.removeChild(ta);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  });

  /* Prefetch internal pages on hover/touch so navigation feels instant */
  var fetched = {};
  var prefetch = function (e) {
    var a = e.target.closest('a[href]'); if (!a) return;
    var href = a.getAttribute('href').split('#')[0]; if (!href || a.origin !== location.origin || fetched[href] || /\.(webp|jpg|png|gif)$/.test(href)) return;
    fetched[href] = true; var l = document.createElement('link'); l.rel = 'prefetch'; l.href = href; document.head.appendChild(l);
  };
  document.addEventListener('mouseover', prefetch, { passive: true });
  document.addEventListener('touchstart', prefetch, { passive: true });

})();
