export function toCreateProviderCommand(body) {
  return {
    type: body.type,
    brandChain: body.brandChain || "Independent",
    businessName: body.businessName,
    contactName: body.contactName,
    phone: body.phone,
    email: body.email || "",
    address: body.address,
    city: body.city,
    region: body.region || "ON",
    country: body.country || "CA",
    homeLocation: { lat: Number(body.lat), lng: Number(body.lng) },
    liveGps: {
      cellTrackingEnabled: Boolean(body.cellTrackingEnabled),
      lat: body.cellTrackingEnabled ? Number(body.lat) : null,
      lng: body.cellTrackingEnabled ? Number(body.lng) : null,
      updatedAt: body.cellTrackingEnabled ? new Date() : null,
    },
    serviceRadiusKm: Number(body.serviceRadiusKm || 120),
    is24Hours: Boolean(body.is24Hours),
    workingHours: body.workingHours || (body.is24Hours ? "Open 24/7" : "08:00 AM - 08:00 PM"),
    truckType: body.truckType || "Flatbed Tow Truck",
    truckPlate: body.truckPlate || "",
    servicesOffered: body.servicesOffered?.length
      ? body.servicesOffered
      : body.type === "MECHANIC"
        ? ["Engine Diagnostics", "Tire & Battery", "Brakes & Alternator", "Winter Cold-Start Rescue"]
        : ["Flatbed Tow", "Winch-Out (Snow/Ditch)", "Battery Boost", "Tire Change", "Fuel Delivery"],
    acceptsCaaAaa: Boolean(body.acceptsCaaAaa),
    acceptsCreditCardRoadside: Boolean(body.acceptsCreditCardRoadside),
    baseHookFee: Number(body.baseHookFee ?? 85),
    perKmRate: Number(body.perKmRate ?? 3.25),
    isAvailable: true,
  };
}
