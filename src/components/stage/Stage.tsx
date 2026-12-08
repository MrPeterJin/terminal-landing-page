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
import { profile } from "../../data/profile";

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
  const scanRef = useRef<((index: number) => void) | null>(null);
  const onScan = useCallback((index: number) => {
    scanRef.current?.(index);
    return !!scanRef.current;
  }, []);
  const [supported, setSupported] = useState(hasWebGL);
  const roomy = useMedia(wide);
  const three = supported && roomy;
  const [zoom, setZoom] = useState(false);

  const toggleZoom = useCallback(() => setZoom(z => !z), []);

  useEffect(() => {
    if (!three) return setZoom(false);
    const close = (e: KeyboardEvent) => e.key === "Escape" && setZoom(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [three]);

  const onReady = useCallback(() => terminal.current?.focus(), []);
  const onFail = useCallback(() => setSupported(false), []);
  const onKey = useCallback((key: string) => terminal.current?.press(key), []);

  return (
    <main className={`stage ${three ? "is-3d" : "is-flat"}`}>
      <header className={`opening${zoom ? " is-hidden" : ""}`}>
        <h1>{profile.name}</h1>
        <p>{profile.headline}</p>
        {three && (
          <p className="opening-hint">
            Click the monitor to zoom in · click a slide to scan it
          </p>
        )}
      </header>
      {three ? (
        <Suspense fallback={<div className="desk" />}>
          <Desk3D
            content={content}
            scanRef={scanRef}
            zoom={zoom}
            onToggleZoom={toggleZoom}
            onKey={onKey}
            onFail={onFail}
            onReady={onReady}
          />
        </Suspense>
      ) : (
        <Flat content={content} onReady={onReady} />
      )}
      {createPortal(<Terminal ref={terminal} onScan={onScan} />, content)}
    </main>
  );
};

export default Stage;
