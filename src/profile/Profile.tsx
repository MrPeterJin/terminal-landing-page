// The friendly way in: a small profile app. It runs on the 3D tablet, and is
// the whole page on phones and where 3D is unavailable.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { education, profile, projects, socials } from "../data/profile";
import { slideImage, slides, slideSource } from "../data/slides";
import "./profile.css";

type Section = "home" | "work" | "research" | "slides" | "contact";

type Props = {
  /** drawn as a tablet: adds a status bar */
  device?: boolean;
  /** load a slide on the 3D scanner; returns false when there is none */
  onScan?: (index: number) => boolean;
  /** switch to the terminal */
  onTerminal?: () => void;
};

const ICON: Record<Section | "terminal" | "out", string> = {
  home: "M4 10.5 12 4l8 6.5V20h-5.5v-6h-5v6H4z",
  work: "M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM13 14h7v6h-7z",
  research: "M6 3h8.5L19 7.5V21H6zM14 3v5h5M9 12.5h7M9 16.5h7",
  slides: "M2.5 8h19v8h-19zM8 8v8M11.5 12h7",
  contact: "M3.5 6h17v12h-17zM3.5 7l8.5 6 8.5-6",
  terminal: "M3.5 5h17v14h-17zM7.5 10l3 2.5-3 2.5M12.5 15.5h4",
  out: "M8 16 16 8M9.5 8H16v6.5",
};

const Icon = ({ name }: { name: keyof typeof ICON }) => (
  <svg className="pf-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={ICON[name]} />
  </svg>
);

/** the GitHub avatar of MrPeterJin, kept locally so it works offline */
const AVATAR = "/avatar.jpg";
const VIEW_CREDIT =
  "https://commons.wikimedia.org/wiki/File:HKUST_Ocean_view_-_panoramio.jpg";

const NAV: [Section, string][] = [
  ["home", "Home"],
  ["work", "Platforms"],
  ["research", "Research"],
  ["slides", "Slides"],
  ["contact", "Contact"],
];

const platforms = projects.filter(p => p.kind === "Platform");
const papers = projects.filter(p => p.kind !== "Platform");

const Out = ({
  href,
  children,
  className = "pf-btn",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) => (
  <a
    className={className}
    href={href}
    target={href.startsWith("mailto:") ? undefined : "_blank"}
    rel="noreferrer"
  >
    {children}
  </a>
);

const StatusBar = () => {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 20_000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="pf-status" aria-hidden="true">
      <span>
        {time.toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        })}
      </span>
      <span className="pf-status-icons">
        <svg viewBox="0 0 20 14">
          <path d="M10 13 7.2 9.6a4.4 4.4 0 0 1 5.6 0zM4.6 6.9a8.6 8.6 0 0 1 10.8 0l-1.3 1.6a6.6 6.6 0 0 0-8.2 0zM2 3.8a12.6 12.6 0 0 1 16 0l-1.3 1.6a10.6 10.6 0 0 0-13.4 0z" />
        </svg>
        <span className="pf-battery">
          <span />
        </span>
      </span>
    </div>
  );
};

const Home = ({ go }: { go: (s: Section) => void }) => (
  <>
    <p className="pf-eyebrow">Ph.D. candidate · HKUST</p>
    <h1 className="pf-display">Hi, I&rsquo;m Peter.</h1>
    <p className="pf-lede">
      I build AI that helps doctors read pathology slides: the thin slices of
      tissue and smears of cells that are studied under a microscope to diagnose
      diseases such as cancer.
    </p>
    <div className="pf-actions">
      <Out href={profile.academic} className="pf-btn pf-btn-primary">
        Academic homepage <Icon name="out" />
      </Out>
      <Out href={`mailto:${profile.email}`}>
        Email me <span aria-hidden="true">→</span>
      </Out>
    </div>

    <div className="pf-cards">
      <button className="pf-card" onClick={() => go("work")}>
        <span className="pf-card-num">{platforms.length}</span>
        <span className="pf-card-title">Platforms</span>
        <span className="pf-card-text">Web tools that bring AI to the lab</span>
      </button>
      <button className="pf-card" onClick={() => go("research")}>
        <span className="pf-card-num">{papers.length}</span>
        <span className="pf-card-title">Selected papers</span>
        <span className="pf-card-text">
          Nature Communications, EMBO Mol Med, IEEE TMI and more
        </span>
      </button>
      <button className="pf-card pf-card-he" onClick={() => go("slides")}>
        <span className="pf-card-num">{slides.length}</span>
        <span className="pf-card-title">Slides to explore</span>
        <span className="pf-card-text">See what the models see</span>
      </button>
    </div>

    <h2 className="pf-h2">About</h2>
    <p>
      {profile.fullName}. {profile.role}, in the {profile.lab}. My work spans
      pathology foundation models, cancer screening and the software that puts
      these models in front of clinicians.
    </p>
    <h2 className="pf-h2">Education</h2>
    <ul className="pf-list">
      {education.map(e => {
        const [school, years] = e.desc.split(" | ");
        return (
          <li key={e.title}>
            <span className="pf-list-title">{e.title}</span>
            <span className="pf-muted">
              {school} · {years}
            </span>
          </li>
        );
      })}
    </ul>
  </>
);

const Work = () => (
  <>
    <p className="pf-eyebrow">What I build</p>
    <h1 className="pf-title">Platforms</h1>
    <p className="pf-lede pf-lede-sm">
      Research only helps patients once people can use it. These web platforms
      take the models out of the paper and into everyday lab work.
    </p>
    <div className="pf-stack">
      {platforms.map(p => (
        <article key={p.id} className="pf-panel">
          <div className="pf-panel-head">
            <h3>{p.title}</h3>
            <span className="pf-chip">{p.venue.split(" · ")[0]}</span>
          </div>
          <p>{p.plain ?? p.desc}</p>
          <div className="pf-links">
            {p.links.map(l => (
              <Out key={l.url} href={l.url} className="pf-link">
                {l.label} <Icon name="out" />
              </Out>
            ))}
          </div>
        </article>
      ))}
    </div>
  </>
);

const groups = [
  ["Research", "First and co-first author"],
  ["Collaboration", "Selected collaborations"],
] as const;

const Research = () => (
  <>
    <p className="pf-eyebrow">Publications</p>
    <h1 className="pf-title">Research</h1>
    {groups.map(([kind, title]) => (
      <section key={kind}>
        <h2 className="pf-h2">{title}</h2>
        <ul className="pf-papers">
          {projects
            .filter(p => p.kind === kind)
            .map(p => (
              <li key={p.id}>
                <div className="pf-paper-head">
                  <span className="pf-list-title">{p.title}</span>
                  <span className="pf-venue">{p.venue}</span>
                </div>
                <p>{p.desc}</p>
                <div className="pf-links">
                  {p.links.map(l => (
                    <Out key={l.url} href={l.url} className="pf-link">
                      {l.label} <Icon name="out" />
                    </Out>
                  ))}
                </div>
              </li>
            ))}
        </ul>
      </section>
    ))}
  </>
);

const Slides = ({
  device,
  onScan,
}: {
  device?: boolean;
  onScan?: (index: number) => boolean;
}) => {
  const [pick, setPick] = useState(0);
  const [scanned, setScanned] = useState(false);
  const slide = slides[pick];
  return (
    <>
      <p className="pf-eyebrow">Under the microscope</p>
      <h1 className="pf-title">Look at a slide</h1>
      <p className="pf-lede pf-lede-sm">
        Pathology starts with glass slides like these. Scanned at high
        resolution, a single slide becomes a gigapixel image, and that is what
        my models learn to read.
        {device && " Pick one to load it on the scanner beside the desk."}
      </p>
      <div className="pf-thumbs" role="list">
        {slides.map((s, i) => (
          <button
            key={s.file}
            role="listitem"
            className={`pf-thumb${i === pick ? " is-on" : ""}`}
            aria-pressed={i === pick}
            onClick={() => {
              setPick(i);
              setScanned(!!onScan?.(i));
            }}
          >
            <img src={slideImage(s.file)} alt="" loading="lazy" />
            <span>{s.label}</span>
          </button>
        ))}
      </div>
      <figure className="pf-figure">
        <img
          src={slideImage(slide.file)}
          alt={`${slide.stain} micrograph: ${slide.name}`}
        />
        <figcaption>
          <span className="pf-list-title">{slide.name}</span>
          <span className="pf-muted">
            {slide.stain} · {slide.type}
            {scanned && " · now on the scanner"}
          </span>
          <span>{slide.about}</span>
          <a
            className="pf-credit"
            href={slideSource(slide.source)}
            target="_blank"
            rel="noreferrer"
          >
            CC0 image by Mikael Häggström, Wikimedia Commons
          </a>
        </figcaption>
      </figure>
    </>
  );
};

const Contact = ({ onTerminal }: { onTerminal?: () => void }) => (
  <>
    <p className="pf-eyebrow">Say hello</p>
    <h1 className="pf-title">Contact</h1>
    <p className="pf-lede pf-lede-sm">
      For collaborations, questions about the platforms or anything else, email
      is the best way to reach me.
    </p>
    <Out href={`mailto:${profile.email}`} className="pf-mail">
      <Icon name="contact" />
      {profile.email}
    </Out>
    <ul className="pf-rows">
      {[
        { title: "Academic homepage", url: profile.academic },
        { title: "Blog", url: profile.blog },
        ...socials,
      ].map(s => (
        <li key={s.url}>
          <Out href={s.url} className="pf-row">
            <span>{s.title === "Scholar" ? "Google Scholar" : s.title}</span>
            <span className="pf-muted">
              {s.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
            </span>
            <Icon name="out" />
          </Out>
        </li>
      ))}
    </ul>
    <p className="pf-credits">
      The view from the lab window is{" "}
      <a href={VIEW_CREDIT} target="_blank" rel="noreferrer">
        &ldquo;HKUST Ocean view&rdquo; by fading
      </a>
      , CC BY-SA 3.0, cropped with the sky extended. Slide images are CC0 by
      Mikael Häggström.
    </p>
    {onTerminal && (
      <div className="pf-panel pf-term">
        <div>
          <h3>Prefer a command line?</h3>
          <p>
            The desktop runs a zsh-style terminal with the same content. Try{" "}
            <code>help</code> or <code>projects</code>.
          </p>
        </div>
        <button className="pf-btn" onClick={onTerminal}>
          Open the terminal <span aria-hidden="true">→</span>
        </button>
      </div>
    )}
  </>
);

const Profile = ({ device, onScan, onTerminal }: Props) => {
  const [section, setSection] = useState<Section>("home");
  const main = useRef<HTMLDivElement>(null);
  const go = (s: Section) => {
    setSection(s);
    if (main.current) main.current.scrollTop = 0;
  };

  return (
    <div className={`pf${device ? " pf-device" : ""}`} data-testid="profile">
      {device && <StatusBar />}
      <div className="pf-shell">
        <nav className="pf-nav" aria-label="Sections">
          <div className="pf-me">
            <img className="pf-avatar" src={AVATAR} alt="" />
            <span>
              <span className="pf-me-name">{profile.name}</span>
              <span className="pf-muted">AI for pathology</span>
            </span>
          </div>
          <div className="pf-tabs">
            {NAV.map(([id, label]) => (
              <button
                key={id}
                className={`pf-tab${section === id ? " is-on" : ""}`}
                aria-current={section === id ? "page" : undefined}
                onClick={() => go(id)}
              >
                <Icon name={id} />
                {label}
              </button>
            ))}
          </div>
          {onTerminal && (
            <button className="pf-tab pf-tab-term" onClick={onTerminal}>
              <Icon name="terminal" />
              Terminal
            </button>
          )}
        </nav>
        <div className="pf-main" ref={main}>
          <div className="pf-page" key={section}>
            {section === "home" && <Home go={go} />}
            {section === "work" && <Work />}
            {section === "research" && <Research />}
            {section === "slides" && <Slides device={device} onScan={onScan} />}
            {section === "contact" && <Contact onTerminal={onTerminal} />}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
