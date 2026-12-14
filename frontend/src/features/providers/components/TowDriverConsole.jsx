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
  Stack,
  Switch,
  Text,
  Textarea,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconGavel, IconGps, IconRadar, IconSnowflake, IconTruck, IconUsers } from "@tabler/icons-react";
import { sosApi } from "../../sos/api/sosApi.js";
import { providersApi } from "../api/providersApi.js";

export default function TowDriverConsole({
  allProviders = [],
  openSosList = [],
  origin,
  onBidSubmitted,
  onGpsUpdated,
}) {
  const towAccounts = allProviders.filter((p) => p.type === "TOW_TRUCK" || p.type === "ROADSIDE_TECH");
  const [selectedTowCode, setSelectedTowCode] = useState(towAccounts[0]?.providerCode || "TOW-ROAM1");
  const [cellTracking, setCellTracking] = useState(true);
  const [updatingGps, setUpdatingGps] = useState(false);

  const [bidForm, setBidForm] = useState({
    sosCode: openSosList[0]?.sosCode || "",
    bidPrice: 118,
    etaMinutes: 14,
    includesWinch: true,
    includesWarmCabSeats: 3,
    acceptsCaaReimbursement: true,
    notes: "Flatbed truck roaming nearby via cell GPS. Heated cab ready for family!",
  });
  const [submittingBid, setSubmittingBid] = useState(false);

  useEffect(() => {
    if (towAccounts.length && !towAccounts.some((t) => t.providerCode === selectedTowCode)) {
      setSelectedTowCode(towAccounts[0].providerCode);
    }
  }, [towAccounts]);

  useEffect(() => {
    const chosen = towAccounts.find((t) => t.providerCode === selectedTowCode);
    if (chosen) {
      setCellTracking(Boolean(chosen.liveGps?.cellTrackingEnabled));
    }
  }, [selectedTowCode, allProviders]);

  useEffect(() => {
    if (openSosList.length && !openSosList.some((s) => s.sosCode === bidForm.sosCode)) {
      setBidForm((prev) => ({ ...prev, sosCode: openSosList[0].sosCode }));
    }
  }, [openSosList]);

  const activeTow = towAccounts.find((t) => t.providerCode === selectedTowCode);

  async function handleUpdateCellGps(enabled, customLat = null, customLng = null) {
    if (!selectedTowCode) return;
    setUpdatingGps(true);
    try {
      const lat = customLat ?? Number((origin.lat + 0.045).toFixed(5));
      const lng = customLng ?? Number((origin.lng + 0.065).toFixed(5));
      await providersApi.updateLiveGps(selectedTowCode, {
        cellTrackingEnabled: enabled,
        lat: enabled ? lat : null,
        lng: enabled ? lng : null,
      });
      setCellTracking(enabled);
      notifications.show({
        title: enabled ? "Cell-Phone Roaming GPS Enabled!" : "Switched Back to Home Depot",
        message: enabled
          ? "Stranded motorists near your live cell phone location can now detect you even outside your home territory!"
          : "Using home depot coordinates.",
        color: "cyan",
      });
      if (onGpsUpdated) onGpsUpdated();
    } catch (err) {
      notifications.show({ title: "GPS update failed", message: err.message, color: "red" });
    } finally {
      setUpdatingGps(false);
    }
  }

  function handleUseRealPhoneGps() {
    if (!navigator.geolocation) {
      handleUpdateCellGps(true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => handleUpdateCellGps(true, pos.coords.latitude, pos.coords.longitude),
      () => handleUpdateCellGps(true)
    );
  }

  async function handleSubmitBid(e) {
    e.preventDefault();
    if (!bidForm.sosCode) {
      notifications.show({ title: "Select an Open SOS", message: "No open SOS request selected.", color: "orange" });
      return;
    }
    setSubmittingBid(true);
    try {
      const res = await sosApi.submitBid({
        sosCode: bidForm.sosCode,
        providerCode: selectedTowCode,
        bidPrice: Number(bidForm.bidPrice),
        etaMinutes: Number(bidForm.etaMinutes),
        includesWinch: bidForm.includesWinch,
        includesWarmCabSeats: Number(bidForm.includesWarmCabSeats),
        acceptsCaaReimbursement: bidForm.acceptsCaaReimbursement,
        notes: bidForm.notes,
      });
      notifications.show({
        title: `Bid Submitted (${res.bid.bidCode})`,
        message: `Offered $${res.bid.bidPrice} CAD (~${res.bid.etaMinutes} min ETA) to motorist on ${bidForm.sosCode}.`,
        color: "teal",
      });
      if (onBidSubmitted) onBidSubmitted(bidForm.sosCode);
    } catch (err) {
      notifications.show({ title: "Bid failed", message: err.message, color: "red" });
    } finally {
      setSubmittingBid(false);
    }
  }

  return (
    <Stack gap="md">
      <Card shadow="sm" padding="md" radius="md" withBorder>
        <Stack gap="sm">
          <Group justify="space-between" wrap="wrap">
            <Group gap="xs">
              <IconRadar size={22} color="#0c8599" />
              <div>
                <Text fw={800} size="md">
                  Tow Truck Cell-Phone GPS Roaming Beacon
                </Text>
                <Text size="xs" c="dimmed">
                  Enable cell tracking so stranded motorists detect your truck even when you are driving outside your home territory!
                </Text>
              </div>
            </Group>
            {activeTow?.isRoamingOutsideHome && (
              <Badge color="cyan" variant="filled">
                ROAMING ACTIVE ({activeTow.roamingDistanceFromHomeKm} km from Home Base)
              </Badge>
            )}
          </Group>

          <Grid gutter="xs" align="end">
            <Grid.Col span={{ base: 12, md: 5 }}>
              <Select
                label="Select Your Tow Truck Account"
                value={selectedTowCode}
                onChange={(val) => setSelectedTowCode(val || "")}
                data={towAccounts.map((t) => ({
                  value: t.providerCode,
                  label: `${t.businessName} (${t.city})`,
                }))}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, md: 4 }}>
              <Switch
                checked={cellTracking}
                onChange={(e) => handleUpdateCellGps(e.currentTarget.checked)}
                label="Allow Live Cell-Phone Location Tracking"
                color="cyan"
                fw={600}
                mb={6}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, md: 3 }}>
              <Button
                fullWidth
                color="cyan"
                variant="light"
                loading={updatingGps}
                leftSection={<IconGps size={15} />}
                onClick={handleUseRealPhoneGps}
              >
                Ping Roaming Cell GPS
              </Button>
            </Grid.Col>
          </Grid>
        </Stack>
      </Card>

      <Card shadow="sm" padding="md" radius="md" withBorder>
        <Stack gap="sm">
          <Group gap="xs">
            <IconGavel size={22} color="#1971c2" />
            <div>
              <Text fw={800} size="md">
                Open Stranded Motorist Calls — Submit Competing Tow Bid
              </Text>
              <Text size="xs" c="dimmed">
                Review vehicle make/model/color, pickup → drop-off route, and weather before sending your bid.
              </Text>
            </div>
          </Group>

          {openSosList.length === 0 ? (
            <Alert color="blue" title="No Open SOS Requests Right Now">
              All current roadside calls have been locked or completed. Broadcast a new SOS on the Motorist SOS tab to test live bidding!
            </Alert>
          ) : (
            <form onSubmit={handleSubmitBid}>
              <Stack gap="sm">
                <Select
                  label="Choose Stranded Motorist SOS"
                  value={bidForm.sosCode}
                  onChange={(val) => setBidForm({ ...bidForm, sosCode: val || "" })}
                  data={openSosList.map((s) => ({
                    value: s.sosCode,
                    label: `${s.sosCode} — ${s.vehicle.year} ${s.vehicle.color} ${s.vehicle.make} ${s.vehicle.model} (${s.towDistanceKm} km tow)`,
                  }))}
                />

                {openSosList
                  .filter((s) => s.sosCode === bidForm.sosCode)
                  .map((sos) => (
                    <Paper key={sos.sosCode} p="sm" radius="md" withBorder bg="blue.0">
                      <Stack gap={4}>
                        <Group justify="space-between" wrap="wrap">
                          <Text fw={800} size="sm">
                            {sos.motoristName} • {sos.vehicle.year} {sos.vehicle.color} {sos.vehicle.make}{" "}
                            {sos.vehicle.model} ({sos.vehicle.drivetrain})
                          </Text>
                          <Group gap={5}>
                            {sos.hasFamilyWithKids && (
                              <Badge color="orange" leftSection={<IconUsers size={11} />}>
                                Family + {sos.kidsCount} Kids
                              </Badge>
                            )}
                            <Badge color="indigo" leftSection={<IconSnowflake size={11} />}>
                              {sos.weatherCondition.replaceAll("_", " ")}
                            </Badge>
                          </Group>
                        </Group>
                        <Text size="xs">
                          <b>Pickup:</b> {sos.pickup.address} → <b>Drop-off:</b>{" "}
                          {sos.dropoff.mechanicName || sos.dropoff.address} ({sos.towDistanceKm} km)
                        </Text>
                        <Text size="xs" c="dimmed">
                          <b>Issue:</b> {sos.issueType.replaceAll("_", " ")} — {sos.issueDescription}
                        </Text>
                      </Stack>
                    </Paper>
                  ))}

                <Divider />

                <Grid gutter="xs">
                  <Grid.Col span={{ base: 6, sm: 3 }}>
                    <NumberInput
                      label="Your Bid Price ($ CAD)"
                      min={25}
                      max={3000}
                      required
                      value={bidForm.bidPrice}
                      onChange={(val) => setBidForm({ ...bidForm, bidPrice: Number(val) || 95 })}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, sm: 3 }}>
                    <NumberInput
                      label="ETA to Pickup (mins)"
                      min={3}
                      max={240}
                      required
                      value={bidForm.etaMinutes}
                      onChange={(val) => setBidForm({ ...bidForm, etaMinutes: Number(val) || 15 })}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, sm: 3 }}>
                    <NumberInput
                      label="Heated Cab Seats"
                      min={0}
                      max={6}
                      value={bidForm.includesWarmCabSeats}
                      onChange={(val) => setBidForm({ ...bidForm, includesWarmCabSeats: Number(val) || 2 })}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, sm: 3 }} style={{ display: "flex", alignItems: "flex-end" }}>
                    <Stack gap={4}>
                      <Switch
                        size="xs"
                        label="Includes Snow Winch"
                        checked={bidForm.includesWinch}
                        onChange={(e) => setBidForm({ ...bidForm, includesWinch: e.currentTarget.checked })}
                      />
                      <Switch
                        size="xs"
                        label="CAA/Card Receipt Ready"
                        checked={bidForm.acceptsCaaReimbursement}
                        onChange={(e) =>
                          setBidForm({ ...bidForm, acceptsCaaReimbursement: e.currentTarget.checked })
                        }
                      />
                    </Stack>
                  </Grid.Col>
                </Grid>

                <Textarea
                  label="Message to Stranded Motorist"
                  minRows={2}
                  value={bidForm.notes}
                  onChange={(e) => setBidForm({ ...bidForm, notes: e.target.value })}
                />

                <Button type="submit" color="blue" loading={submittingBid} leftSection={<IconTruck size={16} />}>
                  Submit Live Bid to Stranded Motorist
                </Button>
              </Stack>
            </form>
          )}
        </Stack>
      </Card>
    </Stack>
  );
}
