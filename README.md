# Terminal Landing Page by Peter Kam

This landing page is maintained by Peter Kam. It is a modification based on several other projects. 

## Features

- A 3D desk (three.js) whose screen is the real, live terminal: type, click the 3D keys, drag to look around, or zoom into the screen;
- A self-contained terminal (`src/terminal/`) that behaves like zsh with a powerlevel10k prompt: syntax highlighting, autosuggestions, Tab completion, prefix history, exit status, and a small virtual filesystem (`ls`, `cd`, `cat`);
- 6 themes (`themes set <name>`);
- Flat terminal on phones and where WebGL2 is unavailable;
- PWA and offline support

## Editing content

Projects, socials, education and bio all live in `src/data/profile.ts`; the terminal and the page both read from it.

## Tech Stack

React 19, TypeScript, Vite, three.js, Tailwind CSS v4, and [liquid-glass](https://github.com/bilalgursen/liquid-glass) buttons (MIT, copied into `src/components/liquid-glass/`). Tested with Vitest and React Testing Library.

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
