// A small element builder, so the playground needs no UI framework.
type Child = Node | string | number | false | null | undefined;
type Attrs = Record<string, string | number | boolean | EventListener | undefined>;

function setAttr(el: HTMLElement, name: string, value: Attrs[string]) {
  if (typeof value === "function") el.addEventListener(name.slice(2), value);
  else if (value === true) el.setAttribute(name, "");
  else if (value !== false && value !== undefined) el.setAttribute(name, String(value));
}

/** An element with its attributes, `on…` listeners and children; false and none are skipped. */
export function h(tag: string, attrs: Attrs = {}, ...children: Child[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) setAttr(el, name, value);
  el.append(...nodesOf(children));
  return el;
}

const present = (c: Child): c is Node | string | number =>
  c !== false && c !== null && c !== undefined;

/** The children to append, as nodes or text; false and none are skipped. */
const nodesOf = (children: readonly Child[]) =>
  children.filter(present).map((c) => (c instanceof Node ? c : String(c)));

/** Puts the children in place of what the element held; false and none are skipped. */
export const fill = (el: Element, ...children: Child[]) => el.replaceChildren(...nodesOf(children));
