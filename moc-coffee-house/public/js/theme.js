// Chạy trước khi trang vẽ khung hình đầu tiên để không nháy sáng rồi mới tối.
(() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const read = () => {
    try {
      return localStorage.getItem('moc-theme');
    } catch {
      return null;
    }
  };
  const apply = (theme) => {
    document.documentElement.dataset.theme = theme;
    document.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
  };
  const current = () => read() ?? (system.matches ? 'dark' : 'light');
  apply(current());
  system.addEventListener('change', () => apply(current()));
  window.mocTheme = {
    toggle() {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('moc-theme', next);
      } catch {
        // Không lưu được thì lựa chọn chỉ giữ trong lần mở này.
      }
      apply(next);
    },
  };
})();
