# AI Overview Blocker for Google – Hide AI & Sponsored Ads

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Manifest Version: 3](https://img.shields.io/badge/Manifest-V3-orange.svg)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![Chrome Web Store](https://img.shields.io/badge/Chrome_Web_Store-Blocker_%26_Expander-green.svg)](#)

A lightweight, zero-flash Chrome extension to **block, hide, or auto-expand Google AI Overviews** (formerly SGE) — and optionally hide Sponsored results. Keep your Google Search page clean and jump-free, or auto-expand the AI Overview so you never click "Show more" again.

*Perfect for developers, researchers, and power users who want a fast, clean, and customizable search layout.*

---

## 🚀 Key Features

* **🚫 Block AI Overviews**: Instantly hides Google SGE results, recovering page space and eliminating layout shifts (page jumps) as content dynamically streams in.
* **⚡ Auto-Expand**: Finds SGE sections and clicks the "Show more" button automatically in the background as soon as it renders.
* **💸 Hide Sponsored Results**: Optional toggle that removes Google's labeled "Sponsored" text-ad blocks above and below organic results.
* **🛡️ Zero-Flash Rendering**: Injects custom visibility states synchronously at `document_start` before page compilation, ensuring elements never flicker or flash on screen.
* **🔋 High Performance & Low CPU Footprint**: Disconnects observation from the root document and focuses dynamically on `#center_col` once parsed, reducing `MutationObserver` overhead by over 95%. Periodic checks back off automatically once the SGE has been expanded.
* **🎨 System-Adaptive Dark Mode**: Sleek iOS-style toggles in a minimal settings card that follows your system's light/dark appearance.
* **🔒 Privacy-First**: Runs entirely locally. No search queries are tracked, stored, or sent to external servers.

---

## 🛠️ Technical Details

This extension is built from the ground up for speed and correctness:

1. **Anti-Flash Injection**: Most CSS injectors run after the page load, causing a "flash of unstyled content" (FOUC). This extension injects styling rules directly into `document.documentElement` at `document_start`. If blocking is enabled, SGE is hidden via `display: none !important` immediately. If auto-expand is enabled, SGE is kept at `opacity: 0 !important` so Google's layout scripts can calculate height constraints, and then transitioned to `opacity: 1` once clicked.
2. **CPU-Aware Observers**: Monitoring DOM updates on infinite-scroll pages like Google Search can degrade performance. This extension dynamically scales down its observation target from the HTML root to the search result column `#center_col` once it exists, minimizing page overhead.

---

## 📥 Installation (Local Developer Build)

To load and run this extension locally:

1. Clone or download this repository:
   ```bash
   git clone https://github.com/jishnu-mohan/google-ai-blocker-and-expander.git
   ```
2. Open Google Chrome and go to `chrome://extensions/`.
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** (button in the top-left corner).
5. Select the root directory containing the cloned files.

---

## ⚙️ Configuration

Click the extension icon in your Chrome toolbar to toggle settings:
* **Auto-Expand AI Overviews**: Automatically expands collapsed SGE summaries. (This option is automatically disabled if you choose to hide AI overviews entirely.)
* **Disable AI Overviews**: Hides all SGE cards completely from search results.
* **Disable Sponsored Results**: Hides Google's labeled "Sponsored" text-ad blocks (top + bottom of the results column). Independent of the AI Overview toggles — can be used on its own.

---

## 📝 License

This project is licensed under the terms of the MIT License. See [LICENSE](LICENSE) for details.
