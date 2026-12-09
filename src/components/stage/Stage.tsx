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

const ICONS = {
  lab: "M3 20h18M5 20V9l7-5 7 5v11M9.5 20v-5h5v5",
  tablet: "M5 3.5h14v17H5zM10.5 17.5h3",
  desktop: "M3 4.5h18v12H3zM9 20.5h6M12 16.5v4M6.5 9l2.5 2-2.5 2M11 13.5h3",
};

const Glyph = ({ d }: { d: string }) => (
  <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);

const Switch = ({
  items,
  value,
  onChange,
  label,
}: {
  items: { id: string; title: string; note?: string; icon: string }[];
  value: string;
  onChange: (id: string) => void;
  label: string;
}) => (
  <nav className="switch" aria-label={label}>
    {items.map(i => (
      <button
        key={i.id}
        className={value === i.id ? "is-on" : undefined}
        aria-pressed={value === i.id}
        onClick={() => onChange(i.id)}
      >
        <Glyph d={i.icon} />
        <span>
          <span className="switch-title">{i.title}</span>
          {i.note && <span className="switch-note">{i.note}</span>}
        </span>
      </button>
    ))}
  </nav>
);

const Masthead = ({ children }: { children?: ReactNode }) => (
  <header className="masthead">
    <div className="brand">
      <h1>{profile.name}</h1>
      <p>
        Ph.D. candidate at HKUST
        <span aria-hidden="true"> · </span>
        <br className="brand-break" />
        {profile.headline.replace(/\.$/, "")}
      </p>
    </div>
    <nav className="quick" aria-label="Links">
      <a href={profile.academic} target="_blank" rel="noreferrer">
        Academic
      </a>
      <a href={profile.blog} target="_blank" rel="noreferrer">
        Blog
      </a>
      <a href={`mailto:${profile.email}`}>Email</a>
    </nav>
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
          <Switch
            label="Choose a view"
            value={flat}
            onChange={id => setFlat(id as typeof flat)}
            items={[
              { id: "profile", title: "Profile", icon: ICONS.tablet },
              { id: "terminal", title: "Terminal", icon: ICONS.desktop },
            ]}
          />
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
          <div className="dock">
            <Switch
              label="Choose a view"
              value={view}
              onChange={id => setView(id as View)}
              items={[
                {
                  id: "lab",
                  title: "Overview",
                  note: "The whole lab",
                  icon: ICONS.lab,
                },
                {
                  id: "tablet",
                  title: "Browse",
                  note: "On the tablet",
                  icon: ICONS.tablet,
                },
                {
                  id: "desktop",
                  title: "Terminal",
                  note: "On the desktop",
                  icon: ICONS.desktop,
                },
              ]}
            />
            <p className="hint">
              {view === "lab"
                ? "Click a device to use it · drag to look around · click a slide to scan it"
                : "Esc or click outside to step back"}
            </p>
          </div>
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
