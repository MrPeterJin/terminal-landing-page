import { profile } from "../data/profile";
import { GlassButton } from "./liquid-glass/glass-button";

const Nav = () => (
  <nav className="nav" aria-label="Main">
    <GlassButton asChild size="sm">
      <a href="#terminal">{profile.name}</a>
    </GlassButton>
    <div className="nav-group">
      <GlassButton asChild size="sm">
        <a href="#work">Work</a>
      </GlassButton>
      <GlassButton asChild size="sm">
        <a href={profile.academic} target="_blank" rel="noreferrer">
          Academic
        </a>
      </GlassButton>
      <GlassButton asChild size="sm">
        <a href={profile.blog} target="_blank" rel="noreferrer">
          Blog
        </a>
      </GlassButton>
    </div>
    <GlassButton asChild size="sm">
      <a href={`mailto:${profile.email}`}>Email</a>
    </GlassButton>
  </nav>
);

export default Nav;
