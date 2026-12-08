import "@testing-library/jest-dom";
import { act, createRef } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent } from "../utils/test-utils";
import Terminal, { type TerminalHandle } from "../terminal/Terminal";
import { commandNames, resolvePath } from "../terminal/shell";
import { projects, socials } from "../data/profile";

const entries = () => screen.queryAllByTestId("entry");
const last = () => entries().at(-1)!.textContent ?? "";

describe("zsh terminal", () => {
  let input: HTMLInputElement;
  let user: ReturnType<typeof userEvent.setup>;
  const run = (cmd: string) => user.type(input, `${cmd}{enter}`);

  beforeEach(() => {
    localStorage.clear();
    window.open = vi.fn();
    user = userEvent.setup();
    render(<Terminal />);
    input = screen.getByTitle("terminal-input") as HTMLInputElement;
  });

  it("shows welcome on start", () => {
    expect(screen.getByTestId("welcome")).toBeInTheDocument();
  });

  it("reports unknown commands like zsh", async () => {
    await run("demo");
    expect(last()).toContain("zsh: command not found: demo");
    expect(screen.getByText("127 ✘")).toBeInTheDocument();
  });

  it.each(["assistant", "search"])("no longer has %s", async cmd => {
    expect(commandNames).not.toContain(cmd);
    await run(cmd);
    expect(last()).toContain("command not found");
  });

  it.each([
    "about",
    "education",
    "help",
    "history",
    "projects",
    "socials",
    "themes",
    "welcome",
  ])("renders %s", async cmd => {
    await run("clear");
    await run(cmd);
    expect(screen.getByTestId(cmd)).toBeInTheDocument();
  });

  it.each(commandNames)(
    "runs %s without opening anything unexpected",
    async cmd => {
      await run(cmd);
      const opens = ["academic", "blog", "email"].includes(cmd) ? 1 : 0;
      expect(window.open).toHaveBeenCalledTimes(opens);
    }
  );

  it("opens each project and social once, and not again on later typing", async () => {
    for (const p of projects) await run(`projects go ${p.id}`);
    for (const s of socials) await run(`socials go ${s.id}`);
    await user.type(input, "abc");
    expect(window.open).toHaveBeenCalledTimes(projects.length + socials.length);
  }, 30000);

  it.each([
    "projects go 99",
    "projects go",
    "socials set 1",
    "themes set nope",
    "about x",
    "projects go constructor",
  ])("rejects '%s'", async cmd => {
    await run(cmd);
    expect(last()).toContain("Usage:");
    expect(window.open).not.toHaveBeenCalled();
  });

  it("echoes without quotes", async () => {
    await run("echo 'hello world'");
    expect(last().endsWith("hello world")).toBe(true);
  });

  it("browses the virtual filesystem", async () => {
    await run("ls");
    expect(last()).toContain("projects/");
    await run("cd projects");
    await run("pwd");
    expect(last()).toContain("/home/peterkam/projects");
    await run("cat hmil.md");
    expect(last()).toContain("Hierarchical multi-instance");
    await run("cat nope");
    expect(last()).toContain("No such file");
    await run("cd ..");
    await run("pwd");
    expect(last().endsWith("/home/peterkam")).toBe(true);
    expect(resolvePath("~", "../../..")).toBe("~");
  });

  it("opens the blog without listing any posts", async () => {
    await run("blog");
    expect(window.open).toHaveBeenCalledTimes(1);
    expect(last()).not.toContain("/article/");
    await run("ls");
    expect(last()).not.toContain("blog/");
  });

  it("lists every project once and keeps MrPeterJin as GitHub", async () => {
    await run("projects");
    for (const p of projects) expect(last()).toContain(`${p.id}. ${p.title}`);
    expect(new Set(projects.map(p => p.slug)).size).toBe(projects.length);
    expect(socials[0].url).toBe("https://github.com/MrPeterJin");
  });

  it("lists slides and sends one to the scanner", async () => {
    const onScan = vi.fn(() => true);
    const view = render(<Terminal onScan={onScan} />);
    const ref = view.getAllByTitle("terminal-input").at(-1)!;
    await user.type(ref, "scan 2{enter}");
    expect(onScan).toHaveBeenCalledWith(1);
    expect(view.container.querySelector("img.t-slide")).toHaveAttribute(
      "src",
      "/slides/pap-cervical.jpg"
    );
    await user.type(ref, "scan 9{enter}");
    expect(onScan).toHaveBeenCalledTimes(1);
  });

  it("switches and remembers the theme", async () => {
    await run("themes set ubuntu");
    expect(screen.getByTestId("terminal-wrapper").dataset.theme).toBe("ubuntu");
    expect(localStorage.getItem("tsn-theme")).toBe("ubuntu");
  });

  it.each([
    ["ab", "about "],
    ["cd pro", "cd projects/"],
    ["themes set es", "themes set espresso "],
    ["cat projects/hm", "cat projects/hmil.md "],
  ])("completes '%s' with Tab", async (typed, full) => {
    await user.type(input, typed);
    await user.tab();
    expect(input.value).toBe(full);
  });

  it("lists candidates when ambiguous", async () => {
    await user.type(input, "e");
    await user.tab();
    expect(screen.getByTestId("hints").textContent).toContain("education");
    expect(screen.getByTestId("hints").textContent).toContain("email");
  });

  it("walks history by prefix and accepts autosuggestions", async () => {
    await run("echo one");
    await run("whoami");
    await run("echo two");
    await user.type(input, "ec{arrowup}");
    expect(input.value).toBe("echo two");
    await user.keyboard("{arrowup}");
    expect(input.value).toBe("echo one");
    await user.keyboard("{arrowdown}{arrowdown}");
    expect(input.value).toBe("ec");
    await user.keyboard("{arrowright}");
    expect(input.value).toBe("echo two");
  });

  it("supports Ctrl+C and Ctrl+L", async () => {
    await user.type(input, "abc{Control>}c{/Control}");
    expect(last()).toContain("abc^C");
    await user.keyboard("{Control>}l{/Control}");
    expect(entries()).toHaveLength(0);
  });

  it("accepts keys from the 3D keyboard", () => {
    const ref = createRef<TerminalHandle>();
    const view = render(<Terminal ref={ref} />);
    for (const key of ["p", "w", "x", "Backspace", "d", "Enter"])
      act(() => ref.current!.press(key));
    expect(view.container.textContent).toContain("/home/peterkam");
  });
});
