#!/usr/bin/env node
/**
 * Appends the 16 Unbound Archipelago Word Packs (Acts 7-10 + Sub-Routes 7A-10C)
 * into src/data/dictionary.json cleanly and idempotently.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DICT_PATH = path.join(ROOT, 'src/data/dictionary.json');

const dict = JSON.parse(fs.readFileSync(DICT_PATH, 'utf8'));

function pack(id, name, keys, parry, shortW, medW, skillW, ember, tide, volt, terra, gloom, combo) {
  return {
    id,
    name,
    keys,
    parry,
    short: shortW,
    medium: medW,
    skill: skillW,
    skill_ember: ember,
    skill_tide: tide,
    skill_volt: volt,
    skill_terra: terra,
    skill_gloom: gloom,
    synergy_combo: combo,
  };
}

const NEW_PACKS = {
  // ── ACT 7: CORAL-SCRIPT REEF (Punctuation & Contractions) ───────────────
  coral_punctuation: pack(
    'coral_punctuation',
    'Coral-Script Reef · Punctuation & Contractions',
    ["'", ',', ':', ';', '!', '?'],
    ["can't", "don't", "won't", "it's", "we'll", "you're", "I'm", "let's", "that's", "here's", "who's", "he's", "she's", "we've", "they'd", "isn't"],
    ["ain't", "aren't", "can't", "don't", "hasn't", "haven't", "he'll", "here's", "I've", "isn't", "it'll", "let's", "ma'am", "o'clock", "she'd", "that's", "there's", "they'll", "wasn't", "we're", "what's", "who'll", "won't", "you'd"],
    ["couldn't", "didn't", "doesn't", "hadn't", "mustn't", "needn't", "oughtn't", "shan't", "shouldn't", "they're", "they've", "weren't", "what'll", "where's", "who've", "wouldn't", "you'll", "you've", "reef:tide", "kelp,coral", "wave:foam", "sail,wind", "pearl:shell", "ahoy!"],
    ["haven't", "couldn't", "shouldn't", "wouldn't", "sea-glass!", "high-tide!", "reef:surge", "coral,bloom", "harbor:bell", "atoll:drift", "anchor:drop", "tide:crest", "shell,pearl", "brine:spray", "nautilus!", "lighthouse!"],
    ["flare!", "scorch!", "ignite,", "cinder's", "spark's", "ember's", "lantern!", "hearth's"],
    ["tide's", "wave's", "surge!", "crest,", "coral's", "brine's", "lagoon!", "ripple's"],
    ["spark!", "bolt's", "flash,", "zapper's", "jolt!", "storm's", "current's", "arcing!"],
    ["reef's", "stone's", "shell's", "cliff,", "pebble's", "sand's", "anchor!", "bedrock's"],
    ["shade's", "mist's", "deep's", "ink's", "trench!", "shadow,", "velvet's", "dusk's"],
    ["tide's:crest", "coral,bloom!", "we'll:prevail", "don't:waver", "reef's:chorus", "star's:beacon", "ocean's:roar", "sail's:anthem"]
  ),
  sub_7a: pack(
    'sub_7a',
    'Route 7A · Lagoon Ribbon (Contractions)',
    ["'", 'a', 'e', 'n', 't', 's', 'l'],
    ["can't", "don't", "won't", "it's", "we'll", "let's", "I'm", "he's", "she's", "isn't", "we're", "you'd", "who's", "I'll", "he'd", "we've"],
    ["aren't", "can't", "don't", "hadn't", "hasn't", "he'll", "here's", "I've", "isn't", "it'd", "it'll", "let's", "she'll", "that's", "there's", "they'd", "wasn't", "we'd", "we'll", "we're", "what's", "who's", "won't", "you're"],
    ["couldn't", "didn't", "doesn't", "haven't", "mightn't", "mustn't", "needn't", "shouldn't", "they're", "they've", "weren't", "what'll", "where's", "who'll", "who've", "wouldn't", "you'll", "you've", "captain's", "harbor's", "lagoon's", "mariner's", "dolphin's", "seabird's"],
    ["couldn't", "shouldn't", "wouldn't", "didn't", "doesn't", "haven't", "weren't", "harbor's", "lagoon's", "sailor's", "tidepool's", "reef's", "beacon's", "anchor's", "compass's", "voyager's"],
    ["ember's", "flame's", "torch's", "lantern's", "beacon's", "flare's", "cinder's", "blaze's"],
    ["lagoon's", "ocean's", "ripple's", "current's", "harbor's", "breaker's", "surf's", "tide's"],
    ["spark's", "bolt's", "squall's", "tempest's", "flash's", "thunder's", "gust's", "charge's"],
    ["coral's", "atoll's", "pebble's", "island's", "shell's", "cliff's", "harbor's", "reef's"],
    ["trench's", "abyss's", "shadow's", "kraken's", "kelp's", "twilight's", "mist's", "echo's"],
    ["we'll-sail", "can't-stop", "don't-blink", "let's-surge", "captain's-log", "harbor's-bell", "ocean's-crest", "tide's-return"]
  ),
  sub_7b: pack(
    'sub_7b',
    'Route 7B · Kelp-Type Atoll (Commas & Colons)',
    [',', ':', ';', 'a', 't', 'o', 'l'],
    ['tide,', 'kelp,', 'reef:', 'wave,', 'foam:', 'sail,', 'port:', 'dock,', 'sand:', 'surf,', 'gull:', 'fin,', 'bay:', 'cove,', 'buoy:', 'oar,'],
    ['atoll,', 'brine:', 'coral,', 'drift:', 'eddy,', 'fjord:', 'gale,', 'hull:', 'inlet,', 'jetty:', 'kelp,', 'leech:', 'marsh,', 'nacre:', 'ocean,', 'pearl:', 'quay,', 'reef:', 'shoal,', 'tide:', 'urchin,', 'valve:', 'wharf,', 'yacht:'],
    ['anchor:set', 'breeze,warm', 'coral:arch', 'drift,wood', 'estuary:', 'fathom,ten', 'galleon:', 'harbor,bay', 'island:rim', 'jetty,pier', 'kelp:forest', 'lagoon,blue', 'marina:bell', 'nautilus:', 'outpost,sea', 'pelagic:fin', 'quayside:', 'riptide,low', 'seagrass:', 'tidepool,', 'undertow:', 'voyage,east', 'wavecrest:', 'zephyr,salt'],
    ['coral:reef', 'tide:surge', 'kelp:frond', 'pearl:glow', 'harbor:map', 'atoll:ring', 'drift:wood', 'shoal:edge', 'brine:mist', 'wharf:post', 'sail:cloth', 'foam:crest', 'wave:break', 'shell:coat', 'buoy:chime', 'deck:plank'],
    ['heat:vent', 'flare,red', 'ember:ash', 'lamp:wick', 'kiln,warm', 'glow:gold', 'blaze,hot', 'spark:sun'],
    ['tide:pool', 'wave,blue', 'foam:curl', 'surf,cool', 'rain:drop', 'mist,soft', 'swell:bay', 'flow:deep'],
    ['bolt:snap', 'volt,high', 'jolt:fast', 'arc,bright', 'zap:pulse', 'gale:rush', 'gust,keen', 'hum:coil'],
    ['reef:wall', 'rock,firm', 'sand:bank', 'clay,rich', 'moss:step', 'root,deep', 'shell:rim', 'cliff:top'],
    ['ink:veil', 'dusk,cool', 'mist:hush', 'void,calm', 'shade:low', 'echo,far', 'moon:glow', 'trench:dim'],
    ['tide:rise,flow', 'kelp:sway,glow', 'reef:guard,hold', 'sail:catch,soar', 'pearl:shine,pure', 'wave:crest,roar', 'port:call,home', 'star:guide,true']
  ),
  sub_7c: pack(
    'sub_7c',
    'Route 7C · Tideglass Trench (Dialogue & Exclamations)',
    ['"', '!', '?', ',', "'"],
    ['ahoy!', 'dive!', 'halt!', 'look!', 'sail!', 'swim!', 'whoa!', 'jump!', 'cast!', 'bind!', 'dash!', 'wait!', 'glow!', 'rise!', 'calm!', 'echo!'],
    ['"tide"', '"reef"', '"kelp"', '"wave"', '"deep"', '"port"', '"sail"', '"foam"', 'ahoy!', 'avast!', 'bravo!', 'crisp!', 'drift!', 'gleam!', 'surge!', 'what?', 'where?', 'which?', 'whose?', 'ready?', 'steady?', 'clear?', 'calm?', 'onward!'],
    ['"high-tide!"', '"reef-ward!"', '"all-ahead!"', '"cast-off!"', '"land-ho!"', '"sea-glass!"', '"deep-blue!"', '"set-sail!"', 'treasure?', 'leviathan?', 'compass?', 'beacon!', 'trident!', 'mermaid!', 'current!', 'whirlpool!', 'starfish!', 'seaquake!', 'harbor?', 'voyage?', 'charting!', 'sounding!', 'anchoring!', 'fathoming!'],
    ['"ahoy!"', '"avast!"', '"surge!"', '"dive!"', '"shine!"', '"bound!"', '"steady!"', '"onward!"', 'ready?', 'chart?', 'pearl?', 'depth?', 'kraken!', 'tempest!', 'tsunami!', 'beacon!'],
    ['"blaze!"', '"flare!"', '"scorch!"', '"kindle!"', 'ember?', 'ignite!', 'hearth!', 'lantern!'],
    ['"splash!"', '"deluge!"', '"ripple!"', '"billow!"', 'tidal?', 'torrent!', 'geyser!', 'cascade!'],
    ['"strike!"', '"thunder!"', '"crackle!"', '"flash!"', 'voltage?', 'cyclone!', 'sparkle!', 'static!'],
    ['"quiver!"', '"bastion!"', '"shatter!"', '"anchor!"', 'bedrock?', 'granite!', 'carapace!', 'boulder!'],
    ['"whisper!"', '"phantom!"', '"eclipse!"', '"shroud!"', 'abyssal?', 'nocturne!', 'mirage!', 'twilight!'],
    ['"raise-sails!"', '"tide-unleashed!"', '"coral-chorus!"', '"bind-the-deep!"', '"full-fathom!"', '"prism-current!"', '"harbor-anthem!"', '"unbound-wave!"']
  ),

  // ── ACT 8: AMBERGLASS DUNES (Burst Speed & Hand Balance) ────────────────
  amber_velocity: pack(
    'amber_velocity',
    'Amberglass Dunes · Burst Speed & Hand Balance',
    ['a', 'l', 's', 'k', 'd', 'j', 'f', 'h', 'q', 'p'],
    ['also', 'alto', 'arid', 'axis', 'burn', 'calm', 'clay', 'dusk', 'fame', 'flan', 'form', 'gale', 'gold', 'gust', 'hale', 'heat'],
    ['amber', 'balsa', 'bliss', 'cairn', 'chalk', 'civic', 'clasp', 'crisp', 'dunes', 'fable', 'flame', 'flint', 'glass', 'gleam', 'glint', 'ivory', 'karma', 'kilns', 'lapis', 'light', 'oasis', 'ochre', 'plume', 'prism'],
    ['alternator', 'amberglass', 'burnished', 'caravaner', 'chameleon', 'cinnamon', 'clockwise', 'dandelion', 'desertwind', 'dismantle', 'elemental', 'enchanted', 'flamboyant', 'formality', 'glasswork', 'goldsmith', 'hourglass', 'landslide', 'labyrinth', 'magnitude', 'ornament', 'panoramic', 'sandstorm', 'sunlight'],
    ['amberglass', 'caravan', 'hourglass', 'sandstorm', 'sunserif', 'whirlwind', 'mirage', 'obsidian', 'kilnspire', 'saffron', 'pendulum', 'velocity', 'harmonic', 'luminous', 'radiance', 'solstice'],
    ['amber', 'blaze', 'cinder', 'ember', 'flare', 'furnace', 'kiln', 'scorch'],
    ['basin', 'mirage', 'oasis', 'ripple', 'shimmer', 'spring', 'stream', 'well'],
    ['bolt', 'flash', 'gust', 'pulse', 'sirocco', 'spark', 'sprint', 'zip'],
    ['cairn', 'canyon', 'dune', 'flint', 'mesa', 'ochre', 'quartz', 'sand'],
    ['dusk', 'eclipse', 'jackal', 'night', 'scarab', 'shade', 'sphinx', 'veil'],
    ['alternating', 'amberstorm', 'glassblower', 'hourglass', 'quicksilver', 'sandskiff', 'sunserif', 'windchime']
  ),
  sub_8a: pack(
    'sub_8a',
    'Route 8A · Saffron Caravan Road (Alternating-Hand Sprints)',
    ['a', 'l', 's', 'k', 'd', 'i', 'e', 'o', 'r', 'u'],
    ['also', 'alto', 'amid', 'anal', 'auto', 'bowl', 'burn', 'bush', 'busy', 'city', 'clan', 'clay', 'coal', 'coat', 'cozy', 'curl'],
    ['aisle', 'amuse', 'angle', 'anvil', 'apron', 'audit', 'bison', 'blame', 'bland', 'blend', 'chair', 'charm', 'civic', 'clown', 'coral', 'diode', 'dowel', 'eight', 'elbow', 'fable', 'field', 'flame', 'flour', 'focus'],
    ['ambidextrous', 'authentic', 'authentic', 'bifocals', 'blacksmith', 'chameleon', 'clapboard', 'continent', 'diagonal', 'dismantle', 'dormitory', 'durability', 'elaborate', 'emblematic', 'enriching', 'filament', 'fishbowl', 'flamboyant', 'formalism', 'goalpost', 'handbook', 'harmonic', 'labyrinth', 'mandolin'],
    ['authentic', 'blacksmith', 'chameleon', 'diagonal', 'dismantle', 'elaborate', 'filament', 'flamboyant', 'formalism', 'handbook', 'harmonic', 'labyrinth', 'mandolin', 'ornament', 'pendulum', 'turbulent'],
    ['blazing', 'cinders', 'flaming', 'furnace', 'ignited', 'lantern', 'scorched', 'smolder'],
    ['cistern', 'fountain', 'glacial', 'lagoons', 'monsoon', 'oases', 'rippled', 'streams'],
    ['charged', 'cyclone', 'flashed', 'impulse', 'jolting', 'kinetic', 'quicken', 'vibrant'],
    ['boulder', 'canyons', 'cobbles', 'granite', 'horizon', 'plateau', 'sandbar', 'terrace'],
    ['lantern', 'mirages', 'nocturn', 'obscure', 'phantom', 'scarabs', 'shadows', 'twilight'],
    ['ambidextrous', 'alternation', 'caravansary', 'glassblower', 'panoramas', 'sandskiffs', 'windchimes', 'zephyrwind']
  ),
  sub_8b: pack(
    'sub_8b',
    'Route 8B · Mirage Glass-Basin (Rapid Short-Burst Chains)',
    ['f', 'j', 'd', 'k', 's', 'l', 'e', 'i', 'r', 'u'],
    ['zip', 'zap', 'jet', 'jog', 'jab', 'jam', 'jolt', 'jump', 'dash', 'dart', 'bolt', 'beam', 'blur', 'burn', 'buzz', 'snap'],
    ['arc', 'ash', 'bam', 'bit', 'bop', 'bow', 'box', 'cog', 'cut', 'dig', 'dip', 'dot', 'fan', 'fin', 'fix', 'fly', 'fog', 'fox', 'gem', 'hex', 'hop', 'hum', 'ion', 'kip'],
    ['blitz', 'brisk', 'crisp', 'flick', 'flint', 'glint', 'haste', 'kicks', 'leaps', 'lifts', 'links', 'marks', 'nicks', 'packs', 'picks', 'pings', 'quips', 'ricks', 'shifts', 'skips', 'snaps', 'spins', 'tacks', 'ticks'],
    ['blitz', 'brisk', 'burst', 'clash', 'crisp', 'flash', 'flick', 'glint', 'haste', 'pulse', 'quick', 'rapid', 'shift', 'spark', 'swift', 'whirl'],
    ['ash', 'char', 'glow', 'heat', 'kiln', 'pyre', 'sear', 'singe'],
    ['dew', 'drip', 'flow', 'mist', 'pool', 'pour', 'soak', 'wash'],
    ['arc', 'bolt', 'buzz', 'jolt', 'snap', 'volt', 'zap', 'zing'],
    ['clay', 'crag', 'dirt', 'dune', 'grit', 'rock', 'sand', 'silt'],
    ['dim', 'dusk', 'fade', 'haze', 'hush', 'ink', 'murk', 'veil'],
    ['flash-step', 'quick-snap', 'rapid-fire', 'spark-dash', 'swift-bolt', 'turbo-spin', 'wind-burst', 'zero-delay']
  ),
  sub_8c: pack(
    'sub_8c',
    'Route 8C · Sunserif Canyon (Pinky & Ring Endurance)',
    ['q', 'a', 'z', 'p', ';', '/', 'w', 's', 'x', 'o', 'l'],
    ['aqua', 'apex', 'axis', 'azur', 'jazz', 'lazy', 'opal', 'oval', 'paws', 'plow', 'polo', 'puff', 'quiz', 'swap', 'wasp', 'zaps'],
    ['aloof', 'apply', 'axial', 'blaze', 'blimp', 'cloak', 'coals', 'equal', 'glaze', 'lasso', 'local', 'loops', 'oasis', 'opals', 'palsy', 'plaza', 'polka', 'poppy', 'quail', 'qualm', 'quark', 'quash', 'spoil', 'squaw'],
    ['appall', 'apollo', 'azalea', 'bazaar', 'blizzard', 'capsize', 'complex', 'dazzled', 'equinox', 'example', 'fizzled', 'gazelle', 'jalopy', 'klaxon', 'laziest', 'lizards', 'opaline', 'palazzo', 'papyrus', 'pizzazz', 'puzzled', 'quibble', 'saffron', 'zealous'],
    ['apollo', 'bazaar', 'blizzard', 'dazzled', 'equinox', 'gazelle', 'klaxon', 'opaline', 'palazzo', 'papyrus', 'pizzazz', 'puzzled', 'quibble', 'saffron', 'topaz', 'zealous'],
    ['blaze', 'dazzle', 'opal', 'pyro', 'scald', 'sizzle', 'solar', 'topaz'],
    ['aqua', 'azure', 'oasis', 'plop', 'pool', 'splash', 'swirl', 'wash'],
    ['buzz', 'fizz', 'jazz', 'jolt', 'pulse', 'quark', 'spark', 'zaps'],
    ['basalt', 'chalk', 'loam', 'plaza', 'quartz', 'shale', 'slab', 'talus'],
    ['cloak', 'gloom', 'onyx', 'palsy', 'shadow', 'spook', 'twixt', 'zephyr'],
    ['apotheosis', 'azurite', 'bazaar-bell', 'lapis-lazuli', 'opal-prism', 'palazzo-sun', 'papyrus-wax', 'topaz-gale']
  ),

  // ── ACT 9: VERDANT SCRIPTORIUM (Multi-Word Phrases & Vocabulary) ────────
  verdant_phrases: pack(
    'verdant_phrases',
    'Verdant Scriptorium · Phrases & Literary Vocabulary',
    [' ', 'a', 'e', 'i', 'o', 'u', 'r', 'n', 't', 'l'],
    ['sun leaf', 'ink fern', 'dew drop', 'old book', 'red seal', 'oak bark', 'new page', 'ivy wall', 'tea cup', 'gold nib', 'moss log', 'sky vine', 'zen pond', 'warm sun', 'cool dew', 'jade bud'],
    ['green leaf', 'gold quill', 'soft moss', 'tall reed', 'open tome', 'calm pond', 'warm brew', 'fresh ink', 'wild rose', 'jade fern', 'true word', 'fine line', 'deep root', 'high canopy', 'pure note', 'lush grove', 'pale lily', 'dark pine', 'bright sun', 'sweet pear', 'clear brook', 'quiet glen', 'swift wren', 'warm hearth'],
    ['bamboo bridge', 'botanical dome', 'calligraphy ink', 'clover terrace', 'emerald canopy', 'evening sonnet', 'flowering sage', 'folio archive', 'garden lantern', 'gilded vellum', 'herbal journal', 'illuminated page', 'ivory bookmark', 'jasmine breeze', 'living manuscript', 'lotus pavilion', 'meadow chronicle', 'mossbound codex', 'orchard treatise', 'parchment scroll', 'petal calligraphy', 'quill conservatory', 'sunlit greenhouse', 'whispering bamboo'],
    ['calligraphy', 'conservatory', 'botanical', 'herbarium', 'manuscript', 'parchment', 'illuminated', 'chlorophyll', 'archipelago', 'vellum', 'terrace', 'pavilion', 'chronicle', 'anthology', 'florescence', 'evergreen'],
    ['amber leaf', 'autumn glow', 'hearth tea', 'lantern bloom', 'petal flare', 'scarlet sage', 'sunlit dome', 'warm ember'],
    ['bamboo dew', 'brook song', 'clear pond', 'lotus rain', 'misty fern', 'moss stream', 'petal tide', 'spring well'],
    ['breeze chime', 'cricket hum', 'dragonfly', 'golden bee', 'pollen spark', 'swift wren', 'vine snap', 'wind bell'],
    ['cedar root', 'clover bed', 'elder oak', 'garden stone', 'ivy pillar', 'jade moss', 'pine cone', 'terrace wall'],
    ['dusk lotus', 'ink shadow', 'moon orchid', 'night bloom', 'owl perch', 'quiet grove', 'velvet moss', 'wisp lantern'],
    ['living manuscript', 'golden calligraphy', 'botanical sanctuary', 'sunlit conservatory', 'emerald chronicle', 'whispering parchment', 'ancient herbarium', 'flowering anthology']
  ),
  sub_9a: pack(
    'sub_9a',
    'Route 9A · Calligraphy Terraces (Two-Word Phrases)',
    [' ', 'a', 's', 'd', 'f', 'j', 'k', 'l', 'e', 'r'],
    ['ink pen', 'red ink', 'new leaf', 'oak tree', 'tea leaf', 'dry ink', 'wet nib', 'sun ray', 'sky blue', 'dew mist', 'ivy vine', 'zen rock', 'fox den', 'owl eye', 'bee hive', 'bud stem'],
    ['calm wind', 'cold spring', 'crisp page', 'dark ink', 'deep root', 'fine brush', 'fresh dew', 'gold leaf', 'green fern', 'high bough', 'jade stone', 'kind word', 'long scroll', 'lush moss', 'mild rain', 'neat script', 'open book', 'pale petal', 'pure light', 'rare bloom', 'rich soil', 'soft breeze', 'tall bamboo', 'warm tea'],
    ['amber blossom', 'ancient cedar', 'bamboo bridge', 'bright margin', 'cedar trellis', 'cherry branch', 'clean margins', 'clover meadow', 'copper teapot', 'crimson maple', 'crystal brook', 'dawn chorus', 'emerald glade', 'fern sanctuary', 'flowing script', 'forest path', 'garden bench', 'gentle stream', 'golden pollen', 'ivy archway', 'jasmine scent', 'lotus blossom', 'morning mist', 'paper lantern'],
    ['bamboo bridge', 'cherry branch', 'clean margins', 'clover meadow', 'emerald glade', 'flowing script', 'garden bench', 'golden pollen', 'ivy archway', 'lotus blossom', 'morning mist', 'paper lantern', 'quill stroke', 'rice paper', 'stone terrace', 'willow shade'],
    ['amber bloom', 'autumn fire', 'candle wick', 'crimson leaf', 'hearth brew', 'lantern glow', 'red maple', 'warm sun'],
    ['brook mist', 'clear pond', 'cool rain', 'dew drop', 'lily pool', 'lotus pond', 'rain basin', 'river reed'],
    ['amber bee', 'bright spark', 'crisp snap', 'flutter wing', 'gale chime', 'hum bird', 'swift dart', 'wind chime'],
    ['bark shield', 'cedar root', 'clover turf', 'moss stone', 'oak trunk', 'pine needle', 'root bridge', 'stone step'],
    ['dusk moth', 'ink cloud', 'moon petal', 'night fern', 'owl shadow', 'quiet dusk', 'shade vine', 'star orchid'],
    ['brush and ink', 'leaf and quill', 'moss and stone', 'sun and rain', 'root and bloom', 'page and seal', 'wind and reed', 'light and shade']
  ),
  sub_9b: pack(
    'sub_9b',
    'Route 9B · Whisper-Bamboo Hollow (Literary Vocabulary)',
    ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'l', 'm', 'n', 'o', 'p', 'r', 's', 't', 'u', 'v', 'y'],
    ['aria', 'bard', 'epic', 'fable', 'folio', 'glyph', 'haiku', 'idiom', 'lyric', 'meter', 'motif', 'novel', 'ode', 'prose', 'quill', 'verse'],
    ['acorn', 'alder', 'arbor', 'bough', 'briar', 'calyx', 'cedar', 'creek', 'flora', 'frond', 'glade', 'grove', 'hazel', 'herbs', 'laurel', 'lilac', 'lotus', 'myrrh', 'olive', 'petal', 'reeds', 'serif', 'sonnet', 'stanza'],
    ['allegory', 'anthology', 'arboretum', 'botanical', 'bramble', 'cadence', 'calligram', 'camellia', 'chronicle', 'colophon', 'cypress', 'deciduous', 'epilogue', 'eucalyptus', 'evergreen', 'fleuron', 'floret', 'gardenia', 'glossary', 'herbarium', 'hyacinth', 'lexicon', 'magnolia', 'prologue'],
    ['allegory', 'anthology', 'arboretum', 'botanical', 'calligram', 'chronicle', 'colophon', 'deciduous', 'epilogue', 'evergreen', 'fleuron', 'glossary', 'herbarium', 'lexicon', 'magnolia', 'prologue'],
    ['azalea', 'camellia', 'cinnabar', 'hibiscus', 'marigold', 'paprika', 'saffron', 'vermilion'],
    ['aquatic', 'cascades', 'dewdrop', 'estuary', 'hyacinth', 'lotus', 'monsoon', 'waterlily'],
    ['cicada', 'firefly', 'gossamer', 'halcyon', 'hummingbird', 'kinetic', 'meadowlark', 'zephyr'],
    ['arboreal', 'banyan', 'bramble', 'cypress', 'ironwood', 'redwood', 'sequoia', 'sycamore'],
    ['belladonna', 'elegiac', 'gossamer', 'labyrinth', 'nightshade', 'nocturne', 'soliloquy', 'wisteria'],
    ['illuminated', 'calligraphy', 'florescence', 'conservatory', 'versification', 'metamorphosis', 'horticulture', 'bibliophile']
  ),
  sub_9c: pack(
    'sub_9c',
    'Route 9C · Folio Conservatory (Precision Long Words)',
    ['a', 'c', 'e', 'h', 'i', 'l', 'm', 'n', 'o', 'p', 'r', 's', 't', 'u', 'v'],
    ['blossom', 'canopy', 'chapter', 'crimson', 'emerald', 'feather', 'foliage', 'harmony', 'jasmine', 'journal', 'lantern', 'orchard', 'parchment', 'terrace', 'veranda', 'whisper'],
    ['botanist', 'brilliance', 'calligrapher', 'cathedral', 'chronicles', 'conservator', 'crescendo', 'delightful', 'eloquence', 'enchantment', 'evergreens', 'flourishing', 'greenhouse', 'herbariums', 'illuminate', 'immaculate', 'labyrinths', 'manuscripts', 'meadowlark', 'melodious', 'naturalist', 'orchestral', 'pavilion', 'tranquility'],
    ['architecture', 'bibliographer', 'bioluminescent', 'botanically', 'calligraphies', 'chlorophyll', 'chronological', 'conservatories', 'constellation', 'craftsmanship', 'encyclopedia', 'extraordinary', 'fluorescence', 'horticultural', 'illuminations', 'imagination', 'lexicographer', 'magnificent', 'metamorphosis', 'ornamentation', 'philosophical', 'serendipitous', 'transcendental', 'verdant-folio'],
    ['architecture', 'bioluminescent', 'calligraphies', 'chlorophyll', 'conservatories', 'craftsmanship', 'encyclopedia', 'extraordinary', 'horticultural', 'illuminations', 'lexicographer', 'magnificent', 'metamorphosis', 'ornamentation', 'serendipitous', 'transcendental'],
    ['incandescent', 'luminescence', 'conflagration', 'scintillating', 'pyrotechnics', 'effervescent', 'sunlit-hearth', 'vermilion-ink'],
    ['aquamarine', 'bioluminescent', 'crystallized', 'effervescence', 'hydrological', 'iridescence', 'reverberating', 'tranquil-tide'],
    ['acceleration', 'choreography', 'electrifying', 'galvanizing', 'kaleidoscope', 'oscillation', 'scintillation', 'synchronizing'],
    ['arboriculture', 'cartographer', 'fortification', 'geological', 'impenetrable', 'monolithical', 'perseverance', 'subterranean'],
    ['clairvoyance', 'ephemerality', 'labyrinthine', 'melancholic', 'mystification', 'nocturnally', 'phantasmic', 'transcendence'],
    ['metamorphosis', 'bioluminescent', 'lexicographer', 'serendipitous', 'conservatories', 'transcendental', 'extraordinary', 'encyclopedia']
  ),

  // ── ACT 10: THE PRISMATIC SPIRE (Grandmaster Synthesis) ─────────────────
  prismatic_grandmaster: pack(
    'prismatic_grandmaster',
    'The Prismatic Spire · Grandmaster Synthesis',
    ['A', 'Z', '0', '9', ':', '!', '(', ')', '-', "'"],
    ['Aurora', 'Crown', 'Prism', 'Spire', 'Zenith', 'Light', 'Nova', 'Halo', 'Apex', 'Star', 'Beam', 'Glow', 'Pulse', 'Shift', 'Chime', 'Gleam'],
    ['Aurora-7', 'Crown:10', 'Prism!9', 'Zenith-X', 'Halo(5)', 'Nova_01', 'Apex:V3', 'Starlight', 'Refract!', 'Spectrum', 'Chroma-3', 'Luminar', 'Crystal', 'Equinox', 'Radiance', 'Solstice', 'Iridesce', 'Aether-9', 'Valkyrie', 'Sovereign', 'Paragon', 'Celestial', 'Ascension', 'Unbound!'],
    ['Aurora-Crown', 'Prismatic-9', 'Zenith:Walk', 'Spectrum(7)', 'Refract:All', 'Grand-Folio', 'Chroma:Rise', 'Omnifolio!', 'Star-Bridge', 'Cloud:Spire', 'Diamond-Evo', 'Apex:Master', 'Light-Weave', 'Sky-Citadel', 'Prism:Altar', 'Boundless!', 'Sovereign-3', 'Crystal:Arc', 'Halo-Beacon', 'Nova:Strike', 'Aether-Core', 'Lexicon:560', 'Illumina-X', 'Final-Seal!'],
    ['Aurora-Crown', 'Prismatic-Spire', 'Grand-Illuminator', 'Refraction', 'Kaleidoscope', 'Chromasovereign', 'Omnifolio', 'Ascension', 'Constellation', 'Iridescent', 'Equilibrium', 'Transcendent', 'Luminosity', 'Resonance', 'Synthesis', 'Sovereignty'],
    ['Nova-Flare', 'Solar-Apex', 'Corona-9', 'Ignis:Core', 'Blaze-Crown', 'Pyro-Prism', 'Ember:Star', 'Radiant!'],
    ['Aether-Tide', 'Crystal-Sea', 'Mist-Halo', 'Sapphire-7', 'Celest-Wave', 'Glacier:Arc', 'Prism-Dew', 'Tidal-Star'],
    ['Tachyon-5', 'Volt-Zenith', 'Aurora-Bolt', 'Spark:Nova', 'Photon-Zip', 'Arc-Crown', 'Quasar-9', 'Flash-Beam'],
    ['Diamond-Rim', 'Citadel-10', 'Quartz-Wall', 'Bastion:Sky', 'Monolith-3', 'Crystal-Oak', 'Spire-Rock', 'Pillar-9'],
    ['Eclipse-0', 'Nebula-Veil', 'Umbra-Crown', 'Astral:Ink', 'Twilight-X', 'Void-Prism', 'Cosmos-9', 'Star-Shroud'],
    ['Aurora-Ascension', 'Prismatic-Symphony', 'Grand-Illumination', 'Boundless-Lexicon', 'Celestial-Refraction', 'Sovereign-Synthesis', 'Diamond-Evolution', 'Eternal-Keystroke']
  ),
  sub_10a: pack(
    'sub_10a',
    'Route 10A · Rainbow Causeway (Mixed-Case & Code-Prose)',
    ['A', 'Z', '(', ')', ':', '_', '0', '9'],
    ['let(x)', 'fn(a)', 'Sky_1', 'Arc_2', 'Ray_3', 'Lux_4', 'Ion_5', 'Orb_6', 'Gem_7', 'Hex_8', 'Key_9', 'Top_0', 'Prism', 'Bloom', 'Shift', 'Spark'],
    ['Cast(01)', 'Evo(3)', 'Bind:Ok', 'Flow+10', 'Key_Cap', 'Lux_Ray', 'Arc_Bow', 'Sky_Top', 'Gem_Cut', 'Orb_Set', 'Hex_Map', 'Ion_Jet', 'Prism_A', 'ChromaB', 'Spire_C', 'Crown_D', 'Nova_E', 'Halo_F', 'Beam_G', 'Star_H', 'Glow_I', 'Peak_J', 'Aura_K', 'Wave_L'],
    ['Evolve(Stage3)', 'Refract(Light)', 'Prism_Bridge:7', 'Aurora_Gate:10', 'Spectrum[All]', 'Crown_Seal:Ok', 'Bind_Glyph(1)', 'Scribe_Rank:S+', 'Aether_Pool+5', 'Catalyst:True', 'Combo_Chain*3', 'Zenith_Step:9', 'Cloud_Walk(2)', 'Star_Chart:V3', 'Lexidex[560]', 'Folio_Unbound', 'Crystal_Arc()', 'Split_Branch!', 'Velocity>=115%', 'Accuracy>=95%', 'Pristine_Bond', 'Mythic_Altar!', 'Sky_Lift(10A)', 'Rainbow_Road!'],
    ['Evolve(Stage3)', 'Refract(Light)', 'Spectrum[All]', 'Scribe_Rank:S+', 'Catalyst:True', 'Lexidex[560]', 'Folio_Unbound', 'Split_Branch!', 'Velocity>=115%', 'Accuracy>=95%', 'Pristine_Bond', 'Mythic_Altar!', 'Aurora_Gate:10', 'Crystal_Arc()', 'Aether_Pool+5', 'Crown_Seal:Ok'],
    ['Ignite(99)', 'Solar_Arc', 'Flare_Max', 'Corona:V3', 'Blaze_Key', 'Pyro_Core', 'Ember_Lux', 'Heat_Wave'],
    ['Deluge(99)', 'Tide_Lens', 'Frost_Arc', 'Sapphire9', 'Mist_Flow', 'Aqua_Core', 'Surge_Key', 'Wave_Form'],
    ['Tempo(120)', 'Volt_Bolt', 'Spark_Arc', 'Tachyon_7', 'Flash_Key', 'Pulse_Max', 'Jolt_Core', 'Photon_Up'],
    ['Bulwark(5)', 'Quartz_Id', 'Stone_Arc', 'Aegis_Key', 'Terra_Max', 'Vault_Cap', 'Crag_Core', 'Root_Bind'],
    ['Twilight()', 'Umbra_Arc', 'Astral_Id', 'Eclipse_0', 'Noct_Core', 'Shade_Key', 'Void_Lens', 'Folio_Ink'],
    ['Grand_Synthesis()', 'Prismatic_Evolution()', 'Unbound_Archipelago', 'Illumina_Protocol:10', 'Chroma_Ascension()', 'Boundless_Codex[560]', 'Sovereign_Keystroke', 'Celestial_Catalyst()']
  ),
  sub_10b: pack(
    'sub_10b',
    'Route 10B · Zenith Cloudwalk (Tricky Bigrams & Homophones)',
    ['q', 'x', 'z', 'k', 'w', 'y', 'p', 'h'],
    ['their', 'there', 'write', 'right', 'sight', 'site', 'peace', 'piece', 'plain', 'plane', 'break', 'brake', 'flare', 'flair', 'knight', 'night'],
    ['aisle', 'isle', 'altar', 'alter', 'board', 'bored', 'chord', 'cord', 'creak', 'creek', 'faint', 'feint', 'grate', 'great', 'hoard', 'horde', 'medal', 'meddle', 'phase', 'faze', 'quarts', 'quartz', 'stationary', 'stationery'],
    ['complement', 'compliment', 'council', 'counsel', 'desert', 'dessert', 'discreet', 'discrete', 'elicit', 'illicit', 'eminent', 'imminent', 'insight', 'incite', 'lightening', 'lightning', 'palette', 'palate', 'principal', 'principle', 'prophecy', 'prophesy', 'rhythm', 'zephyr'],
    ['stationery', 'complement', 'compliment', 'discreet', 'discrete', 'eminent', 'imminent', 'lightning', 'palette', 'principal', 'principle', 'prophecy', 'rhythm', 'zephyr', 'labyrinth', 'silhouette'],
    ['flare', 'flair', 'pyre', 'phoenix', 'phosphor', 'saffron', 'scorch', 'zenith'],
    ['creek', 'creak', 'crystal', 'geyser', 'nymph', 'pelagic', 'sapphire', 'whirlpool'],
    ['lightning', 'kinetic', 'quasar', 'quicksilver', 'rhythm', 'tachyon', 'voltage', 'zephyr'],
    ['quartz', 'quarts', 'basalt', 'colossus', 'monolith', 'obsidian', 'stalwart', 'threshold'],
    ['knight', 'night', 'cipher', 'eclipse', 'phantom', 'prophecy', 'silhouette', 'twilight'],
    ['kaleidoscope', 'chrysanthemum', 'equinox-light', 'phosphorescent', 'quicksilver-arc', 'silhouette-sky', 'stationery-seal', 'zephyr-symphony']
  ),
  sub_10c: pack(
    'sub_10c',
    'Route 10C · Refraction Summit (Grandmaster Marathon)',
    ['A', 'Z', 'a', 'z', '0', '9', '!', ':', '-'],
    ['Apex!', 'Crown!', 'Zenith!', 'Prism!', 'Nova!', 'Unbound!', 'Radiant!', 'Mythic!', 'Sovereign!', 'Ascend!', 'Refract!', 'Chorus!', 'Finale!', 'Triumph!', 'Eternal!', 'Glory!'],
    ['Ascension!', 'Boundless!', 'Celestial!', 'Crystalline', 'Diadem-10', 'Epiphany!', 'Folio-560', 'Grandiose', 'Harmonics', 'Illumina!', 'Jubilation', 'Kaleido-X', 'Luminance', 'Majesties', 'Nebula-IX', 'Omniverse', 'Paragons!', 'Quasar-7!', 'Resplend!', 'Spectrum!', 'Transcend', 'Unrivaled', 'Valkyries', 'Zenithal!'],
    ['Aurora-Sovereign!', 'Boundless-Lexicon!', 'Celestial-Catalyst', 'Chromatic-Ascension', 'Crystalline-Harmony', 'Diamond-Refraction!', 'Grand-Illuminator!', 'Iridescent-Chorus!', 'Kaleidoscopic-Spire', 'Luminescent-Summit', 'Metamorphosis-Apex', 'Omnifolio-Awakened!', 'Prismatic-Symphony!', 'Resplendent-Crown!', 'Sovereign-Keystroke', 'Transcendent-Folio!', 'Unbound-Archipelago', 'Unbreakable-Cadence', 'Velocity-Evolution!', 'Zenith-Cloudwalk!'],
    ['Aurora-Sovereign!', 'Boundless-Lexicon!', 'Chromatic-Ascension', 'Diamond-Refraction!', 'Grand-Illuminator!', 'Kaleidoscopic-Spire', 'Omnifolio-Awakened!', 'Prismatic-Symphony!', 'Resplendent-Crown!', 'Transcendent-Folio!', 'Unbound-Archipelago', 'Velocity-Evolution!', 'Celestial-Catalyst', 'Crystalline-Harmony', 'Luminescent-Summit', 'Sovereign-Keystroke'],
    ['Corona-Supernova!', 'Solar-Sovereignty', 'Blazing-Ascension', 'Incandescent-Apex', 'Pyro-Illuminator!', 'Ember-Apotheosis!', 'Molten-Refraction', 'Sun-Serif-Finale!'],
    ['Pelagic-Ascension', 'Crystal-Tsunami!', 'Sapphire-Symphony', 'Tidal-Sovereignty', 'Iridescent-Deluge', 'Aether-Cataract!', 'Celestial-Current', 'Glacial-Refraction'],
    ['Tachyon-Symphony!', 'Quasar-Overdrive!', 'Aurora-Lightning!', 'Photon-Ascension!', 'Chromatic-Surge!', 'Kinetic-Apotheosis', 'Voltaic-Sovereign', 'Hypersonic-Chorus'],
    ['Diamond-Bastion!', 'Monolith-Zenith!', 'Crystalline-Aegis', 'Eternal-Citadel!', 'Botanical-Apex!', 'Sovereign-Bedrock', 'Living-Sanctuary!', 'Vault-Apotheosis!'],
    ['Astral-Apotheosis', 'Eclipse-Sovereign', 'Omnifolio-Finale!', 'Nocturne-Symphony', 'Twilight-Ascension', 'Prismatic-Umbra!', 'Cosmic-Chronicle!', 'Starlit-Eternity!'],
    ['Boundless-Folio-560!', 'Grand-Illumination!', 'Prismatic-Ascension!', 'Sovereign-Evolution!', 'Transcendent-Cadence', 'Unbound-Archipelago!', 'Eternal-Keystroke!', 'Crown-of-Light!']
  ),
};

Object.assign(dict, NEW_PACKS);
fs.writeFileSync(DICT_PATH, JSON.stringify(dict, null, 2) + '\n', 'utf8');
console.log(`Added ${Object.keys(NEW_PACKS).length} Archipelago Word Packs -> total ${Object.keys(dict).length} packs in dictionary.json`);
