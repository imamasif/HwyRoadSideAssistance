/**
 * North American Vehicle Make, Model, Year & Color Catalog
 * Combines instant offline Canada/US defaults with LIVE NHTSA Vehicle API lookup
 * (https://vpic.nhtsa.dot.gov/api/) so stranded drivers get real make/model dropdowns
 * even in weak rural coverage AND can always type any custom text!
 */

export const POPULAR_MAKES = [
  "Acura",
  "Audi",
  "BMW",
  "Buick",
  "Cadillac",
  "Chevrolet",
  "Chrysler",
  "Dodge",
  "Ford",
  "Genesis",
  "GMC",
  "Honda",
  "Hyundai",
  "Infiniti",
  "Jeep",
  "Kia",
  "Land Rover",
  "Lexus",
  "Lincoln",
  "Mazda",
  "Mercedes-Benz",
  "Mini",
  "Mitsubishi",
  "Nissan",
  "Porsche",
  "Ram",
  "Rivian",
  "Subaru",
  "Tesla",
  "Toyota",
  "Volkswagen",
  "Volvo",
];

export const FALLBACK_MODELS_BY_MAKE = {
  Honda: ["CR-V", "CR-V Touring", "Civic", "Accord", "HR-V", "Pilot", "Odyssey", "Passport", "Ridgeline", "Fit"],
  Toyota: ["RAV4", "Corolla", "Camry", "Highlander", "Sienna", "Tacoma", "Tundra", "4Runner", "Prius", "C-HR", "Venza"],
  Ford: ["F-150", "Escape", "Explorer", "Edge", "Bronco", "Bronco Sport", "Mustang", "Mustang Mach-E", "Ranger", "Expedition", "Maverick"],
  Chevrolet: ["Silverado 1500", "Equinox", "Traverse", "Trax", "Tahoe", "Suburban", "Malibu", "Blazer", "Colorado", "Bolt EV"],
  Hyundai: ["Tucson", "Elantra", "Santa Fe", "Kona", "Palisade", "Sonata", "Venue", "IONIQ 5", "IONIQ 6"],
  Kia: ["Sportage", "Seltos", "Sorento", "Forte", "Telluride", "Soul", "Carnival", "Niro", "EV6", "K5"],
  Nissan: ["Rogue", "Sentra", "Altima", "Pathfinder", "Murano", "Kicks", "Qashqai", "Frontier", "Armada", "Leaf"],
  Mazda: ["CX-5", "CX-30", "CX-50", "CX-90", "Mazda3", "CX-9", "MX-5 Miata"],
  Subaru: ["Crosstrek", "Forester", "Outback", "Impreza", "Ascent", "WRX", "Legacy", "Solterra"],
  Jeep: ["Wrangler", "Grand Cherokee", "Compass", "Cherokee", "Gladiator", "Renegade", "Wagoneer"],
  Ram: ["1500", "2500", "3500", "ProMaster"],
  GMC: ["Sierra 1500", "Terrain", "Acadia", "Yukon", "Canyon"],
  Dodge: ["Grand Caravan", "Durango", "Charger", "Challenger", "Hornet", "Journey"],
  Volkswagen: ["Tiguan", "Jetta", "Atlas", "Taos", "Golf", "GTI", "ID.4", "Passat"],
  Tesla: ["Model 3", "Model Y", "Model S", "Model X", "Cybertruck"],
  BMW: ["X3", "X5", "3 Series", "5 Series", "X1", "X7", "i4", "iX"],
  "Mercedes-Benz": ["GLC", "GLE", "C-Class", "E-Class", "GLA", "GLB", "A-Class", "Sprinter"],
  Audi: ["Q5", "Q3", "Q7", "A4", "A3", "A6", "Q8 e-tron"],
  Lexus: ["RX 350", "NX 350", "UX", "ES 350", "IS 300", "GX", "TX"],
  Acura: ["RDX", "MDX", "Integra", "TLX"],
  Mitsubishi: ["Outlander", "RVR", "Eclipse Cross", "Mirage"],
  Volvo: ["XC60", "XC90", "XC40", "S60", "V60"],
  Chrysler: ["Pacifica", "Grand Caravan", "300"],
};

export const VEHICLE_COLORS = [
  "Pearl White",
  "White",
  "Black",
  "Jet Black",
  "Silver",
  "Metallic Gray",
  "Charcoal Gray",
  "Midnight Blue",
  "Dark Blue",
  "Light Blue",
  "Red",
  "Crimson Red",
  "Burgundy / Maroon",
  "Forest Green",
  "Green",
  "Beige / Champagne",
  "Brown / Bronze",
  "Gold",
  "Orange",
  "Yellow",
];

export const VEHICLE_YEARS = Array.from({ length: 42 }, (_, idx) => String(2026 - idx));

const modelsCache = new Map();
let cachedOnlineMakes = null;

/**
 * Fetches North American car/SUV/truck makes from NHTSA live API (merged with popular makes).
 */
export async function fetchVehicleMakesOnline() {
  if (cachedOnlineMakes) return cachedOnlineMakes;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      "https://vpic.nhtsa.dot.gov/api/vehicles/GetMakesForVehicleType/passenger%20car?format=json",
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return POPULAR_MAKES;
    const json = await res.json();
    const apiMakes = (json?.Results || [])
      .map((r) => String(r.MakeName || "").trim())
      .filter((name) => name.length >= 2 && name.length <= 28)
      .map((name) =>
        name
          .toLowerCase()
          .replace(/\b\w/g, (c) => c.toUpperCase())
          .replace("Bmw", "BMW")
          .replace("Gmc", "GMC")
      );
    const merged = Array.from(new Set([...POPULAR_MAKES, ...apiMakes])).sort((a, b) => a.localeCompare(b));
    cachedOnlineMakes = merged;
    return merged;
  } catch (_err) {
    return POPULAR_MAKES;
  }
}

/**
 * Fetches official models for a specific Make + Year from NHTSA live API (merged with instant fallback).
 */
export async function fetchVehicleModelsOnline(make, year) {
  const cleanMake = String(make || "").trim();
  if (!cleanMake || cleanMake.length < 2) return [];

  const fallbackKey = Object.keys(FALLBACK_MODELS_BY_MAKE).find(
    (k) => k.toLowerCase() === cleanMake.toLowerCase()
  );
  const fallback = fallbackKey ? FALLBACK_MODELS_BY_MAKE[fallbackKey] : [];

  const cacheKey = `${cleanMake.toLowerCase()}_${year || "any"}`;
  if (modelsCache.has(cacheKey)) return modelsCache.get(cacheKey);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const url = year
      ? `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(cleanMake)}/modelyear/${encodeURIComponent(year)}?format=json`
      : `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMake/${encodeURIComponent(cleanMake)}?format=json`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return fallback;
    const json = await res.json();
    const apiModels = (json?.Results || [])
      .map((r) => String(r.Model_Name || "").trim())
      .filter(Boolean);
    const merged = Array.from(new Set([...fallback, ...apiModels])).slice(0, 120);
    modelsCache.set(cacheKey, merged);
    return merged;
  } catch (_err) {
    return fallback;
  }
}
