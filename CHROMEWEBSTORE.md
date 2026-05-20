# Chrome Web Store Listing — Google AI Overview Auto-Expander

> Last Updated: 2026-05-20

## Store Listing

**Extension Name**
Google AI Overview Auto-Expander

**Short Description**
Automatically expands Google AI Overview (SGE) in search results so you don't have to click "Show more".

**Detailed Description**
Save time and clicks by automatically expanding Google's AI Overview (SGE) sections on your search result pages. 

When you search on Google, the AI Overview is often collapsed behind a "Show more" button. With this extension, SGE blocks are expanded automatically as soon as they load in the background, allowing you to read the full summary instantly.

Features:
- Seamless auto-expansion: Automatically detects SGE containers and clicks the expand toggle.
- Simple settings popup: A beautiful, modern switch lets you pause or resume auto-expansion at any time.
- Low footprint: Runs efficiently on google.com search pages and does not degrade search performance.

How to use it:
1. Install the extension.
2. Search for any topic on Google that generates an AI Overview (e.g. "what is photosynthesis").
3. The overview will be expanded automatically.
4. Click the extension icon in the toolbar to toggle the auto-expander on or off.

Privacy & permissions:
- This extension runs entirely locally on your device.
- It does NOT collect, transmit, or share any user search query, personal information, or browsing history.

Support & feedback:
For support, bug reports, or suggestions, please visit our project page or contact the publisher.

**Category**
Search Tools

**Single Purpose**
Automatically expands Google search AI Overview results when loaded.

**Primary Language**
English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ⬜ Not created | |
| Screenshot 1 [REQUIRED] | 1280×800 or 640×400 | ⬜ Not created | |
| Screenshot 2 [RECOMMENDED] | 1280×800 or 640×400 | ⬜ Not created | |
| Screenshot 3 [RECOMMENDED] | 1280×800 or 640×400 | ⬜ Not created | |
| Small Promo Tile [RECOMMENDED] | 440×280 | ⬜ Not created | |

### Screenshot Notes
- **Screenshot 1**: Google Search results showing a fully expanded AI Overview box with a highlight showing the button is expanded.
- **Screenshot 2**: The extension popup card showing the premium dark theme and the enabled status toggle switch.

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `storage` | permissions | Used to persist the user's enable/disable status for the auto-expansion toggle across sessions. |
| `*://*.google.com/search*` | host_permissions | Required to execute the content script on Google Search results pages to locate SGE blocks and trigger the expand interaction. |

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL**
Not applicable (no data collected). If required by Chrome Web Store policies, a static GitHub Pages privacy policy page will be hosted.

## Distribution

**Visibility**: Public
**Regions**: All regions
**Pricing**: Free

## Developer Info

**Publisher Name**
Developer

**Contact Email**
developer@example.com

**Homepage URL**
https://github.com/developer/google-aio-expander

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.0.0 | 2026-05-20 | Initial release of the Google AI Overview Auto-Expander. | Draft |

## Review Notes

### Known Issues / Limitations
- None.
