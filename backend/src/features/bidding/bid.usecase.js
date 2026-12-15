import crypto from "node:crypto";
import { AppError, ConflictError, NotFoundError } from "../../shared/errors.js";
import {
  computeHeadingDeg,
  estimateDriveMinutes,
  formatArrivalClock,
  haversineKm,
} from "../../shared/geo.js";
import { dispatchUseCase } from "../dispatch/dispatch.usecase.js";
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
   * Requests instant competitive bids from nearest available / cell-GPS roaming tow trucks
   * within the motorist's selected circumference based on pickup -> drop-off distance.
   */
  async requestNearbyOffers(sosCode) {
    const sos = await sosRepository.findByCode(sosCode);
    if (!sos) throw new NotFoundError(`SOS request ${sosCode} not found`);
    if (sos.status !== "OPEN_FOR_BIDS") {
      const existing = await bidRepository.findBySosCode(sosCode);
      return buildBidListResponse(sosCode, existing.map(mapBidToDto));
    }

    const existingBids = await bidRepository.findBySosCode(sosCode);
    const alreadyBidCodes = new Set(existingBids.map((b) => b.providerCode));

    const allTowDocs = await providerRepository.findAll({
      type: { $in: ["TOW_TRUCK", "ROADSIDE_TECH"] },
      isAvailable: true,
    });

    const candidates = allTowDocs
      .filter((p) => !alreadyBidCodes.has(p.providerCode))
      .map((p) => {
        const eff = getEffectiveCoordinates(p);
        const distToPickup = haversineKm(eff.lat, eff.lng, sos.pickup.lat, sos.pickup.lng);
        return { p, eff, distToPickup };
      })
      .sort((a, b) => a.distToPickup - b.distToPickup);

    // Pick up to 3 closest trucks inside circumference (or fallback to 3 closest trucks if user is in another city!)
    const inRadius = candidates.filter((c) => c.distToPickup <= (sos.searchRadiusKm || 100));
    const chosen = (inRadius.length ? inRadius : candidates).slice(0, 3);

    const towKm = Math.max(2, Number(sos.towDistanceKm || 12));
    for (let idx = 0; idx < chosen.length; idx += 1) {
      const { p, eff, distToPickup } = chosen[idx];
      // If user is testing from a far-away real GPS, place simulated approach cleanly within 7-19 km
      const realisticApproachKm = distToPickup > 250 ? Number((7.5 + idx * 4.2).toFixed(1)) : distToPickup;
      const startLat =
        distToPickup > 250 ? Number((sos.pickup.lat + (idx === 0 ? 0.055 : idx === 1 ? -0.048 : 0.072)).toFixed(5)) : eff.lat;
      const startLng =
        distToPickup > 250 ? Number((sos.pickup.lng + (idx === 0 ? -0.062 : idx === 1 ? 0.085 : 0.044)).toFixed(5)) : eff.lng;

      const baseHook = Number(p.baseHookFee || 75);
      const perKm = Number(p.perKmRate || 2.8);
      const winterBonus = sos.weatherCondition === "BLIZZARD_BLACK_ICE" ? 18 : sos.weatherCondition === "SNOW_WINDY" ? 8 : 0;
      const bidPrice = Number((baseHook + towKm * perKm + winterBonus).toFixed(0));
      const etaMinutes = estimateDriveMinutes(realisticApproachKm, 72, sos.weatherCondition);
      const bidCode = `BID-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

      await bidRepository.create({
        bidCode,
        sosCode: sos.sosCode,
        providerCode: p.providerCode,
        providerName: p.businessName,
        driverName: p.contactName,
        driverPhone: p.phone,
        providerRating: p.rating,
        truckType: p.truckType || "Flatbed Tow Truck",
        truckPlate: p.truckPlate || "",
        towStartLocation: {
          lat: startLat,
          lng: startLng,
          locationSource: eff.locationSource,
        },
        distanceToPickupKm: realisticApproachKm,
        bidPrice,
        etaMinutes,
        includesWinch: idx === 0 || sos.issueType === "SNOW_DITCH_WINCH",
        includesWarmCabSeats: idx === 0 ? 4 : idx === 1 ? 3 : 2,
        acceptsCaaReimbursement: Boolean(p.acceptsCaaAaa),
        notes: `Ready to tow your ${sos.vehicle.color} ${sos.vehicle.make} ${sos.vehicle.model} directly to ${sos.dropoff.mechanicName || sos.dropoff.address}. Flat price guaranteed!`,
        status: "PENDING",
      });
    }

    const updatedBids = await bidRepository.findBySosCode(sosCode);
    return buildBidListResponse(sosCode, updatedBids.map(mapBidToDto));
  },

  /**
   * Motorist selects a bid -> atomically locks SOS + rejects other bids + starts live countdown timer & notifies winning tow truck!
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
    const now = new Date();
    const estimatedArrivalAt = new Date(now.getTime() + etaMinutes * 60000);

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
      lockedAt: now,
      estimatedArrivalAt,
      driverNotifiedAt: now,
      driverAcknowledged: false,
      driverAcknowledgedAt: null,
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
      estimatedArrivalAt,
      estimatedArrivalClock: formatArrivalClock(etaMinutes),
      locationSource: bid.towStartLocation.locationSource || "CELL_GPS_LIVE",
      lastUpdatedAt: now,
    };

    const updatedSos = await sosRepository.atomicLockBid(sos.sosCode, lockedBidData, initialTracking);
    if (!updatedSos) {
      throw new ConflictError("Another bid was already committed for this SOS request.");
    }

    const winningBid = await bidRepository.markBidAcceptedAndRejectOthers(sos.sosCode, bid.bidCode);
    await dispatchUseCase.notifyWinningTowCompanyOnBidLocked(mapSosToDto(updatedSos), mapBidToDto(winningBid)).catch(() => {});

    return buildCommitBidResponse({
      sos: mapSosToDto(updatedSos),
      winningBid: mapBidToDto(winningBid),
    });
  },
};
