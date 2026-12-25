export interface Link {
  title: string;
  path: string;
}

export const SITE_NAME = "Open Gaming Tools";
export const SITE_URL = "https://open-gaming-tools.github.io";
export const REPOSITORY = "https://github.com/open-gaming-tools";

export const NAV: Link[] = [
  { title: "Home", path: "/" },
  { title: "steam", path: "/steam/" },
  { title: "game-criteria", path: "/game-criteria/" },
  { title: "DeckProbe", path: "/deckprobe/" },
];

/** The side navigation of each section, by the first segment of its pages' paths. */
export const SECTIONS: Readonly<Record<string, Link[]>> = {
  steam: [
    { title: "Overview", path: "/steam/" },
    { title: "Getting started", path: "/steam/getting-started/" },
    { title: "Concepts", path: "/steam/concepts/" },
    { title: "Pages and tabs", path: "/steam/pages/" },
    { title: "Apps and art", path: "/steam/apps/" },
    { title: "The client's look", path: "/steam/look/" },
    { title: "Toasts and focus", path: "/steam/toasts/" },
    { title: "Troubleshooting", path: "/steam/troubleshooting/" },
    { title: "Capabilities", path: "/steam/capabilities/" },
    { title: "API reference", path: "/steam/api/" },
    { title: "Changes", path: "/steam/changes/" },
  ],
  "game-criteria": [
    { title: "Overview", path: "/game-criteria/" },
    { title: "Getting started", path: "/game-criteria/getting-started/" },
    { title: "Conditions and raw values", path: "/game-criteria/conditions/" },
    { title: "Catalog", path: "/game-criteria/catalog/" },
    { title: "Playground", path: "/game-criteria/playground/" },
    { title: "API reference", path: "/game-criteria/api/" },
    { title: "Changes", path: "/game-criteria/changes/" },
  ],
};

export const sectionOf = (path: string): string => path.split("/")[1]?.replace(/\.html$/, "") ?? "";

/** The top link that leads to the section a page is in. */
export const isActive = (link: Link, section: string): boolean =>
  link.path === `/${section}/` || (section === "" && link.path === "/");

export const titleOf = (title: string, path: string): string =>
  path === "/" ? SITE_NAME : `${title} · ${SITE_NAME}`;
