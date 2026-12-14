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
  Select,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconAlertTriangle, IconCarCrash, IconSnowflake, IconUsers } from "@tabler/icons-react";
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
  radiusKm,
  mechanics = [],
  user,
  selectedDropoffMechanic,
  weatherCondition,
  hasFamilyWithKids,
  onWeatherChange,
  onFamilyChange,
  onSosCreated,
}) {
  const [submitting, setSubmitting] = useState(false);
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
    issueDescription: "Car stalled on countryside highway shoulder. Hazards ON.",
    pickupAddress: "Hwy 401 Westbound Shoulder near Exit 299 (Rockwood / Guelph)",
    highwayNote: "Right shoulder near mile marker, hazard lights flashing",
    dropoffMechanicCode: mechanics[0]?.providerCode || "MECH-CT01",
    customDropoffAddress: "10 Woodlawn Rd E, Guelph, ON",
    kidsCount: 2,
    coverageProvider: user?.caaOrCardClub || "CAA",
    membershipId: user?.membershipNumber || "",
  });

  useEffect(() => {
    if (selectedDropoffMechanic) {
      setForm((prev) => ({
        ...prev,
        dropoffMechanicCode: selectedDropoffMechanic.providerCode,
        customDropoffAddress: `${selectedDropoffMechanic.address}, ${selectedDropoffMechanic.city}`,
      }));
    }
  }, [selectedDropoffMechanic]);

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
    ...mechanics.map((m) => ({
      value: m.providerCode,
      label: `${m.businessName} (${m.distanceKm ?? "?"} km • ${m.brandChain})`,
    })),
    { value: "CUSTOM", label: "Custom Home / Other Address" },
  ];

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const chosenMech = mechanics.find((m) => m.providerCode === form.dropoffMechanicCode);
      const dropoff = chosenMech
        ? {
            lat: chosenMech.homeLocation.lat,
            lng: chosenMech.homeLocation.lng,
            address: `${chosenMech.address}, ${chosenMech.city}, ${chosenMech.region}`,
            mechanicCode: chosenMech.providerCode,
            mechanicName: chosenMech.businessName,
          }
        : {
            lat: Number((origin.lat + 0.05).toFixed(5)),
            lng: Number((origin.lng - 0.1).toFixed(5)),
            address: form.customDropoffAddress || "Nearest Repair Shop",
            mechanicCode: "",
            mechanicName: "Custom Drop-Off",
          };

      const res = await sosApi.create({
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

      notifications.show({
        title: `SOS Broadcasted (${res.sos.sosCode})`,
        message: `All running tow trucks within ${radiusKm} km can now see your vehicle and submit live bids!`,
        color: "red",
      });
      if (onSosCreated) onSosCreated(res.sos);
    } catch (err) {
      notifications.show({ title: "Could not broadcast SOS", message: err.message, color: "red" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card shadow="sm" padding="md" radius="md" withBorder>
      <form onSubmit={handleSubmit}>
        <Stack gap="sm">
          <Group justify="space-between" wrap="wrap">
            <Group gap="xs">
              <IconCarCrash size={22} color="#e03131" />
              <div>
                <Text fw={800} size="md">
                  Broadcast Breakdown SOS to Tow Trucks ({radiusKm} km)
                </Text>
                <Text size="xs" c="dimmed">
                  Share your exact vehicle details & drop-off mechanic so nearby & roaming tow trucks bid immediately.
                </Text>
              </div>
            </Group>
            <Badge color="red" variant="filled">
              24/7 LIVE DISPATCH
            </Badge>
          </Group>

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
                label="Cell Phone (For Tow Driver Call/SMS)"
                required
                value={form.motoristPhone}
                onChange={(e) => setForm({ ...form, motoristPhone: e.target.value })}
              />
            </Grid.Col>
          </Grid>

          <Divider label="Vehicle Details (So Tow Driver Brings the Right Truck)" labelPosition="left" />

          <Grid gutter="xs">
            <Grid.Col span={{ base: 6, sm: 3 }}>
              <TextInput
                label="Make"
                placeholder="Honda, Ford..."
                required
                value={form.make}
                onChange={(e) => setForm({ ...form, make: e.target.value })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3 }}>
              <TextInput
                label="Model"
                placeholder="CR-V, F-150..."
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
                placeholder="White, Blue..."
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
            <Grid.Col span={{ base: 12, sm: 8 }}>
              <Select
                label="Breakdown Problem"
                data={ISSUE_OPTIONS}
                value={form.issueType}
                onChange={(val) => setForm({ ...form, issueType: val || "ENGINE_FAILURE" })}
              />
            </Grid.Col>
          </Grid>

          <Divider label="Pickup, Drop-Off Mechanic & CAA / Card Coverage" labelPosition="left" />

          <Grid gutter="xs">
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <TextInput
                label="Pickup Location / Highway Landmark"
                required
                value={form.pickupAddress}
                onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select
                label="Choose Drop-Off Mechanic (Canadian Tire / Costco / Local)"
                data={mechanicSelectData}
                value={form.dropoffMechanicCode}
                onChange={(val) => setForm({ ...form, dropoffMechanicCode: val || "CUSTOM" })}
                searchable
              />
            </Grid.Col>
            {form.dropoffMechanicCode === "CUSTOM" && (
              <Grid.Col span={12}>
                <TextInput
                  label="Custom Drop-Off Address"
                  value={form.customDropoffAddress}
                  onChange={(e) => setForm({ ...form, customDropoffAddress: e.target.value })}
                />
              </Grid.Col>
            )}
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select
                label="CAA / AAA / Credit Card Roadside Benefit"
                data={COVERAGE_OPTIONS}
                value={form.coverageProvider}
                onChange={(val) => setForm({ ...form, coverageProvider: val || "NONE" })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select
                label="Current Weather & Road Condition"
                leftSection={<IconSnowflake size={15} />}
                data={WEATHER_OPTIONS}
                value={weatherCondition}
                onChange={(val) => onWeatherChange && onWeatherChange(val || "CLEAR")}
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
                label="Yes — I have family / small kids in the vehicle (Prioritize Uber, Motels, Heated Crew-Cab Tows & Free Shelters)"
                checked={hasFamilyWithKids}
                onChange={(e) => onFamilyChange && onFamilyChange(e.currentTarget.checked)}
                fw={600}
              />
              {hasFamilyWithKids && (
                <NumberInput
                  size="xs"
                  w={110}
                  label="Kids count"
                  min={1}
                  max={10}
                  value={form.kidsCount}
                  onChange={(val) => setForm({ ...form, kidsCount: Number(val) || 1 })}
                />
              )}
            </Group>
          </Alert>

          <Textarea
            label="Extra Notes for Tow Truck Driver (e.g., snow depth, shoulder clearance)"
            minRows={2}
            value={form.issueDescription}
            onChange={(e) => setForm({ ...form, issueDescription: e.target.value })}
          />

          <Button
            type="submit"
            color="red"
            size="md"
            loading={submitting}
            leftSection={<IconAlertTriangle size={18} />}
            fullWidth
          >
            Send Live Breakdown SOS & Request Competing Tow Bids
          </Button>
        </Stack>
      </form>
    </Card>
  );
}
