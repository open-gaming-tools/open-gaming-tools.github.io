// The playground on the page: the reader's query in, the engine's games, explanations, request
// and code out. The query lives in the address, so a link reopens the same view.
import {
  FIELDS,
  FILTERS,
  OPTIONS,
  SORTS,
  type StoredOption,
} from "@open-gaming-tools/game-criteria";
import type { FilterCondition, ItemId, TruthNode } from "@santojon/resolver";
import { checkContract, familyOfFilter } from "./catalog";
import { DATASETS, type Dataset, fieldsNeverKnown, type Game } from "./datasets";
import { fill, h } from "./dom";
import { childrenOf, hueOf, initialsOf, nodeText, valueText } from "./format";
import {
  codeOf,
  defaultsOf,
  EMPTY_QUERY,
  explainGame,
  optionValue,
  type Query,
  run,
  withOption,
} from "./model";
import { PRESETS } from "./presets";

interface State {
  dataset: Dataset;
  query: Query;
  view: "grid" | "list";
  selected?: ItemId;
}

const first = DATASETS[0];
if (!first) throw new Error("The playground has no dataset");
const state: State = { dataset: first, query: EMPTY_QUERY, view: "grid" };

const $ = (id: string) => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} is missing from the page`);
  return el;
};

function readHash() {
  try {
    const saved = JSON.parse(decodeURIComponent(location.hash.slice(1)));
    state.query = { ...EMPTY_QUERY, ...saved.query };
    state.dataset = DATASETS.find((d) => d.id === saved.dataset) ?? state.dataset;
  } catch {
    // No saved view, or one this version cannot read: start empty.
  }
}

function setQuery(query: Query) {
  state.query = query;
  const saved = encodeURIComponent(JSON.stringify({ dataset: state.dataset.id, query }));
  history.replaceState(null, "", `#${saved}`);
  render();
}

const setConditions = (conditions: FilterCondition[]) => setQuery({ ...state.query, conditions });

// The query editor.

function filterSelect(current: string, onPick: (type: string) => void) {
  const groups = new Map<string, string[]>();
  for (const type of Object.keys(FILTERS)) {
    const family = familyOfFilter(type) ?? "other";
    groups.set(family, [...(groups.get(family) ?? []), type]);
  }
  const optgroups = [...groups].map(([family, types]) =>
    h(
      "optgroup",
      { label: family },
      ...types.map((t) => h("option", { value: t, selected: t === current }, t)),
    ),
  );
  return h(
    "select",
    { "aria-label": "Filter type", onchange: (e) => onPick((e.target as HTMLSelectElement).value) },
    ...optgroups,
  );
}

const shown = (value: unknown) =>
  value === undefined ? "" : Array.isArray(value) ? value.join(", ") : String(value);

function choiceInput(option: StoredOption, value: unknown, set: (raw: string) => void) {
  const values = option.values ?? [];
  return h(
    "select",
    { onchange: (e) => set((e.target as HTMLSelectElement).value) },
    ...values.map((v) => h("option", { value: v, selected: String(value) === v }, v)),
  );
}

function textInput(option: StoredOption, value: unknown, set: (raw: string) => void) {
  const numeric = option.kind === "number";
  const hint = option.values ? `any of: ${option.values.join(", ")}` : "comma-separated";
  return h("input", {
    type: numeric ? "number" : "text",
    value: shown(value),
    min: option.min,
    max: option.max,
    placeholder: option.kind.endsWith("s") ? hint : "",
    onchange: (e) => set((e.target as HTMLInputElement).value),
  });
}

function optionField(
  c: FilterCondition,
  option: StoredOption,
  update: (c: FilterCondition) => void,
) {
  const value = c.options?.[option.name];
  const set = (raw: string) => update(withOption(c, option.name, optionValue(option, raw)));
  const input =
    option.kind === "choice" ? choiceInput(option, value, set) : textInput(option, value, set);
  const unit = option.unit && option.unit !== option.name ? ` (${option.unit})` : "";
  return h("label", { class: "option" }, h("span", {}, `${option.name}${unit}`), input);
}

function conditionRow(c: FilterCondition, index: number) {
  const all = [...state.query.conditions];
  const update = (next: FilterCondition) => {
    all[index] = next;
    setConditions(all);
  };
  const pick = (filter: string) => update({ filter, options: defaultsOf(filter) });
  const remove = () => setConditions(all.filter((_, i) => i !== index));
  const negate = (e: Event) => update({ ...c, negate: (e.target as HTMLInputElement).checked });
  return h(
    "li",
    { class: "condition" },
    filterSelect(c.filter, pick),
    ...(OPTIONS[c.filter] ?? []).map((o) => optionField(c, o, update)),
    h(
      "label",
      { class: "option" },
      h("input", { type: "checkbox", checked: c.negate === true, onchange: negate }),
      "not",
    ),
    h(
      "button",
      { type: "button", class: "quiet", onclick: remove, "aria-label": `Remove ${c.filter}` },
      "Remove",
    ),
  );
}

function sortSelect(position: number) {
  const current = state.query.sort[position] ?? "";
  const set = (e: Event) => {
    const keys = [...state.query.sort];
    keys[position] = (e.target as HTMLSelectElement).value;
    setQuery({ ...state.query, sort: keys.filter((k) => k !== "") });
  };
  const keys = Object.keys(SORTS);
  return h(
    "select",
    { "aria-label": position === 0 ? "Sort by" : "Then by", onchange: set },
    h("option", { value: "" }, position === 0 ? "none" : "nothing else"),
    ...keys.map((k) => h("option", { value: k, selected: k === current }, k)),
  );
}

function datasetSelect() {
  const pick = (e: Event) => {
    const id = (e.target as HTMLSelectElement).value;
    state.dataset = DATASETS.find((d) => d.id === id) ?? state.dataset;
    state.selected = undefined;
    setQuery(state.query);
  };
  const options = DATASETS.map((d) =>
    h("option", { value: d.id, selected: d.id === state.dataset.id }, d.title),
  );
  return h("label", { class: "option" }, "Library ", h("select", { onchange: pick }, ...options));
}

function renderEditor() {
  const q = state.query;
  const add = () => setConditions([...q.conditions, { filter: "installed" }]);
  const match = (e: Event) =>
    setQuery({ ...q, match: (e.target as HTMLSelectElement).value as Query["match"] });
  const reverse = (e: Event) => setQuery({ ...q, reverse: (e.target as HTMLInputElement).checked });
  const limit = (e: Event) =>
    setQuery({ ...q, limit: Math.max(1, Number((e.target as HTMLInputElement).value) || 1) });
  fill(
    $("editor"),
    DATASETS.length > 1 && h("p", {}, datasetSelect()),
    h(
      "p",
      {},
      "Games that pass ",
      h(
        "select",
        { "aria-label": "How the conditions join", onchange: match },
        h("option", { value: "all", selected: q.match === "all" }, "all"),
        h("option", { value: "any", selected: q.match === "any" }, "any"),
      ),
      " of these conditions:",
    ),
    h("ol", { class: "conditions" }, ...q.conditions.map(conditionRow)),
    h("button", { type: "button", onclick: add }, "Add a condition"),
    h(
      "p",
      { class: "sorts" },
      h("span", {}, "Sort by "),
      sortSelect(0),
      h("span", {}, " then "),
      sortSelect(1),
      h(
        "label",
        {},
        h("input", { type: "checkbox", checked: q.reverse, onchange: reverse }),
        " reversed",
      ),
      h(
        "label",
        {},
        " at most ",
        h("input", { type: "number", min: 1, value: q.limit, onchange: limit }),
      ),
    ),
  );
}

// The results.

const name = (game: Game) => String(game.values["game.name"] ?? `Game ${game.id}`);

function badges(game: Game) {
  const v = game.values;
  return [
    v["game.installed"] === true && "installed",
    v["game.favorite"] === true && "favorite",
    v["game.deckCompatibility"] && `Deck ${v["game.deckCompatibility"]}`,
    v["game.playtime"] !== undefined && valueText("game.playtime", v["game.playtime"]),
  ].filter((b): b is string => typeof b === "string");
}

function gameCard(game: Game, position: number) {
  const select = () => {
    state.selected = game.id;
    render();
  };
  return h(
    "li",
    {},
    h(
      "button",
      {
        type: "button",
        class: "game",
        "aria-pressed": state.selected === game.id,
        onclick: select,
      },
      h(
        "span",
        { class: "tile", style: `--hue:${hueOf(game.id)}`, "aria-hidden": "true" },
        initialsOf(name(game)),
      ),
      h("span", { class: "game-name" }, `${position + 1}. ${name(game)}`),
      h("span", { class: "badges" }, ...badges(game).map((b) => h("span", { class: "badge" }, b))),
    ),
  );
}

function renderResults() {
  const { request, result } = run(state.query, state.dataset);
  const byId = new Map(state.dataset.games.map((g) => [g.id, g] as const));
  const games = result.ids.map((id) => byId.get(id)).filter((g): g is Game => g !== undefined);
  const total = result.total ?? games.length;
  const view = (v: State["view"]) => () => {
    state.view = v;
    render();
  };
  fill(
    $("results"),
    h(
      "p",
      { class: "summary" },
      h(
        "span",
        {},
        `${total} of ${state.dataset.games.length} match · ${games.length} shown · ${result.state}`,
        result.absent.length > 0 && ` · not defined: ${result.absent.join(", ")}`,
      ),
      h(
        "button",
        {
          type: "button",
          class: "quiet",
          "aria-pressed": state.view === "grid",
          onclick: view("grid"),
        },
        "Grid",
      ),
      h(
        "button",
        {
          type: "button",
          class: "quiet",
          "aria-pressed": state.view === "list",
          onclick: view("list"),
        },
        "List",
      ),
    ),
    h("ol", { class: `games ${state.view}` }, ...games.map(gameCard)),
  );
  fill(
    $("request"),
    h(
      "pre",
      {},
      h(
        "code",
        {},
        JSON.stringify(request, (k, v) => (k === "definitions" ? "FILTERS, SORTS" : v), 2),
      ),
    ),
  );
  fill($("code"), h("pre", {}, h("code", {}, codeOf(request))));
}

// The inspector.

function treeItem(node: TruthNode): HTMLElement {
  const kids = childrenOf(node);
  return h(
    "li",
    {},
    h("span", { class: `truth truth-${String(node.truth)}` }, String(node.truth)),
    " ",
    h("code", {}, nodeText(node)),
    kids.length > 0 && h("ul", {}, ...kids.map(treeItem)),
  );
}

function explanation(game: Game) {
  const e = explainGame(state.query, state.dataset, game.id);
  const verdict = e.included ? `Included, at position ${(e.position ?? 0) + 1}.` : "Left out.";
  const steps = e.steps.map((s) =>
    h(
      "li",
      {},
      h("strong", {}, s.step),
      s.kept ? " · kept" : " · left out",
      s.tree && h("ul", { class: "tree" }, treeItem(s.tree)),
    ),
  );
  return [h("p", {}, verdict), h("ol", { class: "steps" }, ...steps)];
}

const originOf = (game: Game, field: string) =>
  game.values[field] === undefined ? "none" : (game.origins[field] ?? "invented");

function fieldRow(game: Game, f: (typeof FIELDS)[number]) {
  const value = game.values[f.id];
  const origin = originOf(game, f.id);
  return h(
    "tr",
    { class: value === undefined ? "unknown" : undefined },
    h("td", { title: `${f.family} family` }, h("code", {}, f.id)),
    h("td", {}, valueText(f.id, value)),
    h("td", {}, h("span", { class: `origin origin-${origin}` }, origin === "none" ? "—" : origin)),
  );
}

const knownFields = (game: Game) => FIELDS.filter((f) => game.values[f.id] !== undefined);

function unknownFields(game: Game) {
  const ids = FIELDS.filter((f) => game.values[f.id] === undefined).map((f) => f.id);
  return ids.length > 0 && h("p", { class: "muted" }, `Not known, so no cell: ${ids.join(", ")}.`);
}

function itemLink(game: Game) {
  const url = state.dataset.items?.[String(game.id)];
  return url !== undefined && h("p", {}, h("a", { href: url }, "Its item on Wikidata"));
}

function renderInspector() {
  const game = state.dataset.games.find((g) => g.id === state.selected);
  if (!game) {
    fill(
      $("inspector"),
      h("p", { class: "muted" }, "Pick a game to see why it is in or out, and every field it has."),
    );
    return;
  }
  fill(
    $("inspector"),
    h("h3", {}, name(game)),
    itemLink(game),
    ...explanation(game),
    h(
      "table",
      {},
      h(
        "thead",
        {},
        h("tr", {}, h("th", {}, "Field"), h("th", {}, "Value"), h("th", {}, "Origin")),
      ),
      h("tbody", {}, ...knownFields(game).map((f) => fieldRow(game, f))),
    ),
    unknownFields(game),
  );
}

// Presets, the dataset and the contract.

function renderPresets() {
  const button = (p: (typeof PRESETS)[number]) =>
    h("button", { type: "button", title: p.about, onclick: () => setQuery(p.query) }, p.title);
  fill(
    $("presets"),
    ...PRESETS.map(button),
    h("button", { type: "button", class: "quiet", onclick: () => setQuery(EMPTY_QUERY) }, "Clear"),
  );
}

function renderDataset() {
  const d = state.dataset;
  const never = fieldsNeverKnown(d);
  fill(
    $("dataset"),
    h("p", {}, h("strong", {}, d.title), `: ${d.summary}`),
    h(
      "p",
      {},
      "Sources: ",
      ...d.sources.map((s) => h("span", {}, h("a", { href: s.url }, s.name), ` (${s.license}) `)),
    ),
    d.retrieved && h("p", {}, `Public data read on ${d.retrieved.slice(0, 10)}.`),
    h(
      "p",
      {},
      `Clock: ${new Date(d.clock.now).toISOString()}, so every reader gets the same games.`,
    ),
    never.length > 0 && h("p", {}, `No game here has a value for: ${never.join(", ")}.`),
  );
}

function runContract() {
  const report = checkContract();
  const line = (label: string, c: { total: number; failed: readonly string[] }) =>
    h(
      "li",
      {},
      `${label}: ${c.total - c.failed.length} of ${c.total} give the package's ids`,
      c.failed.length > 0 && ` (differ: ${c.failed.join(", ")})`,
    );
  fill(
    $("contract-result"),
    h("ul", {}, line("Filter cases", report.filters), line("Sort cases", report.sorts)),
  );
}

function render() {
  renderEditor();
  renderResults();
  renderInspector();
  renderDataset();
}

readHash();
renderPresets();
$("contract-run").addEventListener("click", runContract);
render();
