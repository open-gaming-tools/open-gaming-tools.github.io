import { join, relative } from "node:path";
import ts from "typescript";

const BLOCK = /<pre><code(?: class="language-(\w+)")?>([\s\S]*?)<\/code><\/pre>/g;
const ENTITIES = { "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&amp;": "&" };

const unescapeHtml = (text) =>
  text.replace(/&(?:lt|gt|quot|#39|amp);/g, (entity) => ENTITIES[entity]);

const OPTIONS = {
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  target: "ES2022",
  module: "ESNext",
  moduleResolution: "Bundler",
  moduleDetection: "force",
  jsx: "react-jsx",
  lib: ["ES2022", "DOM"],
  types: [],
};

// The page's examples as one module, each on the lines it holds in the page, so a problem points
// to the page's own line. Shell blocks are left out.
export function examplesIn(html) {
  let source = "";
  let at = 0;
  for (const match of html.matchAll(BLOCK)) {
    const [block, language, code] = match;
    const before = html.slice(at, match.index + block.indexOf(code));
    source += before.replace(/[^\n]/g, "");
    source += language === "sh" ? code.replace(/[^\n]/g, "") : unescapeHtml(code);
    at = match.index + block.length - "</code></pre>".length;
  }
  return source;
}

function hostOver(files, options) {
  const host = ts.createCompilerHost(options);
  const { getSourceFile, fileExists, readFile } = host;
  host.fileExists = (name) => files.has(name) || fileExists(name);
  host.readFile = (name) => files.get(name) ?? readFile(name);
  host.getSourceFile = (name, version, ...rest) =>
    files.has(name)
      ? ts.createSourceFile(name, files.get(name), version, true, ts.ScriptKind.TSX)
      : getSourceFile(name, version, ...rest);
  return host;
}

function problemOf(diagnostic, root) {
  const text = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
  if (!diagnostic.file) return text;
  const { line } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start ?? 0);
  const page = relative(root, diagnostic.file.fileName).replace(/\.tsx$/, ".html");
  return `${page}:${line + 1}: ${text}`;
}

// Compiles the examples of each page against the packages installed under `root`; answers the
// problems found. `pages` maps a page's path under content/ to its HTML.
export function checkExamples(root, pages) {
  const { options } = ts.convertCompilerOptionsFromJson(OPTIONS, root);
  const files = new Map();
  for (const [page, html] of pages) {
    const source = examplesIn(html);
    if (source.trim()) files.set(join(root, "content", page.replace(/\.html$/, ".tsx")), source);
  }
  const program = ts.createProgram([...files.keys()], options, hostOver(files, options));
  return ts.getPreEmitDiagnostics(program).map((diagnostic) => problemOf(diagnostic, root));
}
