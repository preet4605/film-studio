/**
 * Kit palette (mutable). Defaults are the Root Access colours; a new film calls
 * setPalette({ KEY: '#hex', ... }) once at startup to retint the kit.
 * Kit modules read PALETTE.KEY at call time, so overrides apply everywhere.
 */
export const PALETTE = {
  // Story & Emissive Colors
  HEAT_ORANGE: '#FF6B1A',
  HEAT_AMBER: '#FFAE42',
  HEAT_EMBER: '#D84315',
  HEAT_WHITE_HOT: '#FFF3D6',

  ROOT_CYAN: '#00E5FF',
  ROOT_CYAN_PALE: '#8EF2FF',
  ROOT_CYAN_DIM: '#1E6B7B',

  SYSTEM_WHITE: '#F4F7FA',
  SYSTEM_SILVER: '#B4C2D0',
  PURE_WHITE: '#FFFFFF',

  WARDEN_RED: '#FF3B1A',
  WARDEN_CRIMSON: '#C81E2B',
  ALERT_RED: '#FF2A2A',

  ECLIPSE_BLACK: '#000000',
  INK_BLACK: '#06080C',

  // Atmosphere & Environment Palettes
  RAIN_BG: '#070B14',
  RAIN_MID: '#0E1626',
  RAIN_LIGHT: '#1C2A42',
  RAIN_STREAK: '#9BB8D4',
  RAIN_FROZEN: '#D8EEFF',
  NEON_MAGENTA: '#D9388A',

  SHOP_RUST: '#2B1B17',
  SHOP_STEEL: '#383E46',
  SHOP_STEEL_LIGHT: '#5A6370',
  COPPER_COLD: '#8C4A27',
  COPPER_BRIGHT: '#D87A3A',
  SLIT_WHITE: '#E6F0FA',

  DRAIN_SLUDGE: '#08110E',
  DRAIN_MOSS: '#142620',

  SPIRE_NAVY: '#091326',
  SPIRE_STEEL: '#162238',
  DAWN_SKY_TOP: '#7E8899',
  DAWN_SKY_HORIZON: '#D4A5A5',
  DAWN_SUN_RIM: '#FF9A44',

  LAB_WHITE: '#DCE4EC',
  LAB_SHADOW: '#7A8B9E',
  THERMAL_BLUE: '#0B1A33',
  THERMAL_MID: '#183866',
  FROST_ICE: '#DDEEFF',

  VOID_CONE: '#B8C2CC',
  VOID_DUST: '#DCE6F0',

  // Character Materials
  SKIN_VAL: '#C79A7B',
  SKIN_VAL_SHADOW: '#8C624B',
  SKIN_SER: '#B88666',
  SKIN_SER_SHADOW: '#7F553D',
  SKIN_KAEL: '#C99E80',
  SKIN_KAEL_SHADOW: '#8E6750',
  SKIN_IDEN: '#E3D8D3',
  SKIN_IDEN_SHADOW: '#A69B9E',

  HAIR_BLACK: '#10141D',
  HAIR_SER: '#181A20',
  HAIR_KAEL: '#C9CED6',
  HAIR_KAEL_SHADOW: '#8D939C',
  HAIR_PLATINUM: '#E5EAF0',
  HAIR_PLATINUM_SHADOW: '#9BA7B4',

  VAL_HOODIE: '#4B525C',
  VAL_HOODIE_SHADOW: '#2B3038',
  VAL_VEST: '#4E5644',
  VAL_VEST_SHADOW: '#2E3428',
  VAL_DUSTER: '#0B0D12',
  VAL_DUSTER_SHADOW: '#040507',
  SINK_DEAD: '#1A1A1A',

  SER_JACKET: '#555D47',
  SER_JACKET_SHADOW: '#353B2C',
  SCAR_METAL: '#7F8A94',
  RATION_TAG: '#8F99A3',

  KAEL_PONCHO: '#B0893A',
  KAEL_PONCHO_SHADOW: '#7A5E26',

  IDEN_UNDERSUIT: '#1E222A',
  IDEN_UNDERSUIT_SHADOW: '#0F1217',
  SCAR_PALE: '#C9B2AE',

  GRUNT_ARMOR: '#16191F',
  GRUNT_ARMOR_SHADOW: '#0A0C10',
  GRUNT_AMBER: '#FFB020',
  BATON_ARC: '#D9F4FF',

  COURIER_SLEEVE: '#5E646E',
  COURIER_SLEEVE_SHADOW: '#383C44',
  COURIER_SKIN: '#BFB6B0',

  BLOOD_DARK: '#9E1B1B',
  SAFE_GREEN: '#22C55E',
};

/** Override palette keys in place (unknown keys are added; values must be '#RGB'/'#RRGGBB'). */
export function setPalette(overrides = {}) {
  for (const [k, v] of Object.entries(overrides)) {
    if (typeof v !== 'string') throw new Error(`setPalette: ${k} must be a hex string`);
    PALETTE[k] = v;
  }
  return PALETTE;
}

/** Restore the shipped default values. */
export function resetPalette() {
  for (const k of Object.keys(PALETTE)) delete PALETTE[k];
  Object.assign(PALETTE, DEFAULTS);
  return PALETTE;
}

const DEFAULTS = Object.freeze({ ...PALETTE });
