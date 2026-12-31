import type * as React from "react";

declare const panel: HTMLElement;
declare function MyMark(props: { verdict: string }): React.ReactNode;

// #region look
import { type ClientLook, createClientLook } from "@open-gaming-tools/steam";

const look = createClientLook({ document: panel.ownerDocument });

const dress = (value: ClientLook) => {
  const variables = {
    "--my-accent": value.accent,
    "--my-text": value.text,
    "--my-radius": value.radius,
    "--my-focus": value.focus?.rowBackground,
  };
  for (const [name, css] of Object.entries(variables)) {
    if (css) panel.style.setProperty(name, css);
    else panel.style.removeProperty(name);
  }
};

dress(look.read());
const stop = look.subscribe(dress);
// #endregion

// #region classes
import { createClientClasses, createMainWindow } from "@open-gaming-tools/steam";

const classes = createClientClasses({ document: createMainWindow().view()?.document });

const card = classes.className("libraryItem", "LibraryItemBox"); // this build's name, or undefined
const cards = card ? panel.ownerDocument.getElementsByClassName(card) : [];

const focused = classes.className("focus", "focused"); // for a selector such as `.my-card.${focused}`
// #endregion

// #region mark
import { createCompatibilityMark } from "@open-gaming-tools/steam";

const marks = createCompatibilityMark({
  pluginRoot: (element) => element.hasAttribute("data-my-plugin"),
});
void marks.read(); // while the client shows game art

function Verified() {
  const Mark = marks.component;
  return Mark ? <Mark category={3} className="my-mark" /> : <MyMark verdict="verified" />;
}
// #endregion

// #region theme
import { createThemePresence } from "@open-gaming-tools/steam";

const theme = createThemePresence({ document: panel.ownerDocument });
const plain = (on: boolean | undefined) => panel.toggleAttribute("data-plain", on === true);

plain(theme.present());
const stopTheme = theme.subscribe(plain);
// #endregion

// #region user
import { createClientLocale, createReducedMotion } from "@open-gaming-tools/steam";

const locale = createClientLocale();
const clock = locale.timeFormat(); // "12h", "24h" or undefined
const time = new Intl.DateTimeFormat(locale.language() ?? "en", {
  timeStyle: "short",
  timeZone: locale.timeZone(),
  hour12: clock ? clock === "12h" : undefined,
});
time.format(new Date()); // the hour as the client shows it

const motion = createReducedMotion();
const still = motion.reduced() === true;
const stopMotion = motion.subscribe((reduced) => console.log(reduced));
// #endregion

export { cards, focused, still, stop, stopMotion, stopTheme, Verified };
