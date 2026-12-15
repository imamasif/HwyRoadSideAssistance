import React, { useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Grid,
  Group,
  NumberInput,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconAlertTriangle,
  IconCarCrash,
  IconCheck,
  IconMapPin,
  IconSnowflake,
  IconTool,
  IconUsers,
} from "@tabler/icons-react";
import { sosApi } from "../api/sosApi.js";

const ISSUE_OPTIONS = [
  { value: "ENGINE_FAILURE", label: "Engine / Alternator Breakdown (Needs Tow)" },
  { value: "SNOW_DITCH_WINCH", label: "Slid Into Snow / Ditch (Needs Winch-Out)" },
  { value: "FLAT_TIRE", label: "Flat / Blown Tire" },
  { value: "DEAD_BATTERY", label: "Dead Battery / Won't Start in Cold" },
  { value: "OVERHEATING", label: "Engine Overheating / Coolant Leak" },
  { value: "OUT_OF_FUEL", label: "Out of Fuel / EV Out of Charge" },
  { value: "ACCIDENT_TOW", label: "Collision / Accident Tow" },
  { value: "LOCKOUT", label: "Keys Locked Inside Car" },
  { value: "OTHER", label: "Other Roadside Emergency" },
];

const WEATHER_OPTIONS = [
  { value: "CLEAR", label: "Clear / Dry Road" },
  { value: "RAIN_FOG", label: "Heavy Rain / Low Visibility Fog" },
  { value: "SNOW_WINDY", label: "Snowing & Windy (Cold)" },
  { value: "BLIZZARD_BLACK_ICE", label: "Harsh Blizzard / Black Ice (-15°C+)" },
];

const COVERAGE_OPTIONS = [
  { value: "NONE", label: "Pay Directly (No Club)" },
  { value: "CAA", label: "CAA Membership (Canada — Receipt Reimbursement)" },
  { value: "AAA", label: "AAA Membership (USA — Receipt Reimbursement)" },
  { value: "VISA_INFINITE", label: "Visa Infinite Roadside Assistance" },
  { value: "MASTERCARD_WORLD_ELITE", label: "Mastercard World Elite Roadside" },
  { value: "AMEX_PLATINUM", label: "American Express Platinum Roadside" },
  { value: "CANADIAN_TIRE_TRIANGLE", label: "Canadian Tire Triangle World Elite Roadside" },
];

export default function SosWizardCard({
  origin,
  gpsStatus = "demo",
  radiusKm,
  mechanics = [],
  allMechanics = [],
  user,
  selectedDropoffMechanic,
  weatherCondition,
  hasFamilyWithKids,
  onSelectDropoffMechanic,
  onWeatherChange,
  onFamilyChange,
  onSosCreated,
}) {
  const [submitting, setSubmitting] = useState(false);
  const displayedMechanics = mechanics.length ? mechanics : allMechanics;

  const [form, setForm] = useState({
    motoristName: user?.fullName || "Sarah Patel",
    motoristPhone: user?.phone || "416-555-0192",
    motoristEmail: user?.email || "",
    make: "Honda",
    model: "CR-V Touring",
    year: 2022,
    color: "Pearl White",
    licensePlate: "CYTR-409",
    drivetrain: "AWD",
    vehicleNotes: "AWD vehicle — flatbed or AWD dollies needed.",
    issueType: "ENGINE_FAILURE",
    issueDescription: "Car stalled while driving — need tow to maintenance shop.",
    pickupAddress: "My Live GPS Breakdown Location",
    highwayNote: "Hazard lights flashing on shoulder",
    dropoffMechanicCode: displayedMechanics[0]?.providerCode || "MECH-MRLB1",
    customDropoffAddress: "355 Speedvale Ave E, Guelph, ON",
    kidsCount: 2,
    coverageProvider: "CAA",
    membershipId: "",
  });

  useEffect(() => {
    if (selectedDropoffMechanic) {
      setForm((prev) => ({
        ...prev,
        dropoffMechanicCode: selectedDropoffMechanic.providerCode,
        customDropoffAddress: `${selectedDropoffMechanic.address}, ${selectedDropoffMechanic.city}`,
      }));
    } else if (displayedMechanics.length && !displayedMechanics.some((m) => m.providerCode === form.dropoffMechanicCode) && form.dropoffMechanicCode !== "CUSTOM") {
      setForm((prev) => ({
        ...prev,
        dropoffMechanicCode: displayedMechanics[0].providerCode,
      }));
    }
  }, [selectedDropoffMechanic, displayedMechanics.length]);

  useEffect(() => {
    if (gpsStatus === "live") {
      setForm((prev) => ({
        ...prev,
        pickupAddress: `Live GPS (${origin.lat.toFixed(4)}, ${origin.lng.toFixed(4)})`,
      }));
    }
  }, [origin.lat, origin.lng, gpsStatus]);

  useEffect(() => {
    if (user) {
      const clubRaw = user.roadsideMembership?.provider || "NONE";
      const normalizedClub = clubRaw.startsWith("CAA") ? "CAA" : clubRaw === "TD_AUTO_CLUB" ? "VISA_INFINITE" : clubRaw;
      setForm((prev) => ({
        ...prev,
        motoristName: user.fullName || prev.motoristName,
        motoristPhone: user.phone || prev.motoristPhone,
        motoristEmail: user.email || prev.motoristEmail,
        coverageProvider: normalizedClub || prev.coverageProvider,
        membershipId: user.roadsideMembership?.memberNumber || prev.membershipId,
      }));
    }
  }, [user]);

  const mechanicSelectData = [
    ...displayedMechanics.map((m) => ({
      value: m.providerCode,
      label: `${m.businessName} (${m.distanceKm != null ? `${m.distanceKm} km` : m.city} • ${m.brandChain})`,
    })),
    { value: "CUSTOM", label: "Custom Maintenance / Home Drop-Off Address" },
  ];

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const chosenMech = displayedMechanics.find((m) => m.providerCode === form.dropoffMechanicCode);
      const dropoff = chosenMech
        ? {
            lat: chosenMech.homeLocation.lat,
            lng: chosenMech.homeLocation.lng,
            address: `${chosenMech.address}, ${chosenMech.city}, ${chosenMech.region}`,
            mechanicCode: chosenMech.providerCode,
            mechanicName: chosenMech.businessName,
          }
        : {
            lat: Number((origin.lat + 0.045).toFixed(5)),
            lng: Number((origin.lng - 0.065).toFixed(5)),
            address: form.customDropoffAddress || "Nearest Repair Shop",
            mechanicCode: "",
            mechanicName: form.customDropoffAddress || "Custom Drop-Off",
          };

      const createdRes = await sosApi.create({
        motoristName: form.motoristName,
        motoristPhone: form.motoristPhone,
        motoristEmail: form.motoristEmail,
        vehicle: {
          make: form.make,
          model: form.model,
          year: Number(form.year),
          color: form.color,
          licensePlate: form.licensePlate,
          drivetrain: form.drivetrain,
          notes: form.vehicleNotes,
        },
        issueType: form.issueType,
        issueDescription: form.issueDescription,
        pickup: {
          lat: origin.lat,
          lng: origin.lng,
          address: form.pickupAddress,
          highwayNote: form.highwayNote,
        },
        dropoff,
        searchRadiusKm: radiusKm,
        hasFamilyWithKids,
        kidsCount: hasFamilyWithKids ? Number(form.kidsCount || 1) : 0,
        weatherCondition,
        roadsideCoverage: {
          provider: form.coverageProvider,
          membershipId: form.membershipId,
        },
      });

      // Immediately request competing price offers from nearest running / roaming tow trucks!
      let bids = [];
      try {
        const offerRes = await sosApi.requestNearbyOffers(createdRes.sos.sosCode);
        bids = offerRes.bids || [];
      } catch (_offerErr) {
        bids = [];
      }

      notifications.show({
        title: `Tow Offers Received (${createdRes.sos.sosCode})`,
        message: `${bids.length} nearby tow truck offers are ready for your route to ${dropoff.mechanicName}! Choose one to lock it green and start the countdown timer.`,
        color: "teal",
      });

      if (onSosCreated) onSosCreated(createdRes.sos, bids);
    } catch (err) {
      notifications.show({ title: "Could not request tow offers", message: err.message, color: "red" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card shadow="sm" padding="md" radius="md" withBorder>
      <form onSubmit={handleSubmit}>
        <Stack gap="md">
          <Group justify="space-between" wrap="wrap">
            <Group gap="xs">
              <IconCarCrash size={24} color="#e03131" />
              <div>
                <Text fw={800} size="md">
                  Step 1 & 2: Pick Where to Tow Your Car & Request Competing Tow Bids
                </Text>
                <Text size="xs" c="dimmed">
                  Choose any nearby mechanic (Mr. Lube + Tires, Canadian Tire, Costco, Midas, or local 24/7 shop) and get instant tow truck price offers.
                </Text>
              </div>
            </Group>
            <Badge color="red" variant="filled">
              24/7 LIVE OFFERS
            </Badge>
          </Group>

          {/* Visual Quick-Pick Nearest Maintenance Shops (Mr. Lube, Canadian Tire, Costco, Midas, 24/7) */}
          <div>
            <Text size="xs" fw={800} c="blue.9" mb={6}>
              <IconTool size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
              CHOOSE YOUR MAINTENANCE DESTINATION (NEAREST OPTIONS WITHIN {radiusKm} KM):
            </Text>
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="xs">
              {displayedMechanics.slice(0, 6).map((m) => {
                const isSelected = form.dropoffMechanicCode === m.providerCode;
                return (
                  <Paper
                    key={m.providerCode}
                    p="sm"
                    radius="md"
                    withBorder
                    onClick={() => {
                      setForm((prev) => ({
                        ...prev,
                        dropoffMechanicCode: m.providerCode,
                        customDropoffAddress: `${m.address}, ${m.city}`,
                      }));
                      if (onSelectDropoffMechanic) onSelectDropoffMechanic(m);
                    }}
                    style={{
                      cursor: "pointer",
                      borderColor: isSelected ? "#2b8a3e" : "#dee2e6",
                      borderWidth: isSelected ? 2.5 : 1,
                      background: isSelected ? "#ebfbee" : "#ffffff",
                      transition: "all 140ms ease",
                    }}
                  >
                    <Group justify="space-between" align="flex-start" wrap="nowrap" gap={6}>
                      <div>
                        <Group gap={5} wrap="wrap">
                          <Badge
                            size="xs"
                            color={
                              m.brandChain.includes("Mr. Lube")
                                ? "yellow"
                                : m.brandChain.includes("Canadian Tire")
                                  ? "red"
                                  : m.brandChain.includes("Costco")
                                    ? "blue"
                                    : "orange"
                            }
                            variant="filled"
                          >
                            {m.brandChain}
                          </Badge>
                          {m.is24Hours && (
                            <Badge size="xs" color="green" variant="light">
                              24/7
                            </Badge>
                          )}
                        </Group>
                        <Text fw={800} size="xs" mt={4} lh={1.3}>
                          {m.businessName}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {m.address}, {m.city}
                        </Text>
                      </div>
                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        {m.distanceKm != null && (
                          <Badge color={isSelected ? "green" : "gray"} variant="light" size="sm">
                            {m.distanceKm} km
                          </Badge>
                        )}
                        {isSelected && (
                          <Text size="xs" fw={800} c="green.8" mt={4}>
                            <IconCheck size={12} style={{ verticalAlign: "middle" }} /> Chosen
                          </Text>
                        )}
                      </div>
                    </Group>
                  </Paper>
                );
              })}
            </SimpleGrid>
          </div>

          <Grid gutter="xs">
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <TextInput
                label="Your Pickup Location (Live GPS)"
                leftSection={<IconMapPin size={15} color="#e03131" />}
                required
                value={form.pickupAddress}
                onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select
                label="Or Choose Any Other Destination / Custom Address"
                data={mechanicSelectData}
                value={form.dropoffMechanicCode}
                onChange={(val) => setForm({ ...form, dropoffMechanicCode: val || "CUSTOM" })}
                searchable
              />
            </Grid.Col>
            {form.dropoffMechanicCode === "CUSTOM" && (
              <Grid.Col span={12}>
                <TextInput
                  label="Custom Drop-Off Address (Home / Dealership / Preferred Mechanic)"
                  required
                  value={form.customDropoffAddress}
                  onChange={(e) => setForm({ ...form, customDropoffAddress: e.target.value })}
                />
              </Grid.Col>
            )}
          </Grid>

          <Divider label="Driver & Vehicle Details (Sent to Bidding Tow Trucks)" labelPosition="left" />

          <Grid gutter="xs">
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <TextInput
                label="Your Full Name"
                required
                value={form.motoristName}
                onChange={(e) => setForm({ ...form, motoristName: e.target.value })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <TextInput
                label="Cell Phone (So Chosen Tow Driver Can Call)"
                required
                value={form.motoristPhone}
                onChange={(e) => setForm({ ...form, motoristPhone: e.target.value })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3 }}>
              <TextInput
                label="Make"
                required
                value={form.make}
                onChange={(e) => setForm({ ...form, make: e.target.value })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3 }}>
              <TextInput
                label="Model"
                required
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 4, sm: 2 }}>
              <NumberInput
                label="Year"
                min={1970}
                max={2028}
                value={form.year}
                onChange={(val) => setForm({ ...form, year: Number(val) || 2022 })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 4, sm: 2 }}>
              <TextInput
                label="Color"
                required
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 4, sm: 2 }}>
              <Select
                label="Drive"
                value={form.drivetrain}
                onChange={(val) => setForm({ ...form, drivetrain: val || "AWD" })}
                data={["AWD", "FWD", "RWD", "4WD", "EV", "UNKNOWN"]}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 4 }}>
              <TextInput
                label="License Plate"
                value={form.licensePlate}
                onChange={(e) => setForm({ ...form, licensePlate: e.target.value.toUpperCase() })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 4 }}>
              <Select
                label="Breakdown Problem"
                data={ISSUE_OPTIONS}
                value={form.issueType}
                onChange={(val) => setForm({ ...form, issueType: val || "ENGINE_FAILURE" })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 4 }}>
              <Select
                label="Weather / Road Condition"
                leftSection={<IconSnowflake size={15} />}
                data={WEATHER_OPTIONS}
                value={weatherCondition}
                onChange={(val) => onWeatherChange && onWeatherChange(val || "CLEAR")}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select
                label="CAA / AAA / Credit Card Roadside Plan"
                data={COVERAGE_OPTIONS}
                value={form.coverageProvider}
                onChange={(val) => setForm({ ...form, coverageProvider: val || "NONE" })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Textarea
                label="Quick Notes for Tow Driver"
                minRows={1}
                value={form.issueDescription}
                onChange={(e) => setForm({ ...form, issueDescription: e.target.value })}
              />
            </Grid.Col>
          </Grid>

          <Alert
            color={hasFamilyWithKids ? "orange" : "blue"}
            variant="light"
            icon={<IconUsers size={18} />}
            title="Travelling with Family or Small Kids?"
          >
            <Group justify="space-between" wrap="wrap" gap="xs">
              <Switch
                label="Yes — Prioritize Heated Crew-Cab Tows, Uber, Motels & Free Shelters"
                checked={hasFamilyWithKids}
                onChange={(e) => onFamilyChange && onFamilyChange(e.currentTarget.checked)}
                fw={600}
              />
              {hasFamilyWithKids && (
                <NumberInput
                  size="xs"
                  w={105}
                  label="Kids count"
                  min={1}
                  max={10}
                  value={form.kidsCount}
                  onChange={(val) => setForm({ ...form, kidsCount: Number(val) || 1 })}
                />
              )}
            </Group>
          </Alert>

          <Button
            type="submit"
            color="red"
            size="lg"
            loading={submitting}
            leftSection={<IconAlertTriangle size={20} />}
            fullWidth
          >
            Request Tow Offers from Nearby Tow Trucks (Pickup → Selected Destination)
          </Button>
        </Stack>
      </form>
    </Card>
  );
}
