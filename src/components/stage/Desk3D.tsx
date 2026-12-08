import { useEffect, useRef } from "react";
import { createDesk, SCREEN, type Desk } from "./scene";

type Props = {
  /** DOM node that holds the live terminal */
  content: HTMLElement;
  zoom: boolean;
  onToggleZoom: () => void;
  onKey: (key: string) => void;
  onFail: () => void;
  onReady: () => void;
};

const Desk3D = ({
  content,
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
      onReady();
    } catch (error) {
      console.warn("3D unavailable, using the flat terminal", error);
      onFail();
    }
    return () => {
      desk.current?.dispose();
      desk.current = null;
      screen.remove();
    };
  }, [content, onFail, onReady]);

  useEffect(() => {
    desk.current?.setZoom(zoom);
  }, [zoom]);

  return <div className="desk" ref={host} />;
};

export default Desk3D;
