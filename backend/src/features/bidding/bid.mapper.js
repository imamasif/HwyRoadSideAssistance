export function mapBidToDto(doc) {
  const b = typeof doc.toObject === "function" ? doc.toObject() : doc;
  return {
    id: String(b._id),
    bidCode: b.bidCode,
    sosCode: b.sosCode,
    providerCode: b.providerCode,
    providerName: b.providerName,
    driverName: b.driverName,
    driverPhone: b.driverPhone,
    providerRating: Number(b.providerRating || 4.8),
    truckType: b.truckType,
    truckPlate: b.truckPlate || "",
    towStartLocation: b.towStartLocation,
    distanceToPickupKm: Number(b.distanceToPickupKm || 0),
    bidPrice: Number(b.bidPrice),
    etaMinutes: Number(b.etaMinutes),
    includesWinch: Boolean(b.includesWinch),
    includesWarmCabSeats: Number(b.includesWarmCabSeats || 2),
    acceptsCaaReimbursement: Boolean(b.acceptsCaaReimbursement),
    notes: b.notes || "",
    status: b.status,
    createdAt: b.createdAt,
  };
}
