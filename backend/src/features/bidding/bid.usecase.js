import crypto from "node:crypto";
import { AppError, ConflictError, NotFoundError } from "../../shared/errors.js";
import {
  computeHeadingDeg,
  estimateDriveMinutes,
  formatArrivalClock,
  haversineKm,
} from "../../shared/geo.js";
import { getEffectiveCoordinates } from "../providers/provider.mapper.js";
import { providerRepository } from "../providers/provider.repository.js";
import { mapSosToDto } from "../sos/sos.mapper.js";
import { sosRepository } from "../sos/sos.repository.js";
import { buildBidListResponse, buildCommitBidResponse } from "./bid.dto.js";
import { mapBidToDto } from "./bid.mapper.js";
import { bidRepository } from "./bid.repository.js";

export const bidUseCase = {
  async listBySos(sosCode) {
    const bids = await bidRepository.findBySosCode(sosCode);
    return buildBidListResponse(sosCode, bids.map(mapBidToDto));
  },

  async submitBid(payload) {
    const sos = await sosRepository.findByCode(payload.sosCode);
    if (!sos) throw new NotFoundError(`SOS request ${payload.sosCode} not found`);
    if (sos.status !== "OPEN_FOR_BIDS") {
      throw new ConflictError("This SOS request is already locked with a tow truck or closed.");
    }

    const provider = await providerRepository.findByCode(payload.providerCode);
    if (!provider) throw new NotFoundError(`Tow truck provider ${payload.providerCode} not found`);
    if (!["TOW_TRUCK", "ROADSIDE_TECH"].includes(provider.type)) {
      throw new AppError("Only Tow Truck or Roadside Tech accounts can submit rescue bids.", 400);
    }

    const eff = getEffectiveCoordinates(provider);
    const distanceToPickupKm = haversineKm(eff.lat, eff.lng, sos.pickup.lat, sos.pickup.lng);
    const computedEta =
      payload.etaMinutes || estimateDriveMinutes(distanceToPickupKm, 74, sos.weatherCondition);

    const bidCode = `BID-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const created = await bidRepository.create({
      bidCode,
      sosCode: sos.sosCode,
      providerCode: provider.providerCode,
      providerName: provider.businessName,
      driverName: provider.contactName,
      driverPhone: provider.phone,
      providerRating: provider.rating,
      truckType: provider.truckType || "Flatbed Tow Truck",
      truckPlate: provider.truckPlate || "",
      towStartLocation: {
        lat: eff.lat,
        lng: eff.lng,
        locationSource: eff.locationSource,
      },
      distanceToPickupKm,
      bidPrice: Number(payload.bidPrice.toFixed(2)),
      etaMinutes: computedEta,
      includesWinch: payload.includesWinch,
      includesWarmCabSeats: payload.includesWarmCabSeats,
      acceptsCaaReimbursement: payload.acceptsCaaReimbursement,
      notes: payload.notes,
      status: "PENDING",
    });

    return {
      success: true,
      bid: mapBidToDto(created),
    };
  },

  /**
   * Motorist selects a bid -> atomically locks SOS + rejects other bids + activates live Uber-style tracking!
   */
  async commitAndLockBid(bidCode) {
    const bid = await bidRepository.findByCode(bidCode);
    if (!bid) throw new NotFoundError(`Bid ${bidCode} not found`);

    const sos = await sosRepository.findByCode(bid.sosCode);
    if (!sos) throw new NotFoundError(`SOS ${bid.sosCode} not found`);
    if (sos.status !== "OPEN_FOR_BIDS") {
      throw new ConflictError(`SOS ${bid.sosCode} is already locked (${sos.status}).`);
    }

    const startLat = bid.towStartLocation.lat;
    const startLng = bid.towStartLocation.lng;
    const distanceRemainingKm = haversineKm(startLat, startLng, sos.pickup.lat, sos.pickup.lng);
    const etaMinutes = bid.etaMinutes || estimateDriveMinutes(distanceRemainingKm, 74, sos.weatherCondition);

    const lockedBidData = {
      bidCode: bid.bidCode,
      providerCode: bid.providerCode,
      providerName: bid.providerName,
      driverName: bid.driverName,
      driverPhone: bid.driverPhone,
      truckType: bid.truckType,
      truckPlate: bid.truckPlate,
      bidPrice: bid.bidPrice,
      etaMinutes,
      lockedAt: new Date(),
    };

    const initialTracking = {
      active: true,
      phase: "EN_ROUTE_TO_PICKUP",
      startLat,
      startLng,
      towLat: startLat,
      towLng: startLng,
      targetLat: sos.pickup.lat,
      targetLng: sos.pickup.lng,
      targetLabel: sos.pickup.address,
      headingDeg: computeHeadingDeg(startLat, startLng, sos.pickup.lat, sos.pickup.lng),
      speedKmh: 74,
      progressPct: 6,
      distanceRemainingKm,
      etaMinutes,
      estimatedArrivalClock: formatArrivalClock(etaMinutes),
      locationSource: bid.towStartLocation.locationSource || "CELL_GPS_LIVE",
      lastUpdatedAt: new Date(),
    };

    const updatedSos = await sosRepository.atomicLockBid(sos.sosCode, lockedBidData, initialTracking);
    if (!updatedSos) {
      throw new ConflictError("Another bid was already committed for this SOS request.");
    }

    const winningBid = await bidRepository.markBidAcceptedAndRejectOthers(sos.sosCode, bid.bidCode);

    return buildCommitBidResponse({
      sos: mapSosToDto(updatedSos),
      winningBid: mapBidToDto(winningBid),
    });
  },
};
