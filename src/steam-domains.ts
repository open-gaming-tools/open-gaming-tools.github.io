/**
 * The domains the Capabilities page groups the readers of `@open-gaming-tools/steam` in. The
 * package's root entry has no categories of its own, so the site names them. The build fails when
 * a published reader is in no domain, or a domain names one the package does not export, so a
 * release that adds or removes a reader cannot be shown wrong.
 */
export const STEAM_DOMAINS: Readonly<Record<string, readonly string[]>> = {
  "Client components and look": [
    "createClientUi",
    "createClientReact",
    "createClientClasses",
    "createClientLook",
    "createCompatibilityMark",
    "createThemePresence",
  ],
  "Places and Quick Access": [
    "createClientPlaces",
    "createMainWindow",
    "createClientScreens",
    "createSideMenus",
    "createGameMenu",
    "createQuickAccessSections",
    "createQuickAccessTab",
    "createQuickAccessSpace",
  ],
  "Pages and components of your own": [
    "createClientPages",
    "createClientMounts",
    "createHomeSections",
  ],
  "Apps and library": [
    "createAppStore",
    "createAppDetailsStore",
    "createAppArt",
    "createAppLanguages",
    "createStoreLanguages",
    "createCollectionStore",
    "createCollectionEditor",
    "createWishlist",
    "createDownloadQueue",
    "createInstallFolders",
    "createScreenshots",
    "createCurrentPlayers",
  ],
  "Account and friends": ["createAccountStore", "createFriendStore", "createRoamingStorage"],
  "Sessions and events": ["createAppLifecycle"],
  "Notices and input": [
    "createNativeToasts",
    "createNativeToaster",
    "createOnScreenKeyboard",
    "createNativeFocus",
  ],
  "Settings, system and texts": [
    "createClientSettings",
    "createClientLocale",
    "createReducedMotion",
    "createBattery",
    "createSystemInfo",
    "createControllers",
    "createClientTexts",
    "createClientAddresses",
  ],
};
