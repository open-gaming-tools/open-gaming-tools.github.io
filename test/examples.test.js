import assert from "node:assert/strict";
import { mkdir, mkdtemp, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkExamples, examplesIn } from "../scripts/lib/examples.js";

const tools = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "tools");

async function rootWithTools() {
  const root = await mkdtemp(join(tmpdir(), "ogt-examples-"));
  await mkdir(join(root, "node_modules", "@example"), { recursive: true });
  await symlink(tools, join(root, "node_modules", "@example", "tools"));
  return root;
}

const page = (code) =>
  `<h1>Tools</h1>\n<pre><code class="language-sh">npm install @example/tools</code></pre>\n<p>Then:</p>\n<pre><code>${code}</code></pre>\n`;

test("the examples keep the lines they hold in the page, without the shell ones", () => {
  const source = examplesIn(page("const a = 1 &lt; 2;\nconst b = a;"));
  assert.equal(source, "\n\n\nconst a = 1 < 2;\nconst b = a;");
});

test("examples that match the published types compile", async () => {
  const code = 'import { makeTool } from "@example/tools";\n\nmakeTool("saw").swing(2);';
  assert.deepEqual(checkExamples(await rootWithTools(), [["tools/guide.html", page(code)]]), []);
});

test("a broken example is told with its page and line", async () => {
  const code = 'import { makeTool } from "@example/tools";\n\nmakeTool("drill");';
  const problems = checkExamples(await rootWithTools(), [["tools/guide.html", page(code)]]);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^content\/tools\/guide\.html:6: Argument of type '"drill"'/);
});
