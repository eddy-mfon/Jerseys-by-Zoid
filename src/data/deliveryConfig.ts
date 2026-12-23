/**
 * Single source of truth for delivery rates, rules, and supplier dispatch origins.
 *
 * IMPORTANT:
 * - Never display supplier coordinates or origin names (`originLabel`, `origin`) to customers.
 * - Replace placeholder fees/coordinates below once confirmed by zoid.
 */

export interface GeoPoint {
  lat: number;
  lng: number;
}

export const DIRECT_DELIVERY_STATES = [
  'Lagos State',
  'Ogun State',
  'Rivers State',
] as const;

export const DELIVERY_CONFIG = {
  /** Standard doorstep distance pricing. */
  distance: {
    /** Fee covering the first `baseKm` kilometres in Lagos & PH (₦). */
    baseFee: 1500,
    /** Base doorstep fee at the state capital for all other states (₦). */
    capitalBaseFee: 5000,
    /** Distance included in base fee before per-km charges start (km). */
    baseKm: 3,
    /** Extra fee charged per kilometre beyond `baseKm` (₦). */
    extraPerKm: 200,
    /** Round final distance-based fee to the nearest multiple of this amount (₦). */
    roundTo: 100,
    /** Straight-line-to-road multiplier used only when Maps API is unavailable. */
    fallbackRoadFactor: 1.3,
  },

  /** Flat fees that are NOT priced by distance. */
  flat: {
    /** Express delivery (flat ₦7,500). */
    expressFee: 7500,
    /** Terminal pickup (flat ₦5,000 nationwide). */
    pickupFee: 5000,
  },

  /**
   * Fixed fallback fees used when road distance cannot be worked out, or for fixed zones.
   *
   * PLACEHOLDERS TO CONFIRM:
   * - `ogunFixedFee`: Ogun State had no direct-delivery fee in the previous build.
   * - `cuFixedFee`: Covenant University had no special fee in the previous build (only an input placeholder).
   */
  fallback: {
    lagos: 3000,
    portHarcourt: 4500,
    /** TODO [PLACEHOLDER]: Confirm fixed doorstep fee for Ogun State (non-CU). */
    ogunFixedFee: 4500,
    /** TODO [PLACEHOLDER]: Confirm Covenant University (CU) delivery fee. */
    cuFixedFee: 4500,
  },

  /**
   * INTERNAL dispatch origins — DO NOT show these locations to customers.
   * Distance is always calculated from the nearest supplier origin.
   */
  origins: {
    lagos: {
      /** Balogun Market, Lagos Island (internal reference only). */
      label: 'Balogun',
      coords: { lat: 6.4549, lng: 3.3946 } satisfies GeoPoint,
    },
    portHarcourt: {
      /** Haruk Estate Link Road, Port Harcourt (existing coordinates, internal reference only). */
      label: 'Haruk Estate Link Road',
      coords: { lat: 4.8156, lng: 7.0498 } satisfies GeoPoint,
    },
  },
} as const;

/** Detects Covenant University (CU) deliveries so they are excluded from distance pricing. */
export function isCovenantUniversity(university?: string, address?: string): boolean {
  const text = `${university || ''} ${address || ''}`.toLowerCase();
  return (
    /\bcovenant\s*(university|uni)?\b/.test(text) ||
    /\bcu\b/.test(text)
  );
}
