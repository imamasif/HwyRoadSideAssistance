import crypto from "crypto";
import { NotFoundError } from "../../shared/errors.js";
import { toCreateProviderCommand } from "./provider.dto.js";
import { mapProviderToDto } from "./provider.mapper.js";
import { providerRepository } from "./provider.repository.js";

export const providerUseCase = {
  async findNearby({ lat, lng, radiusKm = 100, type = "ALL", weather = "CLEAR" }) {
    const filter = type === "ALL" ? {} : { type };
    const all = await providerRepository.findAll(filter);
    const mapped = all
      .map((doc) => mapProviderToDto(doc, lat, lng, weather))
      .filter((p) => p.distanceKm !== null && p.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    const towTrucks = mapped.filter((p) => p.type === "TOW_TRUCK");
    const mechanics = mapped.filter((p) => p.type === "MECHANIC");
    const roadsideTechs = mapped.filter((p) => p.type === "ROADSIDE_TECH");
    const roamingCellGps = mapped.filter((p) => p.isRoamingOutsideHome).length;

    return {
      center: { lat, lng },
      radiusKm,
      counts: {
        total: mapped.length,
        towTrucks: towTrucks.length,
        mechanics: mechanics.length,
        roadsideTechs: roadsideTechs.length,
        roamingCellGps,
      },
      providers: mapped,
      towTrucks,
      mechanics,
      roadsideTechs,
    };
  },

  async listAll() {
    const all = await providerRepository.findAll({});
    return all.map((d) => mapProviderToDto(d));
  },

  async registerProvider(body) {
    const cmd = toCreateProviderCommand(body);
    const prefix = cmd.type === "TOW_TRUCK" ? "TOW" : cmd.type === "MECHANIC" ? "MECH" : "TECH";
    const created = await providerRepository.create({
      providerCode: `${prefix}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      ...cmd,
    });
    return mapProviderToDto(created);
  },

  async updateLiveGps(providerCode, body) {
    const existing = await providerRepository.findByCode(providerCode);
    if (!existing) throw new NotFoundError(`Provider '${providerCode}' not found.`);

    const updates = {
      "liveGps.cellTrackingEnabled": body.cellTrackingEnabled,
      "liveGps.updatedAt": new Date(),
    };
    if (typeof body.lat === "number" && typeof body.lng === "number") {
      updates["liveGps.lat"] = body.lat;
      updates["liveGps.lng"] = body.lng;
    }
    if (typeof body.isAvailable === "boolean") {
      updates.isAvailable = body.isAvailable;
    }
    const updated = await providerRepository.updateLiveGps(providerCode, updates);
    return mapProviderToDto(updated);
  },
};
