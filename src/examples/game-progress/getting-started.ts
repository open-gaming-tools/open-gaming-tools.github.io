declare const backend: {
  call(method: string, args: Readonly<Record<string, unknown>>): Promise<unknown>;
};

// #region client
import { createSavesClient } from "@open-gaming-tools/game-progress";

// `backend.call` is your plugin's own call to its backend, which hands it to the engine.
const saves = createSavesClient((method, args) => backend.call(method, args));
// #endregion

// #region saves
export async function lastSave(appId: number) {
  await saves.refresh({ everyDays: 7 }); // asks for the list only when it is due
  const game = await saves.saves(appId);
  if (!game.known) return "no save places known";
  return game.lastSaveAt === null ? "no save yet" : new Date(game.lastSaveAt);
}
// #endregion

// #region session
export async function onStart(appId: number) {
  const start = await saves.sessionStart(appId);
  return start.tracking; // false when the game is not installed or has no entry
}

export async function onStop(appId: number) {
  const session = await saves.sessionEnd(appId);
  return session.saved ? `at least ${session.savesSeen} saves` : "nothing was saved";
}
// #endregion

// #region achievements
import { createAchievementsProvider } from "@open-gaming-tools/game-progress";
import { createAppStore } from "@open-gaming-tools/steam";

const achievements = createAchievementsProvider({ source: createAppStore() });

export async function card(appId: number) {
  const game = await achievements.read(appId, { recent: 1, nearest: 2 });
  if (!game) return; // the client could not say
  return {
    count: `${game.unlocked} of ${game.total}`,
    marks: game.marks.map((mark) => (mark.hidden && !mark.unlocked ? "Hidden" : mark.name)),
  };
}
// #endregion

// #region choose
import { chooseAchievements } from "@open-gaming-tools/game-progress";

const chosen = chooseAchievements(
  367520,
  [
    { id: "falsehood", achieved: true, unlockedAt: 1_734_700_000, globalPercent: 48.1 },
    { id: "charmed", achieved: false, progress: { current: 8, min: 0, max: 10 } },
    { id: "secret", achieved: false, hidden: true },
  ],
  Date.now(),
);

chosen.marks.map((mark) => mark.id); // ["falsehood", "charmed", "secret"]
chosen.marks[1]?.progress; // 0.8
// #endregion

// #region identity
import { identitiesFrom, steamRef } from "@open-gaming-tools/game-identity";

export async function sameGame(appId: number) {
  const { steamIds } = await saves.saves(appId);
  return identitiesFrom([{ refs: steamIds.map(steamRef) }])[0];
}
// #endregion

export { chosen };
