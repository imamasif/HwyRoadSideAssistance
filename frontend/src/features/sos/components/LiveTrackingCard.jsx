import React, { useEffect, useState } from "react";
import {
  Alert,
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
  IconArrowLeft,
  IconBellRinging,
  IconCheck,
  IconClock,
  IconCreditCard,
  IconMapPin,
  IconPhone,
  IconPlayerPlay,
  IconPlus,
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

function formatCountdown(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function LiveTrackingCard({
  activeSos,
  onTrackingUpdated,
  onOpenPayment,
  onOpenReview,
  onViewBids,
  onStartNewRequest,
}) {
  const [autoSimulate, setAutoSimulate] = useState(false);
  const [stepping, setStepping] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(0);

  const tr = activeSos?.liveTracking;
  const locked = activeSos?.lockedBid;
  const isCompleted = tr?.phase === "COMPLETED";
  const isArrived = tr?.phase === "ARRIVED_AT_VEHICLE";

  useEffect(() => {
    const targetIso = tr?.estimatedArrivalAt || locked?.estimatedArrivalAt;
    if (!locked?.bidCode || isCompleted || isArrived) {
      setSecondsRemaining(0);
      return;
    }
    const targetMs = targetIso
      ? new Date(targetIso).getTime()
      : Date.now() + Number(tr?.etaMinutes || locked?.etaMinutes || 12) * 60000;

    const tick = () => {
      setSecondsRemaining(Math.max(0, Math.round((targetMs - Date.now()) / 1000)));
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [tr?.estimatedArrivalAt, locked?.estimatedArrivalAt, tr?.etaMinutes, locked?.bidCode, isCompleted, isArrived]);

  useEffect(() => {
    if (!autoSimulate || !activeSos?.sosCode || !locked?.bidCode || isCompleted) {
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
            message: "Your tow truck has arrived at the destination shop. You can now complete payment & review.",
            color: "green",
          });
        }
      } catch (_err) {
        setAutoSimulate(false);
      }
    }, 2400);
    return () => clearInterval(timer);
  }, [autoSimulate, activeSos?.sosCode, tr?.phase, locked?.bidCode, isCompleted]);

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

  return (
    <Card
      shadow="md"
      padding="lg"
      radius="md"
      withBorder
      style={{
        borderColor: "#2b8a3e",
        borderWidth: 3,
        background: "linear-gradient(180deg, #ebfbee 0%, #ffffff 35%)",
      }}
    >
      <Stack gap="md">
        <Group justify="space-between" wrap="wrap" gap="xs">
          <Group gap="xs">
            <IconTruck size={28} color="#2b8a3e" />
            <div>
              <Group gap="xs" wrap="wrap">
                <Text fw={900} size="lg" c="green.9">
                  Step 3: Live Tow Truck Tracking & Arrival Timer ({activeSos.sosCode})
                </Text>
                <Badge color="green" variant="filled">
                  {tr?.phase?.replaceAll("_", " ") || "EN ROUTE"}
                </Badge>
              </Group>
              <Text size="xs" c="dimmed">
                <b>{locked.providerName}</b> • Driver: <b>{locked.driverName}</b> ({locked.truckPlate}) • Locked Price:{" "}
                <b>${Number(locked.bidPrice).toFixed(2)} CAD</b>
              </Text>
            </div>
          </Group>

          <Group gap="xs" wrap="wrap">
            {onViewBids && (
              <Button size="xs" variant="default" leftSection={<IconArrowLeft size={14} />} onClick={onViewBids}>
                View Locked Bid
              </Button>
            )}
            {onStartNewRequest && (
              <Button size="xs" variant="light" color="blue" leftSection={<IconPlus size={14} />} onClick={onStartNewRequest}>
                New Request
              </Button>
            )}
          </Group>
        </Group>

        <Alert
          color="green"
          variant="light"
          icon={locked.driverAcknowledged ? <IconCheck size={18} /> : <IconBellRinging size={18} />}
          title={
            locked.driverAcknowledged
              ? `Driver Confirmed! ${locked.driverName} acknowledged your dispatch and is heading to your car.`
              : `Dispatch Alert Sent to ${locked.providerName} (${locked.driverName})`
          }
        >
          <Text size="xs">
            The chosen tow truck operator sees your live GPS pickup, vehicle ({activeSos.vehicle.color}{" "}
            {activeSos.vehicle.make} {activeSos.vehicle.model}), issue ({activeSos.issueType.replaceAll("_", " ")}),
            and drop-off ({activeSos.dropoff.mechanicName || activeSos.dropoff.address}) in their{" "}
            <b>Tow Driver Dispatch Console</b>.
          </Text>
        </Alert>

        {/* Big Live Countdown Timer + Distance Remaining + Clock + Speed */}
        <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
          <Paper p="sm" radius="md" withBorder style={{ background: "#2b8a3e", color: "#ffffff" }}>
            <Text size="xs" fw={700} style={{ opacity: 0.92 }}>
              TIME LEFT (LIVE)
            </Text>
            <Text size="xl" fw={900} style={{ fontVariantNumeric: "tabular-nums", letterSpacing: 1 }}>
              {isCompleted ? "ARRIVED" : isArrived ? "00:00" : formatCountdown(secondsRemaining)}
            </Text>
          </Paper>
          <Paper p="sm" radius="md" withBorder bg="white">
            <Text size="xs" c="dimmed" fw={600}>
              HOW FAR AWAY
            </Text>
            <Text size="xl" fw={900} c="green.8">
              {isCompleted ? "0.0 km" : `${Number(tr?.distanceRemainingKm || 0).toFixed(1)} km`}
            </Text>
          </Paper>
          <Paper p="sm" radius="md" withBorder bg="white">
            <Text size="xs" c="dimmed" fw={600}>
              EST. ARRIVAL TIME
            </Text>
            <Text size="lg" fw={800} c="dark">
              <IconClock size={16} style={{ verticalAlign: "middle", marginRight: 4 }} />
              {tr?.estimatedArrivalClock || "Now"}
            </Text>
          </Paper>
          <Paper p="sm" radius="md" withBorder bg="white">
            <Text size="xs" c="dimmed" fw={600}>
              TRUCK SPEED
            </Text>
            <Text size="lg" fw={800} c="teal.8">
              {tr?.speedKmh || 0} km/h
            </Text>
          </Paper>
        </SimpleGrid>

        {/* Live Map Tracking Controls */}
        <Group justify="space-between" wrap="wrap" gap="xs">
          <Text size="xs" fw={700} c="dimmed">
            <IconRoute size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
            Heading to: {tr?.targetLabel || activeSos.pickup.address} ({tr?.progressPct || 0}%)
          </Text>
          {!isCompleted && (
            <Group gap="xs" wrap="wrap">
              <Switch
                checked={autoSimulate}
                onChange={(e) => setAutoSimulate(e.currentTarget.checked)}
                color="green"
                label="Watch Tow Move Live on Map"
                fw={700}
              />
              <Button
                size="xs"
                variant="light"
                color="green"
                loading={stepping}
                leftSection={<IconPlayerPlay size={14} />}
                onClick={handleManualStep}
              >
                Step Closer
              </Button>
            </Group>
          )}
        </Group>

        <Progress value={tr?.progressPct || 0} color="green" size="lg" radius="xl" animated={!isCompleted} />

        <Stepper active={activeStep} size="xs" color="green" allowNextStepsSelect={false}>
          <Stepper.Step label="En Route" description="Timer running" />
          <Stepper.Step label="Arrived" description="Loading car" />
          <Stepper.Step label="Towing" description="To drop-off" />
          <Stepper.Step label="Delivered" description="Completed" />
        </Stepper>

        <Divider />

        <Group justify="space-between" wrap="wrap" gap="xs">
          <Group gap="xs">
            <Button
              component="a"
              href={`tel:${locked.driverPhone}`}
              variant="light"
              color="green"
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
