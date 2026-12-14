import React, { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Paper,
  Progress,
  SimpleGrid,
  Stack,
  Stepper,
  Switch,
  Text,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconCheck,
  IconClock,
  IconCreditCard,
  IconMapPin,
  IconPhone,
  IconPlayerPlay,
  IconRoute,
  IconStar,
  IconTruck,
} from "@tabler/icons-react";
import { sosApi } from "../api/sosApi.js";

function phaseToStepIndex(phase) {
  switch (phase) {
    case "EN_ROUTE_TO_PICKUP":
      return 0;
    case "ARRIVED_AT_VEHICLE":
      return 1;
    case "TOWING_TO_DROPOFF":
      return 2;
    case "COMPLETED":
      return 4;
    default:
      return 0;
  }
}

export default function LiveTrackingCard({
  activeSos,
  onTrackingUpdated,
  onOpenPayment,
  onOpenReview,
}) {
  const [autoSimulate, setAutoSimulate] = useState(false);
  const [stepping, setStepping] = useState(false);

  const tr = activeSos?.liveTracking;
  const locked = activeSos?.lockedBid;

  // Live Uber-style automatic polling/advancement when toggle is ON
  useEffect(() => {
    if (!autoSimulate || !activeSos?.sosCode || !locked?.bidCode || tr?.phase === "COMPLETED") {
      return;
    }
    const timer = setInterval(async () => {
      try {
        const res = await sosApi.stepTracking(activeSos.sosCode, 0.24);
        if (onTrackingUpdated) {
          onTrackingUpdated({
            ...activeSos,
            status: res.status,
            liveTracking: res.tracking,
          });
        }
        if (res.tracking?.phase === "COMPLETED") {
          setAutoSimulate(false);
          notifications.show({
            title: "Vehicle Safely Delivered!",
            message: "Your tow truck has arrived at the drop-off mechanic. You can now complete payment & review.",
            color: "green",
          });
        }
      } catch (_err) {
        setAutoSimulate(false);
      }
    }, 2200);
    return () => clearInterval(timer);
  }, [autoSimulate, activeSos?.sosCode, tr?.phase, locked?.bidCode]);

  if (!activeSos || !locked?.bidCode) return null;

  async function handleManualStep() {
    setStepping(true);
    try {
      const res = await sosApi.stepTracking(activeSos.sosCode, 0.28);
      if (onTrackingUpdated) {
        onTrackingUpdated({
          ...activeSos,
          status: res.status,
          liveTracking: res.tracking,
        });
      }
    } catch (err) {
      notifications.show({ title: "Tracking update failed", message: err.message, color: "red" });
    } finally {
      setStepping(false);
    }
  }

  const activeStep = phaseToStepIndex(tr?.phase);
  const isCompleted = tr?.phase === "COMPLETED";

  return (
    <Card
      shadow="md"
      padding="md"
      radius="md"
      withBorder
      style={{
        borderColor: "#0c8599",
        borderWidth: 2,
        background: "linear-gradient(180deg, #f3fafc 0%, #ffffff 42%)",
      }}
    >
      <Stack gap="sm">
        <Group justify="space-between" wrap="wrap" gap="xs">
          <Group gap="xs">
            <IconTruck size={24} color="#0b7285" />
            <div>
              <Group gap="xs">
                <Text fw={900} size="md" c="cyan.9">
                  Live Uber-Style Tow Truck Tracking
                </Text>
                <Badge color={isCompleted ? "green" : "cyan"} variant="filled">
                  {tr?.phase?.replaceAll("_", " ") || "EN ROUTE"}
                </Badge>
              </Group>
              <Text size="xs" c="dimmed">
                {locked.providerName} • Driver: <b>{locked.driverName}</b> ({locked.truckPlate}) • Locked Price:{" "}
                <b>${Number(locked.bidPrice).toFixed(2)} CAD</b>
              </Text>
            </div>
          </Group>

          <Group gap="xs" wrap="wrap">
            {!isCompleted && (
              <Switch
                checked={autoSimulate}
                onChange={(e) => setAutoSimulate(e.currentTarget.checked)}
                color="cyan"
                label="Live Auto-Move (Watch on Map)"
                fw={700}
              />
            )}
            {!isCompleted && (
              <Button
                size="xs"
                variant="light"
                color="cyan"
                loading={stepping}
                leftSection={<IconPlayerPlay size={14} />}
                onClick={handleManualStep}
              >
                Advance Tow GPS
              </Button>
            )}
          </Group>
        </Group>

        {/* Big Uber-style Live Distance & ETA Metrics */}
        <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
          <Paper p="sm" radius="md" withBorder bg="white">
            <Text size="xs" c="dimmed" fw={600}>
              DISTANCE AWAY
            </Text>
            <Text size="xl" fw={900} c="cyan.8">
              {isCompleted ? "0.0 km" : `${Number(tr?.distanceRemainingKm || 0).toFixed(1)} km`}
            </Text>
          </Paper>
          <Paper p="sm" radius="md" withBorder bg="white">
            <Text size="xs" c="dimmed" fw={600}>
              LIVE ETA
            </Text>
            <Text size="xl" fw={900} c="blue.8">
              {isCompleted
                ? "Arrived"
                : tr?.phase === "ARRIVED_AT_VEHICLE"
                  ? "On Site"
                  : `${tr?.etaMinutes || 0} mins`}
            </Text>
          </Paper>
          <Paper p="sm" radius="md" withBorder bg="white">
            <Text size="xs" c="dimmed" fw={600}>
              EST. ARRIVAL CLOCK
            </Text>
            <Text size="lg" fw={800} c="dark">
              <IconClock size={16} style={{ verticalAlign: "middle", marginRight: 4 }} />
              {tr?.estimatedArrivalClock || "Now"}
            </Text>
          </Paper>
          <Paper p="sm" radius="md" withBorder bg="white">
            <Text size="xs" c="dimmed" fw={600}>
              TRUCK SPEED / GPS
            </Text>
            <Text size="lg" fw={800} c="teal.8">
              {tr?.speedKmh || 0} km/h
            </Text>
          </Paper>
        </SimpleGrid>

        <div>
          <Group justify="space-between" mb={4}>
            <Text size="xs" fw={700} c="dimmed">
              <IconRoute size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
              Heading to: {tr?.targetLabel || activeSos.pickup.address}
            </Text>
            <Text size="xs" fw={800} c="cyan.8">
              {tr?.progressPct || 0}% of current leg
            </Text>
          </Group>
          <Progress
            value={tr?.progressPct || 0}
            color={isCompleted ? "green" : "cyan"}
            size="lg"
            radius="xl"
            animated={!isCompleted}
          />
        </div>

        <Stepper active={activeStep} size="xs" color="cyan" allowNextStepsSelect={false}>
          <Stepper.Step label="En Route" description="Heading to your car" />
          <Stepper.Step label="Arrived" description="Winching / loading" />
          <Stepper.Step label="Towing" description="To drop-off shop" />
          <Stepper.Step label="Delivered" description="Safe drop-off" />
        </Stepper>

        <Divider />

        <Group justify="space-between" wrap="wrap" gap="xs">
          <Group gap="xs">
            <Button
              component="a"
              href={`tel:${locked.driverPhone}`}
              variant="light"
              color="teal"
              size="sm"
              leftSection={<IconPhone size={15} />}
            >
              Call Driver ({locked.driverPhone})
            </Button>
            {tr?.towLat && tr?.towLng && (
              <Button
                component="a"
                href={`https://www.google.com/maps?q=${tr.towLat},${tr.towLng}`}
                target="_blank"
                rel="noreferrer"
                variant="default"
                size="sm"
                leftSection={<IconMapPin size={15} />}
              >
                Driver Live Pin
              </Button>
            )}
          </Group>

          <Group gap="xs">
            <Button
              color={activeSos.paymentStatus === "PAID" ? "green" : "blue"}
              size="sm"
              leftSection={
                activeSos.paymentStatus === "PAID" ? <IconCheck size={15} /> : <IconCreditCard size={15} />
              }
              onClick={onOpenPayment}
            >
              {activeSos.paymentStatus === "PAID"
                ? "View Paid & CAA Receipt"
                : "Pay Online & Get CAA/Card Receipt"}
            </Button>
            <Button
              color="orange"
              variant={activeSos.reviewSubmitted ? "light" : "filled"}
              size="sm"
              leftSection={<IconStar size={15} />}
              onClick={onOpenReview}
              disabled={activeSos.reviewSubmitted}
            >
              {activeSos.reviewSubmitted ? "Review Submitted" : "Rate Rescue"}
            </Button>
          </Group>
        </Group>
      </Stack>
    </Card>
  );
}
