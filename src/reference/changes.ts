import { escapeHtml } from "./text";

export interface Release {
  version: string;
  date: string | undefined;
  changes: string[];
}

const RELEASE = /^## (\S+)(?: - (\d{4}-\d{2}-\d{2}))?\s*$/;

/** A change line as HTML: `code`, **bold** and [links](https://...) as the changelog has them. */
export const changeLine = (text: string): string =>
  escapeHtml(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');

function releaseOf(heading: RegExpExecArray): Release {
  const [, version = "", date] = heading;
  return { version, date, changes: [] };
}

/** The releases of a CHANGELOG.md, newest first as it lists them. */
export function releasesOf(markdown: string): Release[] {
  const releases: Release[] = [];
  for (const line of markdown.split("\n")) {
    const heading = RELEASE.exec(line);
    if (heading) releases.push(releaseOf(heading));
    else if (line.startsWith("- ")) releases.at(-1)?.changes.push(line.slice(2).trim());
  }
  return releases;
}
