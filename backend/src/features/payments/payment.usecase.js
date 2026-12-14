import crypto from "node:crypto";
import { AppError, ConflictError, NotFoundError } from "../../shared/errors.js";
import { sosRepository } from "../sos/sos.repository.js";
import { buildPaymentResponse } from "./payment.dto.js";
import { mapPaymentToDto } from "./payment.mapper.js";
import { paymentRepository } from "./payment.repository.js";

const TAX_TABLE = {
  ON: { rate: 0.13, label: "HST (13%)" },
  NS: { rate: 0.15, label: "HST (15%)" },
  NB: { rate: 0.15, label: "HST (15%)" },
  BC: { rate: 0.05, label: "GST (5%)" },
  AB: { rate: 0.05, label: "GST (5%)" },
  QC: { rate: 0.14975, label: "GST+QST (14.98%)" },
  US: { rate: 0.08, label: "Sales Tax (8%)" },
};

const COVERAGE_REIMBURSEMENT_CAP = {
  NONE: 0,
  CAA: 175,
  AAA: 175,
  VISA_INFINITE: 125,
  MASTERCARD_WORLD_ELITE: 125,
  AMEX_PLATINUM: 150,
  CANADIAN_TIRE_TRIANGLE: 150,
};

export const paymentUseCase = {
  async checkout(payload) {
    const sos = await sosRepository.findByCode(payload.sosCode);
    if (!sos) throw new NotFoundError(`SOS request ${payload.sosCode} not found`);
    if (!sos.lockedBid?.bidCode) {
      throw new AppError("Please select and lock a tow truck bid before checkout.", 400, "NO_LOCKED_BID");
    }
    if (sos.paymentStatus === "PAID") {
      const existing = await paymentRepository.findBySosCode(sos.sosCode);
      if (existing) return buildPaymentResponse(mapPaymentToDto(existing));
      throw new ConflictError("This SOS request has already been paid.");
    }

    const towBidAmount = Number(sos.lockedBid.bidPrice);
    const dispatchFee = Number(Math.min(18, Math.max(5, towBidAmount * 0.06)).toFixed(2));
    const taxCfg = TAX_TABLE[payload.region?.toUpperCase()] || TAX_TABLE.ON;
    const taxAmount = Number(((towBidAmount + dispatchFee) * taxCfg.rate).toFixed(2));
    const tipAmount = Number(payload.tipAmount || 0);
    const totalCharged = Number((towBidAmount + dispatchFee + taxAmount + tipAmount).toFixed(2));

    const coverageProvider =
      payload.roadsideCoverageProvider || sos.roadsideCoverage?.provider || "NONE";
    const membershipId = payload.membershipId || sos.roadsideCoverage?.membershipId || "";
    const cap = COVERAGE_REIMBURSEMENT_CAP[coverageProvider] || 0;
    const estimatedReimbursementAmount = cap > 0 ? Number(Math.min(totalCharged, cap).toFixed(2)) : 0;

    const cleanDigits = String(payload.cardNumber || "4242").replace(/\D/g, "");
    const cardLast4 = cleanDigits.slice(-4) || "4242";
    const paymentCode = `PAY-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const claimReferenceCode =
      coverageProvider !== "NONE"
        ? `CLM-${coverageProvider.slice(0, 3)}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`
        : "";

    const created = await paymentRepository.create({
      paymentCode,
      sosCode: sos.sosCode,
      bidCode: sos.lockedBid.bidCode,
      providerCode: sos.lockedBid.providerCode,
      providerName: sos.lockedBid.providerName,
      payerName: payload.payerName,
      paymentMethod: payload.paymentMethod,
      cardBrand: payload.cardBrand,
      cardLast4,
      region: payload.region?.toUpperCase() || "ON",
      currency: payload.region?.toUpperCase() === "US" ? "USD" : "CAD",
      towBidAmount,
      dispatchFee,
      taxLabel: taxCfg.label,
      taxAmount,
      tipAmount,
      totalCharged,
      roadsideCoverageProvider: coverageProvider,
      membershipId,
      estimatedReimbursementAmount,
      claimReferenceCode,
      status: "PAID",
    });

    await sosRepository.updateByCode(sos.sosCode, { paymentStatus: "PAID" });

    return buildPaymentResponse(mapPaymentToDto(created));
  },

  async getBySos(sosCode) {
    const doc = await paymentRepository.findBySosCode(sosCode);
    if (!doc) throw new NotFoundError(`No payment found for SOS ${sosCode}`);
    return {
      success: true,
      payment: mapPaymentToDto(doc),
    };
  },
};
