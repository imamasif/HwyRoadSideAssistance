export function mapUserToDto(doc) {
  if (!doc) return null;
  const u = typeof doc.toObject === "function" ? doc.toObject() : doc;
  return {
    id: String(u._id),
    userCode: u.userCode,
    fullName: u.fullName,
    email: u.email,
    phone: u.phone || "",
    role: u.role,
    roadsideMembership: u.roadsideMembership || { provider: "NONE", memberNumber: "" },
    defaultVehicle: u.defaultVehicle || {},
    linkedProviderCode: u.linkedProviderCode || "",
    createdAt: u.createdAt,
  };
}
