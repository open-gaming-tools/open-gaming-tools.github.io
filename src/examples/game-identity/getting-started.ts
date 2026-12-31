// #region join
import { identitiesFrom, identityIndex, steamRef } from "@open-gaming-tools/game-identity";

const identities = identitiesFrom([
  { title: "Hollow Knight", refs: [steamRef(367520), steamRef(598190)] },
  { refs: [steamRef(367520), { store: "shortcut", id: "2789567361" }] },
]);

identities.length; // 1: the two groups share an id
identities[0]?.key; // "shortcut:2789567361", the first of its refs in order
// #endregion

// #region index
const index = identityIndex(identities);

index.same(steamRef(598190), { store: "shortcut", id: "2789567361" }); // true
index.of(steamRef(620)).refs.length; // 1: no group names it, so it is a game of its own
// #endregion

// #region source
import { type IdentitySource, sourceFromGroups } from "@open-gaming-tools/game-identity";

const source: IdentitySource = sourceFromGroups([
  {
    origin: { source: "saves manifest" },
    title: "Hollow Knight",
    refs: [steamRef(367520), steamRef(598190)],
  },
  {
    origin: { source: "shortcuts" },
    refs: [steamRef(367520), { store: "shortcut", id: "2789567361" }],
  },
]);

const [game] = await source.identities([steamRef(598190)]);
game?.origins.map((origin) => origin.source); // ["saves manifest", "shortcuts"]
// #endregion

// #region total
import { steamIdsOf } from "@open-gaming-tools/game-identity";

const minutes = new Map([
  [367520, 1900],
  [598190, 45],
]);

const played = game && steamIdsOf(game).reduce((sum, id) => sum + (minutes.get(id) ?? 0), 0);
played; // 1945
// #endregion

export { game, identities, index, played };
