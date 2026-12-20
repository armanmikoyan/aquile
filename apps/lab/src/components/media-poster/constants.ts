/** Media fragment that makes every browser, Safari included, paint the first frame without playing. */
export const POSTER_FIRST_FRAME = "#t=0.001";

/** Use one responsive candidate across navigation, galleries and cards. */
export const TILE_SIZES = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw";

/** Reuse the wall poster in the gallery instead of fetching a second width. */
export const HOME_POSTER_SIZES = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";
