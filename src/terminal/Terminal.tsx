import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { commandNames, complete, execute, HOME } from "./shell";
import { themes, THEME_KEY } from "./themes";
import Prompt, { type PromptInfo } from "./Prompt";
import Welcome from "./Welcome";
import "./terminal.css";

export type TerminalHandle = {
  /** feed a key as if typed: a character, "Enter", "Backspace", "Tab", ... */
  press: (key: string) => void;
  /** focus the prompt; skipped on touch devices so no keyboard pops up */
  focus: () => void;
};

type Entry = PromptInfo & { id: number; line: string; output?: ReactNode };

type Props = {
  onThemeChange?: (name: string) => void;
  /** load a slide on a connected scanner; returns false when there is none */
  onScan?: (index: number) => boolean;
};

const HISTORY_KEY = "tsn-history";

const now = () => new Date().toLocaleTimeString("en-GB");

const load = <T,>(read: () => T, fallback: T): T => {
  try {
    return read() ?? fallback;
  } catch {
    return fallback;
  }
};

const save = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage may be disabled */
  }
};

const initialTheme = () =>
  load(() => {
    const name = localStorage.getItem(THEME_KEY);
    return name && Object.hasOwn(themes, name) ? name : null;
  }, "dark") as string;

const commonPrefix = (words: string[]) =>
  words.reduce((a, b) => {
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return a.slice(0, i);
  });

const Terminal = forwardRef<TerminalHandle, Props>(
  ({ onThemeChange, onScan }, ref) => {
    const [entries, setEntries] = useState<Entry[]>(() => [
      {
        id: 0,
        line: "welcome",
        output: <Welcome />,
        cwd: HOME,
        status: 0,
        time: now(),
      },
    ]);
    const [input, setInput] = useState("");
    const [cursor, setCursor] = useState(0);
    const [cwd, setCwd] = useState(HOME);
    const [status, setStatus] = useState(0);
    const [time, setTime] = useState(now);
    const [hints, setHints] = useState<string[]>([]);
    const [focused, setFocused] = useState(false);
    const [theme, setTheme] = useState(initialTheme);
    const [history, setHistory] = useState<string[]>(() =>
      load(() => JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "null"), [])
    );

    const inputRef = useRef<HTMLInputElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const nextId = useRef(1);
    // position while walking history with ↑↓, and the text typed before walking
    const walk = useRef<{ index: number; prefix: string } | null>(null);

    useEffect(() => {
      onThemeChange?.(theme);
      save(THEME_KEY, theme);
    }, [theme, onThemeChange]);

    const autoFocus = useCallback(() => {
      if (!window.matchMedia?.("(pointer: coarse)").matches)
        inputRef.current?.focus({ preventScroll: true });
    }, []);
    useEffect(autoFocus, [autoFocus]);

    // keep the prompt in view, without ever scrolling the page itself
    useLayoutEffect(() => {
      const el = scrollRef.current;
      if (el && (entries.length > 1 || input || hints.length))
        el.scrollTop = el.scrollHeight;
    }, [entries, input, hints]);

    useLayoutEffect(() => {
      const el = inputRef.current;
      if (el && el.selectionStart !== cursor)
        el.setSelectionRange(cursor, cursor);
    }, [input, cursor]);

    const edit = useCallback((value: string, at = value.length) => {
      setInput(value);
      setCursor(at);
      setHints([]);
    }, []);

    const suggestion =
      input && cursor === input.length
        ? history
            .findLast(h => h.startsWith(input) && h !== input)
            ?.slice(input.length) ?? ""
        : "";

    const submit = () => {
      const line = input;
      const trimmed = line.trim();
      const nextHistory =
        trimmed && history[history.length - 1] !== trimmed
          ? [...history, trimmed].slice(-200)
          : history;
      const result = execute(line, {
        cwd,
        history: nextHistory,
        theme,
        setTheme,
        scan: index => onScan?.(index) ?? false,
        open: url =>
          window.open(
            url,
            url.startsWith("mailto:") ? "_self" : "_blank",
            "noopener"
          ),
      });
      setHistory(nextHistory);
      save(HISTORY_KEY, JSON.stringify(nextHistory));
      if (result.clear) setEntries([]);
      else
        setEntries(e => [
          ...e,
          {
            id: nextId.current++,
            line,
            output: result.output,
            cwd,
            status,
            time,
          },
        ]);
      if (result.cwd) setCwd(result.cwd);
      if (trimmed) setStatus(result.status);
      setTime(now());
      walk.current = null;
      edit("");
    };

    const tab = () => {
      const before = input.slice(0, cursor);
      const matches = complete(before, cwd);
      if (!matches.length) return;
      const word = before.split(/\s+/).pop()!;
      const common = commonPrefix(matches);
      const single = matches.length === 1;
      const grown =
        before.slice(0, before.length - word.length) +
        common +
        (single && !common.endsWith("/") ? " " : "");
      edit(grown + input.slice(cursor), grown.length);
      if (!single) setHints(matches);
    };

    const browse = (step: -1 | 1) => {
      const state = walk.current ?? { index: history.length, prefix: input };
      let i = state.index + step;
      while (
        i >= 0 &&
        i < history.length &&
        !history[i].startsWith(state.prefix)
      )
        i += step;
      if (i < 0) return;
      walk.current = {
        index: Math.min(i, history.length),
        prefix: state.prefix,
      };
      edit(i >= history.length ? state.prefix : history[i]);
    };

    /** returns true when the key was consumed */
    const handle = (key: string, ctrl = false): boolean => {
      const k = ctrl ? `^${key.toLowerCase()}` : key;
      if (k !== "ArrowUp" && k !== "ArrowDown") walk.current = null;
      switch (k) {
        case "Enter":
          submit();
          return true;
        case "Tab":
        case "^i":
          // leave Tab to the browser on an empty line so focus can move on
          if (!input) return k === "^i";
          tab();
          return true;
        case "ArrowUp":
          browse(-1);
          return true;
        case "ArrowDown":
          if (walk.current) browse(1);
          return true;
        case "ArrowRight":
        case "End":
        case "^e":
          if (suggestion) edit(input + suggestion);
          else if (k !== "ArrowRight") setCursor(input.length);
          else return false;
          return true;
        case "^a":
          setCursor(0);
          return true;
        case "^u":
          edit("");
          return true;
        case "^l":
          setEntries([]);
          setHints([]);
          return true;
        case "^c":
          if (window.getSelection()?.toString()) return false; // copy
          setEntries(e => [
            ...e,
            { id: nextId.current++, line: `${input}^C`, cwd, status, time },
          ]);
          setStatus(130);
          edit("");
          return true;
        default:
          return false;
      }
    };

    useImperativeHandle(ref, () => ({
      focus: autoFocus,
      press: key => {
        if (handle(key)) return;
        if (key === "Backspace") {
          if (cursor)
            edit(input.slice(0, cursor - 1) + input.slice(cursor), cursor - 1);
        } else if (key === "ArrowLeft") setCursor(Math.max(0, cursor - 1));
        else if (key === "ArrowRight")
          setCursor(Math.min(input.length, cursor + 1));
        else if (key.length === 1)
          edit(input.slice(0, cursor) + key + input.slice(cursor), cursor + 1);
      },
    }));

    const t = themes[theme];
    const style = {
      "--t-bg": t.bg,
      "--t-fg": t.fg,
      "--t-dim": t.dim,
      "--t-primary": t.primary,
      "--t-secondary": t.secondary,
      "--p-os": t.os,
      "--p-dir": t.dir,
      "--p-git": t.git,
    } as React.CSSProperties;

    // zsh-syntax-highlighting: the command word turns green or red
    const word = input.match(/^\s*\S*/)?.[0] ?? "";
    const valid = commandNames.includes(word.trim());
    const paint = input.split("").map((ch, i) => (
      <span
        key={i}
        className={`${
          i < word.length ? (valid ? "t-valid" : "t-invalid") : ""
        }${i === cursor ? " t-cursor" : ""}`}
      >
        {ch}
      </span>
    ));

    return (
      <div
        className={`term${focused ? " is-focused" : ""}`}
        style={style}
        data-testid="terminal-wrapper"
        data-theme={theme}
        onClick={() => {
          if (!window.getSelection()?.toString())
            inputRef.current?.focus({ preventScroll: true });
        }}
      >
        <div className="term-scroll" ref={scrollRef}>
          <div role="log" aria-live="polite">
            {entries.map(e => (
              <div className="t-entry" key={e.id} data-testid="entry">
                <Prompt cwd={e.cwd} status={e.status} time={e.time} />
                <div className="t-line">
                  <span
                    className={`p10k-frame ${
                      e.status ? "t-invalid" : "t-valid"
                    }`}
                  >
                    ╰─❯{" "}
                  </span>
                  <span data-testid="input-command">{e.line}</span>
                </div>
                {e.output && <div className="t-output">{e.output}</div>}
              </div>
            ))}
          </div>
          <div className="t-entry">
            <Prompt cwd={cwd} status={status} time={time} />
            <div className="t-line t-active">
              <span
                className={`p10k-frame ${status ? "t-invalid" : "t-valid"}`}
              >
                ╰─❯{" "}
              </span>
              <span aria-hidden="true">
                {paint}
                {suggestion ? (
                  <span className="t-suggest">
                    <span className="t-cursor">{suggestion[0]}</span>
                    {suggestion.slice(1)}
                  </span>
                ) : (
                  cursor >= input.length && (
                    <span className="t-cursor">&nbsp;</span>
                  )
                )}
              </span>
              <input
                ref={inputRef}
                className="t-input"
                title="terminal-input"
                aria-label="Terminal input"
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                value={input}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onChange={e => {
                  walk.current = null;
                  edit(
                    e.target.value,
                    e.target.selectionStart ?? e.target.value.length
                  );
                }}
                onSelect={e => setCursor(e.currentTarget.selectionStart ?? 0)}
                onKeyDown={e => {
                  if (e.nativeEvent.isComposing || e.metaKey || e.altKey)
                    return;
                  if (e.shiftKey && e.key === "Tab") return;
                  if (handle(e.key, e.ctrlKey)) e.preventDefault();
                }}
              />
            </div>
            {hints.length > 0 && (
              <div className="t-ls" data-testid="hints">
                {hints.map(h => (
                  <span key={h}>{h}</span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
);

Terminal.displayName = "Terminal";

export default Terminal;
