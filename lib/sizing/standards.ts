import type { FitLabel } from "@prisma/client";

export type SizingGarmentGroup = "SHIRTS" | "TROUSERS" | "DRESSES";

export interface FitEaseProfile {
  label: FitLabel;
  shortTag: string;
  easeRangeCm: string;
  drapeSummary: string;
  bodyGuidance: string;
  order: number;
}

export const FIT_EASE_PROFILES: Record<FitLabel, FitEaseProfile> = {
  SLIM: {
    label: "SLIM",
    shortTag: "Slim Cut",
    easeRangeCm: "+2 to +4 cm chest/waist ease",
    drapeSummary:
      "Tailored close to the body with contoured side seams and minimal excess fabric.",
    bodyGuidance:
      "Ideal if you prefer a sharp, close-skimming line. Size up if you are between sizes.",
    order: 1,
  },
  REGULAR: {
    label: "REGULAR",
    shortTag: "Regular Cut",
    easeRangeCm: "+4 to +6 cm chest/waist ease",
    drapeSummary:
      "Balanced everyday Indian proportion with clean structure and comfortable mobility.",
    bodyGuidance:
      "True-to-size everyday fit with natural ease across shoulder, chest, and waist.",
    order: 2,
  },
  RELAXED: {
    label: "RELAXED",
    shortTag: "Relaxed Cut",
    easeRangeCm: "+6 to +9 cm chest/waist ease",
    drapeSummary:
      "Cut with intentional ease and breathable room for humid Indian climates.",
    bodyGuidance:
      "Take your usual MIRA size for effortless drape, or size down for a closer fit.",
    order: 3,
  },
  OVERSIZED: {
    label: "OVERSIZED",
    shortTag: "Oversized Cut",
    easeRangeCm: "+10 to +14 cm chest/waist ease",
    drapeSummary:
      "Generous architectural volume with dropped shoulders and fluid boxiness.",
    bodyGuidance:
      "Intentionally wide through torso and sleeve. Compare flat chest cm with a favourite tee.",
    order: 4,
  },
};

export const FIT_EASE_ORDER: FitLabel[] = ["SLIM", "REGULAR", "RELAXED", "OVERSIZED"];

export function getFitEaseProfile(fitLabel: FitLabel): FitEaseProfile {
  return FIT_EASE_PROFILES[fitLabel] || FIT_EASE_PROFILES.REGULAR;
}

export function getDefaultEaseNote(fitLabel: FitLabel): string {
  const profile = getFitEaseProfile(fitLabel);
  return `${profile.shortTag} (${profile.easeRangeCm}) — ${profile.drapeSummary}`;
}

export interface GarmentMeasurementDef {
  key: string;
  displayLabel: string;
  shortLabel: string;
  garmentGroup: SizingGarmentGroup;
  measurementMethod: string;
  sortOrder: number;
}

/**
 * Authoritative flat-garment measurement points separated by garment group (stored in cm).
 * - SHIRTS: chest circumference (flat width), shoulder width, garment length, sleeve length, collar
 * - TROUSERS: waist, hip, front rise, thigh, inseam length, leg opening
 * - DRESSES: bust, waist, hip, total length
 */
export const GARMENT_MEASUREMENT_DEFINITIONS: GarmentMeasurementDef[] = [
  // SHIRTS (5 points)
  {
    key: "CHEST_CIRCUMFERENCE",
    displayLabel: "Chest Width (Flat)",
    shortLabel: "Chest (cm)",
    garmentGroup: "SHIRTS",
    measurementMethod: "Measured flat 2.5 cm below armhole seam",
    sortOrder: 1,
  },
  {
    key: "SHOULDER_WIDTH",
    displayLabel: "Shoulder Width",
    shortLabel: "Shoulder (cm)",
    garmentGroup: "SHIRTS",
    measurementMethod: "Measured straight from shoulder seam to seam",
    sortOrder: 2,
  },
  {
    key: "GARMENT_LENGTH",
    displayLabel: "Garment Length",
    shortLabel: "Length (cm)",
    garmentGroup: "SHIRTS",
    measurementMethod: "Measured from high point shoulder to bottom hem",
    sortOrder: 3,
  },
  {
    key: "SLEEVE_LENGTH",
    displayLabel: "Sleeve Length",
    shortLabel: "Sleeve (cm)",
    garmentGroup: "SHIRTS",
    measurementMethod: "Measured from shoulder seam down to cuff edge",
    sortOrder: 4,
  },
  {
    key: "COLLAR",
    displayLabel: "Collar",
    shortLabel: "Collar (cm)",
    garmentGroup: "SHIRTS",
    measurementMethod: "Measured along inner collar band from button center to buttonhole center",
    sortOrder: 5,
  },

  // TROUSERS (6 points)
  {
    key: "WAIST",
    displayLabel: "Waist (Flat)",
    shortLabel: "Waist (cm)",
    garmentGroup: "TROUSERS",
    measurementMethod: "Measured flat across top waistband edge",
    sortOrder: 1,
  },
  {
    key: "HIP",
    displayLabel: "Hip Width (Flat)",
    shortLabel: "Hip (cm)",
    garmentGroup: "TROUSERS",
    measurementMethod: "Measured flat 20 cm below top waistband",
    sortOrder: 2,
  },
  {
    key: "FRONT_RISE",
    displayLabel: "Front Rise",
    shortLabel: "Front Rise (cm)",
    garmentGroup: "TROUSERS",
    measurementMethod: "Measured from top front waistband edge straight to crotch seam",
    sortOrder: 3,
  },
  {
    key: "THIGH",
    displayLabel: "Thigh Width (Flat)",
    shortLabel: "Thigh (cm)",
    garmentGroup: "TROUSERS",
    measurementMethod: "Measured flat across upper leg 2.5 cm below crotch intersection",
    sortOrder: 4,
  },
  {
    key: "INSEAM",
    displayLabel: "Inseam Length",
    shortLabel: "Inseam (cm)",
    garmentGroup: "TROUSERS",
    measurementMethod: "Measured from crotch seam along inner leg to bottom hem",
    sortOrder: 5,
  },
  {
    key: "LEG_OPENING",
    displayLabel: "Leg Opening (Flat)",
    shortLabel: "Leg Opening (cm)",
    garmentGroup: "TROUSERS",
    measurementMethod: "Measured flat across trouser leg bottom hem",
    sortOrder: 6,
  },

  // DRESSES (4 points)
  {
    key: "BUST",
    displayLabel: "Bust Width (Flat)",
    shortLabel: "Bust (cm)",
    garmentGroup: "DRESSES",
    measurementMethod: "Measured flat across underarm seam",
    sortOrder: 1,
  },
  {
    key: "DRESS_WAIST",
    displayLabel: "Waist Width (Flat)",
    shortLabel: "Waist (cm)",
    garmentGroup: "DRESSES",
    measurementMethod: "Measured flat at natural waist seam",
    sortOrder: 2,
  },
  {
    key: "DRESS_HIP",
    displayLabel: "Hip Width (Flat)",
    shortLabel: "Hip (cm)",
    garmentGroup: "DRESSES",
    measurementMethod: "Measured flat 20 cm below natural waist seam",
    sortOrder: 3,
  },
  {
    key: "DRESS_LENGTH",
    displayLabel: "Total Length",
    shortLabel: "Length (cm)",
    garmentGroup: "DRESSES",
    measurementMethod: "Measured straight from high shoulder seam to bottom hem",
    sortOrder: 4,
  },
];

export const GARMENT_SIZE_LADDERS: Record<SizingGarmentGroup, string[]> = {
  SHIRTS: ["XS", "S", "M", "L", "XL"],
  TROUSERS: ["28", "30", "32", "34", "36"],
  DRESSES: ["XS", "S", "M", "L", "XL"],
};

export function getMeasurementPointsForGroup(group: SizingGarmentGroup): GarmentMeasurementDef[] {
  return GARMENT_MEASUREMENT_DEFINITIONS.filter((m) => m.garmentGroup === group).sort(
    (a, b) => a.sortOrder - b.sortOrder
  );
}
