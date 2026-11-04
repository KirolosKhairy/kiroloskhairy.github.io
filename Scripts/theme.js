(() => {
  let theme = 'dark';
  try { if (localStorage.getItem('kk-theme') === 'light') theme = 'light'; } catch {}
  document.documentElement.dataset.theme = theme;
  const sync = () => {
    const light = document.documentElement.dataset.theme === 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#f5f8fd' : '#050b18');
    const button = document.querySelector('.theme-toggle');
    if (button) {
      button.hidden = false;
      button.setAttribute('aria-pressed', String(light));
      const ru = document.documentElement.lang === 'ru';
      button.setAttribute('aria-label', light ? (ru ? 'Тёмная тема' : 'Use dark theme') : (ru ? 'Светлая тема' : 'Use light theme'));
      button.title = button.getAttribute('aria-label');
      button.dataset.theme = light ? 'light' : 'dark';
    }
  };
  document.addEventListener('DOMContentLoaded', () => {
    sync();
    document.querySelector('.theme-toggle')?.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('kk-theme', next); } catch {}
      sync();
    });
  });
})();
