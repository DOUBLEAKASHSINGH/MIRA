export interface IndianStateRecord {
  name: string;
  stateSubdivisionCode: string; // Canonical ISO 3166-2 e.g. IN-DL
  gstStateCode: string;         // Two-digit GST code e.g. 07
  region: "NORTH" | "WEST" | "SOUTH" | "EAST" | "CENTRAL" | "NORTHEAST" | "ISLANDS";
}

export const INDIAN_STATES: readonly IndianStateRecord[] = [
  { name: "Andaman and Nicobar Islands", stateSubdivisionCode: "IN-AN", gstStateCode: "35", region: "ISLANDS" },
  { name: "Andhra Pradesh", stateSubdivisionCode: "IN-AP", gstStateCode: "37", region: "SOUTH" },
  { name: "Arunachal Pradesh", stateSubdivisionCode: "IN-AR", gstStateCode: "12", region: "NORTHEAST" },
  { name: "Assam", stateSubdivisionCode: "IN-AS", gstStateCode: "18", region: "NORTHEAST" },
  { name: "Bihar", stateSubdivisionCode: "IN-BR", gstStateCode: "10", region: "EAST" },
  { name: "Chandigarh", stateSubdivisionCode: "IN-CH", gstStateCode: "04", region: "NORTH" },
  { name: "Chhattisgarh", stateSubdivisionCode: "IN-CG", gstStateCode: "22", region: "CENTRAL" },
  { name: "Dadra and Nagar Haveli and Daman and Diu", stateSubdivisionCode: "IN-DH", gstStateCode: "26", region: "WEST" },
  { name: "Delhi", stateSubdivisionCode: "IN-DL", gstStateCode: "07", region: "NORTH" },
  { name: "Goa", stateSubdivisionCode: "IN-GA", gstStateCode: "30", region: "WEST" },
  { name: "Gujarat", stateSubdivisionCode: "IN-GJ", gstStateCode: "24", region: "WEST" },
  { name: "Haryana", stateSubdivisionCode: "IN-HR", gstStateCode: "06", region: "NORTH" },
  { name: "Himachal Pradesh", stateSubdivisionCode: "IN-HP", gstStateCode: "02", region: "NORTH" },
  { name: "Jammu and Kashmir", stateSubdivisionCode: "IN-JK", gstStateCode: "01", region: "NORTH" },
  { name: "Jharkhand", stateSubdivisionCode: "IN-JH", gstStateCode: "20", region: "EAST" },
  { name: "Karnataka", stateSubdivisionCode: "IN-KA", gstStateCode: "29", region: "SOUTH" },
  { name: "Kerala", stateSubdivisionCode: "IN-KL", gstStateCode: "32", region: "SOUTH" },
  { name: "Ladakh", stateSubdivisionCode: "IN-LA", gstStateCode: "38", region: "NORTH" },
  { name: "Lakshadweep", stateSubdivisionCode: "IN-LD", gstStateCode: "31", region: "ISLANDS" },
  { name: "Madhya Pradesh", stateSubdivisionCode: "IN-MP", gstStateCode: "23", region: "CENTRAL" },
  { name: "Maharashtra", stateSubdivisionCode: "IN-MH", gstStateCode: "27", region: "WEST" },
  { name: "Manipur", stateSubdivisionCode: "IN-MN", gstStateCode: "14", region: "NORTHEAST" },
  { name: "Meghalaya", stateSubdivisionCode: "IN-ML", gstStateCode: "17", region: "NORTHEAST" },
  { name: "Mizoram", stateSubdivisionCode: "IN-MZ", gstStateCode: "15", region: "NORTHEAST" },
  { name: "Nagaland", stateSubdivisionCode: "IN-NL", gstStateCode: "13", region: "NORTHEAST" },
  { name: "Odisha", stateSubdivisionCode: "IN-OD", gstStateCode: "21", region: "EAST" },
  { name: "Puducherry", stateSubdivisionCode: "IN-PY", gstStateCode: "34", region: "SOUTH" },
  { name: "Punjab", stateSubdivisionCode: "IN-PB", gstStateCode: "03", region: "NORTH" },
  { name: "Rajasthan", stateSubdivisionCode: "IN-RJ", gstStateCode: "08", region: "NORTH" },
  { name: "Sikkim", stateSubdivisionCode: "IN-SK", gstStateCode: "11", region: "NORTHEAST" },
  { name: "Tamil Nadu", stateSubdivisionCode: "IN-TN", gstStateCode: "33", region: "SOUTH" },
  { name: "Telangana", stateSubdivisionCode: "IN-TG", gstStateCode: "36", region: "SOUTH" },
  { name: "Tripura", stateSubdivisionCode: "IN-TR", gstStateCode: "16", region: "NORTHEAST" },
  { name: "Uttar Pradesh", stateSubdivisionCode: "IN-UP", gstStateCode: "09", region: "NORTH" },
  { name: "Uttarakhand", stateSubdivisionCode: "IN-UK", gstStateCode: "05", region: "NORTH" },
  { name: "West Bengal", stateSubdivisionCode: "IN-WB", gstStateCode: "19", region: "EAST" },
] as const;

const bySubdivision = new Map<string, IndianStateRecord>(
  INDIAN_STATES.map((s) => [s.stateSubdivisionCode, s])
);

const byGstCode = new Map<string, IndianStateRecord>(
  INDIAN_STATES.map((s) => [s.gstStateCode, s])
);

const byName = new Map<string, IndianStateRecord>(
  INDIAN_STATES.map((s) => [s.name.toLowerCase(), s])
);

export function getStateBySubdivisionCode(code: string): IndianStateRecord | undefined {
  return bySubdivision.get(code.trim().toUpperCase());
}

export function getStateByGstCode(gstStateCode: string): IndianStateRecord | undefined {
  return byGstCode.get(gstStateCode.trim().padStart(2, "0"));
}

export function resolveIndianState(input: {
  stateSubdivisionCode?: string;
  gstStateCode?: string;
  stateName?: string;
}): IndianStateRecord {
  if (input.stateSubdivisionCode) {
    const found = getStateBySubdivisionCode(input.stateSubdivisionCode);
    if (found) return found;
  }
  if (input.gstStateCode) {
    const found = getStateByGstCode(input.gstStateCode);
    if (found) return found;
  }
  if (input.stateName) {
    const found = byName.get(input.stateName.trim().toLowerCase());
    if (found) return found;
  }
  throw new Error(
    `Invalid Indian state specification: ${JSON.stringify(input)}`
  );
}

export function isValidIndianPostalCode(postalCode: string): boolean {
  return /^[1-9][0-9]{5}$/.test(postalCode.trim());
}

export function isValidIndianPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, "");
  return /^(?:91)?[6-9][0-9]{9}$/.test(digits);
}
