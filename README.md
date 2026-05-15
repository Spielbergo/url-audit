# WordPress Page URL Audit Tool

A production-ready client-side WordPress page auditing tool for checking published page URLs, titles, and common SEO/development issues.

**Live at:** https://url-audit.webcheddar.ca/

## Quick Start

1. Open `index.html` in a browser or serve the folder with any static server.
2. Enter your WordPress site URL (no need to type `https://` or `http://`).
3. Use the optional HTTP-only toggle if the site requires plain HTTP.
4. Click **Load pages** to fetch and audit all published pages.

## Core Features

### Audit & Analysis
- Scan WordPress pages REST API and flag issues: missing titles, duplicate slugs, duplicate URLs, external URLs, slug mismatches.
- Search and filter pages by title, URL, or issue type.
- Show flagged rows only for quick troubleshooting.
- Display summary counts: total pages, visible pages, flagged pages, and last load time.
- Treat related subdomains as the same scope for URL validation.

### Export & Sharing
- Copy visible filtered URLs to clipboard.
- Copy all loaded URLs to clipboard.
- Export current view to CSV with full issue details.
- Export current view to JSON for programmatic processing.
- Refresh the current site without re-entering the URL.

### User Experience
- Light/dark theme toggle with persistent user preference across all pages.
- Dynamic logo switching: `logo-black.webp` (light mode), `logo-light.webp` (dark mode).
- Responsive design optimized for desktop and mobile (720px+).
- Shift+click checkbox selection for bulk row operations.
- Clear error handling: API timeouts, CORS/network failures, invalid JSON, WordPress permission errors.

## Support Pages

The tool includes comprehensive content for user education and AdSense approval readiness:

- **How it works** (`how-it-works.html`) — Tool mechanics, pre-scan checklist, troubleshooting guide, recommended workflows, FAQ.
- **Common issues** (`common-issues.html`) — Detailed explanations of each issue type and how to fix them.
- **Privacy** (`privacy.html`) — Data handling, storage, analytics, and advertising disclosures.

All support pages have top navigation, theme toggle, and consistent branding.

## Technical Stack

- **Frontend:** Vanilla JavaScript (no build tools required)
- **Architecture:** Single-page app + static support pages
- **Styling:** CSS3 with theme variables (light/dark mode)
- **Analytics:** Google Analytics 4 (gtag) with event tracking
- **Security:** Content Security Policy headers, Referrer-Policy, no external dependencies

## Deployment

### File Structure
```
index.html              Main audit tool
how-it-works.html       User guide
common-issues.html      Issue reference
privacy.html            Data & policy
app.js                  Main tool logic
theme.js                Shared theme system (all pages)
styles.css              Responsive styling
.htaccess               Apache headers, CSP, caching rules
images/logos/
  ├── logo-black.webp   Light mode logo
  └── logo-light.webp   Dark mode logo
```

### Server Requirements
- Static file serving (Apache, Nginx, S3, Netlify, etc.)
- Support for `.htaccess` optional (for Apache servers)
- CORS-friendly origin (no cross-origin restrictions needed)

### Google Analytics Setup
- gtag script (`https://www.googletagmanager.com/gtag/js?id=G-2H8XNKQM5P`) loads automatically in `index.html`
- Theme.js initializes automatically on all pages
- Existing trackEvent() calls emit GA4 events automatically
- CSP headers permit Google Analytics and Tag Manager domains

## Security & Privacy

### Content Security Policy
- Restricts scripts to self and Google Tag Manager
- Allows images from self, data URIs, webcheddar.ca, and Google Analytics domains
- Allows form submission to same origin only
- No external fonts or third-party widgets

### User Compliance
- Ownership notice: "Use this tool only for sites you own or are explicitly authorized to audit."
- Acceptable-use footer: Prohibits unauthorized scanning, abuse, enumeration attempts.
- Privacy policy explains data access (read-only), retention (session only), and analytics/ads.

### Monitoring
- Google Analytics 4 tracks: page loads, tool actions, scan lifecycle, export events, errors.
- No personally identifiable information (PII) collected; minimal tracking.
- Optional ad infrastructure (currently disabled) reserved for future monetization.

## SEO & Metadata

- Comprehensive Open Graph tags for social sharing.
- Twitter Card support for tweet previews.
- Canonical links on all pages (avoid duplicate content).
- Structured metadata: author, application name, theme color, format detection.
- Robots directives: index, follow, snippet preview enabled.

## Browser Support

- Chrome, Edge, Safari, Firefox (modern versions)
- ES2020+ JavaScript features
- CSS Grid, Flexbox, CSS Variables
- Minimum 720px width recommended for mobile experience

## Event Tracking (Google Analytics)

The tool emits these GA4 events automatically:

- `page_view` — Page load
- `load_pages` — Scan initiated
- `load_pages_success` — Scan completed
- `load_pages_error` — Scan failed
- `copy_visible_urls` — Copy filtered URLs
- `copy_all_urls` — Copy all URLs
- `export_csv` — CSV export
- `export_json` — JSON export
- `toggle_theme` — Theme switched
- `search_pages` — Search filter applied
- `select_rows` — Row selection

## Development Notes

- The app reads from the WordPress REST API at `/wp-json/wp/v2/pages`.
- Shows only published pages (draft/scheduled pages hidden).
- Requires CORS access or same-origin deployment.
- If WordPress blocks requests, enable CORS or check API permissions.
- Theme.js is loaded before app.js to ensure theme is applied before content renders.
- localStorage stores theme preference (`wc-tool-theme`) and site URL (`wc-tool-site-url`).

## Future Roadmap

- Enable ad slots (currently hidden) once AdSense approval received.
- Add dark-mode logo variant (`logo-dark.webp`) if provided.
- Integrate alternative ad networks (Carbon Ads, Ezoic) as fallbacks.
- Support WordPress multisite audit workflows.
