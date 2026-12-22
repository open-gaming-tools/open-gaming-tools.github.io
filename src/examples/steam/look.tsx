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

export { cards, stop, Verified };
