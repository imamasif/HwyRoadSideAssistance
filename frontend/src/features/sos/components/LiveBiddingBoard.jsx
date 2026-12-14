import React, { useState } from "react";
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
  IconCheck,
  IconClock,
  IconGavel,
  IconLock,
  IconPhone,
  IconRadar,
  IconShieldCheck,
  IconStarFilled,
  IconTruck,
} from "@tabler/icons-react";
import { sosApi } from "../api/sosApi.js";

export default function LiveBiddingBoard({ activeSos, bids = [], onBidLocked, onRefresh }) {
  const [lockingBidCode, setLockingBidCode] = useState(null);

  if (!activeSos) {
    return (
      <Alert color="blue" title="No Active SOS Selected">
        Broadcast a breakdown SOS or select an active highway request to compare live tow truck bids.
      </Alert>
    );
  }

  const isLocked = activeSos.status !== "OPEN_FOR_BIDS";
  const lowestPrice = bids.length ? Math.min(...bids.map((b) => b.bidPrice)) : null;
  const fastestEta = bids.length ? Math.min(...bids.map((b) => b.etaMinutes)) : null;

  async function handleCommitLock(bid) {
    setLockingBidCode(bid.bidCode);
    try {
      const res = await sosApi.commitBid(bid.bidCode);
      notifications.show({
        title: "Tow Truck Locked & Dispatched!",
        message: `${bid.providerName} is now en route. Live Uber-style GPS tracking is active on the map!`,
        color: "teal",
      });
      if (onBidLocked) onBidLocked(res.sos);
    } catch (err) {
      notifications.show({ title: "Lock failed", message: err.message, color: "red" });
    } finally {
      setLockingBidCode(null);
    }
  }

  return (
    <Card shadow="sm" padding="md" radius="md" withBorder>
      <Stack gap="sm">
        <Group justify="space-between" wrap="wrap">
          <Group gap="xs">
            <IconGavel size={22} color="#1971c2" />
            <div>
              <Text fw={800} size="md">
                Live Tow Truck Bids for {activeSos.sosCode}
              </Text>
              <Text size="xs" c="dimmed">
                {activeSos.vehicle.year} {activeSos.vehicle.color} {activeSos.vehicle.make}{" "}
                {activeSos.vehicle.model} ({activeSos.vehicle.drivetrain}) • Tow Distance:{" "}
                <b>{activeSos.towDistanceKm} km</b> → {activeSos.dropoff.mechanicName || activeSos.dropoff.address}
              </Text>
            </div>
          </Group>

          <Group gap="xs">
            <Badge color={isLocked ? "teal" : "orange"} size="lg" variant="light">
              {isLocked ? `LOCKED: ${activeSos.status.replaceAll("_", " ")}` : `${bids.length} LIVE BIDS`}
            </Badge>
            {onRefresh && (
              <Button size="xs" variant="default" onClick={onRefresh}>
                Refresh Bids
              </Button>
            )}
          </Group>
        </Group>

        {bids.length === 0 ? (
          <Alert color="yellow" title="Waiting for Nearby Tow Trucks to Bid">
            Running tow trucks within {activeSos.searchRadiusKm} km can see your SOS now. Switch to the{" "}
            <b>Tow Driver Console</b> tab to submit a live competing bid right away!
          </Alert>
        ) : (
          <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="sm">
            {bids.map((bid) => {
              const isWinner = bid.status === "ACCEPTED";
              const isLowest = bid.bidPrice === lowestPrice;
              const isFastest = bid.etaMinutes === fastestEta;
              const isRoaming = bid.towStartLocation?.locationSource === "CELL_GPS_ROAMING";

              return (
                <Paper
                  key={bid.bidCode}
                  p="md"
                  radius="md"
                  withBorder
                  style={{
                    borderColor: isWinner ? "#099268" : isLowest ? "#1971c2" : undefined,
                    borderWidth: isWinner ? 2 : 1,
                    background: isWinner ? "#ebfbee" : "#ffffff",
                  }}
                >
                  <Stack gap={8} justify="space-between" h="100%">
                    <Stack gap={6}>
                      <Group justify="space-between" align="flex-start" wrap="nowrap">
                        <div>
                          <Text fw={800} size="sm" lh={1.25}>
                            {bid.providerName}
                          </Text>
                          <Text size="xs" c="dimmed">
                            Driver: {bid.driverName} • {bid.truckPlate}
                          </Text>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <Text fw={900} size="xl" c="blue.8" lh={1}>
                            ${bid.bidPrice.toFixed(0)}
                          </Text>
                          <Text size="xs" c="dimmed">
                            CAD flat bid
                          </Text>
                        </div>
                      </Group>

                      <Group gap={5} wrap="wrap">
                        {isWinner && (
                          <Badge color="teal" leftSection={<IconCheck size={11} />}>
                            LOCKED & EN ROUTE
                          </Badge>
                        )}
                        {isLowest && !isWinner && (
                          <Badge color="blue" variant="light">
                            Lowest Price
                          </Badge>
                        )}
                        {isFastest && (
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
                        <Badge size="xs" variant="outline" color="cyan">
                          ETA ~{bid.etaMinutes} mins
                        </Badge>
                        <Badge size="xs" variant="outline" color="orange">
                          {bid.includesWarmCabSeats} Heated Cab Seats
                        </Badge>
                        {bid.includesWinch && (
                          <Badge size="xs" variant="outline" color="indigo">
                            Snow Winch Included
                          </Badge>
                        )}
                        {bid.acceptsCaaReimbursement && (
                          <Badge size="xs" variant="light" color="teal" leftSection={<IconShieldCheck size={10} />}>
                            CAA/Card Claim Ready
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
                        variant="light"
                        leftSection={<IconPhone size={13} />}
                      >
                        Call
                      </Button>
                      <Button
                        size="xs"
                        color={isWinner ? "teal" : "blue"}
                        disabled={isLocked}
                        loading={lockingBidCode === bid.bidCode}
                        leftSection={isWinner ? <IconCheck size={14} /> : <IconLock size={14} />}
                        onClick={() => handleCommitLock(bid)}
                        style={{ flex: 1 }}
                      >
                        {isWinner
                          ? "Committed & Tracking Live"
                          : isLocked
                            ? "Closed"
                            : "Commit & Lock This Tow"}
                      </Button>
                    </Group>
                  </Stack>
                </Paper>
              );
            })}
          </SimpleGrid>
        )}
      </Stack>
    </Card>
  );
}
