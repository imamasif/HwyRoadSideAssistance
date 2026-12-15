import crypto from "node:crypto";
import { AppError, NotFoundError } from "../../shared/errors.js";
import {
  computeHeadingDeg,
  estimateDriveMinutes,
  formatArrivalClock,
  haversineKm,
  interpolatePosition,
} from "../../shared/geo.js";
import { dispatchUseCase } from "../dispatch/dispatch.usecase.js";
import { providerRepository } from "../providers/provider.repository.js";
import { buildSosDetailResponse, buildSosListResponse, buildTrackingResponse } from "./sos.dto.js";
import { mapSosToDto } from "./sos.mapper.js";
import { sosRepository } from "./sos.repository.js";

export const sosUseCase = {
  async createSos(payload) {
    const sosCode = `SOS-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const towDistanceKm = haversineKm(
      payload.pickup.lat,
      payload.pickup.lng,
      payload.dropoff.lat,
      payload.dropoff.lng
    );

    const created = await sosRepository.create({
      sosCode,
      ...payload,
      towDistanceKm,
      status: "OPEN_FOR_BIDS",
    });

    const sosDto = mapSosToDto(created);
    let notifiedTowCompanies = [];
    try {
      notifiedTowCompanies = await dispatchUseCase.notifyNearbyTowCompaniesOnNewSos(sosDto);
    } catch (_err) {
      notifiedTowCompanies = [];
    }

    return {
      ...buildSosDetailResponse(sosDto),
      notifiedTowCount: notifiedTowCompanies.length,
      notifiedTowCompanies,
    };
  },

  async listSos({ status, providerCode, lat, lng, radiusKm }) {
    const filter = {};
    if (status && status !== "ALL") filter.status = status;
    if (providerCode) filter["lockedBid.providerCode"] = providerCode;
    const docs = await sosRepository.findAll(filter);
    const hasCoords = typeof lat === "number" && typeof lng === "number";

    let items = docs.map((d) => mapSosToDto(d, hasCoords ? lat : null, hasCoords ? lng : null));
    if (hasCoords && typeof radiusKm === "number") {
      items = items.filter((item) => item.distanceFromViewerKm <= radiusKm);
      items.sort((a, b) => a.distanceFromViewerKm - b.distanceFromViewerKm);
    }
    return buildSosListResponse(items);
  },

  async acknowledgeDispatch(sosCode) {
    const doc = await sosRepository.findByCode(sosCode);
    if (!doc) throw new NotFoundError(`SOS request ${sosCode} not found`);
    if (!doc.lockedBid?.bidCode) {
      throw new AppError("No tow truck has been locked for this SOS yet.", 400);
    }
    const updated = await sosRepository.updateByCode(sosCode, {
      "lockedBid.driverAcknowledged": true,
      "lockedBid.driverAcknowledgedAt": new Date(),
    });
    return {
      success: true,
      message: `${updated.lockedBid.providerName} confirmed dispatch and is on the way!`,
      sos: mapSosToDto(updated),
    };
  },

  async getByCode(sosCode) {
    const doc = await sosRepository.findByCode(sosCode);
    if (!doc) throw new NotFoundError(`SOS request ${sosCode} not found`);
    return buildSosDetailResponse(mapSosToDto(doc));
  },

  async getTracking(sosCode) {
    const doc = await sosRepository.findByCode(sosCode);
    if (!doc) throw new NotFoundError(`SOS request ${sosCode} not found`);
    return buildTrackingResponse(mapSosToDto(doc));
  },

  /**
   * Real-time cell-phone GPS update pushed by the locked Tow Truck operator.
   */
  async updateTrackingLocation(sosCode, { lat, lng, speedKmh, phase }) {
    const doc = await sosRepository.findByCode(sosCode);
    if (!doc) throw new NotFoundError(`SOS request ${sosCode} not found`);
    if (!doc.lockedBid?.bidCode) {
      throw new AppError("Lock a tow truck bid first before updating live tracking", 400, "NO_LOCKED_TOW");
    }

    const nextPhase = phase || doc.liveTracking?.phase || "EN_ROUTE_TO_PICKUP";
    const isTowingLeg = nextPhase === "TOWING_TO_DROPOFF" || nextPhase === "COMPLETED";
    const targetLat = isTowingLeg ? doc.dropoff.lat : doc.pickup.lat;
    const targetLng = isTowingLeg ? doc.dropoff.lng : doc.pickup.lng;
    const targetLabel = isTowingLeg
      ? doc.dropoff.mechanicName || doc.dropoff.address
      : doc.pickup.address;

    const startLat = doc.liveTracking?.startLat ?? lat;
    const startLng = doc.liveTracking?.startLng ?? lng;
    const totalLegKm = Math.max(0.5, haversineKm(startLat, startLng, targetLat, targetLng));
    const remainingKm = nextPhase === "COMPLETED" ? 0 : haversineKm(lat, lng, targetLat, targetLng);
    const etaMinutes =
      nextPhase === "COMPLETED" || remainingKm <= 0.3
        ? 0
        : estimateDriveMinutes(remainingKm, speedKmh, doc.weatherCondition);
    const progressPct =
      nextPhase === "COMPLETED"
        ? 100
        : Math.min(99, Math.max(5, Math.round(((totalLegKm - remainingKm) / totalLegKm) * 100)));

    const nextStatus =
      nextPhase === "COMPLETED"
        ? "COMPLETED"
        : nextPhase === "TOWING_TO_DROPOFF"
          ? "TOWING_TO_DROPOFF"
          : nextPhase === "ARRIVED_AT_VEHICLE" || remainingKm <= 0.35
            ? "ARRIVED_AT_VEHICLE"
            : "EN_ROUTE_TO_PICKUP";

    const updated = await sosRepository.updateByCode(sosCode, {
      status: nextStatus,
      liveTracking: {
        active: nextStatus !== "COMPLETED",
        phase: nextStatus,
        startLat,
        startLng,
        towLat: lat,
        towLng: lng,
        targetLat,
        targetLng,
        targetLabel,
        headingDeg: computeHeadingDeg(lat, lng, targetLat, targetLng),
        speedKmh: nextStatus === "ARRIVED_AT_VEHICLE" || nextStatus === "COMPLETED" ? 0 : speedKmh,
        progressPct: nextStatus === "ARRIVED_AT_VEHICLE" || nextStatus === "COMPLETED" ? 100 : progressPct,
        distanceRemainingKm: nextStatus === "COMPLETED" ? 0 : remainingKm,
        etaMinutes: nextStatus === "ARRIVED_AT_VEHICLE" || nextStatus === "COMPLETED" ? 0 : etaMinutes,
        estimatedArrivalAt:
          nextStatus === "ARRIVED_AT_VEHICLE" || nextStatus === "COMPLETED"
            ? new Date()
            : new Date(Date.now() + etaMinutes * 60000),
        estimatedArrivalClock: formatArrivalClock(
          nextStatus === "ARRIVED_AT_VEHICLE" || nextStatus === "COMPLETED" ? 0 : etaMinutes
        ),
        locationSource: "CELL_GPS_LIVE",
        lastUpdatedAt: new Date(),
      },
    });

    // Also sync tow truck's live cell GPS in the Provider directory!
    if (doc.lockedBid.providerCode) {
      await providerRepository.updateLiveGps(doc.lockedBid.providerCode, {
        "liveGps.cellTrackingEnabled": true,
        "liveGps.lat": lat,
        "liveGps.lng": lng,
        "liveGps.updatedAt": new Date(),
      });
    }

    return buildTrackingResponse(mapSosToDto(updated));
  },

  /**
   * Uber-style live movement tick: smoothly advances the tow truck along its live leg
   * (Approaching Stranded Car -> Arrived & Loading -> Towing to Drop-off -> Completed).
   */
  async advanceTrackingStep(sosCode, { stepFraction = 0.22 } = {}) {
    const doc = await sosRepository.findByCode(sosCode);
    if (!doc) throw new NotFoundError(`SOS request ${sosCode} not found`);
    if (!doc.lockedBid?.bidCode) {
      throw new AppError("Lock a tow truck bid first to start live Uber-style tracking", 400, "NO_LOCKED_TOW");
    }

    const tr = doc.liveTracking || {};
    let phase = tr.phase || "EN_ROUTE_TO_PICKUP";

    // Transition from ARRIVED -> TOWING_TO_DROPOFF
    if (phase === "ARRIVED_AT_VEHICLE") {
      const startLat = doc.pickup.lat;
      const startLng = doc.pickup.lng;
      const targetLat = doc.dropoff.lat;
      const targetLng = doc.dropoff.lng;
      const nextPos = interpolatePosition(startLat, startLng, targetLat, targetLng, Math.min(0.25, stepFraction));
      const remKm = haversineKm(nextPos.lat, nextPos.lng, targetLat, targetLng);
      const etaMins = estimateDriveMinutes(remKm, 66, doc.weatherCondition);
      const updated = await sosRepository.updateByCode(sosCode, {
        status: "TOWING_TO_DROPOFF",
        liveTracking: {
          active: true,
          phase: "TOWING_TO_DROPOFF",
          startLat,
          startLng,
          towLat: nextPos.lat,
          towLng: nextPos.lng,
          targetLat,
          targetLng,
          targetLabel: doc.dropoff.mechanicName || doc.dropoff.address,
          headingDeg: computeHeadingDeg(nextPos.lat, nextPos.lng, targetLat, targetLng),
          speedKmh: 66,
          progressPct: Math.round(Math.min(0.25, stepFraction) * 100),
          distanceRemainingKm: remKm,
          etaMinutes: etaMins,
          estimatedArrivalAt: new Date(Date.now() + etaMins * 60000),
          estimatedArrivalClock: formatArrivalClock(etaMins),
          locationSource: "CELL_GPS_LIVE",
          lastUpdatedAt: new Date(),
        },
      });
      return buildTrackingResponse(mapSosToDto(updated));
    }

    if (phase === "COMPLETED") {
      return buildTrackingResponse(mapSosToDto(doc));
    }

    const isTowing = phase === "TOWING_TO_DROPOFF";
    const startLat = tr.startLat ?? (isTowing ? doc.pickup.lat : doc.pickup.lat + 0.08);
    const startLng = tr.startLng ?? (isTowing ? doc.pickup.lng : doc.pickup.lng + 0.08);
    const targetLat = isTowing ? doc.dropoff.lat : doc.pickup.lat;
    const targetLng = isTowing ? doc.dropoff.lng : doc.pickup.lng;

    const currentProgress = Number(tr.progressPct || 0) / 100;
    const nextFraction = Math.min(1, currentProgress + stepFraction);
    const nextPos = interpolatePosition(startLat, startLng, targetLat, targetLng, nextFraction);
    const remKm = nextFraction >= 0.98 ? 0 : haversineKm(nextPos.lat, nextPos.lng, targetLat, targetLng);
    const speedKmh = isTowing ? 66 : 74;
    const etaMins = remKm <= 0.35 ? 0 : estimateDriveMinutes(remKm, speedKmh, doc.weatherCondition);

    let nextPhase = phase;
    let nextStatus = doc.status;
    if (nextFraction >= 0.98 || remKm <= 0.35) {
      if (isTowing) {
        nextPhase = "COMPLETED";
        nextStatus = "COMPLETED";
      } else {
        nextPhase = "ARRIVED_AT_VEHICLE";
        nextStatus = "ARRIVED_AT_VEHICLE";
      }
    }

    const updated = await sosRepository.updateByCode(sosCode, {
      status: nextStatus,
      liveTracking: {
        active: nextPhase !== "COMPLETED",
        phase: nextPhase,
        startLat,
        startLng,
        towLat: nextPos.lat,
        towLng: nextPos.lng,
        targetLat,
        targetLng,
        targetLabel: isTowing ? doc.dropoff.mechanicName || doc.dropoff.address : doc.pickup.address,
        headingDeg: computeHeadingDeg(nextPos.lat, nextPos.lng, targetLat, targetLng),
        speedKmh: nextPhase === "ARRIVED_AT_VEHICLE" || nextPhase === "COMPLETED" ? 0 : speedKmh,
        progressPct: Math.min(100, Math.round(nextFraction * 100)),
        distanceRemainingKm: remKm,
        etaMinutes: etaMins,
        estimatedArrivalAt: new Date(Date.now() + etaMins * 60000),
        estimatedArrivalClock: formatArrivalClock(etaMins),
        locationSource: "CELL_GPS_LIVE",
        lastUpdatedAt: new Date(),
      },
    });

    return buildTrackingResponse(mapSosToDto(updated));
  },
};
