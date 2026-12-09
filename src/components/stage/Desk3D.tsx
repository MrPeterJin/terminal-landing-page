import { useEffect, useRef, type MutableRefObject } from "react";
import { createDesk, SCREEN, type Desk, type View } from "./scene";
import { TABLET } from "./tablet";

type Props = {
  /** DOM node that holds the live terminal */
  terminal: HTMLElement;
  /** DOM node that holds the profile app */
  profile: HTMLElement;
  /** set while the scanner exists, so the screens can drive it */
  scanRef: MutableRefObject<((index: number) => void) | null>;
  view: View;
  onPick: (view: View) => void;
  onKey: (key: string) => void;
  onFail: () => void;
  onReady: () => void;
};

const surface = (
  className: string,
  size: { width: number; height: number }
) => {
  const el = document.createElement("div");
  el.className = className;
  el.style.width = `${size.width}px`;
  el.style.height = `${size.height}px`;
  return el;
};

const Desk3D = ({
  terminal,
  profile,
  scanRef,
  view,
  onPick,
  onKey,
  onFail,
  onReady,
}: Props) => {
  const host = useRef<HTMLDivElement>(null);
  const desk = useRef<Desk | null>(null);
  const keyRef = useRef(onKey);
  keyRef.current = onKey;
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const viewRef = useRef(view);
  viewRef.current = view;

  useEffect(() => {
    const monitor = surface("desk-screen", SCREEN);
    monitor.append(terminal);
    const tablet = surface("desk-tablet", TABLET);
    tablet.append(profile);
    try {
      desk.current = createDesk(
        host.current!,
        { monitor, tablet },
        {
          onKey: k => keyRef.current(k),
          onPick: v => pickRef.current(v),
        }
      );
      desk.current.setView(viewRef.current);
      scanRef.current = desk.current.scan;
      onReady();
    } catch (error) {
      console.warn("3D unavailable, using the flat page", error);
      onFail();
    }
    return () => {
      scanRef.current = null;
      desk.current?.dispose();
      desk.current = null;
      monitor.remove();
      tablet.remove();
    };
  }, [terminal, profile, scanRef, onFail, onReady]);

  useEffect(() => {
    desk.current?.setView(view);
  }, [view]);

  return <div className="desk" ref={host} />;
};

export default Desk3D;
