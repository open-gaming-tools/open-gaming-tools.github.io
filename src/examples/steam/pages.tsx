import * as React from "react";

declare function MyPage(): React.ReactNode;
declare function MyPanel(): React.ReactNode;
declare function MyIcon(): React.ReactNode;
declare function MyRows(): React.ReactNode;
declare function MyOverlay(): React.ReactNode;
declare function MyRow(): React.ReactNode;
declare const row: Element;

// #region page
import { createClientPages, createMainWindow } from "@open-gaming-tools/steam";

const pages = createClientPages({ react: React }); // the client's own React
const page = pages.page("/my-plugin", () => <MyPage />);
page.state(); // "added", or "waiting" until the client's router is found

createMainWindow().open("/my-plugin"); // { ok: true }; back() leaves it
// #endregion

// #region frame
const home = pages.frame("/library/home", (drawn) => (
  <>
    <MyOverlay />
    {drawn as React.ReactNode}
  </>
));

const stop = pages.subscribe(() => console.log(page.state(), home.state()));
home.remove(); // the client's page is drawn as before
// #endregion

// #region tab
import { createClientPlaces, createQuickAccessTab } from "@open-gaming-tools/steam";

const places = createClientPlaces();
const tab = createQuickAccessTab({ places, id: "my-plugin" });

tab.show({ icon: <MyIcon />, label: "My plugin", panel: <MyPanel /> });
tab.subscribe((state) => console.log(state)); // "not-found", then "shown"
// #endregion

// #region portals
import { createClientMounts, createClientReact } from "@open-gaming-tools/steam";

const dom = createClientReact().dom(); // undefined where the client's page holds no React DOM
const mounts = createClientMounts({ react: React });

// Draws nodes of yours in elements of the client's, and redraws when one changes.
function createPortals(name: string) {
  let drawn: ReadonlyMap<Element, React.ReactNode> = new Map();
  const listeners = new Set<() => void>();
  const set = (element: Element, node?: React.ReactNode) => {
    const next = new Map(drawn);
    if (node === undefined) next.delete(element);
    else next.set(element, node);
    drawn = next;
    for (const listener of listeners) listener();
  };
  const listen = (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  };
  function Portals() {
    const nodes = React.useSyncExternalStore(listen, () => drawn);
    return [...nodes].map(([element, node], at) => (
      <React.Fragment key={at}>{dom?.createPortal(node, element) as React.ReactNode}</React.Fragment>
    ));
  }
  const mount = mounts.keep(name, () => <Portals />);
  const root = (element: Element) => ({
    render: (node: React.ReactNode) => set(element, node),
    unmount: () => set(element),
  });
  return { mount, root };
}
// #endregion

// #region section
import { createQuickAccessSections } from "@open-gaming-tools/steam";

const portals = createPortals("my-plugin.sections");
const sections = createQuickAccessSections({ places, react: React, root: portals.root });

const offered = sections.offer("quick-settings", "top");
if (offered === true) sections.draw("quick-settings", "top", <MyRows />, { order: 10 });
else console.log(offered); // "not-read", "not-in-strip", "unverified" ...
// #endregion

// #region home
import { createHomeSections, createNativeFocus } from "@open-gaming-tools/steam";

const onHome = createHomeSections({ react: React, root: portals.root });

const offer = onHome.offer("after-recents"); // true, "pending", "unsupported" or "not-found"
onHome.draw("after-recents", <MyRow />);     // drawn now, or once the Home has the place

function removeRow() {
  const above = onHome.stopNear(row, "above");
  if (above) createNativeFocus().focus(above); // so the focus is not lost with the row
  onHome.draw("after-recents", null);
}
// #endregion

// #region screens
import { createClientScreens } from "@open-gaming-tools/steam";

const screens = createClientScreens();
screens.screens(); // ["downloads", "friends", "screenshots", "storage", "power", ...]

screens.open({ screen: "downloads" }); // { ok: true }, or why nothing opened
screens.open({ screen: "achievements", appId: 620 });
screens.open({ screen: "store", list: "wishlist" });
// #endregion

// #region stop
export function stopMyPlugin() {
  stop();
  pages.stop();
  tab.remove();
  sections.stop();
  onHome.stop();
  mounts.stop();
}
// #endregion

export { offer, removeRow };
