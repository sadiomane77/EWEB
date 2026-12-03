// Läuft synchron im <head>, damit beim ersten Render kein kurzes Flackern entsteht.
(function () {
  const root = document.documentElement;
  const themeColors = { light: '#ffffff', dark: '#141230' }; // entspricht --bg in css/base.css
  const media = window.matchMedia('(prefers-color-scheme: dark)');

  function getSavedTheme() {
    try {
      return localStorage.getItem('theme');
    } catch {
      return null;
    }
  }

  function applyTheme(theme) {
    root.dataset.theme = theme;
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
      meta.content = themeColors[theme];
    }

    const button = document.querySelector('[data-theme-toggle]');
    if (button) {
      const label = theme === 'dark' ? 'Helles Design einschalten' : 'Dunkles Design einschalten';
      button.setAttribute('aria-label', label);
    }
  }

  function resolveTheme() {
    return getSavedTheme() || (media.matches ? 'dark' : 'light');
  }

  applyTheme(resolveTheme());
  media.addEventListener('change', () => applyTheme(resolveTheme()));

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(resolveTheme());
    const toggleBtn = document.querySelector('[data-theme-toggle]');
    if (!toggleBtn) return;

    toggleBtn.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('theme', next);
      } catch {
        // Im privaten Modus reicht es, das Theme für die aktuelle Sitzung zu setzen.
      }
      applyTheme(next);
    });
  });
})();
