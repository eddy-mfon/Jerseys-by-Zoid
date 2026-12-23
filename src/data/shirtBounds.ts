import { AIMGS, HIMG, IMGS, PH } from './assets';

/**
 * Per-photo normalized shirt coordinates (0..1 of the IMAGE itself, NOT the container box).
 *
 * - `width`, `height`: intrinsic pixel dimensions of the image (used to match object-fit: contain).
 * - `top`, `bottom`: collar top to hem bottom (shirt height = bottom - top).
 * - `torsoLeft`, `torsoRight`: left/right torso edges excluding sleeves.
 * - `nameTopRatio`: optional override for vertical placement of the name (relative to shirt height).
 * - `numberGapRatio`: optional override for gap between name bottom and number top (relative to shirt height).
 *
 * Edit any entry here to nudge lettering position for an individual jersey photo.
 */
export interface ShirtBounds {
  width: number;
  height: number;
  top: number;
  bottom: number;
  torsoLeft: number;
  torsoRight: number;
  nameTopRatio?: number;
  numberGapRatio?: number;
}

export const DEFAULT_SHIRT_BOUNDS: ShirtBounds = {
  width: 100,
  height: 110,
  top: 0.075,
  bottom: 0.909,
  torsoLeft: 0.24,
  torsoRight: 0.76,
};

const add = (map: Record<string, ShirtBounds>, url: string | undefined, b: ShirtBounds) => {
  if (url) map[url] = b;
};

export const SHIRT_BOUNDS: Record<string, ShirtBounds> = {};
add(SHIRT_BOUNDS, HIMG.mb, { width: 486, height: 645, top: 0.010, bottom: 0.990, torsoLeft: 0.200, torsoRight: 0.800 });
add(SHIRT_BOUNDS, PH[1], { width: 800, height: 800, top: 0.042, bottom: 0.958, torsoLeft: 0.310, torsoRight: 0.700 });
add(SHIRT_BOUNDS, IMGS["Arsenal"]?.[1], { width: 700, height: 700, top: 0.067, bottom: 0.933, torsoLeft: 0.283, torsoRight: 0.717 });
add(SHIRT_BOUNDS, IMGS["Manchester City"]?.[1], { width: 700, height: 700, top: 0.050, bottom: 0.958, torsoLeft: 0.292, torsoRight: 0.700 });
add(SHIRT_BOUNDS, IMGS["Manchester United"]?.[1], { width: 700, height: 700, top: 0.050, bottom: 0.960, torsoLeft: 0.305, torsoRight: 0.695 });
add(SHIRT_BOUNDS, IMGS["Tottenham"]?.[1], { width: 700, height: 700, top: 0.010, bottom: 0.990, torsoLeft: 0.260, torsoRight: 0.740 });
add(SHIRT_BOUNDS, IMGS["Chelsea"]?.[1], { width: 500, height: 500, top: 0.000, bottom: 0.992, torsoLeft: 0.275, torsoRight: 0.717 });
add(SHIRT_BOUNDS, IMGS["Barcelona"]?.[1], { width: 700, height: 700, top: 0.075, bottom: 0.917, torsoLeft: 0.308, torsoRight: 0.683 });
add(SHIRT_BOUNDS, IMGS["Real Madrid"]?.[1], { width: 700, height: 700, top: 0.010, bottom: 0.990, torsoLeft: 0.270, torsoRight: 0.730 });
add(SHIRT_BOUNDS, IMGS["Atletico Madrid"]?.[1], { width: 700, height: 700, top: 0.000, bottom: 0.992, torsoLeft: 0.275, torsoRight: 0.717 });
add(SHIRT_BOUNDS, IMGS["Real Betis"]?.[1], { width: 700, height: 800, top: 0.007, bottom: 0.964, torsoLeft: 0.258, torsoRight: 0.742 });
add(SHIRT_BOUNDS, IMGS["AC Milan"]?.[1], { width: 700, height: 700, top: 0.008, bottom: 0.992, torsoLeft: 0.258, torsoRight: 0.742 });
add(SHIRT_BOUNDS, IMGS["Inter Milan"]?.[1], { width: 700, height: 700, top: 0.025, bottom: 0.967, torsoLeft: 0.308, torsoRight: 0.700 });
add(SHIRT_BOUNDS, IMGS["Juventus"]?.[1], { width: 700, height: 700, top: 0.008, bottom: 0.992, torsoLeft: 0.283, torsoRight: 0.708 });
add(SHIRT_BOUNDS, IMGS["Roma"]?.[1], { width: 700, height: 700, top: 0.000, bottom: 0.992, torsoLeft: 0.275, torsoRight: 0.717 });
add(SHIRT_BOUNDS, IMGS["Como"]?.[1], { width: 500, height: 450, top: 0.020, bottom: 0.990, torsoLeft: 0.200, torsoRight: 0.790 });
add(SHIRT_BOUNDS, AIMGS["Liverpool Away 2026/27"]?.[2]?.[1], { width: 560, height: 560, top: 0.042, bottom: 0.950, torsoLeft: 0.317, torsoRight: 0.675 });
add(SHIRT_BOUNDS, AIMGS["Real Madrid Away 2026/27"]?.[2]?.[1], { width: 560, height: 560, top: 0.050, bottom: 0.950, torsoLeft: 0.292, torsoRight: 0.683 });
add(SHIRT_BOUNDS, AIMGS["Arsenal Away 2026/27"]?.[2]?.[1], { width: 560, height: 471, top: 0.060, bottom: 0.970, torsoLeft: 0.310, torsoRight: 0.630 });
add(SHIRT_BOUNDS, AIMGS["Bayern Munich Away 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.025, bottom: 0.983, torsoLeft: 0.283, torsoRight: 0.725 });
add(SHIRT_BOUNDS, AIMGS["Manchester United Away 2026/27"]?.[2]?.[1], { width: 560, height: 463, top: 0.060, bottom: 0.980, torsoLeft: 0.385, torsoRight: 0.735 });
add(SHIRT_BOUNDS, AIMGS["Chelsea Away 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.030, bottom: 0.960, torsoLeft: 0.270, torsoRight: 0.660 });
add(SHIRT_BOUNDS, AIMGS["Barcelona Away 2026/27"]?.[2]?.[1], { width: 500, height: 666, top: 0.126, bottom: 0.874, torsoLeft: 0.258, torsoRight: 0.733 });
add(SHIRT_BOUNDS, AIMGS["Roma Away 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.042, bottom: 0.958, torsoLeft: 0.292, torsoRight: 0.692 });
add(SHIRT_BOUNDS, AIMGS["Aston Villa Away 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.058, bottom: 0.950, torsoLeft: 0.292, torsoRight: 0.700 });
add(SHIRT_BOUNDS, AIMGS["Portugal Away 2026/27"]?.[2]?.[1], { width: 560, height: 462, top: 0.090, bottom: 0.985, torsoLeft: 0.255, torsoRight: 0.645 });
add(SHIRT_BOUNDS, AIMGS["Paris Saint-Germain Away 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.008, bottom: 0.992, torsoLeft: 0.258, torsoRight: 0.733 });
add(SHIRT_BOUNDS, AIMGS["Paris Saint-Germain Home 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.033, bottom: 0.958, torsoLeft: 0.292, torsoRight: 0.700 });
add(SHIRT_BOUNDS, AIMGS["Borussia Dortmund Home 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.025, bottom: 0.958, torsoLeft: 0.292, torsoRight: 0.708 });
add(SHIRT_BOUNDS, AIMGS["Bayern Munich Home 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.000, bottom: 0.992, torsoLeft: 0.275, torsoRight: 0.700 });
add(SHIRT_BOUNDS, AIMGS["Borussia Dortmund Away 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.008, bottom: 0.992, torsoLeft: 0.267, torsoRight: 0.725 });
add(SHIRT_BOUNDS, AIMGS["Bayer Leverkusen Home 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.017, bottom: 0.975, torsoLeft: 0.242, torsoRight: 0.750 });
add(SHIRT_BOUNDS, AIMGS["Bayer Leverkusen Away 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.033, bottom: 0.958, torsoLeft: 0.258, torsoRight: 0.733 });
add(SHIRT_BOUNDS, AIMGS["Sporting CP Home 2026/27"]?.[2]?.[1], { width: 500, height: 778, top: 0.145, bottom: 0.860, torsoLeft: 0.250, torsoRight: 0.725 });
add(SHIRT_BOUNDS, AIMGS["Sporting CP Away 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.025, bottom: 0.975, torsoLeft: 0.308, torsoRight: 0.692 });
add(SHIRT_BOUNDS, AIMGS["Al Nassr Home 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.000, bottom: 0.983, torsoLeft: 0.283, torsoRight: 0.708 });
add(SHIRT_BOUNDS, AIMGS["Al Nassr Away 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.042, bottom: 0.958, torsoLeft: 0.292, torsoRight: 0.700 });
add(SHIRT_BOUNDS, AIMGS["Santos Home 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.042, bottom: 0.942, torsoLeft: 0.308, torsoRight: 0.683 });
add(SHIRT_BOUNDS, AIMGS["Monaco Home 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.100, bottom: 0.880, torsoLeft: 0.310, torsoRight: 0.690 });
add(SHIRT_BOUNDS, AIMGS["Bodo/Glimt Home 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.000, bottom: 0.992, torsoLeft: 0.258, torsoRight: 0.733 });
add(SHIRT_BOUNDS, AIMGS["Inter Miami Home 2026/27"]?.[2]?.[1], { width: 500, height: 667, top: 0.031, bottom: 0.931, torsoLeft: 0.217, torsoRight: 0.750 });
add(SHIRT_BOUNDS, AIMGS["Inter Miami Away 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.042, bottom: 0.958, torsoLeft: 0.292, torsoRight: 0.700 });
add(SHIRT_BOUNDS, AIMGS["Argentina Home 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.058, bottom: 0.933, torsoLeft: 0.317, torsoRight: 0.700 });
add(SHIRT_BOUNDS, AIMGS["Brighton Home 2026/27"]?.[2]?.[1], { width: 500, height: 500, top: 0.033, bottom: 0.958, torsoLeft: 0.292, torsoRight: 0.700 });

export function getShirtBounds(imageUrl?: string): ShirtBounds {
  if (!imageUrl) return DEFAULT_SHIRT_BOUNDS;
  return SHIRT_BOUNDS[imageUrl] || DEFAULT_SHIRT_BOUNDS;
}
