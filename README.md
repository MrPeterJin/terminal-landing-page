# Terminal Landing Page by Peter Kam

This landing page is maintained by Peter Kam. It is a modification based on several other projects. 

## Features

- A 3D lab (three.js): an oak bench under a window onto Port Shelter, a shelf of stain bottles and books, a pinboard, and two devices to use. Click the tablet or the monitor (or the words in the line at the bottom) to walk up to it; Esc or a click outside steps back;
- A tablet running a plain-language profile app (`src/profile/`) for visitors outside computer science: platforms, research, contact, and a slide viewer that loads the 3D scanner. Its avatar is the GitHub avatar of MrPeterJin, saved as `public/avatar.jpg`. On phones and without WebGL it is the whole page, with the terminal one tap away;
- A desktop whose screen is the real, live terminal: type, or click the 3D keys;
- A self-contained terminal (`src/terminal/`) that behaves like zsh with a powerlevel10k prompt: syntax highlighting, autosuggestions, Tab completion, prefix history, exit status, and a small virtual filesystem (`ls`, `cd`, `cat`);
- 6 themes (`themes set <name>`);
- A slide scanner beside the PC that works through histology and cytology slides; click a slide or run `scan <no.>`
- PWA and offline support. The page itself is fetched network-first, and `public/sw-refresh.js` reloads tabs left on an older version, so a deploy shows up straight away instead of a cached copy

## Editing content

Projects, socials, education and bio all live in `src/data/profile.ts`, and both the tablet and the terminal read them from there. A project's `plain` text is what the tablet shows to non-specialists.

The link preview is `public/peter-kam-lab-og.png` (1200×630). Social sites cache previews by URL, so give a new image a new file name.

## Window view

`public/hkust-view.jpg` is "[HKUST Ocean view](https://commons.wikimedia.org/wiki/File:HKUST_Ocean_view_-_panoramio.jpg)" by fading, from Wikimedia Commons under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/): Port Shelter seen from the campus. It is cropped, with the sky extended upward, and the adapted image is shared under the same licence. The tablet's Contact page credits it too.

## Slide images

The micrographs in `public/slides/` are CC0 images by Mikael Häggström, M.D., from Wikimedia Commons (cropped and resized). Sources are listed in `src/data/slides.ts`.

## Tech Stack

React 19, TypeScript, Vite and three.js. Tested with Vitest and React Testing Library.

## Running Locally

Clone the project

```bash
git clone https://github.com/MrPeterJin/terminal-portfolio.git
```

Go to the project directory

```bash
cd terminal-portfolio
```

Remove remote origin

```bash
git remote remove origin
```

Install dependencies

```bash
npm install
```

Start the server

```bash
npm run dev
```

## Inspiration and Credits

Here are some inspiration for this kind of terminal website. Only some features and functionalities are inspired by these following websites. 

- [term m4tt72](https://term.m4tt72.com/)
- [Forrest](https://fkcodes.com/)
- [Sat Naing](https://terminal.satnaing.dev/)
