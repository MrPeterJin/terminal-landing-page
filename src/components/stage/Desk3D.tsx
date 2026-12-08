import { useEffect, useRef, type MutableRefObject } from "react";
import { createDesk, SCREEN, type Desk } from "./scene";

type Props = {
  /** DOM node that holds the live terminal */
  content: HTMLElement;
  /** set while the scanner exists, so the terminal can drive it */
  scanRef: MutableRefObject<((index: number) => void) | null>;
  zoom: boolean;
  onToggleZoom: () => void;
  onKey: (key: string) => void;
  onFail: () => void;
  onReady: () => void;
};

const Desk3D = ({
  content,
  scanRef,
  zoom,
  onToggleZoom,
  onKey,
  onFail,
  onReady,
}: Props) => {
  const host = useRef<HTMLDivElement>(null);
  const desk = useRef<Desk | null>(null);
  const keyRef = useRef(onKey);
  keyRef.current = onKey;
  const toggleRef = useRef(onToggleZoom);
  toggleRef.current = onToggleZoom;

  useEffect(() => {
    const screen = document.createElement("div");
    screen.className = "desk-screen";
    screen.style.width = `${SCREEN.width}px`;
    screen.style.height = `${SCREEN.height}px`;
    screen.append(content);
    try {
      desk.current = createDesk(
        host.current!,
        screen,
        k => keyRef.current(k),
        () => toggleRef.current()
      );
      scanRef.current = desk.current.scan;
      onReady();
    } catch (error) {
      console.warn("3D unavailable, using the flat terminal", error);
      onFail();
    }
    return () => {
      scanRef.current = null;
      desk.current?.dispose();
      desk.current = null;
      screen.remove();
    };
  }, [content, scanRef, onFail, onReady]);

  useEffect(() => {
    desk.current?.setZoom(zoom);
  }, [zoom]);

  return <div className="desk" ref={host} />;
};

export default Desk3D;
