import { estimateDriveMinutes, googleMapsDirectionsUrl, googleMapsPinUrl, haversineKm } from "../../shared/geo.js";

export function getEffectiveCoordinates(providerDoc) {
  const p = typeof providerDoc.toObject === "function" ? providerDoc.toObject() : providerDoc;
  const useCell = Boolean(
    p.type === "TOW_TRUCK" &&
      p.liveGps?.cellTrackingEnabled &&
      typeof p.liveGps?.lat === "number" &&
      typeof p.liveGps?.lng === "number"
  );
  if (useCell) {
    const distFromHome = haversineKm(p.homeLocation.lat, p.homeLocation.lng, p.liveGps.lat, p.liveGps.lng);
    return {
      lat: p.liveGps.lat,
      lng: p.liveGps.lng,
      locationSource: distFromHome > 5 ? "CELL_GPS_ROAMING" : "CELL_GPS_LIVE",
      isRoamingOutsideHome: distFromHome > 5,
      roamingDistanceFromHomeKm: distFromHome,
    };
  }
  return {
    lat: p.homeLocation.lat,
    lng: p.homeLocation.lng,
    locationSource: "HOME_BASE",
    isRoamingOutsideHome: false,
    roamingDistanceFromHomeKm: 0,
  };
}

export function mapProviderToDto(doc, originLat = null, originLng = null, weather = "CLEAR") {
  const p = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const eff = getEffectiveCoordinates(p);
  const distanceKm =
    originLat !== null && originLng !== null
      ? haversineKm(originLat, originLng, eff.lat, eff.lng)
      : null;
  const etaMinutes = distanceKm !== null ? estimateDriveMinutes(distanceKm, p.type === "TOW_TRUCK" ? 72 : 68, weather) : null;

  return {
    id: String(p._id),
    providerCode: p.providerCode,
    type: p.type,
    brandChain: p.brandChain || "Independent",
    businessName: p.businessName,
    contactName: p.contactName,
    phone: p.phone,
    email: p.email || "",
    address: p.address,
    city: p.city,
    region: p.region,
    country: p.country,
    homeLocation: p.homeLocation,
    liveGps: p.liveGps || { cellTrackingEnabled: false, lat: null, lng: null, updatedAt: null },
    effectiveLocation: { lat: eff.lat, lng: eff.lng },
    locationSource: eff.locationSource,
    isRoamingOutsideHome: eff.isRoamingOutsideHome,
    roamingDistanceFromHomeKm: eff.roamingDistanceFromHomeKm,
    serviceRadiusKm: p.serviceRadiusKm,
    is24Hours: p.is24Hours,
    workingHours: p.workingHours,
    truckType: p.truckType,
    truckPlate: p.truckPlate || "",
    servicesOffered: p.servicesOffered || [],
    acceptsCaaAaa: p.acceptsCaaAaa,
    acceptsCreditCardRoadside: p.acceptsCreditCardRoadside,
    baseHookFee: p.baseHookFee,
    perKmRate: p.perKmRate,
    rating: Number(p.rating || 4.8),
    reviewCount: Number(p.reviewCount || 0),
    isAvailable: Boolean(p.isAvailable),
    distanceKm,
    etaMinutes,
    mapsUrl:
      originLat !== null && originLng !== null
        ? googleMapsDirectionsUrl(originLat, originLng, eff.lat, eff.lng)
        : googleMapsPinUrl(eff.lat, eff.lng),
  };
}
