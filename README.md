# <img src="icons/icon-128.png" width="32" height="32" alt="SideScore icon" /> SideScore

A Chrome extension that displays total story points or time estimates per column on Jira boards.

![Chrome](https://img.shields.io/badge/Chrome-Extension-green?logo=googlechrome&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue)

## What it does

SideScore adds a small badge to each column header on your Jira board showing the column total. It auto-detects which estimation field your board uses:

- **Story points** → badge shows `X SP`
- **Time estimates** → badge shows `Xh` (weeks/days/minutes are normalized to hours)

Badges update automatically when you drag cards between columns.

## Installation

1. Clone or download this repo
2. Open `chrome://extensions` in Chrome
3. Enable **Developer Mode** (top right)
4. Click **Load unpacked** and select the project folder

## How it works

- Detects Jira board pages on `*.atlassian.net`
- Scrapes the estimate field from each card (story points or time estimates)
- Sums per column and injects a badge into each column header
- Time estimates are normalized to hours using Jira's defaults (8h/day, 5d/week)
- Uses a `MutationObserver` to keep totals updated in real time as cards move

## Supported boards

Works with Jira Cloud boards using the modern `platform-board-kit` rendering engine (the default for most Jira Cloud instances).

## Files

| File | Purpose |
|------|---------|
| `manifest.json` | Extension config (Manifest V3) |
| `content.js` | Board detection, scraping, badge injection |
| `styles.css` | Badge styling |

## License

MIT
