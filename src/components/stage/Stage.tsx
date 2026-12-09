import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import Terminal, { type TerminalHandle } from "../../terminal/Terminal";
import Profile from "../../profile/Profile";
import { profile } from "../../data/profile";
import type { View } from "./scene";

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

const useHost = (className: string) =>
  useState(() => {
    const el = document.createElement("div");
    el.className = className;
    return el;
  })[0];

/** Holds a live surface (terminal or profile) on the flat page. */
const Host = ({
  content,
  className,
  onReady,
}: {
  content: HTMLElement;
  className: string;
  onReady?: () => void;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.append(content);
    onReady?.();
  }, [content, onReady]);
  return <div className={className} ref={ref} />;
};

/** a word in a sentence that also does something */
const Act = ({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}) => (
  <button type="button" className="act" onClick={onClick}>
    {children}
  </button>
);

const Masthead = ({ children }: { children?: ReactNode }) => (
  <header className="masthead">
    <div className="brand">
      <div className="brand-line">
        <h1>{profile.name}</h1>
        <nav className="quick" aria-label="Links">
          <a href={profile.academic} target="_blank" rel="noreferrer">
            Academic
          </a>
          <a href={profile.blog} target="_blank" rel="noreferrer">
            Blog
          </a>
          <a href={`mailto:${profile.email}`}>Email</a>
          <a
            href="https://github.com/MrPeterJin"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
        </nav>
      </div>
      <p>
        Ph.D. candidate at HKUST
        <span aria-hidden="true"> · </span>
        <br className="brand-break" />
        {profile.headline.replace(/\.$/, "")}
      </p>
    </div>
    {children}
  </header>
);

const Stage = () => {
  const termHost = useHost("term-host");
  const profileHost = useHost("profile-host");
  const terminal = useRef<TerminalHandle>(null);
  const scanRef = useRef<((index: number) => void) | null>(null);
  const onScan = useCallback((index: number) => {
    scanRef.current?.(index);
    return !!scanRef.current;
  }, []);
  const [supported, setSupported] = useState(hasWebGL);
  const roomy = useMedia(wide);
  const three = supported && roomy;
  const [view, setView] = useState<View>("lab");
  const [flat, setFlat] = useState<"profile" | "terminal">("profile");

  useEffect(() => {
    if (!three) return setView("lab");
    const close = (e: KeyboardEvent) => e.key === "Escape" && setView("lab");
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [three]);

  // typing goes to the terminal, except while the tablet is in use
  useEffect(() => {
    if (view === "tablet") {
      const active = document.activeElement as HTMLElement | null;
      if (termHost.contains(active)) active?.blur();
    } else terminal.current?.focus();
  }, [view, termHost]);

  const onReady = useCallback(() => terminal.current?.focus(), []);
  const onFail = useCallback(() => setSupported(false), []);
  const onKey = useCallback((key: string) => terminal.current?.press(key), []);
  const toTerminal = useCallback(
    () => (three ? setView("desktop") : setFlat("terminal")),
    [three]
  );

  return (
    <main
      className={`stage ${three ? "is-3d" : "is-flat"}`}
      data-view={three ? view : flat}
    >
      <Masthead>
        {!three && (
          <p className="guide guide-flat">
            {flat === "profile" ? (
              <>
                Prefer a command line?{" "}
                <Act onClick={() => setFlat("terminal")}>Open the terminal</Act>
              </>
            ) : (
              <Act onClick={() => setFlat("profile")}>Back to the profile</Act>
            )}
          </p>
        )}
      </Masthead>
      {three ? (
        <>
          <Suspense fallback={<div className="desk" />}>
            <Desk3D
              terminal={termHost}
              profile={profileHost}
              scanRef={scanRef}
              view={view}
              onPick={setView}
              onKey={onKey}
              onFail={onFail}
              onReady={onReady}
            />
          </Suspense>
          <p className="guide" aria-live="polite">
            {view === "lab" ? (
              <>
                Click the <Act onClick={() => setView("tablet")}>tablet</Act> to
                browse my work, or the{" "}
                <Act onClick={() => setView("desktop")}>monitor</Act> for the
                terminal. Drag to look around.
              </>
            ) : (
              <>
                Press Esc or click outside to{" "}
                <Act onClick={() => setView("lab")}>step back</Act>.
              </>
            )}
          </p>
        </>
      ) : (
        <Host
          key={flat}
          className={`flat flat-${flat}`}
          content={flat === "profile" ? profileHost : termHost}
          onReady={flat === "terminal" ? onReady : undefined}
        />
      )}
      {createPortal(<Terminal ref={terminal} onScan={onScan} />, termHost)}
      {createPortal(
        <Profile device={three} onScan={onScan} onTerminal={toTerminal} />,
        profileHost
      )}
    </main>
  );
};

export default Stage;
