declare function openMyPage(): void;
declare const button: HTMLElement;

// #region toaster
import { createNativeToaster } from "@open-gaming-tools/steam";

const toaster = createNativeToaster();

const sent = toaster.toast({
  title: "Library synced",
  body: "12 games updated",
  key: "sync-42", // a key taken before is refused
  onClick: () => openMyPage(),
});

if (sent.ok) console.log(await sent.outcome); // "shown", "unknown", "failed" or "dropped"
else console.log(sent.reason); // "empty", "duplicate", "unsupported", "failed" or "stopped"
// #endregion

// #region own-drawing
import { createNativeToasts } from "@open-gaming-tools/steam";

const toasts = createNativeToasts();
const both = createNativeToaster({ toasts }); // the two take turns

both.toast({
  title: "Backup done",
  draw: (frame) => {
    frame.element.textContent = "Backup done";
    return () => frame.element.replaceChildren();
  },
});
// #endregion

// #region focus
import { createNativeFocus } from "@open-gaming-tools/steam";

const focus = createNativeFocus();
const before = focus.current(button.ownerDocument); // to give it back later

const moved = focus.focus(button);
if (!moved.ok) console.log(moved.reason); // "detached", "not-focusable", "refused" or "not-held"

if (before && focus.holds(button)) focus.focus(before);
// #endregion

// #region unload
export function stopToasts() {
  toaster.stop();
  both.stop();
}
// #endregion
