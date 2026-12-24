// The theme button, and the keyboard's way into what scrolls sideways.

const root = document.documentElement;
const system = matchMedia("(prefers-color-scheme: dark)");
const current = () => root.dataset.theme ?? (system.matches ? "dark" : "light");
const other = () => (current() === "dark" ? "light" : "dark");

function keep(theme: string) {
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Without storage, the choice lasts for the page.
  }
}

function wireTheme(button: HTMLButtonElement) {
  const label = () => {
    button.textContent = other() === "dark" ? "Dark" : "Light";
    button.setAttribute("aria-label", `${button.textContent} theme`);
  };
  button.addEventListener("click", () => {
    root.dataset.theme = other();
    keep(current());
    label();
  });
  system.addEventListener("change", label);
  label();
  button.hidden = false;
}

const button = document.querySelector<HTMLButtonElement>("#theme");
if (button) wireTheme(button);

// Only a block that scrolls takes the focus, so the arrow keys can move it.
function reachScrollers() {
  for (const box of document.querySelectorAll<HTMLElement>("pre, table")) {
    if (box.scrollWidth > box.clientWidth) box.tabIndex = 0;
    else box.removeAttribute("tabindex");
  }
}

reachScrollers();
addEventListener("resize", reachScrollers);
