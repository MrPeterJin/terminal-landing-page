import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent, within } from "../utils/test-utils";
import Profile from "../profile/Profile";
import { profile, projects, socials } from "../data/profile";
import { slides } from "../data/slides";

describe("profile app", () => {
  let user: ReturnType<typeof userEvent.setup>;
  const nav = () =>
    within(screen.getByRole("navigation", { name: "Sections" }));
  const open = (name: string) =>
    user.click(nav().getByRole("button", { name }));

  beforeEach(() => {
    user = userEvent.setup();
  });

  it("opens on a plain-language introduction", () => {
    render(<Profile />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Hi, I’m Peter."
    );
    expect(
      screen.getByText(/helps doctors read pathology slides/)
    ).toBeInTheDocument();
    expect(nav().getByRole("button", { name: "Home" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("lists every platform with its everyday description", async () => {
    render(<Profile />);
    await open("Platforms");
    for (const p of projects.filter(x => x.kind === "Platform")) {
      expect(
        screen.getByRole("heading", { name: p.title })
      ).toBeInTheDocument();
      expect(screen.getByText(p.plain!)).toBeInTheDocument();
    }
  });

  it("lists every paper under research", async () => {
    render(<Profile />);
    await open("Research");
    for (const p of projects.filter(x => x.kind !== "Platform"))
      expect(screen.getByText(p.title)).toBeInTheDocument();
  });

  it("sends a picked slide to the scanner", async () => {
    const onScan = vi.fn(() => true);
    render(<Profile device onScan={onScan} />);
    await open("Slides");
    const thumbs = screen.getAllByRole("listitem");
    expect(thumbs).toHaveLength(slides.length);
    await user.click(thumbs[2]);
    expect(onScan).toHaveBeenCalledWith(2);
    expect(thumbs[2]).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/now on the scanner/)).toBeInTheDocument();
  });

  it("links email, homepage and every social", async () => {
    render(<Profile />);
    await open("Contact");
    expect(screen.getByRole("link", { name: profile.email })).toHaveAttribute(
      "href",
      `mailto:${profile.email}`
    );
    const hrefs = screen.getAllByRole("link").map(a => a.getAttribute("href"));
    for (const url of [
      profile.academic,
      profile.blog,
      ...socials.map(s => s.url),
    ])
      expect(hrefs).toContain(url);
  });

  it("offers the terminal only when there is one to open", async () => {
    const onTerminal = vi.fn();
    const { unmount } = render(<Profile />);
    expect(screen.queryByRole("button", { name: /terminal/i })).toBeNull();
    unmount();
    render(<Profile onTerminal={onTerminal} />);
    await user.click(nav().getByRole("button", { name: "Terminal" }));
    expect(onTerminal).toHaveBeenCalledOnce();
  });
});
