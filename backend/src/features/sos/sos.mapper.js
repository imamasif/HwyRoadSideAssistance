import { googleMapsDirectionsUrl, haversineKm } from "../../shared/geo.js";

export function mapSosToDto(doc, viewerLat = null, viewerLng = null) {
  const s = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const distanceFromViewerKm =
    viewerLat !== null && viewerLng !== null
      ? haversineKm(viewerLat, viewerLng, s.pickup.lat, s.pickup.lng)
      : null;

  return {
    id: String(s._id),
    sosCode: s.sosCode,
    motoristName: s.motoristName,
    motoristPhone: s.motoristPhone,
    motoristEmail: s.motoristEmail || "",
    vehicle: s.vehicle,
    issueType: s.issueType,
    issueTypes: s.issueTypes?.length ? s.issueTypes : [s.issueType],
    issueDescription: s.issueDescription || "",
    pickup: s.pickup,
    dropoff: s.dropoff,
    searchRadiusKm: s.searchRadiusKm,
    towDistanceKm: Number(s.towDistanceKm || 0),
    hasFamilyWithKids: Boolean(s.hasFamilyWithKids),
    kidsCount: Number(s.kidsCount || 0),
    weatherCondition: s.weatherCondition,
    roadsideCoverage: s.roadsideCoverage || { provider: "NONE", membershipId: "" },
    status: s.status,
    lockedBid: s.lockedBid?.bidCode ? s.lockedBid : null,
    paymentStatus: s.paymentStatus || "UNPAID",
    reviewSubmitted: Boolean(s.reviewSubmitted),
    liveTracking: s.liveTracking || { active: false, phase: "IDLE" },
    distanceFromViewerKm,
    routeMapsUrl: googleMapsDirectionsUrl(s.pickup.lat, s.pickup.lng, s.dropoff.lat, s.dropoff.lng),
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  };
}
