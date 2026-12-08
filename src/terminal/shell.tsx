import { Fragment, type ReactNode } from "react";
import { education, profile, projects, socials } from "../data/profile";
import { slideImage, slides, slideSource } from "../data/slides";
import { themes } from "./themes";
import Welcome from "./Welcome";

export type ShellContext = {
  cwd: string;
  history: string[];
  theme: string;
  setTheme: (name: string) => void;
  open: (url: string) => void;
  scan: (index: number) => boolean;
};

export type Result = {
  output?: ReactNode;
  status: number;
  cwd?: string;
  clear?: boolean;
};

export const HOME = "~";

export const commandHelp: Record<string, string> = {
  about: "about Peter Kam",
  academic: "go to my academic homepage",
  blog: "go to my blog",
  cat: "print a file",
  cd: "change directory",
  clear: "clear the terminal",
  date: "print the date",
  echo: "print out anything",
  education: "my education background",
  email: "send an email to me",
  help: "check available commands",
  history: "view command history",
  ls: "list directory contents",
  neofetch: "system information",
  open: "open a link, project or social",
  projects: "my platforms and research",
  scan: "scan a pathology slide",
  pwd: "print current working directory",
  socials: "check out my social accounts",
  themes: "check available themes",
  welcome: "display hero section",
  which: "locate a command",
  whoami: "about current user",
};

export const commandNames = Object.keys(commandHelp);

export const Link = ({
  url,
  children,
}: {
  url: string;
  children?: ReactNode;
}) => (
  <a className="t-link" href={url} target="_blank" rel="noreferrer">
    {children ?? url}
  </a>
);

const About = () => (
  <div data-testid="about">
    <p>
      Hi, I'm <b>{profile.name}</b>, {profile.fullName}.
    </p>
    <p>
      {profile.role}, {profile.lab}.
    </p>
    <p>I build foundation models and clinical AI for pathology.</p>
  </div>
);

const Education = () => (
  <div data-testid="education">
    {education.map(e => (
      <p key={e.title}>
        <b>{e.title}</b>
        <br />
        <span className="t-dim">{e.desc}</span>
      </p>
    ))}
  </div>
);

const ProjectDetail = ({ slug }: { slug: string }) => {
  const p = projects.find(x => x.slug === slug)!;
  return (
    <div>
      <p>
        <b className="t-primary">{p.title}</b>{" "}
        <span className="t-dim">
          [{p.kind}] {p.venue}
        </span>
      </p>
      <p>{p.desc}</p>
      {p.links.map(l => (
        <div key={l.url}>
          <span className="t-dim">{l.label.padEnd(6)}</span>{" "}
          <Link url={l.url} />
        </div>
      ))}
    </div>
  );
};

const groupTitle = {
  Platform: "Platforms",
  Research: "First and co-first author",
  Collaboration: "Selected collaborations",
};

const Projects = () => (
  <div data-testid="projects">
    {projects.map((p, i) => (
      <Fragment key={p.id}>
        {p.kind !== projects[i - 1]?.kind && (
          <p className="t-group">
            <b>{groupTitle[p.kind]}</b>
          </p>
        )}
        <div className="t-row">
          <span className="t-primary">
            {p.id}. {p.title}
          </span>
          <span className="t-dim">{p.venue}</span>
        </div>
      </Fragment>
    ))}
    <p className="t-dim">
      Usage: projects go &lt;no.&gt; · or read one: cat projects/deepplaque.md
    </p>
  </div>
);

const Socials = () => (
  <div data-testid="socials">
    {socials.map(s => (
      <div key={s.id} className="t-row">
        <span className="t-primary">
          {s.id}. {s.title}
        </span>
        <Link url={s.url} />
      </div>
    ))}
    <p className="t-dim">Usage: socials go &lt;no.&gt;</p>
  </div>
);

const Help = () => (
  <div data-testid="help">
    {commandNames.map(c => (
      <div key={c} className="t-row t-row-help">
        <span className="t-primary">{c}</span>
        <span className="t-dim">{commandHelp[c]}</span>
      </div>
    ))}
    <p className="t-dim">
      Tab complete · → accept suggestion · ↑↓ history · Ctrl+C cancel · Ctrl+L
      clear
    </p>
  </div>
);

const SlideList = () => (
  <div data-testid="scan">
    {slides.map((s, i) => (
      <div key={s.file} className="t-row">
        <span className="t-primary">
          {i + 1}. {s.stain} {s.type.toLowerCase()}
        </span>
        <span className="t-dim">{s.name}</span>
      </div>
    ))}
    <p className="t-dim">
      Usage: scan &lt;no.&gt; · CC0 images by Mikael Häggström, Wikimedia
      Commons
    </p>
  </div>
);

/* ---------- virtual filesystem ---------- */

const files: Record<string, () => ReactNode> = {
  "~/about.md": () => <About />,
  "~/education.md": () => <Education />,
  "~/socials.md": () => <Socials />,
  ...Object.fromEntries(
    projects.map(p => [
      `~/projects/${p.slug}.md`,
      () => <ProjectDetail slug={p.slug} />,
    ])
  ),
};

const dirs = ["~", "~/projects"];

export const resolvePath = (cwd: string, path = HOME): string => {
  const full = path.startsWith("~")
    ? path
    : path.startsWith("/")
    ? path.replace(/^\/home\/peterkam/, "~")
    : `${cwd}/${path}`;
  const out: string[] = [];
  for (const part of full.split("/")) {
    if (part === "..") out.length > 1 && out.pop();
    else if (part && part !== ".") out.push(part);
  }
  return out.join("/") || "/";
};

/** names directly inside a directory; directories end with "/" */
export const listDir = (dir: string): string[] => {
  const prefix = `${dir}/`;
  return [
    ...dirs
      .filter(d => d.startsWith(prefix))
      .map(d => `${d.slice(prefix.length)}/`),
    ...Object.keys(files)
      .filter(
        f => f.startsWith(prefix) && !f.slice(prefix.length).includes("/")
      )
      .map(f => f.slice(prefix.length)),
  ];
};

export const isDir = (path: string) => dirs.includes(path);

/* ---------- execution ---------- */

const ok = (output?: ReactNode): Result => ({ output, status: 0 });
const fail = (output: ReactNode, status = 1): Result => ({ output, status });

const usage = (cmd: string, text = cmd) =>
  fail(<div data-testid={`${cmd}-invalid-arg`}>Usage: {text}</div>);

const openAnd = (ctx: ShellContext, url: string) => {
  ctx.open(url);
  return ok(
    <div>
      Opening <Link url={url} />
    </div>
  );
};

/** `projects go 2` / `socials go 1` */
const goList = (
  ctx: ShellContext,
  cmd: "projects" | "socials",
  args: string[]
): Result => {
  if (!args.length) return ok(cmd === "projects" ? <Projects /> : <Socials />);
  const urls: Record<string, string> =
    cmd === "projects"
      ? Object.fromEntries(projects.map(p => [p.id, p.links[0].url]))
      : Object.fromEntries(socials.map(s => [s.id, s.url]));
  const [action, id] = args;
  if (action !== "go" || args.length !== 2 || !Object.hasOwn(urls, id))
    return usage(cmd, `${cmd} go <no.>`);
  return openAnd(ctx, urls[id]);
};

const noArgs = [
  "about",
  "academic",
  "blog",
  "clear",
  "date",
  "education",
  "email",
  "help",
  "history",
  "neofetch",
  "pwd",
  "welcome",
  "whoami",
];

export const execute = (line: string, ctx: ShellContext): Result => {
  const [cmd, ...args] = line.trim().split(/\s+/);
  if (!cmd) return ok();
  if (!commandNames.includes(cmd))
    return fail(<div>zsh: command not found: {cmd}</div>, 127);
  if (noArgs.includes(cmd) && args.length)
    return fail(<div data-testid="usage-output">Usage: {cmd}</div>);

  switch (cmd) {
    case "about":
      return ok(<About />);
    case "academic":
      return openAnd(ctx, profile.academic);
    case "blog":
      return openAnd(ctx, profile.blog);
    case "email":
      return openAnd(ctx, `mailto:${profile.email}`);
    case "education":
      return ok(<Education />);
    case "help":
      return ok(<Help />);
    case "welcome":
      return ok(<Welcome />);
    case "clear":
      return { status: 0, clear: true };
    case "whoami":
      return ok(<div>visitor</div>);
    case "date":
      return ok(<div>{new Date().toString()}</div>);
    case "pwd":
      return ok(<div>{ctx.cwd.replace("~", "/home/peterkam")}</div>);
    case "history":
      return ok(
        <div data-testid="history">
          {ctx.history.map((h, i) => (
            <div key={i}>
              <span className="t-dim">{String(i + 1).padStart(4)} </span>
              <span>{h}</span>
            </div>
          ))}
        </div>
      );
    case "echo":
      return ok(<div>{args.join(" ").replace(/^["'`]+|["'`]+$/g, "")}</div>);
    case "projects":
    case "socials":
      return goList(ctx, cmd, args);
    case "themes": {
      if (!args.length)
        return ok(
          <div data-testid="themes">
            <p>{Object.keys(themes).join("  ")}</p>
            <p className="t-dim">Usage: themes set &lt;theme-name&gt;</p>
          </div>
        );
      const [action, name] = args;
      if (action !== "set" || args.length !== 2 || !Object.hasOwn(themes, name))
        return usage(cmd, "themes set <theme-name>");
      ctx.setTheme(name);
      return ok();
    }
    case "scan": {
      if (!args.length) return ok(<SlideList />);
      const n = Number(args[0]);
      const slide = slides[n - 1];
      if (args.length > 1 || !slide) return usage(cmd, "scan <no.>");
      const onDesk = ctx.scan(n - 1);
      return ok(
        <div>
          <p>
            {onDesk ? "Loading on the scanner (Esc to watch): " : ""}
            <b className="t-primary">{slide.stain}</b> {slide.name}
          </p>
          <img
            className="t-slide"
            src={slideImage(slide.file)}
            alt={`${slide.stain} micrograph: ${slide.name}`}
          />
          <Link url={slideSource(slide.source)}>CC0 source</Link>
        </div>
      );
    }
    case "ls": {
      const target = resolvePath(
        ctx.cwd,
        args.find(a => !a.startsWith("-")) ?? "."
      );
      if (Object.hasOwn(files, target)) return ok(<div>{args.at(-1)}</div>);
      if (!isDir(target))
        return fail(<div>ls: {args.at(-1)}: No such file or directory</div>);
      return ok(
        <div className="t-ls">
          {listDir(target).map(n => (
            <span key={n} className={n.endsWith("/") ? "t-dir" : undefined}>
              {n}
            </span>
          ))}
        </div>
      );
    }
    case "cd": {
      const target = resolvePath(ctx.cwd, args[0]);
      if (args.length > 1) return fail(<div>cd: too many arguments</div>);
      if (!isDir(target))
        return fail(
          <div>
            cd:{" "}
            {Object.hasOwn(files, target)
              ? "not a directory"
              : "no such file or directory"}
            : {args[0]}
          </div>
        );
      return { status: 0, cwd: target };
    }
    case "cat": {
      if (!args.length) return fail(<div>Usage: cat &lt;file&gt;</div>);
      const target = resolvePath(ctx.cwd, args[0]);
      if (isDir(target)) return fail(<div>cat: {args[0]}: Is a directory</div>);
      if (!Object.hasOwn(files, target))
        return fail(<div>cat: {args[0]}: No such file or directory</div>);
      return ok(files[target]());
    }
    case "open": {
      const name = args
        .join(" ")
        .toLowerCase()
        .replace(/\.md$/, "")
        .replace(/^.*projects\//, "");
      if (/^https?:\/\//.test(args[0] ?? "")) return openAnd(ctx, args[0]);
      const url =
        projects.find(p => p.slug === name)?.links[0].url ??
        socials.find(s => s.title.toLowerCase() === name)?.url;
      return url
        ? openAnd(ctx, url)
        : fail(<div>Usage: open &lt;project | social | url&gt;</div>);
    }
    case "which":
      return args.length && args.every(a => commandNames.includes(a))
        ? ok(
            <div>
              {args.map(a => (
                <div key={a}>{a}: shell built-in command</div>
              ))}
            </div>
          )
        : fail(<div>{args[0] ?? ""} not found</div>);
    case "neofetch":
      return ok(
        <div>
          <b className="t-primary">visitor@peterkam.top</b>
          <div>--------------------</div>
          {[
            ["Host", profile.name],
            ["Role", "Ph.D. candidate, HKUST"],
            ["Focus", "Computational pathology"],
            ["Shell", "zsh + powerlevel10k (web)"],
            ["Theme", ctx.theme],
          ].map(([k, v]) => (
            <div key={k}>
              <span className="t-primary">{k}</span>: {v}
            </div>
          ))}
        </div>
      );
    default:
      return ok();
  }
};

/* ---------- completion ---------- */

/** candidates for the last word of `line` */
export const complete = (line: string, cwd: string): string[] => {
  const words = line.trimStart().split(/\s+/);
  const word = words[words.length - 1];
  const [cmd] = words;
  let pool: string[] = [];
  if (words.length === 1) pool = commandNames;
  else if (cmd === "themes")
    pool =
      words.length === 2
        ? ["set"]
        : words.length === 3
        ? Object.keys(themes)
        : [];
  else if (cmd === "projects" || cmd === "socials") {
    const list = cmd === "projects" ? projects : socials;
    pool =
      words.length === 2
        ? ["go"]
        : words.length === 3
        ? list.map(x => String(x.id))
        : [];
  } else if (cmd === "open")
    pool = [
      ...projects.map(p => p.slug),
      ...socials.map(s => s.title.toLowerCase()),
    ];
  else if (cmd === "which") pool = commandNames;
  else if (cmd === "scan" && words.length === 2)
    pool = slides.map((_, i) => String(i + 1));
  else if (["cd", "ls", "cat"].includes(cmd)) {
    const slash = word.lastIndexOf("/") + 1;
    const base = word.slice(0, slash);
    pool = listDir(resolvePath(cwd, base || "."))
      .filter(n => cmd !== "cd" || n.endsWith("/"))
      .map(n => base + n);
  }
  return pool.filter(c => c.startsWith(word));
};
