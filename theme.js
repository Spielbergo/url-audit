const THEME_KEY = 'wc-tool-theme';

function getPreferredTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getLogoPath(theme) {
  return theme === 'dark' ? './images/logos/logo-light.webp' : './images/logos/logo-black.webp';
}

function applyTheme(theme, savePreference) {
  document.documentElement.setAttribute('data-theme', theme);
  
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    const switchToLight = theme === 'dark';
    themeToggle.textContent = switchToLight ? '☀' : '☾';
    themeToggle.setAttribute('aria-label', switchToLight ? 'Switch to light mode' : 'Switch to dark mode');
    themeToggle.setAttribute('title', switchToLight ? 'Switch to light mode' : 'Switch to dark mode');
  }

  const logoImg = document.querySelector('.logo-image');
  if (logoImg) {
    logoImg.src = getLogoPath(theme);
  }

  if (savePreference) {
    localStorage.setItem(THEME_KEY, theme);
  }
}

function initializeTheme() {
  const storedTheme = localStorage.getItem(THEME_KEY);
  const preferredTheme = getPreferredTheme();
  const initialTheme = storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : preferredTheme;

  applyTheme(initialTheme, false);

  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const currentTheme = document.documentElement.getAttribute('data-theme') || getPreferredTheme();
      const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme, true);
    });
  }

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const applyPreferredIfNotOverridden = () => {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme !== 'light' && savedTheme !== 'dark') {
      applyTheme(getPreferredTheme(), false);
    }
  };

  if (typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', applyPreferredIfNotOverridden);
  }
}

document.addEventListener('DOMContentLoaded', initializeTheme);
