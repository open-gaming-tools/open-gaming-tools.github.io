declare const appIds: number[];
declare const online: boolean;
declare function ask(question: string): Promise<boolean>;
declare function tell(message: string): void;

// #region collections
import { createCollectionStore } from "@open-gaming-tools/steam";

const collections = createCollectionStore();

const names = () => collections.collections().map((collection) => collection.name);
if (collections.ready()) console.log(names(), collections.hidden(620));

const stop = collections.subscribe(() => console.log(names()));
// #endregion

// #region edit
import { createCollectionEditor } from "@open-gaming-tools/steam";

const editor = createCollectionEditor();

async function makeBacklog() {
  // The change reaches every device of the account, so ask first.
  if (!(await ask('Make the collection "Backlog"?'))) return;
  const made = await editor.create("Backlog", appIds);
  if (!made.ok) tell(made.reason); // "name-taken", "not-ready", "unconfirmed-build" ...
  else if (made.result === "partial") tell(`${made.left.length} games were left out`);
}
// #endregion

// #region dynamic
const deck = await editor.createDynamic("Great on the Deck", {
  features: { all: ["deck-verified"] },
  states: { all: ["never-played"] },
  tags: { any: [492, 19] }, // the store's tag ids
});
// #endregion

// #region languages
import { createAppLanguages, createStoreLanguages } from "@open-gaming-tools/steam";

createAppLanguages().support(620, "fr"); // "supported", "unsupported" or "unknown"

const store = createStoreLanguages(); // { known } takes back what known() gave before
if (online) await store.requestOverNetwork([620]);
store.support(620, "fr"); // { interface, audio, subtitles }, each one of the three answers
// #endregion

// #region wishlist
import { createAccountStore, createWishlist } from "@open-gaming-tools/steam";

const wishlist = createWishlist();
const mine = await wishlist.session();
console.log(mine.ok ? mine.items.length : mine.reason);

const user = createAccountStore().user();
if (user) await wishlist.account(user.steamId); // each app with `addedAt`, in seconds since 1970
// #endregion

// #region downloads
import { createDownloadQueue, createInstallFolders } from "@open-gaming-tools/steam";

const downloads = createDownloadQueue();
const stopDownloads = downloads.subscribe(() => {
  const next = downloads.items().filter((item) => !item.completed);
  const now = downloads.progress(); // { appId, percent, secondsLeft, bytesPerSecond, paused }
  console.log(next.length, now?.percent);
});

const folder = createInstallFolders().defaultFolder(); // where new apps go
console.log(folder?.path, folder?.freeBytes);
// #endregion

export { deck, makeBacklog, stop, stopDownloads };
