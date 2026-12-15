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
import {
  IconBellRinging,
  IconCheck,
  IconExternalLink,
  IconGavel,
  IconGps,
  IconNavigation,
  IconPhone,
  IconRadar,
  IconSnowflake,
  IconTruck,
  IconUsers,
} from "@tabler/icons-react";
import { sosApi } from "../../sos/api/sosApi.js";
import { providersApi } from "../api/providersApi.js";

function formatMmSs(targetIso) {
  if (!targetIso) return "--:--";
  const diff = Math.max(0, Math.round((new Date(targetIso).getTime() - Date.now()) / 1000));
  const mins = Math.floor(diff / 60);
  const secs = diff % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function TowDriverConsole({
  allProviders = [],
  allSosList = [],
  openSosList = [],
  origin,
  onBidSubmitted,
  onDispatchUpdated,
  onGpsUpdated,
}) {
  const towAccounts = allProviders.filter((p) => p.type === "TOW_TRUCK" || p.type === "ROADSIDE_TECH");
  const assignedJobsAll = allSosList.filter(
    (s) => s.lockedBid?.providerCode && s.status !== "CANCELLED"
  );

  // Auto-select the winning tow truck if one has an active assigned job so the operator immediately sees their won bid!
  const [selectedTowCode, setSelectedTowCode] = useState(
    assignedJobsAll[0]?.lockedBid?.providerCode || towAccounts[0]?.providerCode || "TOW-ROAM1"
  );
  const [cellTracking, setCellTracking] = useState(true);
  const [updatingGps, setUpdatingGps] = useState(false);
  const [actionBusyCode, setActionBusyCode] = useState("");
  const [, setClockTick] = useState(0);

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

  // Tick every second so assigned dispatch countdown timers stay live
  useEffect(() => {
    const id = setInterval(() => setClockTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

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
  const myAssignedJobs = assignedJobsAll.filter(
    (s) => s.lockedBid?.providerCode === selectedTowCode
  );
  const otherAssignedJobs = assignedJobsAll.filter(
    (s) => s.lockedBid?.providerCode !== selectedTowCode
  );

  async function handleAcknowledge(sosCode) {
    setActionBusyCode(sosCode);
    try {
      const res = await sosApi.driverAcknowledge(sosCode);
      notifications.show({
        title: "Dispatch Confirmed!",
        message: res.message,
        color: "green",
      });
      if (onDispatchUpdated) onDispatchUpdated(sosCode);
    } catch (err) {
      notifications.show({ title: "Acknowledge failed", message: err.message, color: "red" });
    } finally {
      setActionBusyCode("");
    }
  }

  async function handleUpdatePhase(sos, phase) {
    setActionBusyCode(sos.sosCode);
    try {
      const lat =
        phase === "COMPLETED"
          ? sos.dropoff.lat
          : phase === "ARRIVED_AT_VEHICLE" || phase === "TOWING_TO_DROPOFF"
            ? sos.pickup.lat
            : sos.liveTracking?.towLat || sos.pickup.lat;
      const lng =
        phase === "COMPLETED"
          ? sos.dropoff.lng
          : phase === "ARRIVED_AT_VEHICLE" || phase === "TOWING_TO_DROPOFF"
            ? sos.pickup.lng
            : sos.liveTracking?.towLng || sos.pickup.lng;

      await sosApi.updateTrackingLocation(sos.sosCode, {
        lat,
        lng,
        speedKmh: phase === "ARRIVED_AT_VEHICLE" || phase === "COMPLETED" ? 0 : 70,
        phase,
      });
      notifications.show({
        title: `Status Updated: ${phase.replaceAll("_", " ")}`,
        message: "Motorist's live Google Map & countdown timer updated immediately.",
        color: "green",
      });
      if (onDispatchUpdated) onDispatchUpdated(sos.sosCode);
    } catch (err) {
      notifications.show({ title: "Status update failed", message: err.message, color: "red" });
    } finally {
      setActionBusyCode("");
    }
  }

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
      {/* BRIGHT GREEN WON-BID DISPATCH ALERT FOR CHOSEN TOW TRUCK OPERATOR */}
      {myAssignedJobs.length > 0 && (
        <Card
          shadow="md"
          padding="md"
          radius="md"
          withBorder
          style={{
            borderColor: "#2b8a3e",
            borderWidth: 3,
            background: "linear-gradient(180deg, #d3f9d8 0%, #ebfbee 35%, #ffffff 100%)",
          }}
        >
          <Stack gap="sm">
            <Group justify="space-between" wrap="wrap">
              <Group gap="xs">
                <IconBellRinging size={26} color="#2b8a3e" />
                <div>
                  <Text fw={900} size="md" c="green.9">
                    🎉 BID WON! YOU HAVE BEEN CHOSEN TO ASSIST ({myAssignedJobs.length} ACTIVE DISPATCH)
                  </Text>
                  <Text size="xs" c="green.8" fw={600}>
                    A stranded motorist locked your bid! Confirm below and navigate to their live GPS immediately.
                  </Text>
                </div>
              </Group>
              <Badge color="green" size="lg" variant="filled">
                ASSIGNED TO {activeTow?.businessName}
              </Badge>
            </Group>

            {myAssignedJobs.map((job) => {
              const pickupNavUrl = `https://www.google.com/maps/dir/?api=1&destination=${job.pickup.lat},${job.pickup.lng}&travelmode=driving`;
              const fullRouteUrl = `https://www.google.com/maps/dir/?api=1&origin=${job.pickup.lat},${job.pickup.lng}&destination=${job.dropoff.lat},${job.dropoff.lng}&travelmode=driving`;
              const isBusy = actionBusyCode === job.sosCode;

              return (
                <Paper key={job.sosCode} p="md" radius="md" withBorder bg="white" style={{ borderColor: "#2b8a3e", borderWidth: 2 }}>
                  <Stack gap="xs">
                    <Group justify="space-between" wrap="wrap" gap="xs">
                      <div>
                        <Group gap="xs" wrap="wrap">
                          <Badge color="green" variant="filled">
                            {job.sosCode}
                          </Badge>
                          <Badge color="dark" variant="light">
                            Status: {job.status.replaceAll("_", " ")}
                          </Badge>
                          <Badge color="green" variant="outline">
                            Locked Payout: ${Number(job.lockedBid.bidPrice).toFixed(2)} CAD
                          </Badge>
                        </Group>
                        <Text fw={900} size="md" mt={6}>
                          Motorist: {job.motoristName} • {job.vehicle.year} {job.vehicle.color}{" "}
                          {job.vehicle.make} {job.vehicle.model} ({job.vehicle.drivetrain}) — Plate:{" "}
                          {job.vehicle.licensePlate || "N/A"}
                        </Text>
                      </div>

                      <Paper p="xs" radius="md" style={{ background: "#2b8a3e", color: "#ffffff", textAlign: "center", minWidth: 118 }}>
                        <Text size="xs" fw={700}>
                          TIME LEFT
                        </Text>
                        <Text size="lg" fw={900} style={{ fontVariantNumeric: "tabular-nums" }}>
                          {job.status === "COMPLETED"
                            ? "DONE"
                            : formatMmSs(job.liveTracking?.estimatedArrivalAt || job.lockedBid?.estimatedArrivalAt)}
                        </Text>
                      </Paper>
                    </Group>

                    <Text size="sm">
                      <b>📍 Pickup Stranded Car:</b> {job.pickup.address} ({job.pickup.lat.toFixed(4)},{" "}
                      {job.pickup.lng.toFixed(4)})
                    </Text>
                    <Text size="sm">
                      <b>🏁 Tow Destination:</b> {job.dropoff.mechanicName || job.dropoff.address} (
                      {job.towDistanceKm} km tow)
                    </Text>
                    <Group gap="xs" wrap="wrap">
                      <Badge color="red" variant="light">
                        Issues: {(job.issueTypes?.length ? job.issueTypes : [job.issueType]).map((i) => i.replaceAll("_", " ")).join(" + ")}
                      </Badge>
                      {job.hasFamilyWithKids && (
                        <Badge color="orange" variant="filled" leftSection={<IconUsers size={11} />}>
                          PRIORITY: Family + {job.kidsCount} Small Kids!
                        </Badge>
                      )}
                      <Badge color="indigo" variant="light" leftSection={<IconSnowflake size={11} />}>
                        Weather: {job.weatherCondition.replaceAll("_", " ")}
                      </Badge>
                    </Group>

                    <Divider my={4} />

                    <Group gap="xs" wrap="wrap">
                      {!job.lockedBid.driverAcknowledged ? (
                        <Button
                          color="green"
                          size="sm"
                          loading={isBusy}
                          leftSection={<IconCheck size={16} />}
                          onClick={() => handleAcknowledge(job.sosCode)}
                        >
                          Confirm Dispatch — I'm On My Way!
                        </Button>
                      ) : (
                        <Badge color="green" size="lg" variant="light" leftSection={<IconCheck size={14} />}>
                          Confirmed On The Way
                        </Badge>
                      )}

                      <Button
                        component="a"
                        href={`tel:${job.motoristPhone}`}
                        color="teal"
                        variant="light"
                        size="sm"
                        leftSection={<IconPhone size={15} />}
                      >
                        Call Motorist ({job.motoristPhone})
                      </Button>

                      <Button
                        component="a"
                        href={pickupNavUrl}
                        target="_blank"
                        rel="noreferrer"
                        color="blue"
                        variant="filled"
                        size="sm"
                        leftSection={<IconNavigation size={15} />}
                        rightSection={<IconExternalLink size={13} />}
                      >
                        Navigate to Stranded Car
                      </Button>

                      <Button
                        component="a"
                        href={fullRouteUrl}
                        target="_blank"
                        rel="noreferrer"
                        variant="default"
                        size="sm"
                        rightSection={<IconExternalLink size={13} />}
                      >
                        Tow Route to Shop
                      </Button>
                    </Group>

                    {job.status !== "COMPLETED" && (
                      <Group gap="xs" wrap="wrap" mt={4}>
                        <Text size="xs" fw={700} c="dimmed">
                          Update Live Job Stage:
                        </Text>
                        <Button
                          size="xs"
                          variant="light"
                          color="teal"
                          loading={isBusy}
                          onClick={() => handleUpdatePhase(job, "ARRIVED_AT_VEHICLE")}
                        >
                          1. Arrived at Car
                        </Button>
                        <Button
                          size="xs"
                          variant="light"
                          color="indigo"
                          loading={isBusy}
                          onClick={() => handleUpdatePhase(job, "TOWING_TO_DROPOFF")}
                        >
                          2. Towing to Destination
                        </Button>
                        <Button
                          size="xs"
                          variant="filled"
                          color="green"
                          loading={isBusy}
                          onClick={() => handleUpdatePhase(job, "COMPLETED")}
                        >
                          3. Delivered & Completed
                        </Button>
                      </Group>
                    )}
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        </Card>
      )}

      {/* Quick switch notice if another tow truck in the fleet won a bid */}
      {myAssignedJobs.length === 0 && otherAssignedJobs.length > 0 && (
        <Alert color="green" icon={<IconBellRinging size={18} />} title="Another Tow Truck Won an Active Bid!">
          <Group justify="space-between" wrap="wrap" gap="xs">
            <Text size="xs">
              <b>{otherAssignedJobs[0].lockedBid.providerName}</b> was chosen for{" "}
              <b>{otherAssignedJobs[0].sosCode}</b>. Switch your active tow truck account to view their green dispatch alert!
            </Text>
            <Button
              size="xs"
              color="green"
              onClick={() => setSelectedTowCode(otherAssignedJobs[0].lockedBid.providerCode)}
            >
              Switch to {otherAssignedJobs[0].lockedBid.providerName}
            </Button>
          </Group>
        </Alert>
      )}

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
                data={towAccounts.map((t) => {
                  const wonCount = assignedJobsAll.filter((j) => j.lockedBid?.providerCode === t.providerCode).length;
                  return {
                    value: t.providerCode,
                    label: `${t.businessName} (${t.city})${wonCount ? ` — 🟢 ${wonCount} WON JOB!` : ""}`,
                  };
                })}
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
                Review vehicle make/model/color, pickup → destination route, and weather before sending your bid.
              </Text>
            </div>
          </Group>

          {openSosList.length === 0 ? (
            <Alert color="blue" title="No Open SOS Requests Waiting for Bids">
              All current roadside calls have been locked or completed. Create a new request on the Motorist SOS tab to test live bidding!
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
                    label: `${s.sosCode} — ${s.vehicle.year} ${s.vehicle.color} ${s.vehicle.make} ${s.vehicle.model} (${s.towDistanceKm} km tow → ${s.dropoff.mechanicName || s.dropoff.address})`,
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
