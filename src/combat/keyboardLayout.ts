import type { KeyboardLayoutId } from '../types';

export interface KeyboardLayoutSpec {
  id: KeyboardLayoutId;
  label: string;
  shortLabel: string;
  homeRowLabel: string;
  description: string;
  /** Physical 10 home-row keys left-to-right (L-Pinky .. L-Index-Reach, R-Index-Reach .. R-Pinky) */
  homeRow: readonly [string, string, string, string, string, string, string, string, string, string];
  /** Physical 10 top-row keys left-to-right */
  topRow: readonly [string, string, string, string, string, string, string, string, string, string];
  /** Physical 10 bottom-row keys left-to-right */
  bottomRow: readonly [string, string, string, string, string, string, string, string, string, string];
  /** Curated kid-friendly starter vocabulary playable purely on this layout's physical Home Row */
  homeRowStarterWords: readonly string[];
  /** Curated vocabulary emphasizing this layout's physical Top Row + Home Row */
  topRowWords: readonly string[];
  /** Curated vocabulary emphasizing this layout's physical Bottom Row + Home Row */
  bottomRowWords: readonly string[];
}

export const KEYBOARD_LAYOUT_ORDER: readonly KeyboardLayoutId[] = [
  'qwerty',
  'azerty',
  'qwertz',
  'colemak',
  'dvorak',
] as const;

export const KEYBOARD_LAYOUTS: Record<KeyboardLayoutId, KeyboardLayoutSpec> = {
  qwerty: {
    id: 'qwerty',
    label: 'QWERTY (US / UK)',
    shortLabel: 'QWERTY',
    homeRowLabel: 'A S D F · J K L ;',
    description: 'Standard US/UK physical touch-typing layout.',
    homeRow: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
    topRow: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    bottomRow: ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
    homeRowStarterWords: [
      'ash', 'ask', 'all', 'add', 'sad', 'salad', 'salsa', 'sash', 'dash', 'dad',
      'flash', 'flask', 'fall', 'flag', 'glad', 'glass', 'gala', 'half', 'hall', 'had',
      'lad', 'lag', 'lash', 'jag', 'jak', 'kale', 'alfa', 'saga', 'slash', 'shelf',
    ],
    topRowWords: [
      'quill', 'quiet', 'quest', 'tower', 'tree', 'plume', 'power', 'spire', 'swift',
      'water', 'write', 'route', 'outer', 'upper', 'poet', 'piper', 'equity', 'rope',
    ],
    bottomRowWords: [
      'zinc', 'cavern', 'magma', 'cabin', 'crumb', 'marble', 'bronze', 'vault', 'anvil',
      'vivid', 'civic', 'mimic', 'zest', 'maxim', 'box', 'buzz', 'climb', 'blossom',
    ],
  },
  azerty: {
    id: 'azerty',
    label: 'AZERTY (FR / BE)',
    shortLabel: 'AZERTY',
    homeRowLabel: 'Q S D F · J K L M',
    description: 'French/Belgian home row with adapted starter words.',
    homeRow: ['q', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'm'],
    topRow: ['a', 'z', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    bottomRow: ['w', 'x', 'c', 'v', 'b', 'n', ',', ';', ':', '!'],
    homeRowStarterWords: [
      'milk', 'film', 'silk', 'mild', 'slim', 'skid', 'dish', 'fish', 'kids', 'lids',
      'slid', 'gild', 'grid', 'hill', 'mill', 'fill', 'skill', 'high', 'sigh', 'digs',
      'figs', 'jigs', 'mids', 'dims', 'hims', 'glim', 'shim', 'skims', 'films', 'silks',
    ],
    topRowWords: [
      'azure', 'zephyr', 'quartz', 'topaz', 'opera', 'poet', 'party', 'prize', 'paper',
      'spire', 'tower', 'route', 'water', 'write', 'quiet', 'tree', 'pure', 'riot',
    ],
    bottomRowWords: [
      'wagon', 'wax', 'woven', 'cabin', 'civic', 'vivid', 'bronze', 'crumb', 'anvil',
      'climb', 'crown', 'brown', 'dawn', 'lawn', 'fawn', 'box', 'next', 'vixen',
    ],
  },
  qwertz: {
    id: 'qwertz',
    label: 'QWERTZ (DE / CH)',
    shortLabel: 'QWERTZ',
    homeRowLabel: 'A S D F · J K L ; (Z/Y)',
    description: 'Central European layout with Z on top row & Y on bottom.',
    homeRow: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
    topRow: ['q', 'w', 'e', 'r', 't', 'z', 'u', 'i', 'o', 'p'],
    bottomRow: ['y', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '-'],
    homeRowStarterWords: [
      'ash', 'ask', 'all', 'add', 'sad', 'salad', 'salsa', 'sash', 'dash', 'dad',
      'flash', 'flask', 'fall', 'flag', 'glad', 'glass', 'gala', 'half', 'hall', 'had',
      'lad', 'lag', 'lash', 'kale', 'alfa', 'saga', 'slash', 'shall', 'falls', 'halls',
    ],
    topRowWords: [
      'quartz', 'zero', 'zest', 'zipper', 'zone', 'tower', 'spire', 'plume', 'power',
      'quiet', 'quest', 'water', 'write', 'route', 'upper', 'poet', 'prize', 'topaz',
    ],
    bottomRowWords: [
      'yarn', 'yawn', 'yacht', 'cyber', 'cavern', 'cabin', 'marble', 'crumb', 'vivid',
      'civic', 'anvil', 'box', 'climb', 'ruby', 'ebony', 'onyx', 'myths', 'hymn',
    ],
  },
  colemak: {
    id: 'colemak',
    label: 'Colemak',
    shortLabel: 'COLEMAK',
    homeRowLabel: 'A R S T · N E I O',
    description: 'Ergonomic rolling home row with T & N index anchors.',
    homeRow: ['a', 'r', 's', 't', 'd', 'h', 'n', 'e', 'i', 'o'],
    topRow: ['q', 'w', 'f', 'p', 'g', 'j', 'l', 'u', 'y', ';'],
    bottomRow: ['z', 'x', 'c', 'v', 'b', 'k', 'm', ',', '.', '/'],
    homeRowStarterWords: [
      'star', 'start', 'stone', 'shine', 'share', 'short', 'shirt', 'shore', 'north', 'earth',
      'heart', 'train', 'trade', 'trend', 'stand', 'sand', 'hand', 'hard', 'heard', 'near',
      'neat', 'note', 'tone', 'rose', 'rise', 'ride', 'tide', 'side', 'ash', 'dash',
    ],
    topRowWords: [
      'joyful', 'plume', 'fluffy', 'gulf', 'gulp', 'pulp', 'full', 'pull', 'lull', 'wolf',
      'flow', 'glow', 'flying', 'playful', 'quill', 'quiet', 'group', 'fruit', 'flute',
    ],
    bottomRowWords: [
      'brick', 'brook', 'cloak', 'clock', 'spark', 'mark', 'bark', 'creek', 'crumb', 'cabin',
      'magic', 'music', 'mimic', 'civic', 'vivid', 'blaze', 'bronze', 'zinc', 'vault',
    ],
  },
  dvorak: {
    id: 'dvorak',
    label: 'Dvorak',
    shortLabel: 'DVORAK',
    homeRowLabel: 'A O E U · H T N S',
    description: 'Alternating-hand layout with vowels on left home row.',
    homeRow: ['a', 'o', 'e', 'u', 'i', 'd', 'h', 't', 'n', 's'],
    topRow: ["'", ',', '.', 'p', 'y', 'f', 'g', 'c', 'r', 'l'],
    bottomRow: [';', 'q', 'j', 'k', 'x', 'b', 'm', 'w', 'v', 'z'],
    homeRowStarterWords: [
      'sun', 'stone', 'shine', 'shout', 'sound', 'south', 'house', 'hound', 'hand', 'sand',
      'stand', 'stout', 'sheet', 'shoot', 'shade', 'stead', 'toast', 'coast', 'tune', 'tone',
      'note', 'neat', 'nest', 'east', 'seat', 'heat', 'head', 'tide', 'side', 'ash',
    ],
    topRowWords: [
      'crystal', 'craft', 'crest', 'coral', 'clover', 'clear', 'cliff', 'cloud', 'grace',
      'glory', 'griffin', 'lyric', 'pearl', 'plume', 'floral', 'frost', 'flame', 'flyer',
    ],
    bottomRowWords: [
      'breeze', 'bronze', 'blaze', 'bloom', 'beam', 'warm', 'wave', 'woven', 'velvet',
      'vivid', 'vault', 'jewel', 'jade', 'joke', 'keen', 'keep', 'quest', 'quiz', 'zinc',
    ],
  },
};

const FINGER_NAMES_10: readonly [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
] = [
  'Left Pinky',
  'Left Ring',
  'Left Middle',
  'Left Index',
  'Left Index (Inner)',
  'Right Index (Inner)',
  'Right Index',
  'Right Middle',
  'Right Ring',
  'Right Pinky',
];

const NUMBER_ROW_CHARS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] as const;
const SHIFTED_NUMBER_SYMBOLS: Record<string, number> = {
  '!': 0,
  '@': 1,
  '#': 2,
  '$': 3,
  '%': 4,
  '^': 5,
  '&': 6,
  '*': 7,
  '(': 8,
  ')': 9,
};

export function normalizeKeyboardLayout(raw: unknown): KeyboardLayoutId {
  if (
    raw === 'qwerty' ||
    raw === 'azerty' ||
    raw === 'qwertz' ||
    raw === 'colemak' ||
    raw === 'dvorak'
  ) {
    return raw;
  }
  return 'qwerty';
}

export interface FingerGuideHint {
  keyDisplay: string;
  fingerLabel: string;
  hand: 'left' | 'right' | 'thumb';
  rowLabel: 'Home Row' | 'Top Row' | 'Bottom Row' | 'Number Row' | 'Spacebar' | 'Symbol Edge';
  shiftHint?: string;
  anchorKey?: string;
  summary: string;
}

/**
 * Resolves exact physical finger, row, home-row anchor reference, and opposing-hand Shift advice
 * for any target character on the player's chosen keyboard layout.
 */
export function getFingerGuideForChar(
  expectedChar: string,
  layoutId: KeyboardLayoutId = 'qwerty'
): FingerGuideHint {
  const layout = KEYBOARD_LAYOUTS[normalizeKeyboardLayout(layoutId)];
  const ch = expectedChar[0] ?? ' ';

  if (ch === ' ') {
    return {
      keyDisplay: 'SPACE',
      fingerLabel: 'Thumb',
      hand: 'thumb',
      rowLabel: 'Spacebar',
      summary: 'SPACE · Tap gently with either Thumb',
    };
  }

  const isUpperLetter = ch !== ch.toLowerCase() && ch === ch.toUpperCase();
  const baseChar = isUpperLetter ? ch.toLowerCase() : ch;

  const findCol = (row: readonly string[]): number => row.indexOf(baseChar);

  const homeIdx = findCol(layout.homeRow);
  const topIdx = homeIdx < 0 ? findCol(layout.topRow) : -1;
  const botIdx = homeIdx < 0 && topIdx < 0 ? findCol(layout.bottomRow) : -1;
  const numIdx =
    homeIdx < 0 && topIdx < 0 && botIdx < 0
      ? NUMBER_ROW_CHARS.indexOf(baseChar as (typeof NUMBER_ROW_CHARS)[number])
      : -1;
  const symNumIdx =
    homeIdx < 0 && topIdx < 0 && botIdx < 0 && numIdx < 0
      ? (SHIFTED_NUMBER_SYMBOLS[ch] ?? -1)
      : -1;

  let col = -1;
  let rowLabel: FingerGuideHint['rowLabel'] = 'Symbol Edge';
  let needsShift = isUpperLetter;

  if (homeIdx >= 0) {
    col = homeIdx;
    rowLabel = 'Home Row';
  } else if (topIdx >= 0) {
    col = topIdx;
    rowLabel = 'Top Row';
  } else if (botIdx >= 0) {
    col = botIdx;
    rowLabel = 'Bottom Row';
  } else if (numIdx >= 0) {
    col = numIdx;
    rowLabel = 'Number Row';
  } else if (symNumIdx >= 0) {
    col = symNumIdx;
    rowLabel = 'Number Row';
    needsShift = true;
  }

  const keyDisplay = ch.toUpperCase();

  if (col >= 0 && col < 10) {
    const fingerLabel = FINGER_NAMES_10[col];
    const hand: 'left' | 'right' = col <= 4 ? 'left' : 'right';
    const anchorCol = col === 4 ? 3 : col === 5 ? 6 : col;
    const anchorKey = (layout.homeRow[anchorCol] ?? 'f').toUpperCase();
    const shiftHint = needsShift
      ? hand === 'left'
        ? 'Hold Right Shift'
        : 'Hold Left Shift'
      : undefined;
    const shiftPrefix = shiftHint ? `${shiftHint} + ` : '';
    const anchorNote =
      rowLabel === 'Home Row' && (col === 3 || col === 6)
        ? 'Homing Key'
        : rowLabel === 'Home Row'
          ? 'Home Row'
          : `${rowLabel} from ${anchorKey}`;
    return {
      keyDisplay,
      fingerLabel,
      hand,
      rowLabel,
      shiftHint,
      anchorKey,
      summary: `${shiftPrefix}${fingerLabel} → [${keyDisplay}] (${anchorNote})`,
    };
  }

  // Edge punctuation (-, =, [, ], ', ?, etc.) defaults cleanly to Right Pinky
  const requiresShiftEdge = ch === '?' || ch === ':' || ch === '"' || ch === '_' || ch === '+';
  const shiftHint = requiresShiftEdge ? 'Hold Left Shift' : undefined;
  return {
    keyDisplay,
    fingerLabel: 'Right Pinky',
    hand: 'right',
    rowLabel: 'Symbol Edge',
    shiftHint,
    summary: `${shiftHint ? `${shiftHint} + ` : ''}Right Pinky → [${keyDisplay}] (Outer Punctuation)`,
  };
}

export type PhysicalRowTier = 'home' | 'top' | 'bottom' | null;

export function classifyPackRowTier(packId: string): PhysicalRowTier {
  const id = packId.trim().toLowerCase();
  if (id === 'home_row' || id === 'sub_1a' || id === 'sub_1b') return 'home';
  if (id === 'home_plus_vowels' || id === 'sub_1c' || id === 'top_row' || id.startsWith('sub_2')) {
    return 'top';
  }
  if (id === 'bottom_row' || id.startsWith('sub_3')) return 'bottom';
  return null;
}

/**
 * Returns layout-native practice words for physical row packs when the learner uses a non-QWERTY
 * physical keyboard (AZERTY, QWERTZ, Colemak, Dvorak), plus filters existing pack words that fit
 * the layout's unlocked physical rows.
 */
export function getLayoutAdaptedPool(
  packIds: readonly string[],
  rawCandidates: readonly string[],
  layoutId: KeyboardLayoutId = 'qwerty'
): string[] {
  const norm = normalizeKeyboardLayout(layoutId);
  if (norm === 'qwerty') return [...rawCandidates];

  const spec = KEYBOARD_LAYOUTS[norm];
  let tier: PhysicalRowTier = null;
  for (const pid of packIds) {
    const t = classifyPackRowTier(pid);
    if (t) {
      tier = t;
      break;
    }
  }
  if (!tier) return [...rawCandidates];

  const homeSet = new Set<string>(spec.homeRow);
  const topSet = new Set<string>([...spec.homeRow, ...spec.topRow]);
  const bottomSet = new Set<string>([...spec.homeRow, ...spec.bottomRow, 'e', 'i', 'o', 'a', 'u']);

  const allowedSet = tier === 'home' ? homeSet : tier === 'top' ? topSet : bottomSet;
  const matchingFromPack = rawCandidates.filter((w) => {
    const lower = w.toLowerCase();
    for (const c of lower) {
      if (!allowedSet.has(c)) return false;
    }
    return true;
  });

  const curated =
    tier === 'home'
      ? spec.homeRowStarterWords
      : tier === 'top'
        ? [...spec.topRowWords, ...spec.homeRowStarterWords]
        : [...spec.bottomRowWords, ...spec.homeRowStarterWords];

  const merged = Array.from(new Set([...matchingFromPack, ...curated]));
  return merged.length > 0 ? merged : [...rawCandidates];
}
