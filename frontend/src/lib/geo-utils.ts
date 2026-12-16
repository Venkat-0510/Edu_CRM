/**
 * City-to-Coordinates Geocoding Dictionary & Geo Utilities
 * Designed for OpenStreetMap / Leaflet branch plotting without external API keys.
 */

export interface GeoLocation {
  lat: number;
  lng: number;
  city: string;
  region: string;
}

export const KARNATAKA_BBOX = {
  minLat: 11.40,
  maxLat: 18.50,
  minLng: 74.00,
  maxLng: 78.60,
};

// Standardized mapping of Karnataka & major Indian locations
export const CITY_COORDINATES: Record<string, { lat: number; lng: number; region: string }> = {
  // Bengaluru Region
  bangalore: { lat: 12.9716, lng: 77.5946, region: "Bengaluru Region" },
  bengaluru: { lat: 12.9716, lng: 77.5946, region: "Bengaluru Region" },
  "bengaluru urban": { lat: 12.9716, lng: 77.5946, region: "Bengaluru Region" },
  "bengaluru rural": { lat: 13.2847, lng: 77.5539, region: "Bengaluru Region" },
  tumakuru: { lat: 13.3392, lng: 77.1017, region: "Bengaluru Region" },
  tumkur: { lat: 13.3392, lng: 77.1017, region: "Bengaluru Region" },
  kolar: { lat: 13.1358, lng: 78.1332, region: "Bengaluru Region" },
  chikkaballapur: { lat: 13.4355, lng: 77.7275, region: "Bengaluru Region" },
  chikkaballapura: { lat: 13.4355, lng: 77.7275, region: "Bengaluru Region" },
  ramanagara: { lat: 12.7209, lng: 77.2799, region: "Bengaluru Region" },

  // Mysuru Region
  mysore: { lat: 12.2958, lng: 76.6394, region: "Mysuru Region" },
  mysuru: { lat: 12.2958, lng: 76.6394, region: "Mysuru Region" },
  mandya: { lat: 12.5218, lng: 76.8951, region: "Mysuru Region" },
  hassan: { lat: 13.0033, lng: 76.1004, region: "Mysuru Region" },
  chamarajanagar: { lat: 11.9261, lng: 76.9437, region: "Mysuru Region" },
  chamarajanagara: { lat: 11.9261, lng: 76.9437, region: "Mysuru Region" },
  chikkamagaluru: { lat: 13.3161, lng: 75.7720, region: "Mysuru Region" },
  chikmagalur: { lat: 13.3161, lng: 75.7720, region: "Mysuru Region" },
  madikeri: { lat: 12.4244, lng: 75.7382, region: "Mysuru Region" },
  kodagu: { lat: 12.4244, lng: 75.7382, region: "Mysuru Region" },
  coorg: { lat: 12.4244, lng: 75.7382, region: "Mysuru Region" },

  // Coastal Karnataka
  mangalore: { lat: 12.9141, lng: 74.8560, region: "Coastal Karnataka" },
  mangaluru: { lat: 12.9141, lng: 74.8560, region: "Coastal Karnataka" },
  "dakshina kannada": { lat: 12.9141, lng: 74.8560, region: "Coastal Karnataka" },
  udupi: { lat: 13.3409, lng: 74.7421, region: "Coastal Karnataka" },
  manipal: { lat: 13.3525, lng: 74.7865, region: "Coastal Karnataka" },
  karwar: { lat: 14.8135, lng: 74.1292, region: "Coastal Karnataka" },
  "uttara kannada": { lat: 14.8135, lng: 74.1292, region: "Coastal Karnataka" },
  bhatkal: { lat: 13.9774, lng: 74.5517, region: "Coastal Karnataka" },
  kundapura: { lat: 13.6268, lng: 74.6917, region: "Coastal Karnataka" },

  // Belagavi & Dharwad
  belgaum: { lat: 15.8497, lng: 74.4977, region: "Belagavi & Dharwad" },
  belagavi: { lat: 15.8497, lng: 74.4977, region: "Belagavi & Dharwad" },
  hubli: { lat: 15.3647, lng: 75.1240, region: "Belagavi & Dharwad" },
  hubballi: { lat: 15.3647, lng: 75.1240, region: "Belagavi & Dharwad" },
  dharwad: { lat: 15.4589, lng: 75.0078, region: "Belagavi & Dharwad" },
  gadag: { lat: 15.4316, lng: 75.6355, region: "Belagavi & Dharwad" },
  haveri: { lat: 14.7952, lng: 75.3991, region: "Belagavi & Dharwad" },
  bagalkot: { lat: 16.1691, lng: 75.6615, region: "Belagavi & Dharwad" },
  bagalkote: { lat: 16.1691, lng: 75.6615, region: "Belagavi & Dharwad" },

  // Kalaburagi & Central Karnataka
  kalaburagi: { lat: 17.3297, lng: 76.8343, region: "Kalaburagi & Central" },
  gulbarga: { lat: 17.3297, lng: 76.8343, region: "Kalaburagi & Central" },
  bidar: { lat: 17.9104, lng: 77.5199, region: "Kalaburagi & Central" },
  raichur: { lat: 16.2120, lng: 77.3439, region: "Kalaburagi & Central" },
  koppal: { lat: 15.3533, lng: 76.1557, region: "Kalaburagi & Central" },
  bellary: { lat: 15.1394, lng: 76.9214, region: "Kalaburagi & Central" },
  ballari: { lat: 15.1394, lng: 76.9214, region: "Kalaburagi & Central" },
  hosapete: { lat: 15.2689, lng: 76.3909, region: "Kalaburagi & Central" },
  hospet: { lat: 15.2689, lng: 76.3909, region: "Kalaburagi & Central" },
  vijayanagara: { lat: 15.2689, lng: 76.3909, region: "Kalaburagi & Central" },
  vijayapura: { lat: 16.8302, lng: 75.7100, region: "Kalaburagi & Central" },
  bijapur: { lat: 16.8302, lng: 75.7100, region: "Kalaburagi & Central" },
  davanagere: { lat: 14.4644, lng: 75.9218, region: "Kalaburagi & Central" },
  davangere: { lat: 14.4644, lng: 75.9218, region: "Kalaburagi & Central" },
  shivamogga: { lat: 13.9299, lng: 75.5681, region: "Kalaburagi & Central" },
  shimoga: { lat: 13.9299, lng: 75.5681, region: "Kalaburagi & Central" },
  chitradurga: { lat: 14.2251, lng: 76.3980, region: "Kalaburagi & Central" },
  yadgir: { lat: 16.7621, lng: 77.1378, region: "Kalaburagi & Central" },

  // Neighboring & Metro Hubs
  hyderabad: { lat: 17.3850, lng: 78.4867, region: "Telangana" },
  chennai: { lat: 13.0827, lng: 80.2707, region: "Tamil Nadu" },
  mumbai: { lat: 19.0760, lng: 72.8777, region: "Maharashtra" },
  pune: { lat: 18.5204, lng: 73.8567, region: "Maharashtra" },
  goa: { lat: 15.2993, lng: 74.1240, region: "Goa" },
  panaji: { lat: 15.4909, lng: 73.8278, region: "Goa" },
  delhi: { lat: 28.6139, lng: 77.2090, region: "North India" },
};

/**
 * Extracts coordinates from a string (e.g. "12.9716° N, 77.5946° E" or "12.9716, 77.5946" or Google Maps URL).
 */
export function parseCoordinatesFromString(str?: string | null): { lat: number; lng: number } | null {
  if (!str) return null;
  const text = str.trim();

  // Pattern 1: "@12.9716,77.5946" or "12.9716, 77.5946" or "12.9716,77.5946"
  const standardMatch = text.match(/[-+]?([1-8]?\d(\.\d+)?|90(\.0+)?),\s*[-+]?(180(\.0+)?|((1[0-7]\d)|([1-9]?\d))(\.\d+)?)/);
  if (standardMatch) {
    const parts = standardMatch[0].split(",");
    const lat = parseFloat(parts[0]);
    const lng = parseFloat(parts[1]);
    if (!isNaN(lat) && !isNaN(lng)) {
      return { lat, lng };
    }
  }

  // Pattern 2: "12.9716° N, 77.5946° E"
  const degMatch = text.match(/([0-9.]+)\s*°?\s*([NSns]),?\s*([0-9.]+)\s*°?\s*([EWew])/);
  if (degMatch) {
    let lat = parseFloat(degMatch[1]);
    if (degMatch[2].toUpperCase() === "S") lat = -lat;
    let lng = parseFloat(degMatch[3]);
    if (degMatch[4].toUpperCase() === "W") lng = -lng;
    if (!isNaN(lat) && !isNaN(lng)) {
      return { lat, lng };
    }
  }

  return null;
}

/**
 * Determines exact or best-matching coordinates for a branch.
 */
export function getBranchCoordinates(branch: any): { lat: number; lng: number; region: string } {
  // 1. Direct latitude & longitude props
  if (typeof branch.latitude === "number" && typeof branch.longitude === "number") {
    return {
      lat: branch.latitude,
      lng: branch.longitude,
      region: getRegionName(branch.city, branch.district, branch.state)
    };
  }

  // 2. Parse from googleMapUrl or location fields
  const parsedFromUrl = parseCoordinatesFromString(branch.googleMapUrl || branch.location || branch.mapUrl);
  if (parsedFromUrl) {
    return {
      lat: parsedFromUrl.lat,
      lng: parsedFromUrl.lng,
      region: getRegionName(branch.city, branch.district, branch.state)
    };
  }

  // 3. Match by City
  const cityKey = (branch.city || "").toLowerCase().trim();
  if (cityKey && CITY_COORDINATES[cityKey]) {
    const match = CITY_COORDINATES[cityKey];
    return { lat: match.lat, lng: match.lng, region: match.region };
  }

  // 4. Match by District
  const districtKey = (branch.district || "").toLowerCase().trim();
  if (districtKey && CITY_COORDINATES[districtKey]) {
    const match = CITY_COORDINATES[districtKey];
    return { lat: match.lat, lng: match.lng, region: match.region };
  }

  // 5. Match by Branch Name (e.g. "V-TECH Mysuru", "Bangalore Branch", "Mangalore Campus")
  const nameLower = (branch.name || branch.branchName || "").toLowerCase();
  for (const [key, val] of Object.entries(CITY_COORDINATES)) {
    if (nameLower.includes(key)) {
      return { lat: val.lat, lng: val.lng, region: val.region };
    }
  }

  // 6. Match by AddressLine1 or AddressLine2
  const addrLower = `${branch.addressLine1 || ""} ${branch.addressLine2 || ""}`.toLowerCase();
  for (const [key, val] of Object.entries(CITY_COORDINATES)) {
    if (addrLower.includes(key)) {
      return { lat: val.lat, lng: val.lng, region: val.region };
    }
  }

  // Default fallback: Bangalore Central (V-TECH HQ)
  return {
    lat: 12.9716,
    lng: 77.5946,
    region: "Bengaluru Region"
  };
}

/**
 * Returns the region category name for analytics and legend cards.
 */
export function getRegionName(city?: string, district?: string, state?: string): string {
  const c = (city || district || "").toLowerCase().trim();
  if (CITY_COORDINATES[c]) {
    return CITY_COORDINATES[c].region;
  }
  if (c.includes("bangalore") || c.includes("bengaluru") || c.includes("kolar") || c.includes("tumakuru")) {
    return "Bengaluru Region";
  }
  if (c.includes("mysore") || c.includes("mysuru") || c.includes("mandya") || c.includes("hassan")) {
    return "Mysuru Region";
  }
  if (c.includes("mangalore") || c.includes("mangaluru") || c.includes("udupi") || c.includes("karwar")) {
    return "Coastal Karnataka";
  }
  if (c.includes("belgaum") || c.includes("belagavi") || c.includes("hubli") || c.includes("dharwad")) {
    return "Belagavi & Dharwad";
  }
  return "Kalaburagi & Central";
}

/**
 * Converts Latitude & Longitude to CSS Top% and Left% percentages for map overlay.
 */
export function coordToMapPercent(
  lat: number,
  lng: number,
  bbox = KARNATAKA_BBOX
): { top: string; left: string } {
  const latSpan = bbox.maxLat - bbox.minLat;
  const lngSpan = bbox.maxLng - bbox.minLng;

  // Inverted because top: 0% is maxLat (North)
  const topRatio = (bbox.maxLat - lat) / latSpan;
  const leftRatio = (lng - bbox.minLng) / lngSpan;

  // Clamp within bounds with 4% padding
  const topClamped = Math.max(5, Math.min(95, topRatio * 100));
  const leftClamped = Math.max(5, Math.min(95, leftRatio * 100));

  return {
    top: `${topClamped.toFixed(2)}%`,
    left: `${leftClamped.toFixed(2)}%`
  };
}

/**
 * Generates an external Google Maps directions link for any branch.
 */
export function getGoogleMapsDirectionsUrl(branch: any): string {
  if (branch.googleMapUrl && branch.googleMapUrl.startsWith("http")) {
    return branch.googleMapUrl;
  }
  const query = [
    branch.name || branch.branchName,
    branch.addressLine1,
    branch.city,
    branch.pincode,
    branch.state || "Karnataka"
  ].filter(Boolean).join(", ");

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
