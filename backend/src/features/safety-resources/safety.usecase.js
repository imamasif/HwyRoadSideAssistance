import crypto from "node:crypto";
import { uberRideDeepLink } from "../../shared/geo.js";
import { buildSafetyDirectoryResponse } from "./safety.dto.js";
import { mapSafetyResourceToDto } from "./safety.mapper.js";
import { safetyRepository } from "./safety.repository.js";

function buildAdvisory(hasSmallKids, weather) {
  const isHarshWinter = weather === "BLIZZARD_BLACK_ICE" || weather === "SNOW_WINDY";
  if (hasSmallKids && isHarshWinter) {
    return {
      level: "CRITICAL_FAMILY_WINTER",
      title: "PRIORITY FAMILY WINTER SAFETY ALERT",
      message:
        "You indicated small kids in harsh winter conditions. Keep hazard lights ON, check tailpipe is clear of snow before idling heat, and consider taking the nearest Uber ride or contacting a free Masjid / Church / Synagogue / 24/7 Warming Centre or Motel below while the tow truck handles your car.",
    };
  }
  if (hasSmallKids) {
    return {
      level: "FAMILY_PRIORITY",
      title: "Family & Kids Comfort Support Active",
      message:
        "Nearby kid-friendly Motels, Uber ride pickup, and free welcoming Masjids, Churches, Synagogues, and Community Warming Centres are prioritized below so your family stays safe and comfortable.",
    };
  }
  if (isHarshWinter) {
    return {
      level: "WINTER_CAUTION",
      title: "Harsh Winter / Black-Ice Safety Advisory",
      message:
        "Stay buckled inside your vehicle away from live traffic lanes. Free warming shelters, faith community centres, motels, and 511 winter road services within your selected radius are listed below.",
    };
  }
  return {
    level: "STANDARD",
    title: "Nearby Safety, Shelter & Ride-Share Options",
    message:
      "Showing nearby motels, Uber pickup options, hospitals, and free community help centres (Masjids, Churches, Synagogues, Warming Centres) inside your selected circumference.",
  };
}

export const safetyUseCase = {
  async searchNearby({ lat, lng, radiusKm, category, hasSmallKids, weather }) {
    const filter = category && category !== "ALL" ? { category } : {};
    const all = await safetyRepository.findAll(filter);

    const mapped = all
      .map((doc) => mapSafetyResourceToDto(doc, lat, lng, weather))
      .filter((r) => r.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    // Choose best default Uber drop-off target (closest warm motel or free shelter)
    const preferredUberTarget =
      mapped.find((r) => r.category === "MOTEL_HOTEL" || r.warmShelterAvailable) || mapped[0];

    const uberUrl = preferredUberTarget
      ? preferredUberTarget.uberDeepLink
      : uberRideDeepLink(lat, lng, lat + 0.03, lng + 0.03, "Nearest Warm Hotel / Shelter");

    return buildSafetyDirectoryResponse({
      origin: { lat, lng },
      radiusKm,
      weather,
      hasSmallKids,
      resources: mapped,
      uberDeepLink: uberUrl,
      uberTargetName: preferredUberTarget ? preferredUberTarget.name : "Nearest Safe Shelter",
      advisory: buildAdvisory(hasSmallKids, weather),
    });
  },

  async createResource(payload) {
    const resourceCode = `SAF-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const created = await safetyRepository.create({
      resourceCode,
      category: payload.category,
      name: payload.name,
      address: payload.address,
      city: payload.city,
      region: payload.region,
      phone: payload.phone,
      location: { lat: payload.lat, lng: payload.lng },
      isFreeHelp: payload.isFreeHelp,
      is24Hours: payload.is24Hours,
      kidFamilyFriendly: payload.kidFamilyFriendly,
      warmShelterAvailable: payload.warmShelterAvailable,
      amenities: payload.amenities,
      notes: payload.notes,
      estimatedNightlyRate: payload.estimatedNightlyRate,
    });
    return {
      success: true,
      resource: mapSafetyResourceToDto(created, payload.lat, payload.lng, "CLEAR"),
    };
  },
};
