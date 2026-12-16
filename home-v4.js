(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const trigger = $('#toggle'), drawer = $('#drawer');
  function menu(show) {
    drawer.hidden = !show;
    checkDock();
    trigger.setAttribute('aria-expanded', String(show));
    trigger.setAttribute('aria-label', show ? 'メニューを閉じる' : 'メニューを開く');
  }
  trigger.addEventListener('click', () => menu(drawer.hidden));
  document.addEventListener('click', e => {
    if (!drawer.hidden && !trigger.contains(e.target)) menu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !drawer.hidden) { menu(false); trigger.focus(); }
  });
  document.addEventListener('focusin', e => {
    if (!drawer.hidden && !drawer.contains(e.target) && !trigger.contains(e.target)) menu(false);
  });
  matchMedia('(min-width:1081px)').addEventListener('change', () => menu(false));
  // Use native fragments for bookmarks and back/forward. Without JS the sections stay readable.
  const pages = [...document.querySelectorAll('main > [data-view]')];
  const home = pages[0];
  const reviewPage = $('[data-view="reviews"]');
  const filters = [...reviewPage.querySelectorAll('[data-category]')];
  const excerpts = [...reviewPage.querySelectorAll('[data-voice]')];
  const result = reviewPage.querySelector('.voice-result');
  function revealReviews() {
    const tabs = reviewPage.querySelector('.voice-tabs');
    if (tabs.getBoundingClientRect().top < $('.mast').offsetHeight ||
        result.getBoundingClientRect().bottom + 205 > innerHeight - 70) {
      tabs.scrollIntoView({block:'start'});
    }
  }
  reviewPage.querySelector('.voice-tabs').hidden = false;
  function showReviews(filter) {
    const key = filter.dataset.category;
    let shown = 0;
    filters.forEach(item => {
      if (item === filter) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
    excerpts.forEach(item => {
      item.hidden = key !== 'all' && item.dataset.voice !== key;
      if (!item.hidden) shown++;
    });
    result.textContent = filter.textContent + 'の声（' + shown + '件）';
  }
  const initialTitle = document.title;
  const mobile = matchMedia('(max-width:760px)');
  $('.sitemap').open = !mobile.matches;
  let current;
  const dock = $('.dock');
  const contact = $('#contact');
  const box = $('#photo'), photo = $('#photo img'), flip = $('#photo .switch');
  const hero = $('.hero');
  function checkDock() {
    dock.classList.toggle('show', (home.hidden || hero.getBoundingClientRect().bottom < 85) &&
      contact.getBoundingClientRect().top > innerHeight - 40 && drawer.hidden);
  }
  function go(id, focus = true, restore = null) {
    const target = document.getElementById(id);
    const page = target?.closest('[data-view]') ||
      (['contact', 'contact-title', 'main'].includes(id) && current ? current : home);
    if (box.open) box.close();
    if (current && current !== page) {
      for (const button of current.querySelectorAll('[data-reel-open][aria-expanded="true"]')) button.click();
    }
    for (const el of pages) el.hidden = el !== page;
    const filterChange = current === reviewPage && page === reviewPage && target?.dataset.category;
    if (page === reviewPage && (target?.dataset.category || current !== page || target?.id === 'reviews')) {
      showReviews(target?.dataset.category ? target : filters[0]);
    }
    const active = page === home ? id : page === reviewPage ? 'voices' : page.dataset.view.startsWith('svc-') ? 'services' : page.dataset.view;
    document.querySelectorAll('.nav a, #drawer a').forEach(a => {
      if (a.hash && a.hash.slice(1) === active) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
    // Track logical view changes separately from page_view and conversion events.
    const trackView = current !== page && (current !== undefined || page !== home);
    current = page;
    document.title = page === home ? initialTitle : page.dataset.name + '｜BCサービス';
    if (trackView && typeof window.gtag === 'function') {
      try {
        window.gtag('event', 'hub_section_view', {
          event_category: 'navigation',
          hub_section: page.dataset.view,
          page_title: document.title,
          page_location: location.href
        });
      } catch (_) { /* Analytics must never prevent navigation. */ }
    }
    const subsection = id.startsWith('rates-') || id === 'hood-video' || ['area','area-title','main','contact','contact-title'].includes(id);
    if (target || focus) {
      if (filterChange && restore === null && focus) {
        target.focus({preventScroll: true});
        revealReviews();
        checkDock();
        return;
      }
      if (page === home || subsection) {
        if (target && target !== document.body) target.scrollIntoView({block:'start'});
        else scrollTo(0,0);
      } else scrollTo(0,0);
      if (restore !== null) scrollTo(0,restore);
      else if (page === reviewPage && (target?.dataset.category || id === 'reviews')) revealReviews();
      if (focus && restore === null) {
        const dest = (page !== home && !subsection ? page.querySelector('h2') : target || $('main'));
        if (dest && dest !== document.body) {
          dest.tabIndex = -1;
          dest.focus({preventScroll:true});
        } else $('.brand').focus({preventScroll:true});
      }
    }
    checkDock();
  }
  // A selection is one history entry. Remember the reader's position for Back.
  const fragment = () => location.hash.slice(1);
  let previous = fragment();
  addEventListener('popstate', e => {
    previous = fragment();
    go(previous, true, e.state?.bcScroll ?? null);
  });
  addEventListener('hashchange', () => {
    if (fragment() !== previous) {
      previous = fragment();
      go(previous);
    }
  });
  addEventListener('scroll', checkDock, {passive:true});
  addEventListener('resize', checkDock);
  new ResizeObserver(checkDock).observe(document.body);
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link || e.defaultPrevented || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
    const id = link.getAttribute('href').slice(1);
    if (!document.getElementById(id)) return;
    e.preventDefault();
    if (fragment() !== id) {
      try {
        history.scrollRestoration = 'manual';
        history.replaceState({...history.state,bcScroll:scrollY},'');
        history.pushState({bcView:true},'','#' + id);
        previous = fragment();
      } catch {
        // Navigation still works in viewers without History API access.
        try { location.hash = id; previous = fragment(); } catch {}
      }
    }
    go(id);
  });
  go(fragment(),false);
  if (fragment() && document.getElementById(fragment())) {
    const initial = fragment();
    addEventListener('load', () => requestAnimationFrame(() => { if (fragment() === initial) go(initial,false); }), {once:true});
  }
  let pair, selected;
  function draw() {
    const source = pair[selected];
    photo.className = source.className;
    photo.src = source.src;
    photo.alt = source.alt;
    $('#photo p').textContent = source.alt;
    flip.textContent = selected ? '施工前を見る' : '施工後を見る';
  }
  document.querySelectorAll('.ba-frame').forEach(btn=>{
    btn.setAttribute('aria-label','写真を拡大　'+btn.querySelector('img').alt);
    btn.addEventListener('click', () => {
      pair=[...btn.closest('.ba-grid').querySelectorAll('img')];
      selected=pair.indexOf(btn.querySelector('img'));
      draw();
      box.showModal();
    });
  });
  flip.addEventListener('click', () => { selected=1-selected; draw(); });
  box.addEventListener('click',e=>{
    const r=box.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) box.close();
  });
})();
