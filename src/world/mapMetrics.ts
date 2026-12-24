/**
 * Universal Glyphkin Map & Sprite Scale Metrics (Phase 0 Standard)
 *
 * Ensures crisp integer/pixel-snapped proportions between 64x64 LPC Revised
 * Boy/Girl Trainers, Adult NPCs/Scribe Masters, 64x64 Glyphkin monsters,
 * 48x48 tile paths, doorway/bridge clearances, and 22x14 ankle foot-box colliders.
 */

/** Canonical world tile grid unit (48x48 px = 1.5x wider than cramped 32px tiles) */
export const TILE_SIZE_PX = 48;

/** Native LPC Revised frame cell size */
export const LPC_FRAME_SIZE_PX = 64;

/** Grounded foot baseline inside every 64x64 LPC & monster frame (y = 58 -> anchor 0.90625) */
export const FOOT_BASELINE_Y = 58;
export const SPRITE_ORIGIN_X = 0.5;
export const SPRITE_ORIGIN_Y = FOOT_BASELINE_Y / LPC_FRAME_SIZE_PX; // ~0.90625

/**
 * Ankle Foot-Box Collider Standard (strictly 22x14 px centered on ankles,
 * offsetX: 21, offsetY: 46 inside the 64x64 frame — NEVER the full 64x64 box).
 */
export const ANKLE_COLLIDER = {
  width: 22,
  height: 14,
  halfWidth: 11,
  halfHeight: 7,
  offsetX: 21,
  offsetY: 46,
  /** Vertical offset from foot baseline (y=58) to center of ankle box (y=53) */
  centerOffsetY: -5,
} as const;

/** In-World Display Scales (crisp ratio against 64x64 monsters) */
export const WORLD_SPRITE_SCALES = {
  /** Playable Boy/Girl Trainer (Child/Teen LPC base, ~38-42px figure in 64x64 cell) */
  playerTrainer: 1.0,
  /** Adult NPCs & Scribe Masters (Adult LPC base, ~48-52px figure in 64x64 cell) */
  adultNpc: 1.0,
  /** Following lead Glyphkin in Overworld (48-56px visual size from 64x64 atlas) */
  followerGlyphkin: 0.84,
  /** Wild Overworld Glyphkin (48-56px visual size) */
  wildGlyphkin: 0.85,
  /** Alpha wild Overworld Glyphkin (~72px visual size) */
  alphaGlyphkin: 1.125,
  /** Trail Map crisp integer-snapped trainer scale (48x48 visual size) */
  trailMapTrainer: 0.75,
  /** Trail Map tiny following Glyphkin scale */
  trailMapFollower: 0.56,
  /** BattleScene heroic monster scale range (160-192px) */
  battleMonsterLead: 3.0,
  battleMonsterSupport: 2.5,
} as const;

/** Minimum Map Clearance & Spacing Standards (in world pixels) */
export const MAP_CLEARANCES = {
  /** Minimum walkable width for dirt footpaths, stepping-stone lanes & creek bridges (>= 2.5 tiles) */
  minPathWidthPx: Math.round(TILE_SIZE_PX * 2.5), // 120px
  preferredBridgeWidthPx: TILE_SIZE_PX * 3, // 144px
  /** Minimum clear doorway & porch apron width */
  minDoorwayClearWidthPx: TILE_SIZE_PX * 2, // 96px
  /** Minimum center-to-center spacing between interactive Sanctuary stations */
  minStationSpacingPx: 160,
  /** Anti-block exclusion buffer around bridges, doorways, and narrow trail necks */
  patrolExclusionBufferPx: 96,
  /** Chamfered corner-slide probe distance when grazing posts/fences/rocks */
  cornerSlideMaxNudgePx: 14,
  /** Minimum spacing between Roguelite Trail Map node medallions */
  minTrailNodeSpacingPx: 130,
  /** Follower trailing distance behind trainer & A* recovery threshold */
  followerTrailDistPx: 44,
  followerAstarRecoveryDistPx: 140,
} as const;

/** Movement speeds (px/sec) */
export const MOVEMENT_SPEEDS = {
  walkPxPerSec: 235,
  runPxPerSec: 340, // Hold Shift for LPC run animation
  clickWalkPxPerSec: 255,
  trailWalkPxPerSec: 210,
} as const;
