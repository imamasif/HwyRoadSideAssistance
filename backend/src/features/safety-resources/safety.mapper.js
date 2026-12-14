import {
  estimateDriveMinutes,
  googleMapsDirectionsUrl,
  haversineKm,
  uberRideDeepLink,
} from "../../shared/geo.js";

const CATEGORY_LABELS = {
  MOTEL_HOTEL: "Motel / Hotel",
  MASJID: "Masjid / Mosque (Free Warmth & Help)",
  CHURCH: "Church (Free Community Help)",
  SYNAGOGUE: "Synagogue (Free Community Help)",
  WARMING_SHELTER: "24/7 Free Warming Centre",
  HOSPITAL: "Hospital / Urgent Care",
  COMMUNITY_HELP: "Community Aid Centre",
};

export function mapSafetyResourceToDto(doc, originLat, originLng, weather = "CLEAR") {
  const r = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const distanceKm = haversineKm(originLat, originLng, r.location.lat, r.location.lng);
  const etaMinutes = estimateDriveMinutes(distanceKm, 65, weather);

  return {
    id: String(r._id),
    resourceCode: r.resourceCode,
    category: r.category,
    categoryLabel: CATEGORY_LABELS[r.category] || r.category,
    name: r.name,
    address: r.address,
    city: r.city,
    region: r.region,
    phone: r.phone,
    location: r.location,
    isFreeHelp: Boolean(r.isFreeHelp),
    is24Hours: Boolean(r.is24Hours),
    kidFamilyFriendly: Boolean(r.kidFamilyFriendly),
    warmShelterAvailable: Boolean(r.warmShelterAvailable),
    amenities: r.amenities || [],
    notes: r.notes || "",
    estimatedNightlyRate: Number(r.estimatedNightlyRate || 0),
    distanceKm,
    etaMinutes,
    mapsUrl: googleMapsDirectionsUrl(originLat, originLng, r.location.lat, r.location.lng),
    uberDeepLink: uberRideDeepLink(originLat, originLng, r.location.lat, r.location.lng, r.name),
  };
}
