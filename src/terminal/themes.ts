export type TermTheme = {
  bg: string;
  fg: string;
  dim: string;
  primary: string;
  secondary: string;
  /** powerlevel10k segment backgrounds */
  os: string;
  dir: string;
  git: string;
};

export const themes: Record<string, TermTheme> = {
  dark: {
    bg: "#111820",
    fg: "#d7e0ea",
    dim: "#7d8b9d",
    primary: "#05ce91",
    secondary: "#ff9d00",
    os: "#e4e9f0",
    dir: "#3b82f6",
    git: "#22c58b",
  },
  light: {
    bg: "#f4f7f8",
    fg: "#28374a",
    dim: "#66758a",
    primary: "#027474",
    secondary: "#b45f00",
    os: "#334155",
    dir: "#2563eb",
    git: "#059669",
  },
  "blue-matrix": {
    bg: "#101116",
    fg: "#ffffff",
    dim: "#8b93a0",
    primary: "#00ff9c",
    secondary: "#60fdff",
    os: "#c7c7c7",
    dir: "#1f8fff",
    git: "#00d684",
  },
  espresso: {
    bg: "#323232",
    fg: "#f7f7f7",
    dim: "#a3a3a3",
    primary: "#e1e48b",
    secondary: "#a5c260",
    os: "#eeeeee",
    dir: "#6c99bb",
    git: "#a5c260",
  },
  "green-goblin": {
    bg: "#000000",
    fg: "#01ff00",
    dim: "#04a5b2",
    primary: "#e5e500",
    secondary: "#04a500",
    os: "#d0ffd0",
    dir: "#04a5b2",
    git: "#04a500",
  },
  ubuntu: {
    bg: "#2d0922",
    fg: "#ffffff",
    dim: "#b9a7b4",
    primary: "#80d932",
    secondary: "#f47845",
    os: "#eeeeec",
    dir: "#3465a4",
    git: "#80d932",
  },
};

export const THEME_KEY = "tsn-theme";
