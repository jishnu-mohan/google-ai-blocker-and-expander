# Google AI Overview Auto-Expander & Blocker

A lightweight, zero-flash Chrome extension to take full control of Google's AI Overview (SGE) in search results. Choose to automatically expand it to save clicks, or block it completely for a clean search experience.

## Features

* **Auto-Expand**: Automatically clicks "Show more" on AI Overviews as soon as they load in the background.
* **Disable/Block**: Completely suppresses the AI Overview section so it never renders or causes search results to jump.
* **Zero-Flash Rendering**: Synchronous CSS injection at document start prevents content flashing and layout jumps.
* **Ultra-low Footprint**: Uses an optimized MutationObserver to target result containers, reducing CPU usage by over 95%.
* **Dark Mode**: Beautiful, system-matching iOS-style toggles in the settings popup.

## Installation

Since this extension is in development, you can load it locally:

1. Clone or download this repository.
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** using the toggle switch in the top right.
4. Click **Load unpacked** in the top left.
5. Select the repository directory.

## License

This project is licensed under the MIT License.
