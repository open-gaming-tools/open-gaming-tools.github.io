// #region stores
import { createAppStore, createCollectionStore } from "@open-gaming-tools/steam";

const apps = createAppStore();
apps.overview(620)?.name; // a field the client lacks is undefined, not an error
apps.report().listed;     // how many apps the client lists now

const collections = createCollectionStore();
collections.collections(); // empty until collections.ready() is true
collections.report().notices; // false when the client offers no notice of a change
// #endregion
