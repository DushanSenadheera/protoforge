// Applies a saved theme before first paint. See src/workbench/theme.ts.
try {
  const theme = localStorage.getItem('protoforge-theme')
  if (theme === 'light' || theme === 'dark')
    document.documentElement.dataset.theme = theme
} catch {}
