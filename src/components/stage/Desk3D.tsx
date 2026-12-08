import { useEffect, useRef } from "react";
import { createDesk, SCREEN, type Desk } from "./scene";

type Props = {
  /** DOM node that holds the live terminal */
  content: HTMLElement;
  accent: string;
  focus: boolean;
  onKey: (key: string) => void;
  onFail: () => void;
  onReady: () => void;
};

const Desk3D = ({ content, accent, focus, onKey, onFail, onReady }: Props) => {
  const host = useRef<HTMLDivElement>(null);
  const desk = useRef<Desk | null>(null);
  const keyRef = useRef(onKey);
  keyRef.current = onKey;

  useEffect(() => {
    const screen = document.createElement("div");
    screen.className = "desk-screen";
    screen.style.width = `${SCREEN.width}px`;
    screen.style.height = `${SCREEN.height}px`;
    screen.append(content);
    try {
      desk.current = createDesk(host.current!, screen, k => keyRef.current(k));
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

  useEffect(() => desk.current?.setAccent(accent), [accent]);
  useEffect(() => {
    desk.current?.setFocus(focus);
  }, [focus]);

  return <div className="desk" ref={host} />;
};

export default Desk3D;
