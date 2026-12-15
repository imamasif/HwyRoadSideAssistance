import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  AppShell,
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
  Title,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  IconBellRinging,
  IconCheck,
  IconExternalLink,
  IconGavel,
  IconGps,
  IconMail,
  IconNavigation,
  IconPhone,
  IconPlus,
  IconRadar,
  IconRefresh,
  IconSnowflake,
  IconTruck,
  IconUsers,
  IconVolume,
  IconVolumeOff,
} from "@tabler/icons-react";
import { providersApi } from "../../providers/api/providersApi.js";
import RegisterProviderModal from "../../providers/components/RegisterProviderModal.jsx";
import { sosApi } from "../../sos/api/sosApi.js";
import { dispatchApi } from "../api/dispatchApi.js";
import { playBidWonAlert, playNewSosAlert } from "../utils/alertSound.js";

function formatMmSs(targetIso) {
  if (!targetIso) return "--:--";
  const diff = Math.max(0, Math.round((new Date(targetIso).getTime() - Date.now()) / 1000));
  const mins = Math.floor(diff / 60);
  const secs = diff % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function TowPortalApp({ onSwitchToMotorist }) {
  const [addOpened, { open: openAdd, close: closeAdd }] = useDisclosure(false);

  const [towAccounts, setTowAccounts] = useState([]);
  const [selectedProviderCode, setSelectedProviderCode] = useState(() => {
    const qs = new URLSearchParams(window.location.search);
    return qs.get("provider") || "";
  });
  const [feed, setFeed] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [continuousGps, setContinuousGps] = useState(false);
  const [livePhoneCoords, setLivePhoneCoords] = useState(null);
  const [lastGpsPingAt, setLastGpsPingAt] = useState(null);
  const [busySosCode, setBusySosCode] = useState("");
  const [bidDrafts, setBidDrafts] = useState({});
  const [, setClockTick] = useState(0);

  const seenSosRef = useRef(new Set());
  const seenWonRef = useRef(new Set());
  const watchIdRef = useRef(null);
  const lastPushMsRef = useRef(0);

  // Tick countdown clock every second
  useEffect(() => {
    const id = setInterval(() => setClockTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const loadTowAccounts = useCallback(async () => {
    try {
      const res = await providersApi.listAll("ALL");
      const tows = (res.providers || []).filter(
        (p) => p.type === "TOW_TRUCK" || p.type === "ROADSIDE_TECH"
      );
      setTowAccounts(tows);
      if (tows.length && !tows.some((t) => t.providerCode === selectedProviderCode)) {
        setSelectedProviderCode(tows[0].providerCode);
      }
    } catch (err) {
      notifications.show({ title: "Could not load tow accounts", message: err.message, color: "red" });
    }
  }, [selectedProviderCode]);

  const loadLiveFeed = useCallback(
    async (silent = false) => {
      if (!selectedProviderCode) return;
      try {
        const res = await dispatchApi.getTowFeed(selectedProviderCode, 300);
        setFeed(res);

        // Detect NEW won dispatches -> play triumphant alert chime!
        for (const won of res.wonDispatches || []) {
          if (won.status !== "COMPLETED" && !seenWonRef.current.has(won.sosCode)) {
            if (seenWonRef.current.size > 0 || !silent) {
              if (soundEnabled) playBidWonAlert();
              notifications.show({
                title: `🎉 BID WON (${won.sosCode})!`,
                message: `${won.motoristName} locked your bid! Navigate to their live GPS immediately.`,
                color: "green",
              });
            }
            seenWonRef.current.add(won.sosCode);
          }
        }

        // Detect NEW incoming open SOS calls -> play urgent SOS alert chime!
        for (const call of res.incomingSosCalls || []) {
          if (!seenSosRef.current.has(call.sosCode)) {
            if (seenSosRef.current.size > 0) {
              if (soundEnabled) playNewSosAlert();
              notifications.show({
                title: `🚨 New Live SOS (${call.sosCode})`,
                message: `${call.vehicle.year} ${call.vehicle.color} ${call.vehicle.make} ${call.vehicle.model} — ${call.distanceToPickupKm} km away!`,
                color: "red",
              });
            }
            seenSosRef.current.add(call.sosCode);
          }
        }
      } catch (err) {
        if (!silent) {
          notifications.show({ title: "Feed sync error", message: err.message, color: "red" });
        }
      }
    },
    [selectedProviderCode, soundEnabled]
  );

  useEffect(() => {
    loadTowAccounts();
  }, []);

  useEffect(() => {
    seenSosRef.current = new Set();
    seenWonRef.current = new Set();
    loadLiveFeed(false);
  }, [selectedProviderCode]);

  // Real-time 3-second radar polling for incoming SOS & Bid Won alerts!
  useEffect(() => {
    if (!selectedProviderCode) return;
    const id = setInterval(() => loadLiveFeed(true), 3000);
    return () => clearInterval(id);
  }, [selectedProviderCode, loadLiveFeed]);

  // CONTINUOUS LIVE CELL-PHONE GPS BROADCASTER (watchPosition)
  useEffect(() => {
    if (!continuousGps || !selectedProviderCode) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }

    if (!navigator.geolocation) {
      notifications.show({
        title: "Browser GPS unavailable",
        message: "Use a GPS-enabled phone or desktop browser with location access.",
        color: "orange",
      });
      setContinuousGps(false);
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        const speedKmh = pos.coords.speed ? Math.max(10, Math.round(pos.coords.speed * 3.6)) : 68;
        setLivePhoneCoords({ lat, lng, accuracy: Math.round(pos.coords.accuracy || 0) });

        // Throttle MongoDB GPS writes to every 5 seconds
        const now = Date.now();
        if (now - lastPushMsRef.current < 5000) return;
        lastPushMsRef.current = now;

        try {
          await providersApi.updateLiveGps(selectedProviderCode, {
            cellTrackingEnabled: true,
            lat,
            lng,
          });
          setLastGpsPingAt(new Date().toLocaleTimeString());

          // If this tow truck currently has an active won SOS, push live truck GPS directly onto the motorist's map!
          const activeWon = (feed?.wonDispatches || []).find(
            (j) => j.status === "EN_ROUTE_TO_PICKUP" || j.status === "TOWING_TO_DROPOFF"
          );
          if (activeWon) {
            await sosApi.updateTrackingLocation(activeWon.sosCode, {
              lat,
              lng,
              speedKmh,
            });
          }
        } catch (_err) {
          // Silent retry on next watch tick
        }
      },
      (err) => {
        notifications.show({
          title: "GPS permission required",
          message: err.message || "Allow location access on your cell phone to broadcast live truck GPS.",
          color: "orange",
        });
        setContinuousGps(false);
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );

    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [continuousGps, selectedProviderCode, feed?.wonDispatches]);

  function getDraftForCall(call) {
    return (
      bidDrafts[call.sosCode] || {
        bidPrice: call.suggestedBidPrice || 125,
        etaMinutes: call.suggestedEtaMinutes || 18,
        includesWarmCabSeats: 3,
        includesWinch: (call.issueTypes || [call.issueType]).includes("SNOW_DITCH_WINCH"),
        acceptsCaaReimbursement: true,
        notes: `Live driver bid for your ${call.vehicle.color} ${call.vehicle.make} ${call.vehicle.model}. Ready to roll right now!`,
      }
    );
  }

  function updateDraft(sosCode, patch, baseCall) {
    setBidDrafts((prev) => ({
      ...prev,
      [sosCode]: { ...getDraftForCall(baseCall), ...patch },
    }));
  }

  async function handleSubmitRealBid(call) {
    const draft = getDraftForCall(call);
    setBusySosCode(call.sosCode);
    try {
      const res = await sosApi.submitBid({
        sosCode: call.sosCode,
        providerCode: selectedProviderCode,
        bidPrice: Number(draft.bidPrice),
        etaMinutes: Number(draft.etaMinutes),
        includesWinch: Boolean(draft.includesWinch),
        includesWarmCabSeats: Number(draft.includesWarmCabSeats || 2),
        acceptsCaaReimbursement: Boolean(draft.acceptsCaaReimbursement),
        notes: draft.notes,
      });
      notifications.show({
        title: `Real Bid Sent (${res.bid.bidCode})!`,
        message: `Your $${res.bid.bidPrice} CAD offer is now live on ${call.motoristName}'s screen!`,
        color: "teal",
      });
      await loadLiveFeed(true);
    } catch (err) {
      notifications.show({ title: "Bid failed", message: err.message, color: "red" });
    } finally {
      setBusySosCode("");
    }
  }

  async function handleAcknowledge(sosCode) {
    setBusySosCode(sosCode);
    try {
      const res = await sosApi.driverAcknowledge(sosCode);
      notifications.show({ title: "Dispatch Confirmed!", message: res.message, color: "green" });
      await loadLiveFeed(true);
    } catch (err) {
      notifications.show({ title: "Error", message: err.message, color: "red" });
    } finally {
      setBusySosCode("");
    }
  }

  async function handleUpdateStage(job, phase) {
    setBusySosCode(job.sosCode);
    try {
      const lat =
        phase === "COMPLETED"
          ? job.dropoff.lat
          : phase === "ARRIVED_AT_VEHICLE" || phase === "TOWING_TO_DROPOFF"
            ? job.pickup.lat
            : livePhoneCoords?.lat || job.liveTracking?.towLat || job.pickup.lat;
      const lng =
        phase === "COMPLETED"
          ? job.dropoff.lng
          : phase === "ARRIVED_AT_VEHICLE" || phase === "TOWING_TO_DROPOFF"
            ? job.pickup.lng
            : livePhoneCoords?.lng || job.liveTracking?.towLng || job.pickup.lng;

      await sosApi.updateTrackingLocation(job.sosCode, {
        lat,
        lng,
        speedKmh: phase === "ARRIVED_AT_VEHICLE" || phase === "COMPLETED" ? 0 : 70,
        phase,
      });
      notifications.show({
        title: `Stage Updated: ${phase.replaceAll("_", " ")}`,
        message: "Motorist's live map & arrival timer updated immediately.",
        color: "green",
      });
      await loadLiveFeed(true);
    } catch (err) {
      notifications.show({ title: "Update failed", message: err.message, color: "red" });
    } finally {
      setBusySosCode("");
    }
  }

  const activeWonJobs = (feed?.wonDispatches || []).filter((j) => j.status !== "COMPLETED");
  const completedWonJobs = (feed?.wonDispatches || []).filter((j) => j.status === "COMPLETED");
  const incomingCalls = feed?.incomingSosCalls || [];
  const alerts = feed?.alerts || [];

  return (
    <AppShell header={{ height: 68 }} padding="md">
      <AppShell.Header px="md" style={{ background: "#091b2a", color: "#fff", borderBottom: "2px solid #0c8599" }}>
        <Group h="100%" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <IconTruck size={30} color="#3bc9db" />
            <div>
              <Group gap={6} wrap="nowrap">
                <Title order={4} c="white" lh={1.1}>
                  HwyHelp — Tow Company Live Bidding Portal
                </Title>
                <Badge color="green" variant="filled" size="xs" visibleFrom="xs">
                  ● REAL-TIME 3s RADAR
                </Badge>
              </Group>
              <Text size="xs" c="gray.4" visibleFrom="sm">
                Continuous Phone GPS Broadcast • Real Incoming SOS Alerts • Live Competitive Bidding
              </Text>
            </div>
          </Group>

          <Group gap="xs" wrap="nowrap">
            <Button
              size="xs"
              variant="light"
              color={soundEnabled ? "teal" : "gray"}
              leftSection={soundEnabled ? <IconVolume size={14} /> : <IconVolumeOff size={14} />}
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playNewSosAlert();
              }}
            >
              {soundEnabled ? "Sound ON" : "Muted"}
            </Button>
            <Button
              size="xs"
              variant="light"
              color="cyan"
              leftSection={<IconPlus size={14} />}
              onClick={openAdd}
            >
              Register Tow Co.
            </Button>
            <Button size="xs" variant="white" c="dark" onClick={onSwitchToMotorist}>
              Motorist View
            </Button>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Main bg="#f1f5f9">
        <Stack gap="md" maw={1280} mx="auto">
          {/* TOP BAR: TOW COMPANY ACCOUNT + CONTINUOUS CELL-PHONE GPS BROADCAST */}
          <Card shadow="sm" padding="md" radius="md" withBorder>
            <Grid gutter="sm" align="center">
              <Grid.Col span={{ base: 12, md: 5 }}>
                <Select
                  label="Active Tow Company Account (Sign-in / Switch Fleet)"
                  value={selectedProviderCode}
                  onChange={(val) => val && setSelectedProviderCode(val)}
                  data={towAccounts.map((t) => ({
                    value: t.providerCode,
                    label: `${t.businessName} — ${t.contactName} (${t.city})`,
                  }))}
                />
              </Grid.Col>

              <Grid.Col span={{ base: 12, md: 5 }}>
                <Paper
                  p="sm"
                  radius="md"
                  withBorder
                  style={{
                    background: continuousGps ? "#e6fcf5" : "#f8f9fa",
                    borderColor: continuousGps ? "#0ca678" : "#dee2e6",
                  }}
                >
                  <Group justify="space-between" wrap="wrap" gap="xs">
                    <Switch
                      checked={continuousGps}
                      onChange={(e) => setContinuousGps(e.currentTarget.checked)}
                      color="teal"
                      size="md"
                      fw={800}
                      label="Continuous Live Phone GPS Broadcast"
                    />
                    <Badge color={continuousGps ? "teal" : "gray"} variant="filled">
                      {continuousGps ? "● STREAMING LIVE" : "OFF"}
                    </Badge>
                  </Group>
                  <Text size="xs" c="dimmed" mt={4}>
                    {livePhoneCoords
                      ? `Live Phone GPS: ${livePhoneCoords.lat}, ${livePhoneCoords.lng} (±${livePhoneCoords.accuracy}m) • Last sync: ${lastGpsPingAt || "now"}`
                      : "Turn ON while driving — motorists detect your roaming truck near your phone AND track you live once locked!"}
                  </Text>
                </Paper>
              </Grid.Col>

              <Grid.Col span={{ base: 12, md: 2 }}>
                <Stack gap={6}>
                  <Button
                    fullWidth
                    size="xs"
                    variant="light"
                    color="blue"
                    leftSection={<IconRefresh size={14} />}
                    onClick={() => loadLiveFeed(false)}
                  >
                    Sync Now
                  </Button>
                  <Button
                    fullWidth
                    size="xs"
                    variant="default"
                    leftSection={<IconBellRinging size={14} />}
                    onClick={() => playBidWonAlert()}
                  >
                    Test Chime
                  </Button>
                </Stack>
              </Grid.Col>
            </Grid>
          </Card>

          {/* SECTION 1: BRIGHT GREEN "BID WON — ACTIVE DISPATCH ASSIGNED TO YOU!" */}
          {activeWonJobs.length > 0 && (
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
                      <Text fw={900} size="lg" c="green.9">
                        🎉 BID WON — YOU HAVE BEEN CHOSEN ({activeWonJobs.length} ACTIVE RESCUE)
                      </Text>
                      <Text size="xs" c="green.8" fw={600}>
                        Motorist committed & locked your bid! Confirm dispatch and navigate to their live GPS immediately.
                      </Text>
                    </div>
                  </Group>
                  <Badge color="green" size="lg" variant="filled">
                    PRIORITY DISPATCH
                  </Badge>
                </Group>

                {activeWonJobs.map((job) => {
                  const pickupNav = `https://www.google.com/maps/dir/?api=1&destination=${job.pickup.lat},${job.pickup.lng}&travelmode=driving`;
                  const fullRoute = `https://www.google.com/maps/dir/?api=1&origin=${job.pickup.lat},${job.pickup.lng}&destination=${job.dropoff.lat},${job.dropoff.lng}&travelmode=driving`;
                  const isBusy = busySosCode === job.sosCode;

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
                                {job.status.replaceAll("_", " ")}
                              </Badge>
                              <Badge color="green" variant="outline">
                                Locked Payout: ${Number(job.lockedBid.bidPrice).toFixed(2)} CAD
                              </Badge>
                            </Group>
                            <Text fw={900} size="md" mt={6}>
                              {job.motoristName} • {job.vehicle.year} {job.vehicle.color} {job.vehicle.make}{" "}
                              {job.vehicle.model} ({job.vehicle.drivetrain}) • Plate: {job.vehicle.licensePlate || "N/A"}
                            </Text>
                          </div>

                          <Paper p="xs" radius="md" style={{ background: "#2b8a3e", color: "#fff", textAlign: "center", minWidth: 118 }}>
                            <Text size="xs" fw={700}>
                              TIME LEFT
                            </Text>
                            <Text size="lg" fw={900} style={{ fontVariantNumeric: "tabular-nums" }}>
                              {formatMmSs(job.liveTracking?.estimatedArrivalAt || job.lockedBid?.estimatedArrivalAt)}
                            </Text>
                          </Paper>
                        </Group>

                        <Text size="sm">
                          <b>📍 Pickup:</b> {job.pickup.address} ({job.pickup.lat.toFixed(4)}, {job.pickup.lng.toFixed(4)})
                        </Text>
                        <Text size="sm">
                          <b>🏁 Drop-off:</b> {job.dropoff.mechanicName || job.dropoff.address} ({job.towDistanceKm} km tow)
                        </Text>
                        <Group gap="xs" wrap="wrap">
                          <Badge color="red" variant="light">
                            Issues: {(job.issueTypes?.length ? job.issueTypes : [job.issueType]).map((i) => i.replaceAll("_", " ")).join(" + ")}
                          </Badge>
                          {job.hasFamilyWithKids && (
                            <Badge color="orange" variant="filled" leftSection={<IconUsers size={11} />}>
                              Family + {job.kidsCount} Kids!
                            </Badge>
                          )}
                          <Badge color="indigo" variant="light" leftSection={<IconSnowflake size={11} />}>
                            {job.weatherCondition.replaceAll("_", " ")}
                          </Badge>
                        </Group>
                        {job.issueDescription && (
                          <Text size="xs" c="dimmed" fs="italic">
                            Motorist note: "{job.issueDescription}"
                          </Text>
                        )}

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
                              Confirmed En Route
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
                            Call {job.motoristPhone}
                          </Button>
                          <Button
                            component="a"
                            href={pickupNav}
                            target="_blank"
                            rel="noreferrer"
                            color="blue"
                            size="sm"
                            leftSection={<IconNavigation size={15} />}
                            rightSection={<IconExternalLink size={13} />}
                          >
                            Navigate to Car
                          </Button>
                          <Button
                            component="a"
                            href={fullRoute}
                            target="_blank"
                            rel="noreferrer"
                            variant="default"
                            size="sm"
                            rightSection={<IconExternalLink size={13} />}
                          >
                            Tow Route to Shop
                          </Button>
                        </Group>

                        <Group gap="xs" wrap="wrap" mt={4}>
                          <Text size="xs" fw={700} c="dimmed">
                            Update Live Status:
                          </Text>
                          <Button size="xs" variant="light" color="teal" loading={isBusy} onClick={() => handleUpdateStage(job, "ARRIVED_AT_VEHICLE")}>
                            1. Arrived at Car
                          </Button>
                          <Button size="xs" variant="light" color="indigo" loading={isBusy} onClick={() => handleUpdateStage(job, "TOWING_TO_DROPOFF")}>
                            2. Towing to Destination
                          </Button>
                          <Button size="xs" variant="filled" color="green" loading={isBusy} onClick={() => handleUpdateStage(job, "COMPLETED")}>
                            3. Delivered & Completed
                          </Button>
                        </Group>
                      </Stack>
                    </Paper>
                  );
                })}
              </Stack>
            </Card>
          )}

          {/* SECTION 2: LIVE INCOMING STRANDED MOTORIST SOS RADAR — PLACE REAL MANUAL BIDS! */}
          <Card shadow="sm" padding="md" radius="md" withBorder>
            <Stack gap="sm">
              <Group justify="space-between" wrap="wrap">
                <Group gap="xs">
                  <IconRadar size={24} color="#e03131" />
                  <div>
                    <Text fw={900} size="lg">
                      Live Incoming Roadside SOS Requests ({incomingCalls.length})
                    </Text>
                    <Text size="xs" c="dimmed">
                      Real stranded motorists requesting tow offers right now. Enter your real bid price & ETA below — it appears immediately on their screen!
                    </Text>
                  </div>
                </Group>
                <Badge color="red" size="lg" variant="light">
                  Auto-Refreshes Every 3s
                </Badge>
              </Group>

              {incomingCalls.length === 0 ? (
                <Alert color="blue" title="Radar Clear — Listening Live for Stranded Motorists">
                  When a motorist submits Step 1 on the HwyHelp portal, their SOS appears right here within 3 seconds with an audible alert chime and email notification!
                </Alert>
              ) : (
                <Stack gap="md">
                  {incomingCalls.map((call) => {
                    const draft = getDraftForCall(call);
                    const isBusy = busySosCode === call.sosCode;
                    return (
                      <Paper
                        key={call.sosCode}
                        p="md"
                        radius="md"
                        withBorder
                        style={{
                          borderColor: call.alreadyBid ? "#0c8599" : "#e03131",
                          borderWidth: 2,
                          background: call.alreadyBid ? "#f3fafc" : "#ffffff",
                        }}
                      >
                        <Stack gap="sm">
                          <Group justify="space-between" wrap="wrap" gap="xs">
                            <div>
                              <Group gap="xs" wrap="wrap">
                                <Badge color="red" variant="filled">
                                  {call.sosCode}
                                </Badge>
                                <Badge color="cyan" variant="light">
                                  {call.distanceToPickupKm} km from your truck
                                </Badge>
                                <Badge color="blue" variant="light">
                                  Tow Route: {call.towDistanceKm} km
                                </Badge>
                                <Badge color="gray" variant="light">
                                  {call.totalCompetingBids} Competing Bid(s)
                                </Badge>
                                {call.hasFamilyWithKids && (
                                  <Badge color="orange" variant="filled" leftSection={<IconUsers size={11} />}>
                                    Family + {call.kidsCount} Kids
                                  </Badge>
                                )}
                              </Group>
                              <Text fw={900} size="md" mt={6}>
                                {call.vehicle.year} {call.vehicle.color} {call.vehicle.make} {call.vehicle.model} (
                                {call.vehicle.drivetrain}) — {call.motoristName}
                              </Text>
                            </div>

                            {call.alreadyBid && call.myBid && (
                              <Badge color="teal" size="lg" variant="filled" leftSection={<IconCheck size={14} />}>
                                YOUR REAL BID SENT: ${call.myBid.bidPrice} CAD (~{call.myBid.etaMinutes}m)
                              </Badge>
                            )}
                          </Group>

                          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xs">
                            <Text size="xs">
                              <b>📍 Pickup:</b> {call.pickup.address}
                            </Text>
                            <Text size="xs">
                              <b>🏁 Drop-off:</b> {call.dropoff.mechanicName || call.dropoff.address}
                            </Text>
                          </SimpleGrid>

                          <Group gap="xs" wrap="wrap">
                            <Badge color="red" variant="outline">
                              Issues: {(call.issueTypes?.length ? call.issueTypes : [call.issueType]).map((i) => i.replaceAll("_", " ")).join(" + ")}
                            </Badge>
                            <Badge color="indigo" variant="light" leftSection={<IconSnowflake size={11} />}>
                              {call.weatherCondition.replaceAll("_", " ")}
                            </Badge>
                            {call.issueDescription && (
                              <Text size="xs" c="dimmed" fs="italic">
                                "{call.issueDescription}"
                              </Text>
                            )}
                          </Group>

                          <Divider />

                          {/* INLINE REAL BID SUBMISSION FORM */}
                          {!call.alreadyBid ? (
                            <Stack gap="xs">
                              <Grid gutter="xs" align="end">
                                <Grid.Col span={{ base: 6, sm: 3 }}>
                                  <NumberInput
                                    label="Your Real Bid ($ CAD)"
                                    min={25}
                                    max={5000}
                                    value={draft.bidPrice}
                                    onChange={(v) => updateDraft(call.sosCode, { bidPrice: Number(v) || 100 }, call)}
                                  />
                                </Grid.Col>
                                <Grid.Col span={{ base: 6, sm: 2.5 }}>
                                  <NumberInput
                                    label="ETA (mins)"
                                    min={3}
                                    max={240}
                                    value={draft.etaMinutes}
                                    onChange={(v) => updateDraft(call.sosCode, { etaMinutes: Number(v) || 15 }, call)}
                                  />
                                </Grid.Col>
                                <Grid.Col span={{ base: 6, sm: 2.5 }}>
                                  <NumberInput
                                    label="Heated Seats"
                                    min={0}
                                    max={6}
                                    value={draft.includesWarmCabSeats}
                                    onChange={(v) =>
                                      updateDraft(call.sosCode, { includesWarmCabSeats: Number(v) || 2 }, call)
                                    }
                                  />
                                </Grid.Col>
                                <Grid.Col span={{ base: 6, sm: 4 }}>
                                  <Stack gap={4}>
                                    <Switch
                                      size="xs"
                                      label="Winch / Snow Recovery Included"
                                      checked={draft.includesWinch}
                                      onChange={(e) =>
                                        updateDraft(call.sosCode, { includesWinch: e.currentTarget.checked }, call)
                                      }
                                    />
                                    <Switch
                                      size="xs"
                                      label="CAA / Credit Card Receipt Ready"
                                      checked={draft.acceptsCaaReimbursement}
                                      onChange={(e) =>
                                        updateDraft(
                                          call.sosCode,
                                          { acceptsCaaReimbursement: e.currentTarget.checked },
                                          call
                                        )
                                      }
                                    />
                                  </Stack>
                                </Grid.Col>
                              </Grid>
                              <Group align="end" gap="xs" wrap="wrap">
                                <Textarea
                                  style={{ flex: 1, minWidth: 240 }}
                                  size="xs"
                                  minRows={1}
                                  label="Note to Motorist"
                                  value={draft.notes}
                                  onChange={(e) => updateDraft(call.sosCode, { notes: e.target.value }, call)}
                                />
                                <Button
                                  color="blue"
                                  size="md"
                                  loading={isBusy}
                                  leftSection={<IconGavel size={16} />}
                                  onClick={() => handleSubmitRealBid(call)}
                                >
                                  Submit Real Bid (${draft.bidPrice})
                                </Button>
                              </Group>
                            </Stack>
                          ) : (
                            <Text size="xs" fw={700} c="teal.8">
                              Waiting for {call.motoristName} to choose a tow company. If they select yours, your screen will chime and turn bright green immediately!
                            </Text>
                          )}
                        </Stack>
                      </Paper>
                    );
                  })}
                </Stack>
              )}
            </Stack>
          </Card>

          {/* SECTION 3: REAL DISPATCH & EMAIL ALERT LOG */}
          <Card shadow="sm" padding="md" radius="md" withBorder>
            <Stack gap="xs">
              <Group justify="space-between" wrap="wrap">
                <Group gap="xs">
                  <IconMail size={20} color="#1971c2" />
                  <Text fw={800} size="md">
                    Dispatch & Email Alert Log ({alerts.length})
                  </Text>
                </Group>
                <Text size="xs" c="dimmed">
                  Completed Rescues: <b>{completedWonJobs.length}</b>
                </Text>
              </Group>

              {alerts.length === 0 ? (
                <Text size="xs" c="dimmed">
                  No dispatch alerts logged for this tow company yet.
                </Text>
              ) : (
                <Stack gap={6}>
                  {alerts.slice(0, 8).map((a) => (
                    <Paper key={a.alertCode} p="xs" radius="md" withBorder bg={a.eventType === "BID_WON" ? "green.0" : "gray.0"}>
                      <Group justify="space-between" wrap="wrap" gap="xs">
                        <div>
                          <Group gap={6}>
                            <Badge size="xs" color={a.eventType === "BID_WON" ? "green" : "red"}>
                              {a.eventType}
                            </Badge>
                            <Text size="xs" fw={800}>
                              {a.title}
                            </Text>
                          </Group>
                          <Text size="xs" c="dimmed">
                            {a.message}
                          </Text>
                        </div>
                        <Badge
                          size="xs"
                          variant="light"
                          color={a.emailDeliveryStatus === "SENT" ? "teal" : "gray"}
                        >
                          Email: {a.emailDeliveryStatus}
                        </Badge>
                      </Group>
                    </Paper>
                  ))}
                </Stack>
              )}
            </Stack>
          </Card>
        </Stack>
      </AppShell.Main>

      <RegisterProviderModal
        opened={addOpened}
        onClose={closeAdd}
        origin={livePhoneCoords || { lat: 43.518, lng: -80.145 }}
        onCreated={(created) => {
          loadTowAccounts();
          if (created?.providerCode) setSelectedProviderCode(created.providerCode);
        }}
      />
    </AppShell>
  );
}
