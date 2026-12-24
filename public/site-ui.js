// External static script (zero inline execution under strict CSP: script-src 'self').
(() => {
  const storageKey = 'zixtool-theme';
  const root = document.documentElement;

  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === 'light' || saved === 'dark') {
      root.setAttribute('data-theme', saved);
    }
  } catch {
    // localStorage unavailable.
  }

  const syncLabel = (btn) => {
    if (!btn) return;
    const current = root.getAttribute('data-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = current ? current === 'dark' : prefersDark;
    btn.textContent = isDark ? 'Light theme' : 'Dark theme';
    btn.setAttribute('aria-pressed', String(isDark));
  };

  document.addEventListener('DOMContentLoaded', () => {
    const themeBtn = document.querySelector('[data-theme-toggle]');
    syncLabel(themeBtn);
    themeBtn?.addEventListener('click', () => {
      const current = root.getAttribute('data-theme');
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = current ? current === 'dark' : prefersDark;
      const next = isDark ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        // Ignore disabled storage.
      }
      syncLabel(themeBtn);
    });

    const menuBtn = document.querySelector('[data-menu-toggle]');
    const nav = document.querySelector('[data-site-nav]');
    menuBtn?.addEventListener('click', () => {
      if (!nav) return;
      const open = nav.getAttribute('data-open') === 'true';
      nav.setAttribute('data-open', String(!open));
      menuBtn.setAttribute('aria-expanded', String(!open));
    });
  });
})();
