import React, { useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Divider,
  Grid,
  Group,
  Modal,
  NumberInput,
  Paper,
  Select,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconCreditCard, IconPrinter, IconShieldCheck } from "@tabler/icons-react";
import { sosApi } from "../api/sosApi.js";

export default function PaymentCheckoutModal({ opened, onClose, activeSos, onPaid }) {
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [form, setForm] = useState({
    payerName: activeSos?.motoristName || "Sarah Patel",
    paymentMethod: "CREDIT_CARD",
    cardBrand: "Visa Infinite",
    cardNumber: "4532 0151 1283 0366",
    cardExpiry: "12/28",
    region: "ON",
    tipAmount: 10,
    roadsideCoverageProvider: activeSos?.roadsideCoverage?.provider || "CAA",
    membershipId: activeSos?.roadsideCoverage?.membershipId || "",
  });

  useEffect(() => {
    if (!opened || !activeSos) return;
    setForm((prev) => ({
      ...prev,
      payerName: activeSos.motoristName || prev.payerName,
      roadsideCoverageProvider: activeSos.roadsideCoverage?.provider || prev.roadsideCoverageProvider,
      membershipId: activeSos.roadsideCoverage?.membershipId || prev.membershipId,
    }));
    if (activeSos.paymentStatus === "PAID") {
      sosApi
        .getPaymentBySos(activeSos.sosCode)
        .then((res) => setReceipt(res.payment))
        .catch(() => setReceipt(null));
    } else {
      setReceipt(null);
    }
  }, [opened, activeSos?.sosCode, activeSos?.paymentStatus]);

  if (!activeSos?.lockedBid) return null;

  const bidAmount = Number(activeSos.lockedBid.bidPrice || 0);
  const dispatchFee = Number(Math.min(18, Math.max(5, bidAmount * 0.06)).toFixed(2));
  const taxRate = form.region === "ON" ? 0.13 : form.region === "US" ? 0.08 : 0.05;
  const estTax = Number(((bidAmount + dispatchFee) * taxRate).toFixed(2));
  const estTotal = Number((bidAmount + dispatchFee + estTax + Number(form.tipAmount || 0)).toFixed(2));

  async function handleCheckout(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await sosApi.checkoutPayment({
        sosCode: activeSos.sosCode,
        payerName: form.payerName,
        paymentMethod: form.paymentMethod,
        cardBrand: form.cardBrand,
        cardNumber: form.cardNumber,
        cardExpiry: form.cardExpiry,
        region: form.region,
        tipAmount: Number(form.tipAmount || 0),
        roadsideCoverageProvider: form.roadsideCoverageProvider,
        membershipId: form.membershipId,
      });
      setReceipt(res.payment);
      notifications.show({
        title: "Payment Successful!",
        message: `Receipt ${res.payment.paymentCode} ready for CAA / Credit Card roadside reimbursement.`,
        color: "green",
      });
      if (onPaid) onPaid(res.payment);
    } catch (err) {
      notifications.show({ title: "Payment error", message: err.message, color: "red" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Online Tow Payment & CAA / Credit Card Roadside Receipt"
      size="lg"
      radius="md"
    >
      {receipt ? (
        <Stack gap="sm">
          <Alert color="green" icon={<IconCheck size={18} />} title={`Paid & Confirmed (${receipt.paymentCode})`}>
            Paid to <b>{receipt.providerName}</b> via {receipt.cardBrand} ending in •••• {receipt.cardLast4}.
          </Alert>

          <Paper p="md" withBorder radius="md" bg="gray.0">
            <Stack gap={6}>
              <Group justify="space-between">
                <Text size="sm">Locked Tow Bid ({receipt.bidCode})</Text>
                <Text size="sm" fw={700}>
                  ${receipt.towBidAmount.toFixed(2)} {receipt.currency}
                </Text>
              </Group>
              <Group justify="space-between">
                <Text size="sm">24/7 Live Dispatch & GPS Protection Fee</Text>
                <Text size="sm">${receipt.dispatchFee.toFixed(2)}</Text>
              </Group>
              <Group justify="space-between">
                <Text size="sm">{receipt.taxLabel}</Text>
                <Text size="sm">${receipt.taxAmount.toFixed(2)}</Text>
              </Group>
              <Group justify="space-between">
                <Text size="sm">Driver Tip</Text>
                <Text size="sm">${receipt.tipAmount.toFixed(2)}</Text>
              </Group>
              <Divider />
              <Group justify="space-between">
                <Text fw={800}>Total Charged</Text>
                <Text fw={900} size="lg" c="blue.8">
                  ${receipt.totalCharged.toFixed(2)} {receipt.currency}
                </Text>
              </Group>

              {receipt.estimatedReimbursementAmount > 0 && (
                <>
                  <Divider variant="dashed" />
                  <Alert
                    color="teal"
                    variant="light"
                    icon={<IconShieldCheck size={18} />}
                    title={`CAA / Card Roadside Reimbursement Eligible (${receipt.roadsideCoverageProvider})`}
                  >
                    <Text size="xs">
                      Claim Reference: <b>{receipt.claimReferenceCode}</b>
                      {receipt.membershipId ? ` • Member ID: ${receipt.membershipId}` : ""}
                    </Text>
                    <Text size="sm" fw={800} c="teal.9" mt={4}>
                      Estimated Reimbursement: ${receipt.estimatedReimbursementAmount.toFixed(2)} • Net Out-of-Pocket: $
                      {receipt.netAfterReimbursement.toFixed(2)}
                    </Text>
                  </Alert>
                </>
              )}
            </Stack>
          </Paper>

          <Group justify="flex-end">
            <Button variant="light" leftSection={<IconPrinter size={15} />} onClick={() => window.print()}>
              Print Reimbursement Receipt
            </Button>
            <Button onClick={onClose}>Done</Button>
          </Group>
        </Stack>
      ) : (
        <form onSubmit={handleCheckout}>
          <Stack gap="sm">
            <Paper p="sm" withBorder radius="md" bg="blue.0">
              <Group justify="space-between">
                <div>
                  <Text fw={800} size="sm">
                    {activeSos.lockedBid.providerName}
                  </Text>
                  <Text size="xs" c="dimmed">
                    Locked Bid: ${bidAmount.toFixed(2)} + Dispatch ${dispatchFee.toFixed(2)} + Tax ${estTax.toFixed(2)} + Tip $
                    {Number(form.tipAmount || 0).toFixed(2)}
                  </Text>
                </div>
                <Badge size="xl" color="blue" variant="filled">
                  ${estTotal.toFixed(2)}
                </Badge>
              </Group>
            </Paper>

            <Grid gutter="xs">
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <TextInput
                  label="Cardholder Name"
                  required
                  value={form.payerName}
                  onChange={(e) => setForm({ ...form, payerName: e.target.value })}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Select
                  label="Payment Method"
                  value={form.paymentMethod}
                  onChange={(val) => setForm({ ...form, paymentMethod: val || "CREDIT_CARD" })}
                  data={[
                    { value: "CREDIT_CARD", label: "Credit Card (Visa / MC / Amex)" },
                    { value: "DEBIT_VISA", label: "Visa / Mastercard Debit" },
                    { value: "APPLE_PAY", label: "Apple Pay" },
                    { value: "GOOGLE_PAY", label: "Google Pay" },
                    { value: "CAA_DIRECT_CLAIM", label: "CAA / AAA Direct Claim + Backup Card" },
                  ]}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 7 }}>
                <TextInput
                  label="Card Number"
                  required
                  value={form.cardNumber}
                  onChange={(e) => setForm({ ...form, cardNumber: e.target.value })}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 6, sm: 2.5 }}>
                <TextInput
                  label="Expiry"
                  value={form.cardExpiry}
                  onChange={(e) => setForm({ ...form, cardExpiry: e.target.value })}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 6, sm: 2.5 }}>
                <Select
                  label="Province/US"
                  value={form.region}
                  onChange={(val) => setForm({ ...form, region: val || "ON" })}
                  data={["ON", "BC", "AB", "QC", "NS", "US"]}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 4 }}>
                <NumberInput
                  label="Driver Tip ($)"
                  min={0}
                  max={200}
                  value={form.tipAmount}
                  onChange={(val) => setForm({ ...form, tipAmount: Number(val) || 0 })}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 4 }}>
                <Select
                  label="CAA / Credit Card Plan"
                  value={form.roadsideCoverageProvider}
                  onChange={(val) => setForm({ ...form, roadsideCoverageProvider: val || "NONE" })}
                  data={[
                    { value: "NONE", label: "None" },
                    { value: "CAA", label: "CAA Canada (Up to $175)" },
                    { value: "AAA", label: "AAA USA (Up to $175)" },
                    { value: "VISA_INFINITE", label: "Visa Infinite ($125)" },
                    { value: "MASTERCARD_WORLD_ELITE", label: "MC World Elite ($125)" },
                    { value: "AMEX_PLATINUM", label: "Amex Platinum ($150)" },
                    { value: "CANADIAN_TIRE_TRIANGLE", label: "Triangle World ($150)" },
                  ]}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 4 }}>
                <TextInput
                  label="Membership / Claim ID"
                  placeholder="Optional"
                  value={form.membershipId}
                  onChange={(e) => setForm({ ...form, membershipId: e.target.value })}
                />
              </Grid.Col>
            </Grid>

            <Button
              type="submit"
              size="md"
              color="blue"
              loading={submitting}
              leftSection={<IconCreditCard size={18} />}
              fullWidth
            >
              Pay ${estTotal.toFixed(2)} Securely & Generate Roadside Claim Receipt
            </Button>
          </Stack>
        </form>
      )}
    </Modal>
  );
}
