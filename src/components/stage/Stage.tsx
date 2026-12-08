import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import Terminal, { type TerminalHandle } from "../../terminal/Terminal";
import { themes } from "../../terminal/themes";
import { GlassButton } from "../liquid-glass/glass-button";

const Desk3D = lazy(() => import("./Desk3D"));

const wide = "(min-width: 860px) and (min-height: 520px)";

const hasWebGL = () => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
};

const useMedia = (query: string) => {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatch(list.matches);
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, [query]);
  return match;
};

/** Keeps one terminal alive while it moves between the 3D screen and the flat window. */
const Flat = ({
  content,
  onReady,
}: {
  content: HTMLElement;
  onReady: () => void;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current!.append(content);
    onReady();
  }, [content, onReady]);
  return <div className="flat" ref={ref} />;
};

const Stage = () => {
  const [content] = useState(() => {
    const el = document.createElement("div");
    el.className = "term-host";
    return el;
  });
  const terminal = useRef<TerminalHandle>(null);
  const [theme, setTheme] = useState("dark");
  const [focus, setFocus] = useState(false);
  const [supported, setSupported] = useState(hasWebGL);
  const roomy = useMedia(wide);
  const three = supported && roomy;

  const onReady = useCallback(() => terminal.current?.focus(), []);
  const onFail = useCallback(() => setSupported(false), []);
  const onKey = useCallback((key: string) => terminal.current?.press(key), []);

  useEffect(() => {
    if (!focus) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setFocus(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [focus]);

  return (
    <section className="stage" id="terminal" aria-label="Interactive terminal">
      {three ? (
        <Suspense fallback={<div className="desk" />}>
          <Desk3D
            content={content}
            accent={themes[theme].primary}
            focus={focus}
            onKey={onKey}
            onFail={onFail}
            onReady={onReady}
          />
        </Suspense>
      ) : (
        <Flat content={content} onReady={onReady} />
      )}
      {createPortal(
        <Terminal ref={terminal} onThemeChange={setTheme} />,
        content
      )}
      {three && (
        <div className="stage-bar">
          <GlassButton size="sm" onClick={() => setFocus(f => !f)}>
            {focus ? "Back to desk (Esc)" : "Zoom into screen"}
          </GlassButton>
          <span className="stage-hint">
            Type, or click the keys · drag to look around
          </span>
        </div>
      )}
    </section>
  );
};

export default Stage;
