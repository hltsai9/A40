/* =========================================================
   A40 K8s Lab — page interactivity
   - Guided tour with comprehension questions
   - Mobile hamburger menu / drawer sidebar
   - Collapsible H2 sections + focus mode
   - Scrollspy on the in-page TOC
   - Reading progress bar
   - Copy-to-clipboard on code blocks
   - Keyboard shortcuts (T = tour, F = focus, E = expand-all, C = collapse-all, Esc)
   ========================================================= */
(() => {
  'use strict';

  const PAGE_KEY = 'a40docs:' + location.pathname;
  const $  = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));

  const loadState = () => {
    try { return JSON.parse(localStorage.getItem(PAGE_KEY) || '{}'); }
    catch (e) { return {}; }
  };
  const saveState = (s) => {
    try { localStorage.setItem(PAGE_KEY, JSON.stringify(s)); } catch (e) {}
  };

  const state = loadState();
  if (typeof state.focus === 'undefined') state.focus = false;
  if (!state.collapsed) state.collapsed = {};

  const content = $('.content');
  if (!content) return;

  /* ---------- 1. Wrap each H2 + following siblings into a section ---------- */
  const groups = [];
  let cur = null;
  for (const node of Array.from(content.children)) {
    if (node.tagName === 'H2') {
      if (cur) groups.push(cur);
      cur = { h2: node, body: [] };
    } else if (cur && !node.classList.contains('page-nav') && node.tagName !== 'FOOTER') {
      cur.body.push(node);
    }
  }
  if (cur) groups.push(cur);

  const pageNav = $('.page-nav', content);
  const footer  = $('footer.foot', content);

  const sectionEls = groups.map(({ h2, body }) => {
    const section = document.createElement('section');
    section.className = 'js-section';

    const header = document.createElement('button');
    header.type = 'button';
    header.className = 'js-section-header';
    const chev = document.createElement('span');
    chev.className = 'js-chev';
    chev.textContent = '▾';
    header.appendChild(chev);

    h2.parentNode.removeChild(h2);
    header.appendChild(h2);
    section.appendChild(header);

    const inner = document.createElement('div');
    inner.className = 'js-section-body';
    body.forEach(n => inner.appendChild(n));
    section.appendChild(inner);

    return { section, header, h2 };
  });

  sectionEls.forEach(({ section }) => {
    if (pageNav)      content.insertBefore(section, pageNav);
    else if (footer)  content.insertBefore(section, footer);
    else              content.appendChild(section);
  });

  // Restore saved collapsed state
  sectionEls.forEach(({ section, h2 }) => {
    if (state.collapsed[h2.id]) section.classList.add('collapsed');
  });

  sectionEls.forEach(({ section, header, h2 }) => {
    header.addEventListener('click', () => {
      if (document.body.classList.contains('tour-active')) return; // tour controls collapse
      const willOpen = section.classList.contains('collapsed');
      if (state.focus && willOpen) {
        sectionEls.forEach(({ section: s, h2: oh }) => {
          if (s !== section) {
            s.classList.add('collapsed');
            state.collapsed[oh.id] = true;
          }
        });
      }
      section.classList.toggle('collapsed');
      state.collapsed[h2.id] = section.classList.contains('collapsed');
      saveState(state);
    });
  });

  /* ---------- 2. Reading toolbar (sticky, just above sections) ---------- */
  let toolbar = null;
  if (sectionEls.length > 0) {
    toolbar = document.createElement('div');
    toolbar.className = 'reading-toolbar';
    toolbar.innerHTML = `
      <button class="rt-btn rt-tour" data-action="tour" title="Start a guided tour with comprehension questions (T)">
        <span class="rt-icon">▶</span><span class="rt-label">Start tour</span>
      </button>
      <button class="rt-btn" data-action="focus" title="Show one section at a time (F)">
        <span class="rt-dot"></span><span class="rt-label">Focus</span>
      </button>
      <button class="rt-btn" data-action="expand" title="Expand all sections (E)">
        <span class="rt-label">Expand all</span>
      </button>
      <button class="rt-btn" data-action="collapse" title="Collapse all sections (C)">
        <span class="rt-label">Collapse all</span>
      </button>
      <span class="rt-info"></span>
    `;
    content.insertBefore(toolbar, sectionEls[0].section);

    const focusBtn = toolbar.querySelector('[data-action="focus"]');
    const info     = toolbar.querySelector('.rt-info');

    const updateInfo = () => {
      const open = sectionEls.filter(({ section }) => !section.classList.contains('collapsed')).length;
      info.textContent = `${open} / ${sectionEls.length} open`;
    };
    const updateFocus = () => focusBtn.classList.toggle('active', state.focus);
    updateFocus(); updateInfo();

    new MutationObserver(updateInfo).observe(content, {
      attributes: true, subtree: true, attributeFilter: ['class'],
    });

    focusBtn.addEventListener('click', () => {
      state.focus = !state.focus;
      updateFocus();
      if (state.focus) {
        const firstOpen = sectionEls.find(({ section }) => !section.classList.contains('collapsed')) || sectionEls[0];
        sectionEls.forEach(({ section, h2 }) => {
          if (section !== firstOpen.section) {
            section.classList.add('collapsed');
            state.collapsed[h2.id] = true;
          } else {
            section.classList.remove('collapsed');
            state.collapsed[h2.id] = false;
          }
        });
      }
      saveState(state);
    });

    toolbar.querySelector('[data-action="expand"]').addEventListener('click', () => {
      sectionEls.forEach(({ section, h2 }) => {
        section.classList.remove('collapsed');
        state.collapsed[h2.id] = false;
      });
      saveState(state);
    });

    toolbar.querySelector('[data-action="collapse"]').addEventListener('click', () => {
      sectionEls.forEach(({ section, h2 }) => {
        section.classList.add('collapsed');
        state.collapsed[h2.id] = true;
      });
      saveState(state);
    });

    toolbar.querySelector('[data-action="tour"]').addEventListener('click', () => Tour.start());
  }

  /* ---------- 3. Anchor navigation: auto-expand target ---------- */
  function focusOnId(id) {
    const target = document.getElementById(id);
    if (!target) return;
    const sec = target.closest('.js-section');
    if (sec) {
      if (state.focus) {
        sectionEls.forEach(({ section, h2 }) => {
          if (section !== sec) {
            section.classList.add('collapsed');
            state.collapsed[h2.id] = true;
          }
        });
      }
      sec.classList.remove('collapsed');
      const h = sec.querySelector('h2');
      if (h) state.collapsed[h.id] = false;
      saveState(state);
    }
    setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  }

  $$('a[href^="#"]').forEach(a => {
    const href = a.getAttribute('href');
    if (!href || href === '#' || href.length < 2) return;
    a.addEventListener('click', (e) => {
      e.preventDefault();
      history.replaceState(null, '', href);
      focusOnId(href.slice(1));
    });
  });

  if (location.hash && location.hash.length > 1) {
    setTimeout(() => focusOnId(location.hash.slice(1)), 60);
  }

  /* ---------- 4. Scrollspy ---------- */
  const tocLinks = $$('.toc a[href^="#"]');
  if (tocLinks.length) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          tocLinks.forEach(l =>
            l.classList.toggle('is-current', l.getAttribute('href') === '#' + id)
          );
        }
      });
    }, { rootMargin: '-25% 0px -65% 0px', threshold: 0 });
    $$('.js-section h2[id]').forEach(h => observer.observe(h));
  }

  /* ---------- 5. Reading progress bar ---------- */
  const prog = document.createElement('div');
  prog.className = 'read-progress';
  document.body.appendChild(prog);
  const tick = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    prog.style.width = max > 0 ? ((window.scrollY / max) * 100) + '%' : '0%';
  };
  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', tick);
  tick();

  /* ---------- 6. Copy button on every <pre> ---------- */
  $$('pre').forEach(pre => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-btn';
    btn.textContent = 'Copy';
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const codeEl = pre.querySelector('code');
      const text = codeEl ? codeEl.innerText : pre.innerText.replace(/\n?Copy\w*$/, '');
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = 'Copied';
        btn.classList.add('done');
      } catch {
        btn.textContent = 'Failed';
      }
      setTimeout(() => {
        btn.textContent = 'Copy';
        btn.classList.remove('done');
      }, 1400);
    });
    pre.appendChild(btn);
  });

  /* ---------- 7. Mobile hamburger / sidebar drawer ---------- */
  (() => {
    const sidebar = $('.sidebar');
    const main    = $('.main');
    if (!sidebar || !main) return;

    const hamburger = document.createElement('button');
    hamburger.className = 'hamburger';
    hamburger.type = 'button';
    hamburger.setAttribute('aria-label', 'Toggle navigation menu');
    hamburger.innerHTML = '<span></span><span></span><span></span>';
    main.insertBefore(hamburger, main.firstChild);

    const overlay = document.createElement('div');
    overlay.className = 'mobile-overlay';
    document.body.appendChild(overlay);

    const closeMenu = () => document.body.classList.remove('menu-open');
    const openMenu  = () => document.body.classList.add('menu-open');

    hamburger.addEventListener('click', () => {
      document.body.classList.toggle('menu-open');
    });
    overlay.addEventListener('click', closeMenu);

    // Close drawer when a sidebar nav link is clicked (mobile)
    $$('.sidebar .nav a').forEach(a => a.addEventListener('click', closeMenu));

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });

    // Auto-close on resize past breakpoint
    window.addEventListener('resize', () => {
      if (window.innerWidth > 980) closeMenu();
    });
  })();

  /* ---------- 8. Guided tour ---------- */
  const Tour = (() => {
    const pathKey = (() => {
      const p = location.pathname.split('/').pop() || 'index.html';
      return p || 'index.html';
    })();
    const tours  = (window.A40_TOURS || {});
    const tour   = tours[pathKey] || tours[location.pathname] || null;

    let panel, overlay, idx = -1; // -1 = intro
    let prevCollapsedState = null;

    function steps() {
      if (!tour) return [];
      const ss = (tour.sections || []).filter(s => document.getElementById(s.id));
      return ss;
    }

    function ensurePanel() {
      if (panel) return panel;

      overlay = document.createElement('div');
      overlay.className = 'tour-overlay';
      document.body.appendChild(overlay);

      panel = document.createElement('aside');
      panel.className = 'tour-panel';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', 'Guided tour');
      panel.innerHTML = `
        <div class="tour-head">
          <div class="tour-progress">
            <span class="tour-step-label">Intro</span>
            <span class="tour-step-count"></span>
          </div>
          <button class="tour-close" type="button" aria-label="Exit tour">✕</button>
        </div>
        <div class="tour-bar"><div class="tour-bar-fill"></div></div>
        <div class="tour-body">
          <h3 class="tour-title"></h3>
          <p class="tour-context"></p>
          <h4 class="tour-q-label">Think about</h4>
          <ol class="tour-questions"></ol>
        </div>
        <div class="tour-foot">
          <button class="tour-btn tour-prev" type="button">← Previous</button>
          <button class="tour-btn tour-next tour-primary" type="button">Next →</button>
        </div>
      `;
      document.body.appendChild(panel);

      panel.querySelector('.tour-close').addEventListener('click', exit);
      panel.querySelector('.tour-prev').addEventListener('click', prev);
      panel.querySelector('.tour-next').addEventListener('click', next);
      overlay.addEventListener('click', exit);

      return panel;
    }

    function start() {
      if (!tour) {
        alert('No tour is available for this page.');
        return;
      }
      // Remember the user's section state so we can restore on exit
      prevCollapsedState = JSON.parse(JSON.stringify(state.collapsed));

      // Expand all sections during the tour
      sectionEls.forEach(({ section, h2 }) => {
        section.classList.remove('collapsed');
        state.collapsed[h2.id] = false;
      });

      ensurePanel();
      document.body.classList.add('tour-active');
      idx = -1;
      render();
      requestAnimationFrame(() => panel.classList.add('open'));
      requestAnimationFrame(() => overlay.classList.add('on'));
    }

    function exit() {
      if (!panel) return;
      // Clear spotlight
      $$('.js-section.tour-current').forEach(s => s.classList.remove('tour-current'));
      document.body.classList.remove('tour-active');
      panel.classList.remove('open');
      overlay.classList.remove('on');
      // Restore prior collapsed state
      if (prevCollapsedState) {
        state.collapsed = prevCollapsedState;
        prevCollapsedState = null;
        sectionEls.forEach(({ section, h2 }) => {
          if (state.collapsed[h2.id]) section.classList.add('collapsed');
          else section.classList.remove('collapsed');
        });
        saveState(state);
      }
    }

    function setSpotlight(targetId) {
      $$('.js-section.tour-current').forEach(s => s.classList.remove('tour-current'));
      if (!targetId) return;
      const el = document.getElementById(targetId);
      if (!el) return;
      const sec = el.closest('.js-section');
      if (sec) {
        sec.classList.add('tour-current');
        // Scroll so the section's H2 sits just below the toolbar
        const top = sec.getBoundingClientRect().top + window.scrollY - 90;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    }

    function render() {
      const sectList = steps();
      const total   = sectList.length;
      const isIntro = idx === -1;

      const titleEl   = panel.querySelector('.tour-title');
      const ctxEl     = panel.querySelector('.tour-context');
      const qsEl      = panel.querySelector('.tour-questions');
      const stepLabel = panel.querySelector('.tour-step-label');
      const stepCount = panel.querySelector('.tour-step-count');
      const barFill   = panel.querySelector('.tour-bar-fill');
      const prevBtn   = panel.querySelector('.tour-prev');
      const nextBtn   = panel.querySelector('.tour-next');

      let data;
      if (isIntro) {
        data = tour.intro;
        stepLabel.textContent = 'Welcome';
        stepCount.textContent = `0 / ${total}`;
        barFill.style.width = '0%';
        setSpotlight(null);
      } else if (idx >= total) {
        // Completion screen
        data = {
          title: 'Tour complete.',
          context: 'You\'ve walked through every section on this page. Reopen the tour any time, or jump straight to the next chapter from the bottom of the page.',
          questions: [
            'Which section would you re-read?',
            'What is one thing you\'d try in your own cluster after reading this page?',
          ],
        };
        stepLabel.textContent = 'Done';
        stepCount.textContent = `${total} / ${total}`;
        barFill.style.width = '100%';
        setSpotlight(null);
      } else {
        data = sectList[idx];
        stepLabel.textContent = `Section ${idx + 1}`;
        stepCount.textContent = `${idx + 1} / ${total}`;
        barFill.style.width = (((idx + 1) / total) * 100) + '%';
        setSpotlight(data.id);
      }

      titleEl.textContent = data.title || '';
      ctxEl.textContent   = data.context || '';
      qsEl.innerHTML      = '';
      (data.questions || []).forEach(q => {
        const li = document.createElement('li');
        li.textContent = q;
        qsEl.appendChild(li);
      });

      prevBtn.disabled = isIntro;
      if (idx >= total) {
        nextBtn.textContent = 'Finish';
      } else {
        nextBtn.textContent = idx === total - 1 ? 'See summary →' : 'Next →';
      }
    }

    function next() {
      const total = steps().length;
      if (idx >= total) { exit(); return; }
      idx++;
      render();
    }
    function prev() {
      if (idx <= -1) return;
      idx--;
      render();
    }

    return { start, exit, next, prev };
  })();

  /* ---------- 9. Keyboard shortcuts ---------- */
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (document.body.classList.contains('tour-active')) {
      if (e.key === 'ArrowRight') { Tour.next(); e.preventDefault(); return; }
      if (e.key === 'ArrowLeft')  { Tour.prev(); e.preventDefault(); return; }
      if (e.key === 'Escape')     { Tour.exit(); e.preventDefault(); return; }
    }
    if (!toolbar) return;
    let btn = null;
    if (key === 't') btn = toolbar.querySelector('[data-action="tour"]');
    else if (key === 'f') btn = toolbar.querySelector('[data-action="focus"]');
    else if (key === 'e') btn = toolbar.querySelector('[data-action="expand"]');
    else if (key === 'c') btn = toolbar.querySelector('[data-action="collapse"]');
    if (btn) { btn.click(); e.preventDefault(); }
  });
})();
