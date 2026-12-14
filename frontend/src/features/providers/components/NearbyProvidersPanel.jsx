import React, { useState } from "react";
import {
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
  IconCheck,
  IconMapPin,
  IconPhone,
  IconPlus,
  IconRadar,
  IconShieldCheck,
  IconStarFilled,
  IconTool,
  IconTruck,
} from "@tabler/icons-react";

export default function NearbyProvidersPanel({
  providers = [],
  counts = {},
  radiusKm = 100,
  selectedDropoffMechanic,
  onSelectDropoffMechanic,
  onOpenAddProvider,
}) {
  const [filter, setFilter] = useState("ALL");

  const filtered = providers.filter((p) => {
    if (filter === "ALL") return true;
    if (filter === "TOW") return p.type === "TOW_TRUCK" || p.type === "ROADSIDE_TECH";
    return p.type === "MECHANIC";
  });

  return (
    <Card shadow="sm" padding="md" radius="md" withBorder>
      <Stack gap="sm">
        <Group justify="space-between" wrap="wrap" gap="xs">
          <div>
            <Text fw={800} size="md">
              Nearest Mechanics & Tow Trucks within {radiusKm} km
            </Text>
            <Text size="xs" c="dimmed">
              Includes Canadian Tire, Costco Tire Centre, Midas, local 24/7 garages & Cell-GPS roaming tow trucks.
            </Text>
          </div>
          <Group gap="xs" wrap="wrap">
            <SegmentedControl
              size="xs"
              value={filter}
              onChange={setFilter}
              data={[
                { label: `All (${counts.total || providers.length})`, value: "ALL" },
                { label: `Mechanics (${counts.mechanics || 0})`, value: "MECHANIC" },
                {
                  label: `Tow & Roadside (${(counts.towTrucks || 0) + (counts.roadsideTechs || 0)})`,
                  value: "TOW",
                },
              ]}
            />
            <Button
              size="xs"
              variant="light"
              color="teal"
              leftSection={<IconPlus size={14} />}
              onClick={onOpenAddProvider}
            >
              Add Tow / Mechanic
            </Button>
          </Group>
        </Group>

        <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="sm">
          {filtered.map((p) => {
            const isMech = p.type === "MECHANIC";
            const isSelectedDropoff = selectedDropoffMechanic?.providerCode === p.providerCode;
            return (
              <Paper
                key={p.providerCode}
                p="sm"
                radius="md"
                withBorder
                style={{
                  borderColor: isSelectedDropoff ? "#2b8a3e" : p.isRoamingOutsideHome ? "#0c8599" : undefined,
                  borderWidth: isSelectedDropoff || p.isRoamingOutsideHome ? 2 : 1,
                }}
              >
                <Stack gap={6} justify="space-between" h="100%">
                  <Stack gap={5}>
                    <Group justify="space-between" align="flex-start" wrap="nowrap">
                      <Group gap={6} align="flex-start" wrap="nowrap">
                        {isMech ? (
                          <IconTool size={18} color="#e8590c" style={{ flexShrink: 0, marginTop: 2 }} />
                        ) : (
                          <IconTruck size={18} color="#1971c2" style={{ flexShrink: 0, marginTop: 2 }} />
                        )}
                        <div>
                          <Text fw={800} size="sm" lh={1.25}>
                            {p.businessName}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {p.brandChain} • {p.city}, {p.region}
                          </Text>
                        </div>
                      </Group>
                      <Badge color={isMech ? "orange" : "blue"} variant="light" size="sm">
                        {p.distanceKm} km
                      </Badge>
                    </Group>

                    <Group gap={5} wrap="wrap">
                      <Badge size="xs" color="yellow" variant="light" leftSection={<IconStarFilled size={10} />}>
                        {p.rating.toFixed(2)} ({p.reviewCount})
                      </Badge>
                      <Badge size="xs" color="gray" variant="light">
                        ~{p.etaMinutes} min drive
                      </Badge>
                      {p.is24Hours && (
                        <Badge size="xs" color="green" variant="light">
                          24/7 Open
                        </Badge>
                      )}
                      {p.isRoamingOutsideHome && (
                        <Badge size="xs" color="cyan" variant="filled" leftSection={<IconRadar size={10} />}>
                          Cell-GPS Roaming ({p.roamingDistanceFromHomeKm} km from base)
                        </Badge>
                      )}
                      {p.acceptsCaaAaa && (
                        <Badge size="xs" color="teal" variant="outline" leftSection={<IconShieldCheck size={10} />}>
                          CAA / Card Ready
                        </Badge>
                      )}
                    </Group>

                    <Text size="xs" c="dimmed">
                      {p.address}, {p.city} • {p.workingHours}
                    </Text>

                    {p.servicesOffered?.length > 0 && (
                      <Group gap={4} wrap="wrap">
                        {p.servicesOffered.slice(0, 4).map((s) => (
                          <Badge key={s} size="xs" variant="dot" color={isMech ? "orange" : "blue"}>
                            {s}
                          </Badge>
                        ))}
                      </Group>
                    )}
                  </Stack>

                  <div>
                    <Divider my={6} />
                    <Group gap="xs" wrap="wrap">
                      <Button
                        component="a"
                        href={`tel:${p.phone}`}
                        size="xs"
                        variant="light"
                        leftSection={<IconPhone size={13} />}
                      >
                        {p.phone}
                      </Button>
                      <Button
                        component="a"
                        href={p.mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        size="xs"
                        variant="default"
                        leftSection={<IconMapPin size={13} />}
                      >
                        Directions
                      </Button>
                      {isMech && onSelectDropoffMechanic && (
                        <Button
                          size="xs"
                          color={isSelectedDropoff ? "green" : "orange"}
                          variant={isSelectedDropoff ? "filled" : "light"}
                          leftSection={isSelectedDropoff ? <IconCheck size={13} /> : null}
                          onClick={() => onSelectDropoffMechanic(p)}
                        >
                          {isSelectedDropoff ? "Selected Drop-Off" : "Set Drop-Off"}
                        </Button>
                      )}
                    </Group>
                  </div>
                </Stack>
              </Paper>
            );
          })}
        </SimpleGrid>
      </Stack>
    </Card>
  );
}
