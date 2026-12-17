// #region first-read
import { createClientUi } from "@open-gaming-tools/steam";
import * as React from "react";

const client = createClientUi({
  react: React,
  pluginRoot: (element) => element.hasAttribute("data-my-plugin"),
});

// The same object until the map changes; `read` looks again each time a panel mounts.
function useClientMap() {
  React.useEffect(() => void client.read(), []);
  return React.useSyncExternalStore(client.subscribe, () => client.map);
}
// #endregion

// #region draw-a-row
function VolumeRow({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const Slider = useClientMap().controls?.SliderRow;
  // What the client calls back with is not confirmed, so the number is checked.
  const changed = (next: unknown) => typeof next === "number" && onChange(next);
  return (
    <div data-my-plugin="">
      {Slider && <Slider label="Volume" value={value} min={0} max={100} step={5} onChange={changed} />}
    </div>
  );
}
// #endregion

// #region why-absent
const report = await client.read();
report.build;         // the client build the user agent names
report.clientsReact;  // false when the React you gave is not the client's
report.members;       // per member: found, or the reason, a detail, the reads left
// #endregion

// #region read-a-place
import { createClientPlaces } from "@open-gaming-tools/steam";

const myEntries = new WeakSet<object>(); // the elements you put in a game menu's list

const places = createClientPlaces({
  pluginRoot: (element) => element.hasAttribute("data-my-plugin"),
  ownElement: (element) => myEntries.has(element as object),
});
await places.read();

const box = places.quickAccess?.measure(); // shown, wide, the narrow width, the panel window's size
const tabs = places.quickAccessTabs;       // the client's tabs in the strip, a mounted tab's rows
tabs?.overlayLevel();                      // the level control's row in the performance tab, or why not
tabs?.anchor("performance", "top");        // where a section of yours goes, or why not
const menu = places.gameMenu;              // the menu's component, its entry and submenu components

// The top-level list in what the menu drew, and its app.
const listOf = (output: unknown) => menu?.topLevelOf(output);
// #endregion

// #region open-a-column
import { createQuickAccessSpace } from "@open-gaming-tools/steam";

const space = createQuickAccessSpace({ places });

function MyColumn() {
  const area = React.useSyncExternalStore(space.subscribe, space.area); // null while closed
  const undo = React.useRef<(() => void) | null>(null);
  const open = () => {
    const opening = space.open();
    undo.current = opening.ok ? opening.undo : null;
    if (!opening.ok) console.log(opening.reason); // "taken", "too-narrow", "closed" ...
  };
  return (
    <>
      <button onClick={open}>More</button>
      {area && (
        <div
          data-my-plugin=""
          style={{ position: "fixed", top: 0, left: area.left, width: area.width, height: area.height }}
        >
          <button onClick={() => undo.current?.()}>Close</button>
        </div>
      )}
    </>
  );
}
// #endregion

// #region read-a-store
import {
  createAccountStore,
  createAppStore,
  createCollectionStore,
} from "@open-gaming-tools/steam";

const apps = createAppStore();
const portal = apps.overview(620); // undefined until the client lists the app
const hours = (portal?.minutesPlayed ?? 0) / 60;
const achievements = await apps.achievements(620);

const collections = createCollectionStore();
const favorites = collections.ready() ? collections.collection("favorite")?.appIds : undefined;

const user = createAccountStore().user(); // undefined while nobody is signed in
// #endregion

// #region presence
import { createFriendStore, createSideMenus } from "@open-gaming-tools/steam";

const friends = createFriendStore();
const online = friends.friends()?.filter((friend) => friend.state === "online").length;
friends.self()?.state; // the user as others see them

const menus = createSideMenus();
menus.open(); // null, "main-menu" or "quick-access"
// #endregion

// #region show-a-toast
import { createNativeToasts } from "@open-gaming-tools/steam";

const toasts = createNativeToasts();
const sent = toasts.show({ title: "Library synced", key: "sync-42" }, (frame) => {
  frame.element.textContent = "Library synced"; // draw in the element; answer how to take it away
  return () => frame.element.replaceChildren();
});
if (!sent.ok) console.log(sent.reason); // "unsupported", "busy", "duplicate", "empty" or "failed"
else console.log(await sent.outcome);   // "shown", "unknown" or "failed"
// #endregion

// #region open-the-keyboard
import { createOnScreenKeyboard } from "@open-gaming-tools/steam";

const keyboard = createOnScreenKeyboard();

function typeInto(field: Element, onText: (change: (text: string) => string) => void) {
  const opened = keyboard.open(field, {
    onKey: (key) => onText((text) => (key === "Backspace" ? text.slice(0, -1) : text + key)),
    onEnter: () => console.log("send"),
    onClose: () => console.log("closed"),
  });
  if (!opened.ok) console.log(opened.reason); // "not-connected", "no-keyboard" or "refused"
  return opened.ok ? opened.close : undefined;
}
// #endregion

// #region hear-the-apps
import { createAppLifecycle } from "@open-gaming-tools/steam";

const lifecycle = createAppLifecycle();
const stop = lifecycle.subscribe((event) => {
  // { kind: "app.start", appId: 620, at: 1765000000000, exact: true }
});
lifecycle.running(); // the apps running now, with `since` for a start it heard
stop();
// #endregion

// #region without-activity
const withoutActivity = createAppLifecycle({ notices: ["lifetime", "suspend", "resume"] });
// #endregion
