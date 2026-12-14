import React, { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Paper,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
} from "@mantine/core";
import {
  IconAlertOctagon,
  IconCar,
  IconExternalLink,
  IconHeartHandshake,
  IconMapPin,
  IconPhoneCall,
  IconSnowflake,
} from "@tabler/icons-react";

export default function FamilySafetyHub({ safetyData, radiusKm }) {
  const [cat, setCat] = useState("ALL");

  if (!safetyData) return null;

  const { advisory, uberRide, emergencyContacts = [], resources = [], counts = {} } = safetyData;

  const filtered = resources.filter((r) => {
    if (cat === "ALL") return true;
    if (cat === "FAITH") return ["MASJID", "CHURCH", "SYNAGOGUE"].includes(r.category);
    return r.category === cat;
  });

  const alertColor =
    advisory?.level === "CRITICAL_FAMILY_WINTER"
      ? "red"
      : advisory?.level === "FAMILY_PRIORITY"
        ? "orange"
        : advisory?.level === "WINTER_CAUTION"
          ? "indigo"
          : "teal";

  return (
    <Stack gap="md">
      {/* Critical Winter / Family Advisory Banner */}
      <Alert color={alertColor} variant="light" icon={<IconSnowflake size={20} />} title={advisory?.title}>
        <Text size="sm">{advisory?.message}</Text>
      </Alert>

      {/* One-Tap Uber Ride + Emergency & CAA/Credit Card Hotline Strip */}
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
        <Card shadow="sm" padding="md" radius="md" withBorder bg="dark.8" c="white">
          <Stack gap="xs" justify="space-between" h="100%">
            <div>
              <Badge color="teal" variant="filled" mb={6}>
                INSTANT FAMILY RIDE-SHARE
              </Badge>
              <Text fw={800} size="md">
                Book Nearest Uber Pickup from Roadside GPS
              </Text>
              <Text size="xs" c="gray.3" mt={4}>
                Get your family & small kids out of freezing wind or black-ice shoulders right away. Pre-filled pickup at
                your exact GPS → <b>{uberRide?.targetName}</b>.
              </Text>
            </div>
            <Button
              component="a"
              href={uberRide?.deepLinkUrl}
              target="_blank"
              rel="noreferrer"
              color="teal"
              size="md"
              leftSection={<IconCar size={18} />}
              rightSection={<IconExternalLink size={15} />}
              fullWidth
            >
              Open Uber to {uberRide?.targetName}
            </Button>
          </Stack>
        </Card>

        <Card shadow="sm" padding="md" radius="md" withBorder>
          <Stack gap="xs">
            <Group gap="xs">
              <IconAlertOctagon size={20} color="#e03131" />
              <Text fw={800} size="md">
                24/7 Emergency, Winter 511 & CAA / Credit Card Lines
              </Text>
            </Group>
            <Stack gap={6}>
              {emergencyContacts.map((c) => (
                <Group key={c.code} justify="space-between" wrap="nowrap" gap="xs">
                  <div>
                    <Text size="xs" fw={700}>
                      {c.name}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {c.note}
                    </Text>
                  </div>
                  <Button
                    component="a"
                    href={`tel:${c.phone.replace(/[^0-9*+]/g, "")}`}
                    size="xs"
                    color={c.category === "LIFE_SAFETY" ? "red" : "blue"}
                    variant="light"
                    leftSection={<IconPhoneCall size={12} />}
                    style={{ flexShrink: 0 }}
                  >
                    {c.phone}
                  </Button>
                </Group>
              ))}
            </Stack>
          </Stack>
        </Card>
      </SimpleGrid>

      {/* Nearby Motels, Masjids, Churches, Synagogues, Warming Centres & Hospitals */}
      <Card shadow="sm" padding="md" radius="md" withBorder>
        <Stack gap="sm">
          <Group justify="space-between" wrap="wrap" gap="xs">
            <Group gap="xs">
              <IconHeartHandshake size={22} color="#099268" />
              <div>
                <Text fw={800} size="md">
                  Nearby Motels, Free Masjids, Churches, Synagogues & Warming Shelters ({radiusKm} km)
                </Text>
                <Text size="xs" c="dimmed">
                  Safe, warm places for families with children during harsh US/Canada snow, wind, or night breakdowns.
                </Text>
              </div>
            </Group>

            <SegmentedControl
              size="xs"
              value={cat}
              onChange={setCat}
              data={[
                { label: `All (${counts.total || 0})`, value: "ALL" },
                { label: `Motels (${counts.motelsHotels || 0})`, value: "MOTEL_HOTEL" },
                { label: `Masjids/Churches/Synagogues (${counts.faithCenters || 0})`, value: "FAITH" },
                { label: `Warming (${counts.warmingShelters || 0})`, value: "WARMING_SHELTER" },
                { label: `Hospitals (${counts.hospitals || 0})`, value: "HOSPITAL" },
              ]}
            />
          </Group>

          <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="sm">
            {filtered.map((r) => (
              <Paper key={r.resourceCode} p="sm" radius="md" withBorder>
                <Stack gap={6} justify="space-between" h="100%">
                  <Stack gap={5}>
                    <Group justify="space-between" align="flex-start" wrap="nowrap">
                      <div>
                        <Text fw={800} size="sm" lh={1.25}>
                          {r.name}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {r.categoryLabel}
                        </Text>
                      </div>
                      <Badge color="teal" variant="light">
                        {r.distanceKm} km
                      </Badge>
                    </Group>

                    <Group gap={5} wrap="wrap">
                      {r.isFreeHelp ? (
                        <Badge size="xs" color="green" variant="filled">
                          FREE COMMUNITY HELP
                        </Badge>
                      ) : (
                        <Badge size="xs" color="violet" variant="light">
                          ~${r.estimatedNightlyRate}/night
                        </Badge>
                      )}
                      {r.is24Hours && (
                        <Badge size="xs" color="blue" variant="light">
                          24/7 Open
                        </Badge>
                      )}
                      {r.kidFamilyFriendly && (
                        <Badge size="xs" color="orange" variant="light">
                          Kid & Family Friendly
                        </Badge>
                      )}
                      <Badge size="xs" color="gray" variant="light">
                        ~{r.etaMinutes} min
                      </Badge>
                    </Group>

                    <Text size="xs" c="dimmed">
                      {r.address}, {r.city}
                    </Text>

                    {r.amenities?.length > 0 && (
                      <Group gap={4} wrap="wrap">
                        {r.amenities.map((a) => (
                          <Badge key={a} size="xs" variant="dot" color="teal">
                            {a}
                          </Badge>
                        ))}
                      </Group>
                    )}

                    {r.notes && (
                      <Text size="xs" fs="italic" c="dimmed">
                        {r.notes}
                      </Text>
                    )}
                  </Stack>

                  <div>
                    <Divider my={6} />
                    <Group gap="xs" wrap="wrap">
                      <Button
                        component="a"
                        href={`tel:${r.phone}`}
                        size="xs"
                        variant="light"
                        color="teal"
                        leftSection={<IconPhoneCall size={13} />}
                      >
                        Call
                      </Button>
                      <Button
                        component="a"
                        href={r.mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        size="xs"
                        variant="default"
                        leftSection={<IconMapPin size={13} />}
                      >
                        Directions
                      </Button>
                      <Button
                        component="a"
                        href={r.uberDeepLink}
                        target="_blank"
                        rel="noreferrer"
                        size="xs"
                        color="dark"
                        variant="filled"
                        leftSection={<IconCar size={13} />}
                      >
                        Uber Here
                      </Button>
                    </Group>
                  </div>
                </Stack>
              </Paper>
            ))}
          </SimpleGrid>
        </Stack>
      </Card>
    </Stack>
  );
}
