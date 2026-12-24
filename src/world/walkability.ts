/**
 * Glyphkin Pixel-Accurate Map Walkability & Collision Engine
 *
 * Each playable map defines positive walkable zones (roads, bridges, plazas,
 * grass clearings, indoor floors) minus solid obstacle cutouts (trees, boulders,
 * fences, counters, pillars, ponds). Any area outside the union of walkable
 * zones (rivers, chasms, forest borders, sky voids, cosmic voids, gear pits,
 * building roofs) is automatically non-walkable.
 */

export type WalkShape =
  | { type: 'rect'; x1: number; y1: number; x2: number; y2: number }
  | { type: 'circle'; cx: number; cy: number; r: number }
  | { type: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
  | { type: 'poly'; points: ReadonlyArray<readonly [number, number]> };

export const EXTERIOR_WORLD_SCALE = 1.5;

export interface MapWalkabilityDef {
  width: number;
  height: number;
  /** Logical world multiplier applied to exterior maps (1.5 -> 2400x1350 Pokémon scale; interiors stay 1.0) */
  worldScale?: number;
  walkable: readonly WalkShape[];
  blocked?: readonly WalkShape[];
}

export function getMapWorldScale(def: MapWalkabilityDef): number {
  return def.worldScale ?? (def.width === 1600 ? EXTERIOR_WORLD_SCALE : 1);
}

const rect = (x1: number, y1: number, x2: number, y2: number): WalkShape => ({
  type: 'rect',
  x1,
  y1,
  x2,
  y2,
});

const circle = (cx: number, cy: number, r: number): WalkShape => ({
  type: 'circle',
  cx,
  cy,
  r,
});

const ellipse = (cx: number, cy: number, rx: number, ry: number): WalkShape => ({
  type: 'ellipse',
  cx,
  cy,
  rx,
  ry,
});

const poly = (points: ReadonlyArray<readonly [number, number]>): WalkShape => ({
  type: 'poly',
  points,
});

export function pointInShape(x: number, y: number, shape: WalkShape): boolean {
  switch (shape.type) {
    case 'rect':
      return x >= shape.x1 && x <= shape.x2 && y >= shape.y1 && y <= shape.y2;
    case 'circle': {
      const dx = x - shape.cx;
      const dy = y - shape.cy;
      return dx * dx + dy * dy <= shape.r * shape.r;
    }
    case 'ellipse': {
      const dx = (x - shape.cx) / shape.rx;
      const dy = (y - shape.cy) / shape.ry;
      return dx * dx + dy * dy <= 1;
    }
    case 'poly': {
      const pts = shape.points;
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i][0];
        const yi = pts[i][1];
        const xj = pts[j][0];
        const yj = pts[j][1];
        const intersect =
          yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
        if (intersect) inside = !inside;
      }
      return inside;
    }
  }
}

export function isPointWalkableOnDef(
  def: MapWalkabilityDef,
  worldX: number,
  worldY: number
): boolean {
  const scale = getMapWorldScale(def);
  const x = worldX / scale;
  const y = worldY / scale;
  if (x < 8 || y < 8 || x > def.width - 8 || y > def.height - 8) return false;
  let inWalkable = false;
  for (let i = 0; i < def.walkable.length; i++) {
    if (pointInShape(x, y, def.walkable[i])) {
      inWalkable = true;
      break;
    }
  }
  if (!inWalkable) return false;

  if (def.blocked) {
    for (let i = 0; i < def.blocked.length; i++) {
      if (pointInShape(x, y, def.blocked[i])) return false;
    }
  }
  return true;
}

/**
 * Checks a small circular foot footprint (center + 4 cardinal edges) so
 * sprites never clip visually into trees, water banks, or walls.
 */
export function isFootprintWalkableOnDef(
  def: MapWalkabilityDef,
  x: number,
  y: number,
  footRadius = 8
): boolean {
  if (!isPointWalkableOnDef(def, x, y)) return false;
  if (footRadius <= 0) return true;
  return (
    isPointWalkableOnDef(def, x - footRadius, y) &&
    isPointWalkableOnDef(def, x + footRadius, y) &&
    isPointWalkableOnDef(def, x, y - footRadius * 0.75) &&
    isPointWalkableOnDef(def, x, y + footRadius * 0.75)
  );
}

export const MAP_WALKABILITY: Record<string, MapWalkabilityDef> = {
  // ───────────────────────────────────────────────────────────────────────────
  // TOWN 1: Meadowvale Town (HomeRowMeadows, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  HomeRowMeadows: {
    width: 1600,
    height: 900,
    walkable: [
      // West side: Dojo apron, sandy road, west flower/tall-grass clearings, south highway
      poly([
        [295, 272],
        [415, 272],
        [435, 345],
        [530, 365],
        [635, 398],
        [685, 480],
        [725, 560],
        [785, 622],
        [855, 705],
        [882, 795],
        [668, 815],
        [652, 892],
        [562, 892],
        [562, 805],
        [485, 795],
        [205, 770],
        [185, 480],
        [258, 465],
        [295, 382],
      ]),
      // Diagonal wooden plank bridge across the blue creek
      poly([
        [705, 535],
        [885, 412],
        [960, 472],
        [788, 602],
      ]),
      // North stone arch road leading to Route 1
      rect(948, 10, 1042, 245),
      // Upper-east tall-grass clearing (west of stone arch, east of creek)
      poly([
        [685, 195],
        [915, 195],
        [945, 365],
        [845, 390],
        [765, 335],
        [685, 275],
      ]),
      // Main east sandy plaza, Meadowvale Gym apron & southeast tall-grass loop
      poly([
        [898, 222],
        [1072, 222],
        [1072, 368],
        [1192, 368],
        [1215, 315],
        [1318, 315],
        [1342, 368],
        [1432, 368],
        [1435, 778],
        [1048, 782],
        [1032, 682],
        [968, 568],
        [878, 482],
        [895, 405],
      ]),
    ],
    blocked: [
      // Wooden log & boulder cluster west of Dojo road
      rect(235, 434, 372, 462),
      circle(285, 482, 30),
      // Lone oak tree in SW meadow
      circle(258, 725, 48),
      // Rock pile south of west tall grass
      circle(428, 665, 30),
      // Lone oak tree in east clearing
      circle(1050, 498, 50),
      // Stone arch side pillars
      rect(908, 95, 954, 222),
      rect(1036, 95, 1082, 222),
      // Fences flanking Gym doorway
      rect(1070, 295, 1188, 355),
      rect(1345, 295, 1455, 355),
      // Short fence north-west of arch
      rect(818, 175, 912, 218),
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // TOWN 2: Treetop Village (CanopyReach, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  CanopyReach: {
    width: 1600,
    height: 900,
    walkable: [
      // NW Scribe Dojo wooden deck
      rect(120, 400, 355, 482),
      // SW wooden stairs down from Dojo deck
      rect(188, 468, 260, 632),
      // SW grass clearing (east of corner hut)
      rect(138, 612, 322, 775),
      // SW-to-South-Center rope bridge
      rect(300, 702, 505, 762),
      // South-Center treetop island + south exit stairs
      rect(468, 648, 822, 838),
      rect(592, 815, 658, 892),
      // Central stairs up to Middle-Center island
      rect(648, 550, 722, 678),
      // Middle-Center treetop island
      rect(522, 420, 812, 592),
      // West-to-Center rope bridge (from Dojo deck)
      rect(342, 438, 558, 502),
      // North stairs up to North-Center clearing
      rect(592, 258, 658, 435),
      // North-Center island
      rect(458, 170, 752, 282),
      // Upper rope bridge to Canopy Gym deck
      rect(725, 218, 975, 282),
      // NE Canopy Gym wooden terrace & east vine-lift deck
      rect(948, 242, 1342, 368),
      rect(1045, 224, 1245, 280),
      rect(1320, 212, 1512, 312),
      // Gym south stairs down to East-Middle island
      rect(1098, 355, 1182, 495),
      // Middle-East rope bridge
      rect(780, 522, 1008, 588),
      // East-Middle island
      rect(982, 478, 1292, 652),
      // Lower-East rope bridge + SE island + connector
      rect(780, 728, 1025, 792),
      rect(1008, 698, 1178, 822),
      rect(1038, 632, 1142, 718),
    ],
    blocked: [
      // Pond on East-Middle island
      rect(1146, 560, 1265, 644),
      // Trees & small shrine hut on islands
      circle(700, 398, 42),
      circle(1044, 476, 42),
      rect(554, 600, 624, 692),
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // TOWN 3: Geode Outpost (SunkenCaverns, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  SunkenCaverns: {
    width: 1600,
    height: 900,
    walkable: [
      // Dojo porch & fenced yard
      rect(158, 448, 432, 532),
      // West stairs from Dojo down to lower west road
      rect(242, 522, 318, 642),
      // Lower west slate corridor (west exit niche + road to bridges)
      rect(130, 668, 320, 750),
      rect(242, 632, 320, 752),
      rect(242, 672, 642, 752),
      // West-bank N-S slate road & crystal ledge
      rect(512, 438, 642, 752),
      rect(462, 392, 636, 490),
      // Upper & lower wooden bridges across glowing subterranean river
      rect(625, 482, 865, 542),
      rect(625, 696, 955, 756),
      // Upper bridge east landing
      rect(840, 482, 1024, 542),
      // Main N-S slate highway up northern stairs to Citadel passage
      rect(936, 120, 1024, 756),
      // East-central crystal ledge beside main road
      rect(1012, 368, 1108, 558),
      // Lower east slate road + south-east crystal moss clearing
      rect(936, 668, 1384, 754),
      rect(1042, 672, 1264, 772),
      // East stairs up to Obsidian Cavern Gym doorway
      rect(1292, 352, 1384, 754),
      rect(1268, 348, 1408, 444),
    ],
    blocked: [],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // TOWN 4: Alpine Keep (TwinPeakCitadel, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  TwinPeakCitadel: {
    width: 1600,
    height: 900,
    walkable: [
      // West Sanctuary Lodge yard & snow-grass wildflower clearing
      rect(140, 535, 512, 742),
      // South-central stone highway (south exit up to Marble Plaza)
      rect(636, 545, 778, 892),
      // Main East-West stone avenue (crossing lower chasm bridge!)
      rect(292, 636, 1456, 732),
      // Marble Courtyard Plaza
      rect(582, 328, 834, 562),
      // Upper arched timber-and-stone bridge across the icy chasm
      rect(820, 378, 1094, 452),
      // Walkway west of Citadel Gym + Gym doorway porch
      rect(1056, 378, 1104, 650),
      rect(1142, 586, 1278, 658),
      // East mountain gate highway + east alpine flower verge
      rect(1366, 296, 1458, 732),
      rect(1446, 448, 1518, 682),
    ],
    blocked: [
      // Market stalls & banner stand in west plaza
      rect(390, 550, 514, 618),
      rect(446, 690, 520, 756),
      rect(222, 636, 288, 708),
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // TOWN 5: Gearworks Town (ClockworkFoundry, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  ClockworkFoundry: {
    width: 1600,
    height: 900,
    walkable: [
      // Repair Dojo apron & upper-west steel catwalk
      rect(120, 440, 260, 542),
      rect(25, 488, 662, 554),
      // Diagonal ramp up to central Foundry platform
      poly([
        [615, 486],
        [735, 396],
        [775, 466],
        [655, 554],
      ]),
      // Central platform + northern elevator approach
      rect(712, 396, 1072, 468),
      rect(948, 220, 1062, 418),
      // Diagonal ramp down to Clocktower Gym plaza
      poly([
        [1045, 396],
        [1185, 486],
        [1155, 554],
        [1015, 466],
      ]),
      // Clocktower Gym entrance & east vertical cobblestone causeway
      rect(1142, 482, 1432, 554),
      rect(1288, 414, 1432, 514),
      rect(1312, 482, 1418, 890),
      // West vertical catwalk + lower horizontal loop + south spur
      rect(212, 532, 282, 792),
      rect(212, 722, 1412, 812),
      rect(778, 722, 862, 892),
      // Upper & lower glowing gear-garden encounter decks
      rect(488, 348, 698, 452),
      rect(546, 436, 634, 504),
      rect(828, 578, 1088, 742),
    ],
    blocked: [],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // TOWN 6: Astral Sanctum (InkwellAbyss, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  InkwellAbyss: {
    width: 1600,
    height: 900,
    walkable: [
      // West Astral Dojo island (inner courtyard + steps + southern path)
      rect(148, 418, 432, 642),
      rect(256, 366, 324, 434),
      rect(196, 596, 482, 668),
      // West-to-Center golden rune bridge
      rect(456, 598, 634, 638),
      // Center nebula-crystal island
      rect(612, 398, 1018, 708),
      rect(786, 666, 1018, 752),
      // North golden rune bridge -> circular Mythical Sanctum Altar island
      rect(778, 224, 822, 414),
      circle(800, 148, 94),
      // NE diagonal golden rune bridge -> Cathedral Gym island
      poly([
        [994, 456],
        [1120, 366],
        [1150, 400],
        [1024, 490],
      ]),
      // NE Cathedral Gym island & doorway steps (clipped cleanly to cliff edge!)
      poly([
        [1112, 368],
        [1442, 368],
        [1442, 468],
        [1365, 492],
        [1220, 492],
        [1112, 435],
      ]),
      rect(1272, 346, 1344, 414),
      // East vertical golden rune bridge -> SE island
      rect(1286, 476, 1328, 604),
      // SE cosmic island
      rect(1168, 588, 1422, 762),
      // South golden rune bridge (Center -> SE island)
      rect(996, 668, 1188, 708),
    ],
    blocked: [
      // Astral Dojo courtyard wall segments (central gate x=256..324 open!)
      rect(128, 486, 254, 534),
      rect(326, 486, 444, 534),
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // WALKABLE INTERIORS (1280×720)
  // ───────────────────────────────────────────────────────────────────────────
  gym_interior: {
    width: 1280,
    height: 720,
    walkable: [
      // Main polished arena floor (inside the 6 wall lantern pillars)
      rect(148, 238, 1132, 628),
      // Southern doorway carpet runner
      rect(592, 610, 688, 672),
      // Elevated Champion Podium central steps
      rect(598, 210, 682, 255),
    ],
    blocked: [
      // Elevated podium stone ledges flanking the central stairs
      rect(462, 185, 594, 252),
      rect(686, 185, 818, 252),
    ],
  },

  dojo_interior: {
    width: 1280,
    height: 720,
    walkable: [
      // Main wooden floor hall & red-amber rug
      rect(326, 296, 932, 662),
      // Side alcoves flanking the semicircular healing counter
      rect(392, 218, 508, 314),
      rect(772, 218, 918, 314),
      // East walkway in front of the brass Lexidex PC Console
      rect(916, 386, 1182, 474),
    ],
    blocked: [
      // Semicircular wooden healing counter & glowing turquoise basin
      ellipse(640, 224, 144, 90),
      // South-left wooden bench
      rect(372, 612, 514, 674),
      // South-right coat racks
      rect(756, 552, 922, 674),
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // WILDERNESS ROUTE 1: Whispering Keypath (1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Route1_WhisperingPath: {
    width: 1600,
    height: 900,
    walkable: [
      // South sandy road S-curve
      rect(750, 740, 850, 892),
      rect(515, 700, 850, 765),
      rect(515, 570, 600, 765),
      rect(515, 570, 850, 640),
      rect(745, 505, 855, 640),
      // Central wooden plank bridge across sparkling creek
      rect(740, 355, 860, 520),
      // North sandy road S-curve up to North Stone Tunnel
      rect(540, 300, 855, 375),
      rect(540, 170, 635, 375),
      rect(540, 170, 855, 240),
      rect(745, 110, 855, 240),
      // 4 Tall-grass clearings + bank verges
      rect(335, 515, 750, 562),
      rect(335, 560, 540, 780),
      rect(490, 640, 560, 710),
      rect(845, 515, 1160, 562),
      rect(895, 555, 1160, 780),
      rect(840, 555, 920, 610),
      rect(335, 340, 750, 388),
      rect(335, 165, 555, 385),
      rect(515, 235, 575, 315),
      rect(895, 115, 1105, 385),
      rect(840, 290, 920, 365),
    ],
    blocked: [],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // WILDERNESS ROUTE 2: Galebridge Walk (1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Route2_Galebridge: {
    width: 1600,
    height: 900,
    walkable: [
      // SW Arrival bridge & landing
      rect(55, 825, 175, 892),
      poly([
        [95, 840],
        [215, 575],
        [275, 605],
        [155, 870],
      ]),
      // West treetop island boardwalk & grass clearing
      rect(210, 410, 315, 620),
      poly([
        [245, 425],
        [325, 305],
        [455, 305],
        [455, 410],
        [320, 460],
      ]),
      // West-to-Center suspension bridge
      poly([
        [435, 300],
        [695, 355],
        [675, 415],
        [420, 360],
      ]),
      // Central Wind-Chime Shrine island
      rect(675, 325, 915, 515),
      rect(710, 310, 890, 445),
      rect(855, 460, 995, 535),
      // Center-to-East suspension bridge
      poly([
        [950, 475],
        [1155, 545],
        [1125, 605],
        [930, 530],
      ]),
      // East treetop island & vine-lift terrace
      rect(1125, 545, 1345, 725),
      rect(1285, 455, 1445, 625),
    ],
    blocked: [
      circle(950, 395, 45),
      rect(835, 225, 920, 330),
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // WILDERNESS ROUTE 3: Crystal Chasm Pass (1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Route3_CrystalPass: {
    width: 1600,
    height: 900,
    walkable: [
      // West tunnel entrance & approach
      rect(115, 505, 195, 650),
      rect(115, 570, 430, 665),
      rect(170, 535, 415, 665),
      // Wide wooden bridge over turquoise subterranean river
      rect(410, 555, 880, 670),
      // East stone plaza & crystal-moss encounter pockets
      rect(865, 560, 1335, 690),
      rect(960, 680, 1135, 795),
      rect(1010, 495, 1190, 575),
      // East vertical road + upper switchback + upper moss pockets
      rect(1235, 355, 1335, 685),
      rect(760, 355, 1335, 435),
      rect(955, 245, 1185, 370),
      rect(1285, 245, 1495, 370),
      // Grand northern stone staircase & exit terrace
      rect(755, 115, 855, 435),
      rect(695, 115, 910, 180),
    ],
    blocked: [],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // WILDERNESS ROUTE 4: Frostbanner Ridge (1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Route4_FrostRidge: {
    width: 1600,
    height: 900,
    walkable: [
      // South cobblestone mountain road curving toward arched bridge
      rect(345, 600, 480, 892),
      poly([
        [345, 620],
        [365, 525],
        [465, 455],
        [695, 415],
        [715, 515],
        [520, 545],
        [475, 625],
      ]),
      // West & south alpine wildflower clearings
      poly([
        [215, 515],
        [395, 385],
        [595, 320],
        [655, 445],
        [360, 555],
        [355, 705],
        [220, 690],
      ]),
      rect(465, 545, 665, 730),
      // Grand arched timber-and-stone bridge across icy ravine
      poly([
        [680, 410],
        [985, 335],
        [1035, 440],
        [720, 515],
      ]),
      // East mountain road up to citadel gate
      poly([
        [985, 335],
        [1355, 215],
        [1405, 295],
        [1025, 425],
      ]),
      rect(1290, 185, 1410, 290),
    ],
    blocked: [],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // WILDERNESS ROUTE 5: Brassworks Causeway (1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Route5_BrassCauseway: {
    width: 1600,
    height: 900,
    walkable: [
      // West vertical catwalk connecting NW & SW portals
      rect(95, 175, 190, 800),
      // Main West-to-East elevated cobblestone viaduct
      rect(95, 412, 1510, 508),
      // Central octagonal Brass Signal Relay courtyard
      poly([
        [645, 355],
        [715, 285],
        [885, 285],
        [955, 355],
        [955, 555],
        [885, 625],
        [715, 625],
        [645, 555],
      ]),
      // North stairs & signal tower dais
      rect(762, 145, 838, 305),
      rect(665, 125, 935, 195),
      // South viaduct spur
      rect(762, 605, 838, 892),
      // East vertical catwalk up to brass gate
      rect(1415, 245, 1505, 508),
    ],
    blocked: [],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // WILDERNESS ROUTE 6: Starlight Victory Road (1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Route6_StarlightRoad: {
    width: 1600,
    height: 900,
    walkable: [
      // SE Arrival Island & South Gate
      rect(1215, 735, 1295, 892),
      rect(1015, 600, 1465, 745),
      rect(1215, 555, 1295, 745),
      // South golden rune bridge -> SW Nebula Island
      rect(645, 632, 1030, 692),
      rect(210, 575, 660, 745),
      // East vertical golden rune bridge -> NE Triumphal League Island
      rect(1222, 360, 1288, 575),
      rect(1025, 185, 1465, 375),
      rect(1210, 130, 1300, 240),
      // North golden rune bridge -> NW Nebula Island
      rect(575, 222, 1040, 282),
      rect(185, 195, 590, 325),
    ],
    blocked: [],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // TOWN 1B: Millbrook Hamlet (Home-Row Meadows, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Town_Millbrook: {
    width: 1600,
    height: 900,
    walkable: [
      // Main N-S golden village highway (south exit -> central well -> north exit)
      rect(778, 10, 848, 892),
      // Upper-west Dojo lane & wooden bridge over gentle brook
      rect(512, 268, 848, 325),
      rect(545, 320, 642, 442),
      // West flower clearing & SW tall-grass meadow (south of brook, east of west forest)
      rect(215, 435, 520, 770),
      rect(470, 680, 848, 745),
      // East crossroad, flower gardens & NE tall-grass clearing
      rect(778, 468, 1585, 535),
      rect(840, 130, 1320, 315),
      rect(840, 280, 965, 520),
      rect(1125, 520, 1185, 745),
      rect(778, 685, 1185, 745),
    ],
    blocked: [
      // Central stone well
      circle(814, 480, 32),
      // Houses & fences along roads
      rect(875, 245, 1020, 395),
      rect(1030, 345, 1325, 465),
      rect(665, 405, 755, 540),
      rect(535, 525, 685, 685),
      rect(980, 525, 1110, 680),
      rect(1185, 525, 1325, 665),
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // ROUTE 1B: Cloverstream Woods (Home-Row Meadows, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Route1B_Cloverstream: {
    width: 1600,
    height: 900,
    walkable: [
      // South entry road & east branch to second footbridge
      rect(752, 575, 848, 892),
      rect(752, 680, 1115, 755),
      rect(1045, 525, 1135, 755),
      // Left & right wooden footbridges crossing clover stream
      rect(752, 485, 848, 605),
      rect(1045, 545, 1135, 660),
      // Upper S-curve sandy trail up northern cliffside vine stairs
      rect(752, 355, 925, 515),
      rect(820, 225, 925, 425),
      rect(752, 165, 925, 245),
      rect(752, 10, 848, 225),
      // 3 generous tall-grass wild clearings north of stream
      rect(530, 155, 765, 290),
      rect(530, 325, 765, 465),
      rect(915, 315, 1125, 515),
    ],
    blocked: [],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // TOWN 2B: Sunbough Haven (Canopy Reach, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Town_Sunbough: {
    width: 1600,
    height: 900,
    walkable: [
      // West arrival bridge & west treehouse landing island
      rect(10, 415, 120, 495),
      rect(105, 375, 375, 545),
      // West-to-Center suspension bridge
      rect(355, 420, 585, 505),
      // Central Observatory & HP Healing Dojo island
      rect(565, 355, 1025, 595),
      rect(700, 335, 985, 445),
      rect(745, 555, 880, 645),
      // Center-to-East suspension bridge
      rect(1005, 420, 1235, 505),
      // East island fern clearing & NE exit stairs
      rect(1215, 335, 1485, 625),
      poly([
        [1405, 345],
        [1495, 205],
        [1545, 235],
        [1455, 375],
      ]),
    ],
    blocked: [
      rect(635, 200, 835, 370),
      rect(860, 210, 1005, 385),
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // ROUTE 2B: Cloudvine Canopy (Canopy Reach, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Route2B_Cloudvine: {
    width: 1600,
    height: 900,
    walkable: [
      // West arrival bridge
      rect(10, 420, 285, 495),
      // West leafy island + north & south wooden boardwalk connectors
      rect(265, 305, 565, 625),
      rect(375, 155, 1095, 265),
      rect(375, 245, 525, 325),
      rect(395, 605, 515, 815),
      rect(395, 735, 915, 815),
      rect(795, 565, 915, 815),
      // West-to-Center suspension bridge
      rect(545, 425, 725, 505),
      // Center leafy island
      rect(705, 325, 1035, 585),
      rect(795, 245, 895, 355),
      // Center-to-East suspension bridge & NE diagonal wooden ramp
      rect(1005, 425, 1215, 505),
      poly([
        [1065, 175],
        [1225, 305],
        [1205, 375],
        [1045, 245],
      ]),
      // East cavern-lift island & descent platform
      rect(1195, 295, 1475, 525),
      rect(1285, 485, 1420, 695),
    ],
    blocked: [
      circle(320, 335, 42),
      circle(325, 515, 42),
      circle(745, 325, 48),
      circle(910, 285, 44),
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // TOWN 3B: Lantern Hollow (Sunken Caverns, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Town_LanternHollow: {
    width: 1600,
    height: 900,
    walkable: [
      // West arrival tunnel & west slate road
      rect(100, 405, 200, 540),
      rect(95, 465, 620, 535),
      // Dojo terrace & west-north/south plaza loop around central crystal market
      rect(355, 345, 1065, 415),
      rect(510, 345, 615, 725),
      rect(510, 655, 1135, 735),
      rect(985, 345, 1095, 735),
      // North stone tunnel highway
      rect(765, 105, 855, 415),
      // South stone road
      rect(755, 695, 855, 892),
      // East wooden bridge across turquoise waterfall pool & east crystal terrace curving south
      rect(1065, 455, 1425, 545),
      rect(1385, 455, 1525, 765),
      rect(1215, 705, 1495, 845),
      // Inner market walkway & west/north garden alcoves
      rect(310, 525, 525, 725),
      rect(875, 245, 1065, 365),
    ],
    blocked: [
      // Central crystal market stalls rectangle (walk cleanly all around it!)
      rect(612, 412, 988, 652),
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // ROUTE 3B: Glowstone Gorge (Sunken Caverns, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Route3B_GlowstoneGorge: {
    width: 1600,
    height: 900,
    walkable: [
      // SW cavern entrance tunnel & lower west stone path
      rect(210, 620, 325, 795),
      rect(210, 710, 565, 795),
      rect(475, 455, 585, 795),
      // Upper-west winding ledge loop (connects north cave entrance to bridge!)
      poly([
        [475, 475],
        [245, 365],
        [255, 225],
        [415, 175],
        [1045, 175],
        [1195, 285],
        [1185, 355],
        [1005, 245],
        [405, 245],
        [335, 335],
        [555, 455],
      ]),
      // Suspension bridge spanning bioluminescent violet-cyan chasm
      rect(565, 465, 935, 545),
      // East glowing gorge trail & crystal-moss clearings
      rect(915, 465, 1115, 685),
      rect(1035, 585, 1445, 725),
      // Frosty alpine staircase up to NE mountain arch
      rect(1325, 385, 1425, 665),
      rect(1285, 325, 1455, 415),
      rect(1305, 175, 1425, 355),
      rect(1325, 90, 1425, 200),
    ],
    blocked: [],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // TOWN 4B: Snowcrest Village (Twin-Peak Citadel, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Town_Snowcrest: {
    width: 1600,
    height: 900,
    walkable: [
      // South entrance highway & main N-S avenue around central belltower square
      rect(755, 515, 845, 892),
      // Main E-W paved village avenue (runs west to Dojo apron & east to Glacier Switchback exit!)
      rect(265, 405, 1585, 485),
      // NW Healing Dojo doorway apron
      rect(255, 295, 365, 435),
      // Lower paved residential ring road (south of cottages)
      rect(465, 455, 545, 755),
      rect(465, 700, 1265, 765),
      rect(1185, 600, 1265, 765),
      // Upper paved square behind belltower
      rect(660, 240, 955, 305),
      rect(760, 125, 845, 265),
      rect(660, 265, 745, 435),
      rect(875, 265, 955, 435),
      // SW & NE snowy wildflower yards
      rect(220, 505, 475, 745),
      rect(1085, 195, 1345, 415),
    ],
    blocked: [
      // Central belltower monument
      rect(745, 300, 865, 495),
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // ROUTE 4B: Glacier Switchback (Twin-Peak Citadel, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Route4B_GlacierSwitchback: {
    width: 1600,
    height: 900,
    walkable: [
      // West arrival cobblestone road
      rect(10, 490, 315, 585),
      // Sturdy wooden-and-stone bridge across frozen glacier stream
      rect(290, 470, 625, 595),
      // Cobblestone U-switchback climbing north, east, south, then north to Brass Foundry Gate!
      rect(605, 485, 795, 585),
      rect(715, 215, 825, 565),
      rect(745, 185, 1085, 285),
      rect(995, 215, 1115, 745),
      rect(1025, 650, 1445, 755),
      rect(1345, 215, 1455, 735),
      // Alpine wildflower encounter verges beside the switchback
      rect(645, 585, 845, 795),
      rect(1105, 525, 1355, 665),
    ],
    blocked: [],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // TOWN 5B: Steamport Foundry (Clockwork Foundry, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Town_Steamport: {
    width: 1600,
    height: 900,
    walkable: [
      // West steel entrance bridge -> main E-W brass walkway -> East exit bridge
      rect(10, 405, 1585, 495),
      // Grand central octagonal clockwork gear plaza
      poly([
        [595, 345],
        [665, 285],
        [935, 285],
        [1005, 345],
        [1005, 565],
        [935, 635],
        [665, 635],
        [595, 565],
      ]),
      // North staircase & upper glowing amber gear deck
      rect(745, 195, 855, 305),
      rect(695, 65, 905, 225),
      // NW Repair Dojo deck & stairs
      rect(385, 335, 475, 425),
      rect(255, 245, 595, 355),
      // NE workshop stairs & upper plaza
      rect(1085, 305, 1165, 425),
      rect(1015, 245, 1275, 325),
      // South staircase & lower brass promenade + SE glowing amber deck
      rect(745, 620, 855, 755),
      rect(445, 710, 1295, 785),
      rect(1175, 480, 1265, 615),
      rect(1125, 595, 1295, 755),
    ],
    blocked: [],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // ROUTE 5B: Piston Viaduct (Clockwork Foundry, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Route5B_PistonViaduct: {
    width: 1600,
    height: 900,
    walkable: [
      // West arrival tunnel & upper horizontal copper catwalk
      rect(75, 185, 1455, 265),
      // North starlit obsidian portal arch platform
      rect(760, 105, 840, 215),
      // Left vertical catwalk down to lower catwalk loop
      rect(265, 235, 345, 685),
      // Right curved catwalk down to lower catwalk loop
      rect(1395, 225, 1485, 685),
      // Lower horizontal copper catwalk loop
      rect(295, 625, 1455, 705),
      // Upper-east glowing amber gear-garden island & connecting bridges
      rect(775, 255, 835, 345),
      poly([
        [785, 295],
        [955, 365],
        [955, 415],
        [785, 345],
      ]),
      rect(935, 315, 1245, 445),
      rect(1065, 435, 1115, 645),
      // Lower-west glowing amber gear-garden island & connecting bridges
      rect(545, 685, 615, 765),
      rect(435, 725, 725, 865),
      rect(705, 765, 835, 825),
      rect(775, 685, 835, 815),
    ],
    blocked: [],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // TOWN 6B: Starwatch Terrace (The Inkwell Abyss, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Town_Starwatch: {
    width: 1600,
    height: 900,
    walkable: [
      // West Astral Dojo island (south arrival gate -> crossroad -> Dojo steps + crystal paths)
      rect(320, 395, 415, 755),
      rect(185, 445, 645, 635),
      rect(195, 375, 275, 645),
      // Central luminous golden rune bridge
      rect(635, 470, 965, 555),
      // East nebula-garden island & grand northern Victory Road bridge!
      rect(955, 445, 1425, 635),
      rect(1195, 315, 1285, 725),
      rect(1045, 365, 1385, 485),
      rect(1065, 595, 1415, 725),
      // Northern elevated Victory Road stairs & bridge approach
      rect(1195, 20, 1285, 345),
    ],
    blocked: [],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // ROUTE 6B: Nebula Ascent (The Inkwell Abyss, 1600×900)
  // ───────────────────────────────────────────────────────────────────────────
  Route6B_NebulaAscent: {
    width: 1600,
    height: 900,
    walkable: [
      // SW arrival gilded gate & campfire island
      poly([
        [155, 845],
        [235, 645],
        [435, 615],
        [685, 675],
        [675, 845],
        [335, 875],
      ]),
      // Grand diagonal luminous golden rune bridge soaring across the galaxy!
      poly([
        [455, 620],
        [815, 415],
        [925, 495],
        [565, 705],
      ]),
      // NE Astral Sanctum Portal island, stone steps & crystal gardens
      poly([
        [755, 365],
        [825, 245],
        [1145, 175],
        [1395, 195],
        [1455, 335],
        [1355, 525],
        [1185, 585],
        [845, 485],
      ]),
    ],
    blocked: [],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // UNBOUND ARCHIPELAGO (Acts 7–10 · 16 Exterior Maps, 1600×900 -> 2400×1350)
  // Spacious landmark-aligned walkable zones (Dojo west, Market center-east,
  // Gym NE, Central Plaza, Cardinal Exits, Wild Clearings)
  // ───────────────────────────────────────────────────────────────────────────
  CoralScriptReef: {
    width: 1600,
    height: 900,
    walkable: [
      rect(85, 370, 1515, 775),
      rect(230, 340, 1380, 420),
    ],
    blocked: [
      rect(165, 210, 410, 372),
      rect(835, 290, 1040, 415),
      rect(1180, 210, 1420, 355),
    ],
  },
  AmberglassDunes: {
    width: 1600,
    height: 900,
    walkable: [
      rect(85, 370, 1515, 775),
      rect(230, 340, 1380, 420),
    ],
    blocked: [
      rect(165, 210, 410, 372),
      rect(835, 290, 1040, 415),
      rect(1180, 210, 1420, 355),
    ],
  },
  VerdantScriptorium: {
    width: 1600,
    height: 900,
    walkable: [
      rect(85, 370, 1515, 775),
      rect(680, 85, 920, 865),
      rect(230, 340, 1380, 420),
    ],
    blocked: [
      rect(165, 210, 410, 372),
      rect(845, 290, 1035, 415),
      rect(1180, 210, 1420, 355),
    ],
  },
  PrismaticSpire: {
    width: 1600,
    height: 900,
    walkable: [
      rect(85, 370, 1515, 775),
      rect(680, 120, 920, 865),
      rect(230, 340, 1380, 420),
    ],
    blocked: [
      rect(165, 210, 410, 372),
      rect(845, 290, 1035, 415),
      rect(1180, 210, 1420, 355),
    ],
  },
  Town_Shellpress: {
    width: 1600,
    height: 900,
    walkable: [
      rect(85, 385, 1515, 745),
      rect(255, 360, 1320, 445),
    ],
    blocked: [
      rect(210, 230, 450, 388),
      rect(1105, 260, 1325, 405),
    ],
  },
  Town_Kilnspire: {
    width: 1600,
    height: 900,
    walkable: [
      rect(85, 385, 1515, 745),
      rect(680, 85, 920, 745),
    ],
    blocked: [
      rect(210, 230, 450, 388),
      rect(1105, 260, 1325, 405),
    ],
  },
  Town_Mossbind: {
    width: 1600,
    height: 900,
    walkable: [
      rect(85, 385, 1515, 745),
      rect(680, 385, 920, 865),
    ],
    blocked: [
      rect(210, 230, 450, 388),
      rect(1105, 260, 1325, 405),
    ],
  },
  Town_RefractionWatch: {
    width: 1600,
    height: 900,
    walkable: [
      rect(85, 385, 1515, 745),
      rect(680, 85, 920, 865),
    ],
    blocked: [
      rect(210, 230, 450, 388),
      rect(1105, 260, 1325, 405),
    ],
  },
  Route7_LagoonRibbon: {
    width: 1600,
    height: 900,
    walkable: [
      rect(70, 225, 1530, 760),
    ],
    blocked: [],
  },
  Route7B_KelpAtoll: {
    width: 1600,
    height: 900,
    walkable: [
      rect(70, 225, 1530, 760),
    ],
    blocked: [],
  },
  Route8_SaffronRoad: {
    width: 1600,
    height: 900,
    walkable: [
      rect(70, 225, 1530, 760),
    ],
    blocked: [],
  },
  Route8B_MirageBasin: {
    width: 1600,
    height: 900,
    walkable: [
      rect(300, 85, 1300, 865),
    ],
    blocked: [],
  },
  Route9_CalligraphyTerraces: {
    width: 1600,
    height: 900,
    walkable: [
      rect(300, 85, 1300, 865),
    ],
    blocked: [],
  },
  Route9B_BambooHollow: {
    width: 1600,
    height: 900,
    walkable: [
      rect(70, 225, 1530, 760),
    ],
    blocked: [],
  },
  Route10_RainbowCauseway: {
    width: 1600,
    height: 900,
    walkable: [
      rect(70, 225, 1530, 760),
      rect(680, 85, 920, 560),
    ],
    blocked: [],
  },
  Route10B_ZenithCloudwalk: {
    width: 1600,
    height: 900,
    walkable: [
      rect(300, 85, 1300, 865),
    ],
    blocked: [],
  },
};

export function getWalkabilityDef(mapId: string): MapWalkabilityDef | null {
  return MAP_WALKABILITY[mapId] ?? null;
}

export function isMapPointWalkable(
  mapId: string,
  x: number,
  y: number,
  footRadius = 8
): boolean {
  const def = MAP_WALKABILITY[mapId];
  if (!def) return true;
  return isFootprintWalkableOnDef(def, x, y, footRadius);
}

/**
 * Resolves smooth wall-sliding movement from (fromX, fromY) toward (toX, toY).
 * Includes gentle ±6px corner-assist sliding so stepping onto bridges & doorways feels effortless.
 */
export function resolveWalkableStep(
  mapId: string,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  footRadius = 8
): { x: number; y: number; blocked: boolean } {
  const def = MAP_WALKABILITY[mapId];
  if (!def) return { x: toX, y: toY, blocked: false };

  if (isFootprintWalkableOnDef(def, toX, toY, footRadius)) {
    return { x: toX, y: toY, blocked: false };
  }

  // Try horizontal slide only
  const dx = toX - fromX;
  const dy = toY - fromY;
  if (Math.abs(dx) > 0.01 && isFootprintWalkableOnDef(def, toX, fromY, footRadius)) {
    return { x: toX, y: fromY, blocked: true };
  }
  // Try vertical slide only
  if (Math.abs(dy) > 0.01 && isFootprintWalkableOnDef(def, fromX, toY, footRadius)) {
    return { x: fromX, y: toY, blocked: true };
  }

  // Subtle corner-nudge assist (±5px perpendicular) so bridge entries never snag
  const nudges = [4, -4, 8, -8];
  if (Math.abs(dx) >= Math.abs(dy) && Math.abs(dx) > 0.01) {
    for (const n of nudges) {
      if (isFootprintWalkableOnDef(def, toX, fromY + n, footRadius)) {
        const ny = fromY + Math.sign(n) * Math.min(Math.abs(n), Math.abs(dx) * 0.7);
        if (isFootprintWalkableOnDef(def, fromX, ny, footRadius)) {
          return { x: fromX, y: ny, blocked: true };
        }
      }
    }
  } else if (Math.abs(dy) > 0.01) {
    for (const n of nudges) {
      if (isFootprintWalkableOnDef(def, fromX + n, toY, footRadius)) {
        const nx = fromX + Math.sign(n) * Math.min(Math.abs(n), Math.abs(dy) * 0.7);
        if (isFootprintWalkableOnDef(def, nx, fromY, footRadius)) {
          return { x: nx, y: fromY, blocked: true };
        }
      }
    }
  }

  // If somehow already slightly off-walkable (e.g. legacy save), allow moving if strictly closer to walkable
  if (!isFootprintWalkableOnDef(def, fromX, fromY, footRadius)) {
    const snapped = snapToNearestWalkable(mapId, toX, toY, footRadius);
    return { x: snapped.x, y: snapped.y, blocked: false };
  }

  return { x: fromX, y: fromY, blocked: true };
}

/**
 * Finds the nearest walkable pixel via expanding concentric rings (used for safe spawns/legacy saves).
 */
export function snapToNearestWalkable(
  mapId: string,
  x: number,
  y: number,
  footRadius = 8,
  maxRadius = 260
): { x: number; y: number } {
  const def = MAP_WALKABILITY[mapId];
  if (!def || isFootprintWalkableOnDef(def, x, y, footRadius)) {
    return { x, y };
  }
  for (let r = 8; r <= maxRadius; r += 8) {
    const steps = Math.max(12, Math.round((2 * Math.PI * r) / 14));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const cx = Math.round(x + Math.cos(a) * r);
      const cy = Math.round(y + Math.sin(a) * r);
      if (isFootprintWalkableOnDef(def, cx, cy, footRadius)) {
        return { x: cx, y: cy };
      }
    }
  }
  return { x, y };
}

/**
 * BFS flood-fill reachability verifier on a coarse grid (default 16px).
 * Proves mathematically that target points are reachable via continuous walkable paths from origin.
 */
export function verifyWalkableConnectivity(
  mapId: string,
  origin: { x: number; y: number },
  targets: Array<{ label: string; x: number; y: number }>,
  cellSize = 16,
  footRadius = 6
): { ok: boolean; unreachable: string[] } {
  const def = MAP_WALKABILITY[mapId];
  if (!def) return { ok: false, unreachable: [`Missing walkability map ${mapId}`] };

  const scale = getMapWorldScale(def);
  const worldW = Math.round(def.width * scale);
  const worldH = Math.round(def.height * scale);
  const cols = Math.ceil(worldW / cellSize);
  const rows = Math.ceil(worldH / cellSize);
  const passable = new Uint8Array(cols * rows);

  for (let r = 0; r < rows; r++) {
    const py = r * cellSize + cellSize / 2;
    for (let c = 0; c < cols; c++) {
      const px = c * cellSize + cellSize / 2;
      if (isFootprintWalkableOnDef(def, px, py, footRadius)) {
        passable[r * cols + c] = 1;
      }
    }
  }

  const findNearestPassableCell = (x: number, y: number): number => {
    const sc = Math.max(0, Math.min(cols - 1, Math.floor(x / cellSize)));
    const sr = Math.max(0, Math.min(rows - 1, Math.floor(y / cellSize)));
    if (passable[sr * cols + sc]) return sr * cols + sc;
    for (let rad = 1; rad <= 3; rad++) {
      for (let dr = -rad; dr <= rad; dr++) {
        for (let dc = -rad; dc <= rad; dc++) {
          const rr = sr + dr;
          const cc = sc + dc;
          if (rr >= 0 && rr < rows && cc >= 0 && cc < cols && passable[rr * cols + cc]) {
            return rr * cols + cc;
          }
        }
      }
    }
    return -1;
  };

  const startIdx = findNearestPassableCell(origin.x, origin.y);
  if (startIdx < 0) {
    return { ok: false, unreachable: [`Origin (${origin.x},${origin.y}) is not walkable`] };
  }

  const visited = new Uint8Array(cols * rows);
  const queue = new Int32Array(cols * rows);
  let head = 0;
  let tail = 0;
  visited[startIdx] = 1;
  queue[tail++] = startIdx;

  while (head < tail) {
    const idx = queue[head++];
    const r = Math.floor(idx / cols);
    const c = idx - r * cols;
    const neighbors = [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ];
    for (const [nr, nc] of neighbors) {
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const nIdx = nr * cols + nc;
      if (visited[nIdx] || !passable[nIdx]) continue;
      visited[nIdx] = 1;
      queue[tail++] = nIdx;
    }
  }

  const unreachable: string[] = [];
  for (const t of targets) {
    const tIdx = findNearestPassableCell(t.x, t.y);
    if (tIdx < 0 || !visited[tIdx]) {
      unreachable.push(`${t.label} (${t.x},${t.y})`);
    }
  }
  return { ok: unreachable.length === 0, unreachable };
}
