// Starting points for the use cases the playground shows. Each one is only stored conditions of
// the catalog's filter types and its sort keys: nothing here adds a criterion of its own.
import { EMPTY_QUERY, type Query } from "./model";

export interface Preset {
  readonly id: string;
  readonly title: string;
  readonly about: string;
  readonly query: Query;
}

const preset = (id: string, title: string, about: string, query: Partial<Query>): Preset => ({
  id,
  title,
  about,
  query: { ...EMPTY_QUERY, ...query },
});

export const PRESETS: readonly Preset[] = [
  preset(
    "favorites",
    "Installed favorites",
    "Installed and marked as a favorite, the last played first.",
    {
      conditions: [{ filter: "installed" }, { filter: "favorites" }],
      sort: ["recent"],
    },
  ),
  preset("this-week", "Played this week", "Played within the last 7 days of the dataset's clock.", {
    conditions: [{ filter: "playedWithinDays", options: { days: 7 } }],
    sort: ["recent"],
  }),
  preset(
    "backlog",
    "Forgotten backlog",
    "Installed, not played for 30 days, the most played first. A game never played has no last-played time, so neglected does not pass it.",
    {
      conditions: [{ filter: "installed" }, { filter: "neglected", options: { days: 30 } }],
      sort: ["playtime"],
    },
  ),
  preset(
    "on-the-go",
    "Verified, full controller",
    "Verified on Steam Deck and with full controller support.",
    {
      conditions: [
        { filter: "deckCompatibility", options: { levels: ["verified"] } },
        { filter: "controllerSupport", options: { min: 2 } },
      ],
      sort: ["alphabetical"],
    },
  ),
  preset("big", "Big installs", "Installed games over 10,000 MiB, the largest first.", {
    conditions: [{ filter: "installedSizeRange", options: { minMB: 10_000 } }],
    sort: ["size_on_disk"],
  }),
  preset(
    "almost-done",
    "Close to 100%",
    "Half the achievements or more, the nearest to done first.",
    {
      conditions: [{ filter: "achievementPercentRange", options: { min: 50, max: 100 } }],
      sort: ["closest_to_completion"],
    },
  ),
  preset("on-sale", "On sale", "At least 30% off. The price fields depend on the account.", {
    conditions: [{ filter: "discount", options: { minDiscount: 30 } }],
    sort: ["discount_high"],
  }),
  preset(
    "unknown-date",
    "No release date",
    "The games whose release date is not known: unknown is a state of its own, not zero.",
    {
      conditions: [{ filter: "releaseDate", options: { op: "unknown" } }],
      sort: ["alphabetical"],
    },
  ),
  preset(
    "either",
    "Favorite or friends playing",
    "Any of two conditions: a favorite, or a game a friend is playing now.",
    {
      match: "any",
      conditions: [{ filter: "favorites" }, { filter: "friendsPlayingNow" }],
      sort: ["friends_playing_now", "alphabetical"],
    },
  ),
];
