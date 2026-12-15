import React, { useEffect, useState } from "react";
import {
  Alert,
  Autocomplete,
  Badge,
  Button,
  Card,
  Chip,
  Divider,
  Grid,
  Group,
  Loader,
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
  IconArrowRight,
  IconCarCrash,
  IconCheck,
  IconGps,
  IconMapPin,
  IconSnowflake,
  IconTool,
  IconUsers,
} from "@tabler/icons-react";
import { sosApi } from "../api/sosApi.js";
import {
  FALLBACK_MODELS_BY_MAKE,
  POPULAR_MAKES,
  VEHICLE_COLORS,
  VEHICLE_YEARS,
  fetchVehicleMakesOnline,
  fetchVehicleModelsOnline,
} from "../data/vehicleCatalog.js";

const ISSUE_CHIPS = [
  { value: "ENGINE_FAILURE", label: "Engine Won't Start / Stalled" },
  { value: "FLAT_TIRE", label: "Flat / Blown Tire" },
  { value: "DEAD_BATTERY", label: "Dead Battery / Needs Boost" },
  { value: "SNOW_DITCH_WINCH", label: "Stuck in Snow / Ditch (Winch)" },
  { value: "OVERHEATING", label: "Engine Overheating / Coolant" },
  { value: "OUT_OF_FUEL", label: "Out of Fuel / EV Empty" },
  { value: "ACCIDENT_TOW", label: "Collision / Accident Tow" },
  { value: "LOCKOUT", label: "Keys Locked Inside" },
  { value: "OTHER", label: "Other Issue (Typed Below)" },
];

const WEATHER_OPTIONS = [
  { value: "CLEAR", label: "Clear / Dry Road" },
  { value: "RAIN_FOG", label: "Rain / Low Visibility Fog" },
  { value: "SNOW_WINDY", label: "Snowing & Windy (Cold)" },
  { value: "BLIZZARD_BLACK_ICE", label: "Blizzard / Black Ice (-15°C+)" },
];

const COVERAGE_OPTIONS = [
  { value: "NONE", label: "Direct Payment (No Roadside Club)" },
  { value: "CAA", label: "CAA Membership (Canada — Claim Receipt)" },
  { value: "AAA", label: "AAA Membership (USA — Claim Receipt)" },
  { value: "VISA_INFINITE", label: "Visa Infinite Roadside" },
  { value: "MASTERCARD_WORLD_ELITE", label: "Mastercard World Elite Roadside" },
  { value: "AMEX_PLATINUM", label: "Amex Platinum Roadside" },
  { value: "CANADIAN_TIRE_TRIANGLE", label: "Canadian Tire Triangle World Elite" },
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
  onDetectGps,
  onSelectDropoffMechanic,
  onWeatherChange,
  onFamilyChange,
  onSosCreated,
}) {
  const [submitting, setSubmitting] = useState(false);
  const displayedMechanics = mechanics.length ? mechanics : allMechanics;

  // 'shop' = picked a registered mechanic card; 'custom' = typed a custom drop-off address
  const [dropoffMode, setDropoffMode] = useState("shop");

  // Online NHTSA Makes & Models dropdown options (with instant offline defaults!)
  const [makeOptions, setMakeOptions] = useState(POPULAR_MAKES);
  const [modelOptions, setModelOptions] = useState(FALLBACK_MODELS_BY_MAKE.Honda || []);
  const [loadingModels, setLoadingModels] = useState(false);

  const [form, setForm] = useState({
    motoristName: user?.fullName || "Sarah Patel",
    motoristPhone: user?.phone || "416-555-0192",
    motoristEmail: user?.email || "",
    make: "Honda",
    model: "CR-V Touring",
    year: "2022",
    color: "Pearl White",
    licensePlate: "CYTR-409",
    drivetrain: "AWD",
    issueTypes: ["FLAT_TIRE"],
    issueDescription: "",
    pickupAddress: "Hwy 401 Westbound Shoulder near Exit 299 (Rockwood / Guelph)",
    dropoffMechanicCode: displayedMechanics[0]?.providerCode || "MECH-MRLB1",
    customDropoffAddress: "",
    kidsCount: 2,
    coverageProvider: "CAA",
    membershipId: "",
  });

  // Load full online NHTSA car makes in the background on mount
  useEffect(() => {
    let alive = true;
    fetchVehicleMakesOnline().then((makes) => {
      if (alive && makes.length) setMakeOptions(makes);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Dynamically load online NHTSA models whenever Make or Year changes
  useEffect(() => {
    let alive = true;
    const cleanMake = String(form.make || "").trim();
    if (cleanMake.length < 2) {
      setModelOptions([]);
      return;
    }
    const fallbackKey = Object.keys(FALLBACK_MODELS_BY_MAKE).find(
      (k) => k.toLowerCase() === cleanMake.toLowerCase()
    );
    if (fallbackKey) {
      setModelOptions(FALLBACK_MODELS_BY_MAKE[fallbackKey]);
    }
    setLoadingModels(true);
    fetchVehicleModelsOnline(cleanMake, form.year)
      .then((models) => {
        if (alive && models.length) setModelOptions(models);
      })
      .finally(() => {
        if (alive) setLoadingModels(false);
      });
    return () => {
      alive = false;
    };
  }, [form.make, form.year]);

  useEffect(() => {
    if (selectedDropoffMechanic) {
      setDropoffMode("shop");
      setForm((prev) => ({
        ...prev,
        dropoffMechanicCode: selectedDropoffMechanic.providerCode,
      }));
    } else if (
      dropoffMode === "shop" &&
      displayedMechanics.length &&
      !displayedMechanics.some((m) => m.providerCode === form.dropoffMechanicCode)
    ) {
      setForm((prev) => ({
        ...prev,
        dropoffMechanicCode: displayedMechanics[0].providerCode,
      }));
    }
  }, [selectedDropoffMechanic, displayedMechanics.length, dropoffMode]);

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
      const normalizedClub = clubRaw.startsWith("CAA")
        ? "CAA"
        : clubRaw === "TD_AUTO_CLUB"
          ? "VISA_INFINITE"
          : clubRaw;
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

  const activeShop = displayedMechanics.find((m) => m.providerCode === form.dropoffMechanicCode);

  async function handleSubmit(e) {
    e.preventDefault();
    if (dropoffMode === "custom" && !form.customDropoffAddress.trim()) {
      notifications.show({
        title: "Enter a drop-off destination",
        message: "Please either pick a nearby shop card or type your drop-off address.",
        color: "orange",
      });
      return;
    }

    const chosenIssues = form.issueTypes.length ? form.issueTypes : ["OTHER"];
    const primaryIssue = chosenIssues[0];
    const issueLabels = chosenIssues
      .map((code) => ISSUE_CHIPS.find((c) => c.value === code)?.label || code)
      .join(" + ");

    setSubmitting(true);
    try {
      const dropoff =
        dropoffMode === "shop" && activeShop
          ? {
              lat: activeShop.homeLocation.lat,
              lng: activeShop.homeLocation.lng,
              address: `${activeShop.address}, ${activeShop.city}, ${activeShop.region}`,
              mechanicCode: activeShop.providerCode,
              mechanicName: activeShop.businessName,
            }
          : {
              lat: Number((origin.lat + 0.048).toFixed(5)),
              lng: Number((origin.lng - 0.068).toFixed(5)),
              address: form.customDropoffAddress.trim(),
              mechanicCode: "",
              mechanicName: form.customDropoffAddress.trim(),
            };

      const fullDescription = form.issueDescription.trim()
        ? form.issueDescription.trim()
        : `${issueLabels} — requesting immediate roadside tow assistance.`;

      const createdRes = await sosApi.create({
        motoristName: form.motoristName,
        motoristPhone: form.motoristPhone,
        motoristEmail: form.motoristEmail,
        vehicle: {
          make: form.make.trim() || "Other",
          model: form.model.trim() || "Vehicle",
          year: Number(form.year) || 2022,
          color: form.color.trim() || "White",
          licensePlate: form.licensePlate,
          drivetrain: form.drivetrain,
          notes: `${form.drivetrain} — ${issueLabels}`,
        },
        issueType: primaryIssue,
        issueTypes: chosenIssues,
        issueDescription: fullDescription,
        pickup: {
          lat: origin.lat,
          lng: origin.lng,
          address: form.pickupAddress,
          highwayNote: "Motorist waiting with hazard lights on",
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

      let bids = [];
      try {
        const offerRes = { bids: [] }; // Real Bidding Mode: wait for real tow companies via ?mode=tow portal!
        bids = offerRes.bids || [];
      } catch (_offerErr) {
        bids = [];
      }

      notifications.show({
        title: `Help Request Sent (${createdRes.sos.sosCode})`,
        message: `Real dispatch alerts sent to ${(createdRes.notifiedTowCompanies || []).length} nearby tow companies! Waiting live for real bids from Tow Portal.`,
        color: "teal",
      });

      if (onSosCreated) onSosCreated(createdRes.sos, [], createdRes.notifiedTowCompanies || []);
    } catch (err) {
      notifications.show({ title: "Could not submit help request", message: err.message, color: "red" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card shadow="sm" padding="lg" radius="md" withBorder>
      <form onSubmit={handleSubmit}>
        <Stack gap="md">
          {/* Header */}
          <Group justify="space-between" wrap="wrap" gap="xs">
            <Group gap="xs">
              <IconCarCrash size={26} color="#e03131" />
              <div>
                <Text fw={900} size="lg">
                  Step 1: Request Roadside Help
                </Text>
                <Text size="xs" c="dimmed">
                  Confirm your live GPS location, pick or type where to drop your car, select all issues that happened, and get competing bids from nearby tow trucks.
                </Text>
              </div>
            </Group>
            <Badge color={gpsStatus === "live" ? "green" : "blue"} size="lg" variant="light">
              {gpsStatus === "live" ? "● Live GPS Locked" : `GPS Ready (${radiusKm} km)`}
            </Badge>
          </Group>

          {/* 1A. YOUR CURRENT PICKUP LOCATION */}
          <Paper p="sm" radius="md" withBorder bg="gray.0">
            <Group justify="space-between" mb={6} wrap="wrap" gap="xs">
              <Text size="xs" fw={800} c="dark">
                1A. YOUR CURRENT BREAKDOWN LOCATION (LIVE GPS)
              </Text>
              <Button
                size="xs"
                variant="light"
                color="cyan"
                leftSection={<IconGps size={14} />}
                onClick={onDetectGps}
              >
                Use My Live GPS
              </Button>
            </Group>
            <TextInput
              leftSection={<IconMapPin size={16} color="#e03131" />}
              placeholder="e.g., Hwy 401 Westbound Exit 299 or exact GPS coordinates"
              required
              value={form.pickupAddress}
              onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
              description={`Tracked GPS: ${origin.lat.toFixed(5)}, ${origin.lng.toFixed(5)} (You can also tap anywhere on the Google Map above to adjust)`}
            />
          </Paper>

          {/* 1B. WHERE TO DROP YOUR CAR — BOTH NEARBY SHOPS & TYPE CUSTOM ADDRESS ALWAYS AVAILABLE! */}
          <Paper p="sm" radius="md" withBorder>
            <Stack gap="sm">
              <Group justify="space-between" wrap="wrap" gap="xs">
                <Text size="xs" fw={800} c="blue.9">
                  <IconTool size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                  1B. WHERE SHOULD WE TOW YOUR CAR? (CHOOSE A NEARBY SHOP OR TYPE ANY ADDRESS)
                </Text>
                <Badge color="green" variant="light">
                  {dropoffMode === "shop" && activeShop
                    ? `Selected: ${activeShop.businessName}`
                    : form.customDropoffAddress.trim()
                      ? `Custom: ${form.customDropoffAddress.trim()}`
                      : "Pick a shop or type below"}
                </Badge>
              </Group>

              <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="xs">
                {displayedMechanics.slice(0, 6).map((m) => {
                  const isSelected = dropoffMode === "shop" && form.dropoffMechanicCode === m.providerCode;
                  return (
                    <Paper
                      key={m.providerCode}
                      p="sm"
                      radius="md"
                      withBorder
                      onClick={() => {
                        setDropoffMode("shop");
                        setForm((prev) => ({
                          ...prev,
                          dropoffMechanicCode: m.providerCode,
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
                          <Group gap={4} wrap="wrap">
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
                              <IconCheck size={12} style={{ verticalAlign: "middle" }} /> Selected
                            </Text>
                          )}
                        </div>
                      </Group>
                    </Paper>
                  );
                })}
              </SimpleGrid>

              <Divider label="OR TYPE ANY CUSTOM DROP-OFF LOCATION (HOME / DEALERSHIP / MECHANIC)" labelPosition="center" />

              <TextInput
                leftSection={<IconMapPin size={16} color="#2b8a3e" />}
                placeholder="Type any drop-off address, dealership, or mechanic (e.g., 120 Main St, Oakville or Home Driveway)"
                value={form.customDropoffAddress}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((prev) => ({ ...prev, customDropoffAddress: val }));
                  if (val.trim().length > 0) {
                    setDropoffMode("custom");
                  } else {
                    setDropoffMode("shop");
                  }
                }}
                rightSectionWidth={110}
                rightSection={
                  dropoffMode === "custom" && form.customDropoffAddress.trim() ? (
                    <Badge color="green" variant="filled" size="xs">
                      Using Typed
                    </Badge>
                  ) : null
                }
              />
            </Stack>
          </Paper>

          {/* 1C. WHAT ISSUE HAPPENED? — MULTI-SELECT CHIPS + FREE-TEXT DESCRIPTION! */}
          <Paper p="sm" radius="md" withBorder>
            <Stack gap="sm">
              <Group justify="space-between" wrap="wrap" gap="xs">
                <Text size="xs" fw={800} c="red.8">
                  1C. WHAT HAPPENED TO YOUR VEHICLE? (SELECT ONE OR MULTIPLE + DESCRIBE BELOW)
                </Text>
                <Badge color="red" variant="light">
                  {form.issueTypes.length} Selected
                </Badge>
              </Group>

              <Chip.Group
                multiple
                value={form.issueTypes}
                onChange={(vals) => setForm((prev) => ({ ...prev, issueTypes: vals }))}
              >
                <Group gap="xs" wrap="wrap">
                  {ISSUE_CHIPS.map((item) => (
                    <Chip key={item.value} value={item.value} color="red" variant="light" radius="md" size="sm">
                      {item.label}
                    </Chip>
                  ))}
                </Group>
              </Chip.Group>

              <Textarea
                label="Describe What Happened (Optional / Custom Issue — Helps Tow Company Bring Flatbed, Winch, Booster, or Tire Tools)"
                placeholder="Example: Slid into snow ditch AND front-right tire blew out; AWD SUV needs flatbed + winch. Or type any custom issue..."
                minRows={2}
                value={form.issueDescription}
                onChange={(e) => setForm({ ...form, issueDescription: e.target.value })}
              />
            </Stack>
          </Paper>

          {/* 1D. DRIVER, VEHICLE (ONLINE NHTSA DROPDOWNS + CUSTOM TYPING!) & SAFETY DETAILS */}
          <Paper p="sm" radius="md" withBorder bg="gray.0">
            <Stack gap="sm">
              <Group justify="space-between" wrap="wrap" gap="xs">
                <Text size="xs" fw={800} c="dark">
                  1D. YOUR CONTACT, VEHICLE (PICK FROM LIVE DROPDOWNS OR TYPE CUSTOM) & SAFETY DETAILS
                </Text>
                <Badge size="xs" color="blue" variant="light">
                  NHTSA Online Make/Model Catalog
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
                    label="Cell Phone Number"
                    required
                    value={form.motoristPhone}
                    onChange={(e) => setForm({ ...form, motoristPhone: e.target.value })}
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 6, sm: 3 }}>
                  <Autocomplete
                    label="Car Make"
                    placeholder="Pick or type Make (Honda, Toyota...)"
                    required
                    data={makeOptions}
                    value={form.make}
                    onChange={(val) => setForm({ ...form, make: val })}
                    maxDropdownHeight={240}
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 6, sm: 3 }}>
                  <Autocomplete
                    label="Car Model"
                    placeholder="Pick or type Model (CR-V, RAV4...)"
                    required
                    data={modelOptions}
                    value={form.model}
                    onChange={(val) => setForm({ ...form, model: val })}
                    rightSection={loadingModels ? <Loader size={14} /> : null}
                    maxDropdownHeight={240}
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 4, sm: 2 }}>
                  <Select
                    label="Year"
                    searchable
                    data={VEHICLE_YEARS}
                    value={String(form.year)}
                    onChange={(val) => setForm({ ...form, year: val || "2022" })}
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 4, sm: 2 }}>
                  <Autocomplete
                    label="Color"
                    placeholder="Pick or type color"
                    required
                    data={VEHICLE_COLORS}
                    value={form.color}
                    onChange={(val) => setForm({ ...form, color: val })}
                    maxDropdownHeight={240}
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
                    label="Weather / Road Condition"
                    leftSection={<IconSnowflake size={15} />}
                    data={WEATHER_OPTIONS}
                    value={weatherCondition}
                    onChange={(val) => onWeatherChange && onWeatherChange(val || "CLEAR")}
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 12, sm: 4 }}>
                  <Select
                    label="CAA / AAA / Credit Card Plan"
                    data={COVERAGE_OPTIONS}
                    value={form.coverageProvider}
                    onChange={(val) => setForm({ ...form, coverageProvider: val || "NONE" })}
                  />
                </Grid.Col>
              </Grid>

              <Alert
                color={hasFamilyWithKids ? "orange" : "blue"}
                variant="light"
                icon={<IconUsers size={18} />}
                p="xs"
              >
                <Group justify="space-between" wrap="wrap" gap="xs">
                  <Switch
                    label="Travelling with Family / Small Kids (Prioritize Heated Crew-Cab Tows, Uber, Motels & Free Shelters)"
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
            </Stack>
          </Paper>

          {/* Primary Sequential CTA -> Moves Directly to Step 2 (Competing Tow Bids)! */}
          <Button
            type="submit"
            color="red"
            size="lg"
            loading={submitting}
            leftSection={<IconAlertTriangle size={20} />}
            rightSection={<IconArrowRight size={20} />}
            fullWidth
          >
            Request Help & Get Competing Tow Truck Offers Now
          </Button>
        </Stack>
      </form>
    </Card>
  );
}
