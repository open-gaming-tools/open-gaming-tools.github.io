import ts from "typescript";
import { slug } from "./text";

export type Kind = "function" | "constant" | "interface" | "type";

export interface Field {
  name: string;
  type: string;
  description: string;
}

export interface ApiSymbol {
  name: string;
  kind: Kind;
  declaration: string;
  description: string[];
  examples: string[];
  category: string | undefined;
  /** The version its `@since` tag names. */
  since?: string;
  fields?: Field[];
}

export interface Part {
  id?: string;
  title: string;
  symbols?: ApiSymbol[];
  names?: string[];
}

const KINDS: [Kind, string][] = [
  ["function", "Functions"],
  ["constant", "Constants"],
  ["interface", "Interfaces"],
  ["type", "Types"],
];

const TYPE_KINDS = new Set<Kind>(["interface", "type"]);

// Past this width a union reads better with one member per line.
const WIDTH = 100;

const bare = (text: string) => text.replace(/^(export\s+)?(declare\s+)?/, "").replace(/;$/, "");

const commentOf = (comment: string | ts.NodeArray<ts.JSDocComment> | undefined) =>
  ts.getTextOfJSDocComment(comment) ?? "";

// `{@link Name}` reads as `Name`, which the page sets as code.
const linksAsCode = (text: string) => text.replace(/\{@link\s+([^}\s|]+)[^}]*\}/g, "`$1`");

const tagOf = (node: ts.Node, name: string) => {
  const tag = ts.getJSDocTags(node).find((each) => each.tagName.text === name);
  return tag ? commentOf(tag.comment).trim() : undefined;
};

function descriptionOf(node: ts.Node): string[] {
  const docs = ts.getJSDocCommentsAndTags(node).filter(ts.isJSDoc);
  const text = commentOf(docs.at(-1)?.comment);
  const since = tagOf(node, "since");
  const note = since ? `\n\nSince ${since}.` : "";
  return linksAsCode(text + note)
    .split(/\n\s*\n/)
    .map((part) => part.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
}

const examplesOf = (node: ts.Node) =>
  ts
    .getJSDocTags(node)
    .filter((tag) => tag.tagName.text === "example")
    .map((tag) =>
      commentOf(tag.comment)
        .replace(/^\s*```\w*\n|\n```\s*$/g, "")
        .trim(),
    );

function typeAliasText(node: ts.TypeAliasDeclaration): string {
  const text = bare(node.getText());
  if (!ts.isUnionTypeNode(node.type) || text.length <= WIDTH) return text;
  const head = bare(node.getText().slice(0, node.type.getStart() - node.getStart()));
  const members = node.type.types.map((member) => `\n  | ${member.getText()}`);
  return `${head.trimEnd()}${members.join("")}`;
}

function interfaceText(node: ts.InterfaceDeclaration): string {
  const source = node.getSourceFile().text;
  return bare(source.slice(node.getStart(), node.members.pos).replace(/\{$/, "").trim());
}

const listOf = (nodes: readonly ts.Node[]) => nodes.map((node) => node.getText()).join(", ");

type FunctionValue = ts.VariableDeclaration & { type: ts.FunctionTypeNode };

const isFunctionValue = (node: ts.VariableDeclaration): node is FunctionValue =>
  node.type !== undefined && ts.isFunctionTypeNode(node.type);

// A constant that holds a function reads as the function it is.
function variableText(node: ts.VariableDeclaration): string {
  const name = node.name.getText();
  if (!isFunctionValue(node)) return `const ${name}: ${node.type?.getText() ?? "unknown"}`;
  const { typeParameters, parameters, type } = node.type;
  const generics = typeParameters ? `<${listOf(typeParameters)}>` : "";
  return `function ${name}${generics}(${listOf(parameters)}): ${type.getText()}`;
}

type Shape = [Kind, string];

const variableShape = (node: ts.VariableDeclaration): Shape => [
  isFunctionValue(node) ? "function" : "constant",
  variableText(node),
];

// The kind and the declaration as the reference shows them.
function shapeOf(node: ts.Declaration): Shape {
  if (ts.isFunctionDeclaration(node)) return ["function", bare(node.getText())];
  if (ts.isInterfaceDeclaration(node)) return ["interface", interfaceText(node)];
  if (ts.isTypeAliasDeclaration(node)) return ["type", typeAliasText(node)];
  if (ts.isVariableDeclaration(node)) return variableShape(node);
  return ["type", bare(node.getText())];
}

function memberName(member: ts.TypeElement): string {
  const optional = member.questionToken ? "?" : "";
  if (ts.isMethodSignature(member)) {
    const names = member.parameters.map((parameter) => parameter.name.getText());
    return `${member.name.getText()}${optional}(${names.join(", ")})`;
  }
  if (ts.isIndexSignatureDeclaration(member)) return `[${listOf(member.parameters)}]`;
  return `${member.name?.getText() ?? ""}${optional}`;
}

const typeOfMember = (member: ts.TypeElement & { type?: ts.TypeNode }) =>
  member.type?.getText() ?? "";

const fieldOf = (member: ts.TypeElement): Field => ({
  name: memberName(member),
  type: typeOfMember(member),
  description: descriptionOf(member).join(" "),
});

// Overloads show every signature; a merged interface shows its first declaration.
function symbolOf(name: string, declarations: ts.Declaration[]): ApiSymbol {
  const [node] = declarations as [ts.Declaration];
  const [kind] = shapeOf(node);
  const shown = kind === "function" ? declarations : [node];
  const symbol: ApiSymbol = {
    name,
    kind,
    declaration: shown.map((each) => shapeOf(each)[1]).join("\n"),
    description: descriptionOf(node),
    examples: examplesOf(node),
    category: tagOf(node, "category"),
  };
  const since = tagOf(node, "since");
  if (since) symbol.since = since;
  if (!ts.isInterfaceDeclaration(node)) return symbol;
  return { ...symbol, fields: node.members.map(fieldOf) };
}

const byName = (a: ApiSymbol, b: ApiSymbol) =>
  a.name.localeCompare(b.name, "en", { sensitivity: "base" });

/** Every export of one entry's declaration file, alphabetical, a bundled chunk's alias resolved. */
export function exportsOf(file: string): ApiSymbol[] {
  const program = ts.createProgram([file], { noEmit: true, skipLibCheck: true, types: [] });
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(file);
  const module = source && checker.getSymbolAtLocation(source);
  if (!module) throw new Error(`${file} is not a module`);
  return checker
    .getExportsOfModule(module)
    .map((exported) => {
      const alias = exported.flags & ts.SymbolFlags.Alias;
      const target = alias ? checker.getAliasedSymbol(exported) : exported;
      return symbolOf(exported.name, target.declarations ?? []);
    })
    .sort(byName);
}

const titleOf = (heading: string, entry: string) =>
  entry ? `${entry[0]?.toUpperCase()}${entry.slice(1)} ${heading.toLowerCase()}` : heading;

const byKind = (symbols: ApiSymbol[], entry: string): Part[] =>
  KINDS.map(([kind, heading]) => ({
    title: titleOf(heading, entry),
    symbols: symbols.filter((symbol) => symbol.kind === kind),
  }));

// The categories in alphabetical order; the anchors carry the entry so they stay apart from the
// root's on the same page.
const byCategory = (symbols: ApiSymbol[], entry: string): Part[] =>
  [...new Set(symbols.map((symbol) => symbol.category ?? ""))]
    .sort((a, b) => a.localeCompare(b, "en"))
    .map((category) => ({
      id: slug(`${entry} ${category}`),
      title: category,
      symbols: symbols.filter((symbol) => symbol.category === category),
    }));

const categorized = (symbols: ApiSymbol[]) =>
  symbols.length > 0 && symbols.every((symbol) => symbol.category);

/**
 * The exports in parts: by `@category` when every export has one, by kind otherwise. `entry`
 * names a subpath, such as `engine`, and heads the parts by kind.
 */
export function partsOf(symbols: ApiSymbol[], entry = ""): Part[] {
  const parts = categorized(symbols) ? byCategory(symbols, entry) : byKind(symbols, entry);
  return parts.filter((part) => (part.symbols?.length ?? 0) > 0);
}

// A type among the functions and constants of a category says it is one.
const labelOf = (symbol: ApiSymbol, mixed: boolean) =>
  mixed && TYPE_KINDS.has(symbol.kind) ? `type ${symbol.name}` : symbol.name;

/** The same parts, with the names alone. */
export function namesOf(symbols: ApiSymbol[], entry = ""): Part[] {
  const mixed = categorized(symbols);
  return partsOf(symbols, entry).map(({ symbols: listed = [], ...part }) => ({
    ...part,
    names: listed.map((symbol) => labelOf(symbol, mixed)),
  }));
}
