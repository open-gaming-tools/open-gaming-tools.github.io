import ts from "typescript";
import { slug } from "./text.js";

const KINDS = [
  ["function", "Functions"],
  ["constant", "Constants"],
  ["interface", "Interfaces"],
  ["type", "Types"],
];

const TYPE_KINDS = new Set(["interface", "type"]);

// Past this width a union reads better with one member per line.
const WIDTH = 100;

const bare = (text) => text.replace(/^(export\s+)?(declare\s+)?/, "").replace(/;$/, "");

const commentOf = (comment) => ts.getTextOfJSDocComment(comment) ?? "";

// `{@link Name}` reads as `Name`, which the page sets as code.
const linksAsCode = (text) => text.replace(/\{@link\s+([^}\s|]+)[^}]*\}/g, "`$1`");

function descriptionOf(node) {
  const docs = ts.getJSDocCommentsAndTags(node).filter(ts.isJSDoc);
  const text = commentOf(docs.at(-1)?.comment);
  const since = tagOf(node, "since");
  const note = since ? `\n\nSince ${since}.` : "";
  return linksAsCode(text + note)
    .split(/\n\s*\n/)
    .map((part) => part.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
}

const tagOf = (node, name) => {
  const tag = ts.getJSDocTags(node).find((each) => each.tagName.text === name);
  return tag ? commentOf(tag.comment).trim() : undefined;
};

const examplesOf = (node) =>
  ts
    .getJSDocTags(node)
    .filter((tag) => tag.tagName.text === "example")
    .map((tag) =>
      commentOf(tag.comment)
        .replace(/^\s*```\w*\n|\n```\s*$/g, "")
        .trim(),
    );

function typeAliasText(node) {
  const text = bare(node.getText());
  if (!ts.isUnionTypeNode(node.type) || text.length <= WIDTH) return text;
  const head = bare(node.getText().slice(0, node.type.getStart() - node.getStart()));
  const members = node.type.types.map((member) => `\n  | ${member.getText()}`);
  return `${head.trimEnd()}${members.join("")}`;
}

function interfaceText(node) {
  const source = node.getSourceFile().text;
  return bare(source.slice(node.getStart(), node.members.pos).replace(/\{$/, "").trim());
}

const listOf = (nodes) => nodes.map((node) => node.getText()).join(", ");

const isFunctionValue = (node) => node.type !== undefined && ts.isFunctionTypeNode(node.type);

// A constant that holds a function reads as the function it is.
function variableText(node) {
  const name = node.name.getText();
  if (!isFunctionValue(node)) return `const ${name}: ${node.type?.getText() ?? "unknown"}`;
  const { typeParameters, parameters, type } = node.type;
  const generics = typeParameters ? `<${listOf(typeParameters)}>` : "";
  return `function ${name}${generics}(${listOf(parameters)}): ${type.getText()}`;
}

const SHAPES = [
  [ts.isFunctionDeclaration, (node) => ["function", bare(node.getText())]],
  [ts.isInterfaceDeclaration, (node) => ["interface", interfaceText(node)]],
  [ts.isTypeAliasDeclaration, (node) => ["type", typeAliasText(node)]],
  [
    ts.isVariableDeclaration,
    (node) => [isFunctionValue(node) ? "function" : "constant", variableText(node)],
  ],
];

// The kind and the declaration as the reference shows them.
function shapeOf(node) {
  const found = SHAPES.find(([is]) => is(node));
  return found ? found[1](node) : ["type", bare(node.getText())];
}

function memberName(member) {
  const optional = member.questionToken ? "?" : "";
  if (ts.isMethodSignature(member)) {
    const names = member.parameters.map((parameter) => parameter.name.getText());
    return `${member.name.getText()}${optional}(${names.join(", ")})`;
  }
  if (ts.isIndexSignatureDeclaration(member)) return `[${listOf(member.parameters)}]`;
  return `${member.name?.getText() ?? ""}${optional}`;
}

const fieldOf = (member) => ({
  name: memberName(member),
  type: member.type?.getText() ?? "",
  description: descriptionOf(member).join(" "),
});

// Overloads show every signature; a merged interface shows its first declaration.
function symbolOf(name, declarations) {
  const node = declarations[0];
  const [kind] = shapeOf(node);
  const shown = kind === "function" ? declarations : [node];
  const symbol = {
    name,
    kind,
    declaration: shown.map((each) => shapeOf(each)[1]).join("\n"),
    description: descriptionOf(node),
    examples: examplesOf(node),
    category: tagOf(node, "category"),
  };
  return kind === "interface" ? { ...symbol, fields: node.members.map(fieldOf) } : symbol;
}

const byName = (a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" });

// Every export of one entry point's declaration file, alphabetical, with the alias of a bundled
// chunk resolved to what it names.
export function exportsOf(file) {
  const program = ts.createProgram([file], { noEmit: true, skipLibCheck: true, types: [] });
  const checker = program.getTypeChecker();
  const module = checker.getSymbolAtLocation(program.getSourceFile(file));
  return checker
    .getExportsOfModule(module)
    .map((exported) => {
      const alias = exported.flags & ts.SymbolFlags.Alias;
      const target = alias ? checker.getAliasedSymbol(exported) : exported;
      return symbolOf(exported.name, target.declarations);
    })
    .sort(byName);
}

const titleOf = (heading, entry) =>
  entry ? `${entry[0].toUpperCase()}${entry.slice(1)} ${heading.toLowerCase()}` : heading;

const byKind = (symbols, entry) =>
  KINDS.map(([kind, heading]) => ({
    title: titleOf(heading, entry),
    symbols: symbols.filter((symbol) => symbol.kind === kind),
  }));

// The categories in alphabetical order; the anchors carry the entry so they stay apart from the
// root's on the same page.
const byCategory = (symbols, entry) =>
  [...new Set(symbols.map((symbol) => symbol.category))]
    .sort((a, b) => a.localeCompare(b, "en"))
    .map((category) => ({
      id: slug(`${entry} ${category}`),
      title: category,
      symbols: symbols.filter((symbol) => symbol.category === category),
    }));

const categorized = (symbols) => symbols.length > 0 && symbols.every((symbol) => symbol.category);

// The exports in parts, as `renderApi` takes them: by `@category` when every export has one, by
// kind otherwise. `entry` names a subpath, such as `engine`, and heads the parts by kind.
export function partsOf(symbols, entry = "") {
  const parts = categorized(symbols) ? byCategory(symbols, entry) : byKind(symbols, entry);
  return parts.filter((part) => part.symbols.length > 0);
}

// A type among the functions and constants of a category says it is one.
const labelOf = (symbol, mixed) =>
  mixed && TYPE_KINDS.has(symbol.kind) ? `type ${symbol.name}` : symbol.name;

// The same parts, with the names alone.
export function namesOf(symbols, entry = "") {
  const mixed = categorized(symbols);
  return partsOf(symbols, entry).map(({ symbols: listed, ...part }) => ({
    ...part,
    names: listed.map((symbol) => labelOf(symbol, mixed)),
  }));
}
