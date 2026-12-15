export function mapDispatchAlertToDto(doc) {
  const a = typeof doc.toObject === "function" ? doc.toObject() : doc;
  return {
    id: String(a._id),
    alertCode: a.alertCode,
    eventType: a.eventType,
    sosCode: a.sosCode,
    providerCode: a.providerCode,
    providerName: a.providerName,
    recipientEmail: a.recipientEmail || "",
    distanceKm: Number(a.distanceKm || 0),
    title: a.title,
    message: a.message,
    emailDeliveryStatus: a.emailDeliveryStatus,
    readAt: a.readAt || null,
    createdAt: a.createdAt,
  };
}
