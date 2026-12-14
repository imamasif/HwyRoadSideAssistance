export function mapPaymentToDto(doc) {
  const p = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const netAfterReimbursement = Number(
    Math.max(0, Number(p.totalCharged) - Number(p.estimatedReimbursementAmount || 0)).toFixed(2)
  );
  return {
    id: String(p._id),
    paymentCode: p.paymentCode,
    sosCode: p.sosCode,
    bidCode: p.bidCode,
    providerCode: p.providerCode,
    providerName: p.providerName,
    payerName: p.payerName,
    paymentMethod: p.paymentMethod,
    cardBrand: p.cardBrand,
    cardLast4: p.cardLast4,
    region: p.region,
    currency: p.currency,
    towBidAmount: Number(p.towBidAmount),
    dispatchFee: Number(p.dispatchFee),
    taxLabel: p.taxLabel,
    taxAmount: Number(p.taxAmount),
    tipAmount: Number(p.tipAmount || 0),
    totalCharged: Number(p.totalCharged),
    roadsideCoverageProvider: p.roadsideCoverageProvider,
    membershipId: p.membershipId || "",
    estimatedReimbursementAmount: Number(p.estimatedReimbursementAmount || 0),
    netAfterReimbursement,
    claimReferenceCode: p.claimReferenceCode || "",
    status: p.status,
    paidAt: p.createdAt,
  };
}
