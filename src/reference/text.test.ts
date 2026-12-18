import { expect, test } from "vitest";
import { escapeHtml, inline, slug } from "./text";

test("text is escaped and code spans kept", () => {
  expect(escapeHtml('a & "b"')).toBe("a &amp; &quot;b&quot;");
  expect(inline("a <b> `c`")).toBe("a &lt;b&gt; <code>c</code>");
});

test("anchors are lower case with dashes", () => {
  expect(slug("Engine entry")).toBe("engine-entry");
  expect(slug("Reads of a value's shape")).toBe("reads-of-a-value-s-shape");
  expect(slug("0.4.0")).toBe("0-4-0");
});
