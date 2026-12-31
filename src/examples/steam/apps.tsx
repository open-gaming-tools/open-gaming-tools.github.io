// #region overview
import { createAppStore } from "@open-gaming-tools/steam";

const apps = createAppStore();

const recent = apps
  .overviews(["name", "installedHere", "visible", "lastPlayed"])
  .filter((app) => app.installedHere && app.visible !== false)
  .sort((a, b) => (b.lastPlayed ?? 0) - (a.lastPlayed ?? 0))
  .slice(0, 5);

for (const app of recent) {
  const last = app.lastPlayed && new Date(app.lastPlayed * 1000); // seconds since 1970
  console.log(app.name, last || "never played");
}
// #endregion

// #region details
import { createAppDetailsStore } from "@open-gaming-tools/steam";

const store = createAppDetailsStore();

async function aboutApp(appId: number) {
  await Promise.all([store.requestDetails(appId), store.requestDescriptions(appId)]);
  return {
    developer: store.details(appId)?.developer,
    text: store.descriptions(appId)?.short,
  };
}
// #endregion

// #region achievements
async function nextAchievement(appId: number) {
  const all = (await apps.achievements(appId)) ?? [];
  const locked = all.filter((achievement) => !achievement.achieved && !achievement.hidden);
  // The one most players have; a share the client has not fetched yet is left out.
  locked.sort((a, b) => (b.globalPercent ?? 0) - (a.globalPercent ?? 0));
  return { unlocked: all.filter((achievement) => achievement.achieved).length, next: locked[0] };
}

const stopUnlocks = apps.subscribeUnlocks(() => console.log("an achievement was unlocked"));
// #endregion

// #region art
import { APP_ART_ORIGINS, createAppArt } from "@open-gaming-tools/steam";

const art = createAppArt();

/** Shows the first address of a portrait that loads. */
function showPortrait(image: HTMLImageElement, appId: number) {
  const addresses = [...art.art(appId).portrait];
  const next = () => {
    const address = addresses.shift();
    if (address) image.src = address;
  };
  image.onerror = next;
  next();
}

const stop = art.subscribe(620, () => console.log("the art of 620 changed"));

// Where those images load from, for a content policy of your own.
const origins = [APP_ART_ORIGINS.client, ...APP_ART_ORIGINS.store];
// #endregion

// #region players
import { createCurrentPlayers } from "@open-gaming-tools/steam";

const players = createCurrentPlayers();
const read = await players.read(620);
console.log(read.ok ? `${read.count} playing now` : read.reason);
// #endregion

// #region launch
import { createAppLifecycle, createMainWindow } from "@open-gaming-tools/steam";

createMainWindow().openApp(620); // the app's page

const launched = createAppLifecycle().launch(620);
if (!launched.ok) console.log(launched.reason); // "unknown-app", "not-offered" or "refused"
// #endregion

export { aboutApp, nextAchievement, origins, showPortrait, stop, stopUnlocks };
