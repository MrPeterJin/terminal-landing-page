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
    ref.current?.append(content);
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
  const [supported, setSupported] = useState(hasWebGL);
  const roomy = useMedia(wide);

  const onReady = useCallback(() => terminal.current?.focus(), []);
  const onFail = useCallback(() => setSupported(false), []);
  const onKey = useCallback((key: string) => terminal.current?.press(key), []);

  return (
    <main className="stage" aria-label="Interactive terminal">
      {supported && roomy ? (
        <Suspense fallback={<div className="desk" />}>
          <Desk3D
            content={content}
            onKey={onKey}
            onFail={onFail}
            onReady={onReady}
          />
        </Suspense>
      ) : (
        <Flat content={content} onReady={onReady} />
      )}
      {createPortal(<Terminal ref={terminal} />, content)}
    </main>
  );
};

export default Stage;
