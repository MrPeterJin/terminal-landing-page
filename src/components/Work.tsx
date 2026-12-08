import { posts, profile, projects, socials } from "../data/profile";

const groups = [
  { kind: "Platform", title: "Platforms" },
  { kind: "Research", title: "First and co-first author" },
  { kind: "Collaboration", title: "Selected collaborations" },
] as const;

const Work = () => (
  <main className="work" id="work">
    <header>
      <h2>{profile.headline}</h2>
      <p>
        {profile.role}, {profile.lab}.
      </p>
    </header>
    {groups.map(group => (
      <section key={group.kind} aria-label={group.title}>
        <h3>{group.title}</h3>
        <div className="cards">
          {projects
            .filter(p => p.kind === group.kind)
            .map(p => (
              <article className="card" key={p.id}>
                <div className={`card-art art-${p.id}`}>
                  <span>{p.title}</span>
                </div>
                <p className="card-venue">{p.venue}</p>
                <p>{p.desc}</p>
                <div className="card-links">
                  {p.links.map(l => (
                    <a
                      key={l.url}
                      href={l.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {l.label} ↗<span className="sr-only"> {p.title}</span>
                    </a>
                  ))}
                </div>
              </article>
            ))}
        </div>
      </section>
    ))}
    <section id="writing" aria-label="Writing">
      <h3>Writing</h3>
      <ul className="posts">
        {posts.map(p => (
          <li key={p.slug}>
            <a href={p.url} target="_blank" rel="noreferrer">
              <time dateTime={p.date}>{p.date}</time>
              <span>{p.title}</span>
              <em>{p.category}</em>
            </a>
          </li>
        ))}
      </ul>
      <p className="posts-more">
        <a href={profile.blog} target="_blank" rel="noreferrer">
          All posts on my blog ↗
        </a>
      </p>
    </section>
    <footer>
      <p>
        Full publication list on my{" "}
        <a href={profile.academic} target="_blank" rel="noreferrer">
          academic page
        </a>
        .
      </p>
      <p>
        {socials.map(s => (
          <a key={s.id} href={s.url} target="_blank" rel="noreferrer">
            {s.title}
          </a>
        ))}
        <a href={profile.repo} target="_blank" rel="noreferrer">
          Source
        </a>
      </p>
    </footer>
  </main>
);

export default Work;
