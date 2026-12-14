/**
 * Request & Response DTO builders for Auth feature.
 */

export function toRegisterCommand(body) {
  return {
    fullName: body.fullName,
    email: body.email.toLowerCase(),
    phone: body.phone || "",
    password: body.password,
    role: body.role || "MOTORIST",
    roadsideMembership: {
      provider: body.roadsideProvider || "NONE",
      memberNumber: body.memberNumber || "",
    },
  };
}

export function toAuthResponseDto(userDto, token) {
  return {
    token,
    user: userDto,
  };
}
