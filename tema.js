(() => {
  const key = 'mapa-tjsp-escrevente:v1:tema';
  const root = document.documentElement;

  function readTheme() {
    try {
      return localStorage.getItem(key) === 'escuro' ? 'escuro' : 'claro';
    } catch {
      return 'claro';
    }
  }

  function applyTheme(theme) {
    root.dataset.tema = theme;
    document.querySelector('meta[name="theme-color"]').content = theme === 'escuro' ? '#142426' : '#153d45';
    const current = document.getElementById("current-theme");
    if (current) current.textContent = theme === "escuro" ? "Escuro" : "Claro";
    const selected = document.querySelector('input[name="tema"][value="' + theme + '"]');
    if (selected) selected.checked = true;
  }

  // Set the saved palette before the browser paints the page.
  applyTheme(readTheme());
  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(root.dataset.tema);
    document.querySelector('.theme-picker').addEventListener('change', event => {
      const theme = event.target.value;
      applyTheme(theme);
      try {
        localStorage.setItem(key, theme);
      } catch {
        // A browser with restricted storage can still switch themes for this visit.
      }
    });
  });

  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) applyTheme(readTheme());
  });
})();
