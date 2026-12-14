export const EMERGENCY_CONTACTS = [
  {
    code: "EMG-911",
    name: "911 Emergency Police / Fire / EMS",
    phone: "911",
    category: "LIFE_SAFETY",
    availability: "24/7 Canada & USA",
    note: "Call immediately if stranded in live traffic, medical distress, or severe hypothermia risk.",
  },
  {
    code: "EMG-OPP",
    name: "OPP / Highway Patrol Non-Emergency",
    phone: "*677 (or 1-888-310-1122)",
    category: "HIGHWAY_PATROL",
    availability: "24/7 Highway Safety",
    note: "Highway shoulder patrol & traffic safety flares for rural breakdown zones.",
  },
  {
    code: "EMG-511",
    name: "511 Winter Road & Storm Conditions",
    phone: "511",
    category: "WEATHER_ROAD",
    availability: "24/7 Automated & Live",
    note: "Live black-ice alerts, highway closures, snowplow tracking across Canada/US.",
  },
  {
    code: "EMG-CAA",
    name: "CAA / AAA Roadside Member Dispatch",
    phone: "1-800-222-4357",
    category: "ROADSIDE_CLUB",
    availability: "24/7 Member Line",
    note: "Eligible for direct claim or instant reimbursement using our itemized tow receipt.",
  },
  {
    code: "EMG-CARD",
    name: "Credit Card Roadside (TD / RBC / Amex / Visa Infinite / Triangle)",
    phone: "1-800-263-2090",
    category: "CREDIT_CARD_BENEFIT",
    availability: "24/7 Cardholder Benefit",
    note: "Many Visa Infinite, Mastercard World Elite & Triangle World cards reimburse up to $100-$250 per tow.",
  },
];

export function buildSafetyDirectoryResponse({
  origin,
  radiusKm,
  weather,
  hasSmallKids,
  resources,
  uberDeepLink,
  uberTargetName,
  advisory,
}) {
  return {
    success: true,
    origin,
    radiusKm,
    weather,
    hasSmallKids,
    advisory,
    uberRide: {
      available: true,
      targetName: uberTargetName,
      deepLinkUrl: uberDeepLink,
      note: "One-tap Uber pickup from your exact roadside GPS to the nearest warm motel, shelter, or community centre.",
    },
    emergencyContacts: EMERGENCY_CONTACTS,
    counts: {
      total: resources.length,
      freeCommunityHelp: resources.filter((r) => r.isFreeHelp).length,
      motelsHotels: resources.filter((r) => r.category === "MOTEL_HOTEL").length,
      faithCenters: resources.filter((r) => ["MASJID", "CHURCH", "SYNAGOGUE"].includes(r.category)).length,
      warmingShelters: resources.filter((r) => r.category === "WARMING_SHELTER").length,
      hospitals: resources.filter((r) => r.category === "HOSPITAL").length,
    },
    resources,
  };
}
