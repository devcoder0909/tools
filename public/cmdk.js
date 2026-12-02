(() => {
  const init = () => {
    if (window.__zixCmdkInit) return;
    window.__zixCmdkInit = true;

    const FALLBACK = [
      { n: 'Tip Calculator', u: '/tip-calculator/', c: 'calculator', d: 'Split bills, isolate pre-tax gratuities & round totals.' },
      { n: 'Percentage Calculator', u: '/percentage-calculator/', c: 'calculator', d: 'Percent of, % change, % difference & reverse %.' },
      { n: 'Compress Image to 50KB', u: '/compress-image-to-50kb/', c: 'converter', d: 'Hit strict 50KB portal upload limits privately.' },
      { n: 'HEIC to JPG Converter', u: '/heic-to-jpg/', c: 'converter', d: 'Convert iPhone photos instantly in your browser.' },
      { n: 'Merge PDF', u: '/merge-pdf/', c: 'pdf', d: 'Combine multiple PDF documents locally with zero uploads.' },
      { n: 'Army Body Fat Calculator', u: '/army-body-fat-calculator/', c: 'calculator', d: '2023+ AR 600-9 one-site waist tape check.' },
      { n: 'Discount Calculator', u: '/discount-calculator/', c: 'calculator', d: 'Single, stacked promo codes & reverse pricing.' },
      { n: 'Age Calculator', u: '/age-calculator/', c: 'calculator', d: 'Exact chronological age, gap comparison & birth year.' },
    ];

    const RECENT_KEY = 'zix_recent_tools_v1';
    let indexData = null;
    let fetching = null;
    let itemsList = [];
    let activeIdx = 0;
    let lastFocus = null;
    let els = null;

    const esc = (s) =>
      String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

    const badgeStyle = (c) => {
      if (c === 'calculator' || c === 'finance') return 'background:#ecfdf5;color:#047857;border-color:#a7f3d0';
      if (c === 'pdf') return 'background:#fff1f2;color:#be123c;border-color:#fecdd3';
      if (c === 'converter') return 'background:#f0f9ff;color:#0369a1;border-color:#bae6fd';
      if (c === 'guide' || c === 'hub') return 'background:#fffbeb;color:#92400e;border-color:#fde68a';
      return 'background:#f1f5f9;color:#475569;border-color:#e2e8f0';
    };

    const getRecent = () => {
      try {
        const raw = localStorage.getItem(RECENT_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.slice(0, 4) : [];
      } catch {
        return [];
      }
    };

    const pushRecent = (item) => {
      try {
        const next = [
          { n: item.n, u: item.u, c: item.c, d: item.d },
          ...getRecent().filter((r) => r.u !== item.u),
        ].slice(0, 4);
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {}
    };

    const loadIndex = () => {
      if (indexData) return Promise.resolve(indexData);
      if (!fetching) {
        fetching = fetch('/search-index.json')
          .then((r) => (r.ok ? r.json() : FALLBACK))
          .then((data) => {
            indexData = Array.isArray(data) && data.length ? data : FALLBACK;
            return indexData;
          })
          .catch(() => {
            indexData = FALLBACK;
            return indexData;
          });
      }
      return fetching;
    };

    const ensureDom = () => {
      if (els) return els;
      const style = document.createElement('style');
      style.textContent =
        '#zix-cmdk{position:fixed;inset:0;z-index:100;display:none;align-items:flex-start;justify-content:center;padding:11vh 16px 16px;background:rgba(2,6,23,.46);backdrop-filter:blur(4px)}' +
        '#zix-cmdk.open{display:flex}' +
        '#zix-cmdk-panel{width:100%;max-width:42rem;border-radius:1rem;background:#fff;border:1px solid rgba(226,232,240,.9);box-shadow:0 24px 48px -12px rgba(15,23,42,.22);overflow:hidden;animation:cmdkPop .14s ease-out}' +
        '#zix-cmdk-row{display:flex;align-items:center;gap:.75rem;padding:.875rem 1rem;border-bottom:1px solid #f1f5f9}' +
        '#zix-cmdk-input{flex:1;min-width:0;border:0;outline:0;background:transparent;font-size:.95rem;font-weight:500;color:#0f172a}' +
        '#zix-cmdk-results{max-height:54vh;overflow-y:auto;padding:.5rem;background:rgba(248,250,252,.5)}' +
        '.zix-cmdk-opt{display:flex;align-items:center;justify-content:space-between;gap:.75rem;padding:.625rem .75rem;border-radius:.75rem;text-decoration:none;color:#334155;border:1px solid transparent;transition:all .12s ease}' +
        '.zix-cmdk-opt:hover{background:#fff;border-color:#e2e8f0}' +
        '.zix-cmdk-opt.active{background:#ecfdf5;border-color:#a7f3d0;color:#0f172a}' +
        '.zix-cmdk-kbd{padding:2px 6px;border-radius:6px;background:#fff;border:1px solid #e2e8f0;font-family:monospace;font-size:11px;color:#475569}';
      document.head.appendChild(style);

      const dialog = document.createElement('div');
      dialog.id = 'zix-cmdk';
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      dialog.setAttribute('aria-label', 'Quick command and tool search');
      dialog.innerHTML =
        '<div id="zix-cmdk-panel">' +
        '<div id="zix-cmdk-row">' +
        '<svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#059669" stroke-width="2.2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>' +
        '<input id="zix-cmdk-input" type="search" placeholder="Jump to any calculator, converter, PDF tool, or guide..." aria-label="Filter tools and calculators" autocomplete="off" spellcheck="false" />' +
        '<button type="button" id="zix-cmdk-close" aria-label="Close command search" class="zix-cmdk-kbd" style="background:#f1f5f9;cursor:pointer">ESC</button>' +
        '</div>' +
        '<div id="zix-cmdk-results" role="listbox" aria-label="Search suggestions"></div>' +
        '<div style="padding:.625rem 1rem;background:#f8fafc;border-top:1px solid #f1f5f9;display:flex;flex-wrap:wrap;justify-content:space-between;gap:.5rem;font-size:11px;color:#64748b">' +
        '<div style="display:flex;gap:.75rem"><span><kbd class="zix-cmdk-kbd">↑↓</kbd> Navigate</span><span><kbd class="zix-cmdk-kbd">↵</kbd> Open</span><span><kbd class="zix-cmdk-kbd">ESC</kbd> Close</span></div>' +
        '<a href="/tools/" style="font-weight:600;color:#047857;text-decoration:none">Browse full directory &rarr;</a>' +
        '</div></div>';

      document.body.appendChild(dialog);
      const input = dialog.querySelector('#zix-cmdk-input');
      const results = dialog.querySelector('#zix-cmdk-results');
      const closeBtn = dialog.querySelector('#zix-cmdk-close');

      dialog.addEventListener('click', (e) => {
        if (e.target === dialog) closePalette();
      });
      closeBtn.addEventListener('click', closePalette);
      input.addEventListener('input', () => {
        activeIdx = 0;
        render();
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' && itemsList.length) {
          e.preventDefault();
          activeIdx = (activeIdx + 1) % itemsList.length;
          render();
        } else if (e.key === 'ArrowUp' && itemsList.length) {
          e.preventDefault();
          activeIdx = (activeIdx - 1 + itemsList.length) % itemsList.length;
          render();
        } else if (e.key === 'Enter' && itemsList[activeIdx]) {
          e.preventDefault();
          const chosen = itemsList[activeIdx];
          pushRecent(chosen);
          window.location.href = chosen.u;
        }
      });
      results.addEventListener('click', (e) => {
        const link = e.target.closest('a[data-cmdk-idx]');
        if (!link) return;
        const idx = parseInt(link.getAttribute('data-cmdk-idx') || '0', 10);
        if (itemsList[idx]) pushRecent(itemsList[idx]);
      });

      els = { dialog, input, results };
      return els;
    };

    const matchItems = (q) => {
      const pool = indexData || FALLBACK;
      const query = q.trim().toLowerCase();
      if (!query) {
        const recent = getRecent();
        const combined = [...recent];
        for (const f of FALLBACK) {
          if (!combined.some((x) => x.u === f.u)) combined.push(f);
        }
        return { rows: combined.slice(0, 10), recentCount: recent.length };
      }
      const tokens = query.split(/\s+/).filter(Boolean);
      const scored = [];
      for (const item of pool) {
        const nameL = item.n.toLowerCase();
        const hay = `${nameL} ${item.c} ${item.k || ''} ${item.d || ''}`.toLowerCase();
        if (!tokens.every((t) => hay.includes(t))) continue;
        let score = 0;
        if (nameL === query) score += 100;
        else if (nameL.startsWith(query)) score += 60;
        else if (nameL.includes(query)) score += 35;
        if (item.c === 'calculator' || item.c === 'converter' || item.c === 'pdf') score += 5;
        scored.push({ item, score });
      }
      scored.sort((a, b) => b.score - a.score || a.item.n.localeCompare(b.item.n));
      return { rows: scored.slice(0, 14).map((x) => x.item), recentCount: 0 };
    };

    const render = () => {
      const { input, results } = ensureDom();
      const { rows, recentCount } = matchItems(input.value);
      itemsList = rows;
      if (activeIdx >= rows.length) activeIdx = 0;
      if (rows.length === 0) {
        results.innerHTML =
          '<div style="padding:2.5rem 1rem;text-align:center"><p style="font-size:.875rem;font-weight:600;color:#1e293b">No matching tools found</p><p style="font-size:.75rem;color:#64748b;margin-top:.25rem">Try tip, heic, 50kb, or pdf.</p></div>';
        return;
      }

      const showQueryHeader = !input.value.trim();
      let html = '';
      rows.forEach((item, idx) => {
        if (showQueryHeader && idx === 0 && recentCount > 0) {
          html += '<div style="padding:.375rem .625rem .25rem;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#94a3b8">Recent Tools</div>';
        } else if (showQueryHeader && idx === recentCount) {
          html += '<div style="padding:.5rem .625rem .25rem;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#94a3b8">Quick Launch</div>';
        }
        const active = idx === activeIdx;
        html += `<a href="${esc(item.u)}" role="option" aria-selected="${active}" data-cmdk-idx="${idx}" class="zix-cmdk-opt${active ? ' active' : ''}">` +
          '<div style="min-width:0;flex:1">' +
          `<div style="display:flex;align-items:center;gap:.5rem"><span style="font-size:.875rem;font-weight:600;color:#0f172a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(item.n)}</span><span style="padding:1px 6px;border-radius:4px;font-size:10px;font-weight:700;text-transform:uppercase;border:1px solid;${badgeStyle(item.c)}">${esc(item.c)}</span></div>` +
          (item.d ? `<p style="font-size:.75rem;color:#64748b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:2px 0 0">${esc(item.d)}</p>` : '') +
          '</div>' +
          `<span style="font-size:.75rem;font-weight:600;color:${active ? '#047857' : '#94a3b8'}">&rarr;</span>` +
          '</a>';
      });
      results.innerHTML = html;
      const activeEl = results.querySelector(`[data-cmdk-idx="${activeIdx}"]`);
      if (activeEl) activeEl.scrollIntoView({ block: 'nearest' });
    };

    const openPalette = () => {
      const { dialog, input } = ensureDom();
      lastFocus = document.activeElement;
      dialog.classList.add('open');
      document.documentElement.classList.add('overflow-hidden');
      activeIdx = 0;
      render();
      requestAnimationFrame(() => input.focus());
      loadIndex().then(() => render());
    };

    const closePalette = () => {
      if (!els) return;
      els.dialog.classList.remove('open');
      document.documentElement.classList.remove('overflow-hidden');
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    };

    document.addEventListener('keydown', (e) => {
      const isK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
      const target = e.target;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      const isSlash = e.key === '/' && !isEditable && !e.metaKey && !e.ctrlKey && !e.altKey && !document.getElementById('tool-search-input');

      if (isK || isSlash) {
        e.preventDefault();
        if (els && els.dialog.classList.contains('open')) closePalette();
        else openPalette();
      } else if (e.key === 'Escape' && els && els.dialog.classList.contains('open')) {
        e.preventDefault();
        closePalette();
      }
    });

    document.querySelectorAll('[data-open-cmdk]').forEach((el) => {
      el.addEventListener('mouseenter', () => { loadIndex(); }, { once: true });
      el.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        openPalette();
      });
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
