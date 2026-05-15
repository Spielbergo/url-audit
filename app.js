const form = document.getElementById('loader-form');
const submitButton = form.querySelector('button[type="submit"]');
const themeToggleButton = document.getElementById('theme-toggle');
const siteUrlInput = document.getElementById('site-url');
const httpOnlyToggle = document.getElementById('http-only');
const refreshButton = document.getElementById('refresh-button');
const searchInput = document.getElementById('search-input');
const flaggedOnlyToggle = document.getElementById('flagged-only');
const copyVisibleButton = document.getElementById('copy-visible-button');
const copyAllButton = document.getElementById('copy-all-button');
const copySelectedButton = document.getElementById('copy-selected-button');
const selectAllButton = document.getElementById('select-all-button');
const clearSelectionButton = document.getElementById('clear-selection-button');
const selectAllCheckbox = document.getElementById('select-all-checkbox');
const exportCsvButton = document.getElementById('export-csv-button');
const exportJsonButton = document.getElementById('export-json-button');
const summaryTotal = document.getElementById('summary-total');
const summaryVisible = document.getElementById('summary-visible');
const summaryFlagged = document.getElementById('summary-flagged');
const summaryLoaded = document.getElementById('summary-loaded');
const loadingIndicator = document.getElementById('loading-indicator');
const loadingText = document.getElementById('loading-text');
const statusEl = document.getElementById('status');
const pagesBody = document.getElementById('pages-body');

const DEFAULT_SITE = '';
const GA_MEASUREMENT_ID = 'G-2H8XNKQM5P';

let loadedState = {
  siteUrl: '',
  pages: [],
  lastLoadedAt: null,
};

let selectedUrls = new Set();
let lastCheckedIndex = -1;

siteUrlInput.value = DEFAULT_SITE;
initializeAnalytics();

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  await loadPages(false);
});

refreshButton.addEventListener('click', async () => {
  await loadPages(true);
});

searchInput.addEventListener('input', () => {
  renderPages();
});

flaggedOnlyToggle.addEventListener('change', () => {
  renderPages();
});

copyVisibleButton.addEventListener('click', async () => {
  const visiblePages = getVisiblePages();

  if (visiblePages.length === 0) {
    setStatus('No visible URLs to copy.');
    return;
  }

  try {
    await navigator.clipboard.writeText(visiblePages.map((page) => page.link).join('\n'));
    setStatus(`Copied ${visiblePages.length} URL${visiblePages.length === 1 ? '' : 's'} to the clipboard.`);
    trackEvent('copy_visible_urls', { count: visiblePages.length });
  } catch {
    setStatus('Clipboard access was blocked by the browser.');
    trackEvent('copy_visible_urls_failed');
  }
});

copyAllButton.addEventListener('click', async () => {
  if (loadedState.pages.length === 0) {
    setStatus('No URLs to copy yet.');
    return;
  }

  try {
    await navigator.clipboard.writeText(loadedState.pages.map((page) => page.link).join('\n'));
    setStatus(`Copied ${loadedState.pages.length} total URL${loadedState.pages.length === 1 ? '' : 's'} to the clipboard.`);
    trackEvent('copy_all_urls', { count: loadedState.pages.length });
  } catch {
    setStatus('Clipboard access was blocked by the browser.');
    trackEvent('copy_all_urls_failed');
  }
});

exportCsvButton.addEventListener('click', () => {
  const visiblePages = getVisiblePages();

  if (visiblePages.length === 0) {
    setStatus('No visible rows to export.');
    return;
  }

  const rows = [
    ['Page title', 'URL', 'Status'],
    ...visiblePages.map((page) => [page.titleText, page.link, page.statusText]),
  ];

  downloadTextFile(buildCsv(rows), 'wordpress-pages.csv', 'text/csv;charset=utf-8');
  setStatus(`Exported ${visiblePages.length} row${visiblePages.length === 1 ? '' : 's'} to CSV.`);
  trackEvent('export_csv', { count: visiblePages.length });
});

exportJsonButton.addEventListener('click', () => {
  const visiblePages = getVisiblePages();

  if (visiblePages.length === 0) {
    setStatus('No visible rows to export.');
    return;
  }

  downloadTextFile(
    JSON.stringify(
      visiblePages.map((page) => ({
        title: page.titleText,
        url: page.link,
        status: page.statusText,
        issues: page.issues,
      })),
      null,
      2,
    ),
    'wordpress-pages.json',
    'application/json;charset=utf-8',
  );
  setStatus(`Exported ${visiblePages.length} row${visiblePages.length === 1 ? '' : 's'} to JSON.`);
  trackEvent('export_json', { count: visiblePages.length });
});

selectAllButton.addEventListener('click', () => {
  const visiblePages = getVisiblePages();
  visiblePages.forEach((page) => selectedUrls.add(page.link));
  renderPages();
  setStatus(`Selected ${visiblePages.length} visible page${visiblePages.length === 1 ? '' : 's'}.`);
});

clearSelectionButton.addEventListener('click', () => {
  selectedUrls.clear();
  renderPages();
  setStatus('Cleared selection.');
});

copySelectedButton.addEventListener('click', async () => {
  if (selectedUrls.size === 0) {
    setStatus('No pages selected to copy.');
    return;
  }

  try {
    await navigator.clipboard.writeText(Array.from(selectedUrls).join('\n'));
    setStatus(`Copied ${selectedUrls.size} selected URL${selectedUrls.size === 1 ? '' : 's'} to the clipboard.`);
    trackEvent('copy_selected_urls', { count: selectedUrls.size });
  } catch {
    setStatus('Clipboard access was blocked by the browser.');
    trackEvent('copy_selected_urls_failed');
  }
});

selectAllCheckbox.addEventListener('change', (e) => {
  const visiblePages = getVisiblePages();
  if (e.target.checked) {
    visiblePages.forEach((page) => selectedUrls.add(page.link));
  } else {
    visiblePages.forEach((page) => selectedUrls.delete(page.link));
  }
  renderPages();
});

async function loadPages(isRefresh) {
  const siteUrl = normalizeSiteUrl(siteUrlInput.value.trim(), httpOnlyToggle.checked);

  if (!siteUrl) {
    setStatus('Enter your WordPress site URL first.');
    renderPages();
    trackEvent('scan_invalid_url');
    return;
  }

  setLoadingMessage(isRefresh ? 'Refreshing pages from WordPress...' : 'Fetching pages from WordPress...');
  setLoading(true);
  setStatus(isRefresh ? 'Refreshing pages...' : 'Loading pages...');
  trackEvent('scan_started', { refresh: Boolean(isRefresh) });

  try {
    const pages = await fetchAllPages(siteUrl);
    loadedState = {
      siteUrl,
      pages: annotatePages(siteUrl, pages),
      lastLoadedAt: new Date(),
    };
    renderPages();
    setStatus(`Loaded ${loadedState.pages.length} published page${loadedState.pages.length === 1 ? '' : 's'}.`);
    trackEvent('scan_completed', { count: loadedState.pages.length });
  } catch (error) {
    if (!loadedState.pages.length) {
      renderPages();
    }
    setStatus(error instanceof Error ? error.message : 'Failed to load WordPress pages.');
    trackEvent('scan_failed');
  } finally {
    setLoading(false);
    updateSummary();
  }
}

function trackEvent(name, params = {}) {
  if (typeof window === 'undefined') {
    return;
  }

  if (typeof window.gtag === 'function') {
    window.gtag('event', name, params);
  }

  if (typeof window.plausible === 'function') {
    window.plausible(name, { props: params });
  }
}

function initializeAnalytics() {
  if (typeof window === 'undefined') {
    return;
  }

  window.dataLayer = window.dataLayer || [];

  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }

  window.gtag('js', new Date());
  window.gtag('config', GA_MEASUREMENT_ID);
}

async function fetchAllPages(siteUrl) {
  const allPages = [];
  let currentPage = 1;
  let totalPages = 1;

  while (currentPage <= totalPages) {
    const endpoint = new URL('/wp-json/wp/v2/pages', siteUrl);
    endpoint.searchParams.set('per_page', '100');
    endpoint.searchParams.set('page', String(currentPage));
    endpoint.searchParams.set('_fields', 'id,link,title,slug,status');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    let response;

    try {
      response = await fetch(endpoint.toString(), {
        headers: {
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
    } catch (error) {
      clearTimeout(timeoutId);

      if (error && typeof error === 'object' && 'name' in error && error.name === 'AbortError') {
        throw new Error('WordPress API request timed out. Please try again.');
      }

      throw new Error('Could not reach the WordPress API. Check the URL and CORS settings.');
    } finally {
      clearTimeout(timeoutId);
    }

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('That site does not appear to expose the WordPress pages API.');
      }

      const apiMessage = await getApiErrorMessage(response);

      if (response.status === 401 || response.status === 403) {
        throw new Error(apiMessage || 'The WordPress API denied access (401/403).');
      }

      if (response.status === 400) {
        throw new Error(apiMessage || 'Bad request sent to WordPress API (400).');
      }

      throw new Error(apiMessage || `WordPress API request failed with status ${response.status}.`);
    }

    totalPages = Number(response.headers.get('X-WP-TotalPages') || '1');

    if (!Number.isFinite(totalPages) || totalPages < 1) {
      totalPages = 1;
    }

    let pages;

    try {
      pages = await response.json();
    } catch {
      throw new Error('WordPress API returned invalid JSON.');
    }

    if (!Array.isArray(pages)) {
      throw new Error('Unexpected WordPress API response format.');
    }

    allPages.push(...pages);
    currentPage += 1;
  }

  return allPages.sort((left, right) => left.title.rendered.localeCompare(right.title.rendered));
}

function annotatePages(siteUrl, pages) {
  const seenSlugs = new Map();
  const seenPaths = new Map();
  const siteHost = extractComparableHost(siteUrl);

  return pages.map((page) => {
    const titleText = page.title?.rendered?.trim() || '(untitled)';
    const link = page.link || new URL(`/${page.slug}/`, siteUrl).toString();
    const parsedUrl = safeUrl(link);
    const slugKey = (page.slug || '').trim().toLowerCase();
    const pathKey = parsedUrl ? normalizePath(parsedUrl.pathname) : '';
    const issues = [];

    if (!page.title?.rendered?.trim()) {
      issues.push('Missing title');
    }

    if (parsedUrl && !isSameSiteHost(siteHost, parsedUrl.hostname)) {
      issues.push('Off-domain URL');
    }

    if (slugKey) {
      const slugCount = (seenSlugs.get(slugKey) || 0) + 1;
      seenSlugs.set(slugKey, slugCount);
      if (slugCount > 1) {
        issues.push('Duplicate slug');
      }
    }

    if (pathKey) {
      const pathCount = (seenPaths.get(pathKey) || 0) + 1;
      seenPaths.set(pathKey, pathCount);
      if (pathCount > 1) {
        issues.push('Duplicate URL');
      }
    }

    if (slugKey && parsedUrl && !normalizePath(parsedUrl.pathname).includes(slugKey)) {
      issues.push('Slug mismatch');
    }

    return {
      ...page,
      titleText,
      link,
      issues,
      statusText: issues.length > 0 ? issues.join(', ') : 'OK',
      hasCriticalIssue: issues.some((issue) => issue !== 'Slug mismatch'),
    };
  });
}

function renderPages() {
  const visiblePages = getVisiblePages();

  if (!loadedState.pages.length) {
    renderEmpty('Load a site to see the page list.');
    updateSummary();
    return;
  }

  if (!visiblePages.length) {
    pagesBody.innerHTML = `<tr class="empty-row"><td colspan="5">No pages match the current search.</td></tr>`;
    updateSummary();
    return;
  }

  pagesBody.innerHTML = visiblePages
    .map((page, index) => {
      const title = escapeHtml(page.titleText);
      const url = escapeHtml(page.link);
      const isSelected = selectedUrls.has(page.link);
      let statusMarkup = '<span class="badge ok">OK</span>';

      if (page.issues.length > 0) {
        const statusClass = page.hasCriticalIssue ? 'warning' : 'note';
        const statusLabel = page.hasCriticalIssue ? 'Needs review' : 'Slug mismatch';
        statusMarkup = `<span class="badge ${statusClass}" title="${escapeHtml(page.statusText)}">${statusLabel}</span>`;
      }

      return `
        <tr data-url-index="${index}" data-page-url="${url}">
          <td><input type="checkbox" class="page-checkbox" data-page-url="${url}" ${isSelected ? 'checked' : ''} /></td>
          <td>${title}</td>
          <td><a href="${url}" target="_blank" rel="noreferrer">${url}</a></td>
          <td>${statusMarkup}</td>
          <td><button class="copy-row-button secondary" type="button" data-copy-url="${url}">Copy</button></td>
        </tr>
      `;
    })
    .join('');

  // Add event listeners to checkboxes
  pagesBody.querySelectorAll('.page-checkbox').forEach((checkbox, index) => {
    checkbox.addEventListener('change', (e) => {
      const url = checkbox.getAttribute('data-page-url') || '';
      if (e.shiftKey && lastCheckedIndex >= 0) {
        // Shift+click range selection
        const start = Math.min(lastCheckedIndex, index);
        const end = Math.max(lastCheckedIndex, index);
        pagesBody.querySelectorAll('.page-checkbox').forEach((cb, i) => {
          if (i >= start && i <= end) {
            if (e.target.checked) {
              selectedUrls.add(cb.getAttribute('data-page-url') || '');
            } else {
              selectedUrls.delete(cb.getAttribute('data-page-url') || '');
            }
            cb.checked = e.target.checked;
          }
        });
      } else {
        // Single checkbox
        if (e.target.checked) {
          selectedUrls.add(url);
        } else {
          selectedUrls.delete(url);
        }
      }
      lastCheckedIndex = index;
      updateSelectAllCheckbox();
      updateSummary();
    });
  });

  // Add event listeners to copy buttons
  pagesBody.querySelectorAll('[data-copy-url]').forEach((button) => {
    button.addEventListener('click', async () => {
      const url = button.getAttribute('data-copy-url') || '';

      try {
        await navigator.clipboard.writeText(url);
        setStatus('Copied one URL to the clipboard.');
      } catch {
        setStatus('Clipboard access was blocked by the browser.');
      }
    });
  });

  updateSelectAllCheckbox();
  updateSummary();
}

function updateSelectAllCheckbox() {
  const visiblePages = getVisiblePages();
  if (visiblePages.length === 0) {
    selectAllCheckbox.checked = false;
    selectAllCheckbox.indeterminate = false;
  } else {
    const selectedCount = visiblePages.filter((page) => selectedUrls.has(page.link)).length;
    selectAllCheckbox.checked = selectedCount === visiblePages.length;
    selectAllCheckbox.indeterminate = selectedCount > 0 && selectedCount < visiblePages.length;
  }
}

function renderEmpty(message) {
  pagesBody.innerHTML = `<tr class="empty-row"><td colspan="5">${escapeHtml(message)}</td></tr>`;
}

function getVisiblePages() {
  const query = searchInput.value.trim().toLowerCase();
  const flaggedOnly = flaggedOnlyToggle.checked;

  return loadedState.pages.filter((page) => {
    const matchesSearch = !query
      || page.titleText.toLowerCase().includes(query)
      || page.link.toLowerCase().includes(query)
      || page.statusText.toLowerCase().includes(query);

    return matchesSearch && (!flaggedOnly || page.hasCriticalIssue);
  });
}

function updateSummary() {
  const visiblePages = getVisiblePages();
  const flaggedCount = loadedState.pages.filter((page) => page.hasCriticalIssue).length;

  summaryTotal.textContent = String(loadedState.pages.length);
  summaryVisible.textContent = String(visiblePages.length);
  summaryFlagged.textContent = String(flaggedCount);
  summaryLoaded.textContent = loadedState.lastLoadedAt ? formatTimestamp(loadedState.lastLoadedAt) : 'Never';
  copyVisibleButton.disabled = visiblePages.length === 0;
  copyAllButton.disabled = loadedState.pages.length === 0;
  copySelectedButton.disabled = selectedUrls.size === 0;
  clearSelectionButton.disabled = selectedUrls.size === 0;
  selectAllButton.disabled = visiblePages.length === 0;
  exportCsvButton.disabled = visiblePages.length === 0;
  exportJsonButton.disabled = visiblePages.length === 0;
  refreshButton.disabled = !loadedState.pages.length || !loadedState.siteUrl;
}

function setStatus(message) {
  statusEl.textContent = message;
}

function setLoadingMessage(message) {
  loadingText.textContent = message;
}

function setLoading(isLoading) {
  submitButton.disabled = isLoading;
  siteUrlInput.disabled = isLoading;
  httpOnlyToggle.disabled = isLoading;
  searchInput.disabled = isLoading;
  flaggedOnlyToggle.disabled = isLoading;
  refreshButton.disabled = isLoading || !loadedState.pages.length || !loadedState.siteUrl;
  loadingIndicator.hidden = !isLoading;
}

function normalizeSiteUrl(rawValue, useHttpOnly) {
  if (!rawValue) {
    return '';
  }

  const normalized = rawValue.startsWith('http://') || rawValue.startsWith('https://')
    ? rawValue
    : `${useHttpOnly ? 'http' : 'https'}://${rawValue}`;

  try {
    const url = new URL(normalized);
    return url.origin;
  } catch {
    return '';
  }
}

function safeUrl(value) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function extractComparableHost(value) {
  try {
    return normalizeHost(new URL(value).hostname);
  } catch {
    return '';
  }
}

function normalizeHost(hostname) {
  return hostname.toLowerCase().replace(/^www\./, '');
}

function isSameSiteHost(expectedHost, actualHost) {
  if (!expectedHost || !actualHost) {
    return false;
  }

  const normalizedExpected = normalizeHost(expectedHost);
  const normalizedActual = normalizeHost(actualHost);

  if (normalizedExpected === normalizedActual) {
    return true;
  }

  if (normalizedActual.endsWith(`.${normalizedExpected}`)) {
    return true;
  }

  return getRegistrableDomain(normalizedExpected) === getRegistrableDomain(normalizedActual);
}

function getRegistrableDomain(hostname) {
  const parts = hostname.split('.').filter(Boolean);

  if (parts.length <= 2) {
    return hostname;
  }

  const commonSecondLevelTlds = new Set(['co.uk', 'org.uk', 'ac.uk', 'com.au', 'net.au', 'co.nz', 'com.br', 'com.mx', 'co.za']);
  const lastTwo = parts.slice(-2).join('.');

  if (commonSecondLevelTlds.has(lastTwo) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }

  return lastTwo;
}

async function getApiErrorMessage(response) {
  try {
    const payload = await response.clone().json();

    if (payload && typeof payload.message === 'string' && payload.message.trim()) {
      return payload.message.trim();
    }
  } catch {
    // Ignore parsing failures and fall through to generic message.
  }

  return '';
}

function normalizePath(pathname) {
  return pathname.replace(/\/+$/g, '').toLowerCase();
}

function formatTimestamp(date) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function buildCsv(rows) {
  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

function escapeCsvCell(value) {
  const text = String(value ?? '');

  if (/[",\n]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }

  return text;
}

function downloadTextFile(content, fileName, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = blobUrl;
  link.download = fileName;
  link.click();

  setTimeout(() => URL.revokeObjectURL(blobUrl), 0);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
