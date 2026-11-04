/* No game engine or animation is loaded until the visitor opens the panel. */
(() => {
  const panel = document.getElementById('firewall-breakout');
  if (!panel) return;
  let loading = false;
  panel.addEventListener('toggle', async () => {
    if (!panel.open || loading) return;
    loading = true;
    const status = panel.querySelector('[data-game-status]');
    try {
      const { default: physics } = await import('/Scripts/vendor/matter-physics.js?v=0.20.0');
      const { initBreakout } = await import('/Scripts/firewall-breakout.js?v=20261104-2');
      initBreakout(panel, physics);
    } catch {
      loading = false;
      status.textContent = document.documentElement.lang === 'ru'
        ? 'Не удалось загрузить игру. Закройте и откройте её снова.'
        : 'Could not load the game. Close and reopen it to retry.';
    }
  });
})();
