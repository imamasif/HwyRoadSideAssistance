import React, { useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconArrowLeft,
  IconArrowRight,
  IconBellRinging,
  IconCheck,
  IconClock,
  IconExternalLink,
  IconGavel,
  IconLock,
  IconPhone,
  IconRadar,
  IconRefresh,
  IconShieldCheck,
  IconStarFilled,
  IconTruck,
} from "@tabler/icons-react";
import { sosApi } from "../api/sosApi.js";

function formatMmSs(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function LiveBiddingBoard({
  activeSos,
  bids = [],
  notifiedTowCompanies = [],
  onBidLocked,
  onRefresh,
  onBackToStep1,
  onGoToTracking,
}) {
  const [lockingBidCode, setLockingBidCode] = useState(null);
  const [requestingOffers, setRequestingOffers] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    const targetIso =
      activeSos?.liveTracking?.estimatedArrivalAt || activeSos?.lockedBid?.estimatedArrivalAt;
    if (!targetIso || activeSos?.status === "OPEN_FOR_BIDS" || activeSos?.status === "COMPLETED") {
      setSecondsLeft(0);
      return;
    }
    const updateTick = () => {
      const diff = Math.max(0, Math.round((new Date(targetIso).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    updateTick();
    const id = setInterval(updateTick, 1000);
    return () => clearInterval(id);
  }, [
    activeSos?.liveTracking?.estimatedArrivalAt,
    activeSos?.lockedBid?.estimatedArrivalAt,
    activeSos?.status,
  ]);

  if (!activeSos) {
    return (
      <Alert color="blue" title="Start at Step 1 First">
        <Group justify="space-between" wrap="wrap">
          <Text size="sm">
            Submit your location, destination, and vehicle issue in Step 1 to broadcast to nearby tow companies.
          </Text>
          {onBackToStep1 && (
            <Button size="xs" onClick={onBackToStep1} leftSection={<IconArrowLeft size={14} />}>
              Go to Step 1
            </Button>
          )}
        </Group>
      </Alert>
    );
  }

  const isLocked = activeSos.status !== "OPEN_FOR_BIDS";
  const lowestPrice = bids.length ? Math.min(...bids.map((b) => b.bidPrice)) : null;
  const fastestEta = bids.length ? Math.min(...bids.map((b) => b.etaMinutes)) : null;
  const towPortalHref = `${window.location.pathname}?mode=tow&sos=${encodeURIComponent(activeSos.sosCode)}`;

  async function handleCommitLock(bid) {
    setLockingBidCode(bid.bidCode);
    try {
      const res = await sosApi.commitBid(bid.bidCode);
      notifications.show({
        title: "Tow Truck Committed (GREEN) & Timer Started!",
        message: `${bid.providerName} has been notified via live portal & email that they won your bid!`,
        color: "green",
      });
      if (onBidLocked) onBidLocked(res.sos);
    } catch (err) {
      notifications.show({ title: "Lock failed", message: err.message, color: "red" });
    } finally {
      setLockingBidCode(null);
    }
  }

  async function handleSimulateDemoOffers() {
    setRequestingOffers(true);
    try {
      await sosApi.requestNearbyOffers(activeSos.sosCode);
      if (onRefresh) onRefresh();
    } catch (err) {
      notifications.show({ title: "Demo simulation failed", message: err.message, color: "red" });
    } finally {
      setRequestingOffers(false);
    }
  }

  return (
    <Card shadow="sm" padding="lg" radius="md" withBorder>
      <Stack gap="md">
        <Group justify="space-between" wrap="wrap" gap="xs">
          <Group gap="xs">
            <IconGavel size={24} color={isLocked ? "#2b8a3e" : "#1971c2"} />
            <div>
              <Text fw={900} size="lg">
                Step 2: Real-Time Tow Truck Offers ({activeSos.sosCode})
              </Text>
              <Text size="xs" c="dimmed">
                Compare real bids placed by nearby tow companies, then click <b>Choose & Lock</b> — your winner turns{" "}
                <b>GREEN</b>, alerts the driver, and starts the live arrival countdown!
              </Text>
            </div>
          </Group>

          <Group gap="xs" wrap="wrap">
            {onBackToStep1 && (
              <Button size="xs" variant="default" leftSection={<IconArrowLeft size={14} />} onClick={onBackToStep1}>
                New Request
              </Button>
            )}
            <Badge color={isLocked ? "green" : bids.length ? "orange" : "blue"} size="lg" variant={isLocked ? "filled" : "light"}>
              {isLocked
                ? `✅ COMMITTED & LOCKED`
                : bids.length
                  ? `${bids.length} LIVE BID(S)`
                  : "● LISTENING LIVE (3s)"}
            </Badge>
            {isLocked && onGoToTracking && (
              <Button size="xs" color="green" rightSection={<IconArrowRight size={14} />} onClick={onGoToTracking}>
                Live Map & Timer
              </Button>
            )}
            {onRefresh && (
              <Button size="xs" variant="default" leftSection={<IconRefresh size={13} />} onClick={onRefresh}>
                Refresh
              </Button>
            )}
          </Group>
        </Group>

        {/* Summary of What Tow Companies Are Bidding On */}
        <Paper p="sm" radius="md" withBorder bg="blue.0">
          <Group justify="space-between" wrap="wrap" gap="xs">
            <Text size="xs">
              <b>Vehicle:</b> {activeSos.vehicle.year} {activeSos.vehicle.color} {activeSos.vehicle.make}{" "}
              {activeSos.vehicle.model} ({activeSos.vehicle.drivetrain}) • <b>Issues:</b>{" "}
              {(activeSos.issueTypes?.length ? activeSos.issueTypes : [activeSos.issueType])
                .map((i) => i.replaceAll("_", " "))
                .join(" + ")}
              {activeSos.issueDescription ? ` — "${activeSos.issueDescription}"` : ""}
            </Text>
            <Badge color="blue" variant="light">
              Route: {activeSos.towDistanceKm} km → {activeSos.dropoff.mechanicName || activeSos.dropoff.address}
            </Badge>
          </Group>
        </Paper>

        {bids.length === 0 ? (
          <Paper p="lg" radius="md" withBorder style={{ borderColor: "#1971c2", borderWidth: 2, background: "#f8fbff" }}>
            <Stack gap="md">
              <Group justify="space-between" wrap="wrap" gap="xs">
                <Group gap="xs">
                  <IconRadar size={26} color="#1971c2" />
                  <div>
                    <Text fw={900} size="md" c="blue.9">
                      📡 LIVE BROADCAST ACTIVE — Waiting for Real Registered Tow Companies to Bid
                    </Text>
                    <Text size="xs" c="dimmed">
                      Auto-generated fake bids are OFF. Nearby tow companies have been alerted via their live portal radar & email and can now submit real prices. New bids appear automatically every 3 seconds with a chime!
                    </Text>
                  </div>
                </Group>
                <Badge color="blue" variant="filled">
                  REAL BIDDING MODE
                </Badge>
              </Group>

              {notifiedTowCompanies.length > 0 && (
                <div>
                  <Text size="xs" fw={800} c="blue.9" mb={6}>
                    DISPATCH ALERTS SENT TO {notifiedTowCompanies.length} NEARBY TOW COMPANIES:
                  </Text>
                  <Group gap="xs" wrap="wrap">
                    {notifiedTowCompanies.map((t) => (
                      <Badge key={t.providerCode} color="cyan" variant="light" size="sm">
                        🚛 {t.providerName} ({t.distanceKm} km) • Email: {t.emailDeliveryStatus}
                      </Badge>
                    ))}
                  </Group>
                </div>
              )}

              <Divider />

              <Group justify="space-between" wrap="wrap" gap="xs">
                <Button
                  component="a"
                  href={towPortalHref}
                  target="_blank"
                  rel="noreferrer"
                  color="teal"
                  size="md"
                  leftSection={<IconTruck size={18} />}
                  rightSection={<IconExternalLink size={15} />}
                >
                  Open Dedicated Tow Company Portal (?mode=tow) to Place a Real Bid
                </Button>

                <Button
                  size="xs"
                  variant="subtle"
                  color="gray"
                  loading={requestingOffers}
                  onClick={handleSimulateDemoOffers}
                >
                  [Solo Test Only] Simulate Sample Tow Bids
                </Button>
              </Group>
            </Stack>
          </Paper>
        ) : (
          <Stack gap="sm">
            <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="sm">
              {bids.map((bid) => {
                const isWinner = bid.status === "ACCEPTED" || activeSos.lockedBid?.bidCode === bid.bidCode;
                const isNotSelected = isLocked && !isWinner;
                const isLowest = bid.bidPrice === lowestPrice;
                const isFastest = bid.etaMinutes === fastestEta;
                const isRoaming = bid.towStartLocation?.locationSource === "CELL_GPS_ROAMING";

                return (
                  <Paper
                    key={bid.bidCode}
                    p={0}
                    radius="md"
                    withBorder
                    style={{
                      overflow: "hidden",
                      borderColor: isWinner ? "#2b8a3e" : isLowest ? "#1971c2" : "#dee2e6",
                      borderWidth: isWinner ? 3 : 1,
                      background: isWinner ? "#ebfbee" : "#ffffff",
                      opacity: isNotSelected ? 0.55 : 1,
                      boxShadow: isWinner ? "0 8px 24px rgba(43, 138, 62, 0.25)" : undefined,
                    }}
                  >
                    {isWinner && (
                      <div
                        style={{
                          background: "linear-gradient(90deg, #2b8a3e 0%, #37b24d 100%)",
                          color: "#ffffff",
                          padding: "8px 12px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 8,
                        }}
                      >
                        <Group gap={6} wrap="nowrap">
                          <IconCheck size={16} stroke={3} />
                          <Text size="xs" fw={900} tt="uppercase">
                            COMMITTED & LOCKED — DRIVER NOTIFIED
                          </Text>
                        </Group>
                        <Badge color="dark" variant="filled" size="sm">
                          ⏱ {activeSos.status === "COMPLETED" ? "DONE" : formatMmSs(secondsLeft)}
                        </Badge>
                      </div>
                    )}

                    <Stack gap={8} justify="space-between" p="md" style={{ minHeight: isWinner ? 230 : 250 }}>
                      <Stack gap={6}>
                        <Group justify="space-between" align="flex-start" wrap="nowrap">
                          <div>
                            <Text fw={800} size="sm" lh={1.25} c={isWinner ? "green.9" : "dark"}>
                              {bid.providerName}
                            </Text>
                            <Text size="xs" c="dimmed">
                              Driver: {bid.driverName} • {bid.truckPlate}
                            </Text>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <Text fw={900} size="xl" c={isWinner ? "green.8" : "blue.8"} lh={1}>
                              ${bid.bidPrice.toFixed(0)}
                            </Text>
                            <Text size="xs" c="dimmed">
                              CAD flat bid
                            </Text>
                          </div>
                        </Group>

                        <Group gap={5} wrap="wrap">
                          {isWinner && (
                            <Badge color="green" variant="filled" leftSection={<IconBellRinging size={11} />}>
                              {activeSos.lockedBid?.driverAcknowledged
                                ? "DRIVER CONFIRMED ON WAY"
                                : "DISPATCH ALERT SENT TO DRIVER"}
                            </Badge>
                          )}
                          {isLowest && !isWinner && (
                            <Badge color="blue" variant="light">
                              Lowest Price
                            </Badge>
                          )}
                          {isFastest && !isWinner && (
                            <Badge color="green" variant="light" leftSection={<IconClock size={11} />}>
                              Fastest ({bid.etaMinutes} min)
                            </Badge>
                          )}
                          {isRoaming && (
                            <Badge color="cyan" variant="light" leftSection={<IconRadar size={11} />}>
                              Cell-GPS Roaming Nearby
                            </Badge>
                          )}
                          <Badge color="yellow" variant="light" leftSection={<IconStarFilled size={10} />}>
                            {bid.providerRating.toFixed(2)}
                          </Badge>
                        </Group>

                        <Divider my={2} />

                        <Text size="xs">
                          <IconTruck size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
                          <b>Truck:</b> {bid.truckType}
                        </Text>
                        <Group gap="xs" wrap="wrap">
                          <Badge size="xs" variant="outline" color="dark">
                            {bid.distanceToPickupKm} km away
                          </Badge>
                          <Badge size="xs" variant="outline" color={isWinner ? "green" : "cyan"}>
                            ETA ~{bid.etaMinutes} mins
                          </Badge>
                          <Badge size="xs" variant="outline" color="orange">
                            {bid.includesWarmCabSeats} Heated Seats
                          </Badge>
                          {bid.includesWinch && (
                            <Badge size="xs" variant="outline" color="indigo">
                              Winch Included
                            </Badge>
                          )}
                          {bid.acceptsCaaReimbursement && (
                            <Badge size="xs" variant="light" color="teal" leftSection={<IconShieldCheck size={10} />}>
                              CAA/Card Ready
                            </Badge>
                          )}
                        </Group>

                        {bid.notes && (
                          <Text size="xs" c="dimmed" fs="italic">
                            "{bid.notes}"
                          </Text>
                        )}
                      </Stack>

                      <Group gap="xs" mt="xs">
                        <Button
                          component="a"
                          href={`tel:${bid.driverPhone}`}
                          size="xs"
                          color={isWinner ? "green" : "blue"}
                          variant="light"
                          leftSection={<IconPhone size={13} />}
                        >
                          Call
                        </Button>
                        <Button
                          size="xs"
                          color={isWinner ? "green" : "blue"}
                          disabled={isLocked}
                          loading={lockingBidCode === bid.bidCode}
                          leftSection={isWinner ? <IconCheck size={14} /> : <IconLock size={14} />}
                          onClick={() => handleCommitLock(bid)}
                          style={{ flex: 1 }}
                        >
                          {isWinner
                            ? "Committed (Green) — Track Live"
                            : isLocked
                              ? "Not Selected"
                              : "Choose & Lock This Tow"}
                        </Button>
                      </Group>
                    </Stack>
                  </Paper>
                );
              })}
            </SimpleGrid>

            {!isLocked && (
              <Group justify="space-between" wrap="wrap">
                <Text size="xs" c="dimmed">
                  Listening live for more tow companies to bid (refreshes every 3s)...
                </Text>
                <Button
                  component="a"
                  href={towPortalHref}
                  target="_blank"
                  rel="noreferrer"
                  size="xs"
                  variant="light"
                  color="teal"
                  rightSection={<IconExternalLink size={13} />}
                >
                  Open Tow Company Portal (?mode=tow)
                </Button>
              </Group>
            )}
          </Stack>
        )}
      </Stack>
    </Card>
  );
}
