export function buildPaymentResponse(payment) {
  return {
    success: true,
    message: "Online payment completed securely! Itemized roadside & CAA/Credit Card reimbursement receipt ready.",
    payment,
  };
}
