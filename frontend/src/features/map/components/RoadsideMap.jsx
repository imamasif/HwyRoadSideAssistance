import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Badge, Button, Group, Paper, SegmentedControl, Stack, Text } from "@mantine/core";
import { IconExternalLink, IconNavigation, IconRadar, IconTruck } from "@tabler/icons-react";

function createCirclePin(bg, emoji, extraClass = "", size = 32) {
  return L.divIcon({
    className: "",
    html: `<div class="custom-map-pin ${extraClass}" style="width:${size}px;height:${size}px;background:${bg};font-size:${Math.round(size * 0.48)}px;">${emoji}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

const PHASE_LABELS = {
  EN_ROUTE_TO_PICKUP: { text: "TOW TRUCK EN ROUTE TO YOU", color: "cyan" },
  ARRIVED_AT_VEHICLE: { text: "TOW ARRIVED — LOADING CAR", color: "teal" },
  TOWING_TO_DROPOFF: { text: "TOWING TO DROP-OFF", color: "indigo" },
  COMPLETED: { text: "RESCUE DELIVERED", color: "green" },
};

export default function RoadsideMap({
  origin,
  radiusKm = 100,
  providers = [],
  safetyResources = [],
  activeSos = null,
  showSafetyPins = true,
  onPickOrigin,
  onSelectDropoffMechanic,
}) {
  const mapElRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);
  const overlayLayerRef = useRef(null);
  const [mapStyle, setMapStyle] = useState("roadmap");

  // Initialize Leaflet map with Google Maps tiles
  useEffect(() => {
    if (!mapElRef.current || mapInstanceRef.current) return;

    const map = L.map(mapElRef.current, {
      center: [origin.lat, origin.lng],
      zoom: 10,
      zoomControl: true,
    });

    tileLayerRef.current = L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
      maxZoom: 19,
      attribution: "&copy; Google Maps Tiles | HwyRescue Live GPS",
    }).addTo(map);

    overlayLayerRef.current = L.layerGroup().addTo(map);

    map.on("click", (e) => {
      if (onPickOrigin) {
        onPickOrigin({
          lat: Number(e.latlng.lat.toFixed(5)),
          lng: Number(e.latlng.lng.toFixed(5)),
        });
      }
    });

    mapInstanceRef.current = map;
    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Switch Google Roadmap vs Google Hybrid Satellite tiles
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    const lyrs = mapStyle === "hybrid" ? "y" : "m";
    tileLayerRef.current = L.tileLayer(`https://mt1.google.com/vt/lyrs=${lyrs}&x={x}&y={y}&z={z}`, {
      maxZoom: 19,
      attribution: "&copy; Google Maps Tiles | HwyRescue Live GPS",
    }).addTo(map);
  }, [mapStyle]);

  // Render circumference circle, pins, routes & LIVE Uber-style tow truck tracking
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = overlayLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    // 1. Circumference Ring (50 / 100 / 200 km)
    const circle = L.circle([origin.lat, origin.lng], {
      radius: radiusKm * 1000,
      color: "#1971c2",
      weight: 2,
      dashArray: "6 6",
      fillColor: "#339af0",
      fillOpacity: 0.06,
    }).addTo(layer);

    // 2. Stranded Motorist Pin
    const pickupLat = activeSos?.pickup?.lat ?? origin.lat;
    const pickupLng = activeSos?.pickup?.lng ?? origin.lng;
    L.marker([pickupLat, pickupLng], {
      icon: createCirclePin("#e03131", "🚗", "pin-stranded", 38),
      zIndexOffset: 900,
    })
      .bindPopup(
        `<b>Stranded Vehicle (Your GPS)</b><br/>${activeSos?.pickup?.address || "Breakdown Spot"}<br/><small>${pickupLat.toFixed(4)}, ${pickupLng.toFixed(4)}</small>`
      )
      .addTo(layer);

    // 3. Chosen Drop-Off Destination & Dashed Planned Tow Route
    if (activeSos?.dropoff?.lat && activeSos?.dropoff?.lng) {
      L.marker([activeSos.dropoff.lat, activeSos.dropoff.lng], {
        icon: createCirclePin("#2b8a3e", "🏁", "", 34),
        zIndexOffset: 700,
      })
        .bindPopup(
          `<b>Drop-Off Destination</b><br/>${activeSos.dropoff.mechanicName || activeSos.dropoff.address}`
        )
        .addTo(layer);

      L.polyline(
        [
          [pickupLat, pickupLng],
          [activeSos.dropoff.lat, activeSos.dropoff.lng],
        ],
        {
          color: "#2b8a3e",
          weight: 3,
          dashArray: "8 8",
          opacity: 0.75,
        }
      ).addTo(layer);
    }

    // 4. Nearby Mechanics & Tow Trucks
    providers.forEach((p) => {
      const lat = p.effectiveLocation?.lat ?? p.homeLocation.lat;
      const lng = p.effectiveLocation?.lng ?? p.homeLocation.lng;
      const isMech = p.type === "MECHANIC";
      const isRoaming = p.isRoamingOutsideHome;
      const color = isMech ? "#e8590c" : isRoaming ? "#0c8599" : "#1c7ed6";
      const emoji = isMech ? "🔧" : "🚛";

      const marker = L.marker([lat, lng], {
        icon: createCirclePin(color, emoji, "", 30),
        zIndexOffset: isMech ? 400 : 500,
      });

      const badgeText = isRoaming
        ? "<span style='color:#0c8599;font-weight:700;'>● Cell-GPS Roaming Nearby!</span><br/>"
        : "";
      marker.bindPopup(
        `<div style="min-width:190px;">
          <b>${p.businessName}</b><br/>
          ${badgeText}
          <small>${p.brandChain} • ${p.distanceKm ?? "?"} km (~${p.etaMinutes ?? "?"} min)</small><br/>
          <small>📞 ${p.phone}</small>
        </div>`
      );
      if (isMech && onSelectDropoffMechanic) {
        marker.on("dblclick", () => onSelectDropoffMechanic(p));
      }
      marker.addTo(layer);
    });

    // 5. Nearby Safety, Faith & Winter Shelter Pins
    if (showSafetyPins) {
      safetyResources.forEach((r) => {
        const emojiMap = {
          MOTEL_HOTEL: "🏨",
          MASJID: "🕌",
          CHURCH: "⛪",
          SYNAGOGUE: "✡️",
          WARMING_SHELTER: "🔥",
          HOSPITAL: "🏥",
          COMMUNITY_HELP: "🤝",
        };
        const bgMap = {
          MOTEL_HOTEL: "#5f3dc4",
          MASJID: "#099268",
          CHURCH: "#099268",
          SYNAGOGUE: "#099268",
          WARMING_SHELTER: "#d9480f",
          HOSPITAL: "#c92a2a",
          COMMUNITY_HELP: "#0b7285",
        };
        L.marker([r.location.lat, r.location.lng], {
          icon: createCirclePin(bgMap[r.category] || "#495057", emojiMap[r.category] || "🛟", "", 27),
          zIndexOffset: 250,
        })
          .bindPopup(
            `<b>${r.name}</b><br/><small>${r.categoryLabel} • ${r.distanceKm} km</small><br/><small>${r.isFreeHelp ? "FREE Community Help" : `~$${r.estimatedNightlyRate}/night`} • 📞 ${r.phone}</small>`
          )
          .addTo(layer);
      });
    }

    // 6. UBER-STYLE LIVE MOVING TOW TRUCK MARKER & ACTIVE ROUTE LINE
    const tr = activeSos?.liveTracking;
    if (tr?.towLat && tr?.towLng && activeSos?.lockedBid?.bidCode) {
      L.marker([tr.towLat, tr.towLng], {
        icon: createCirclePin("#0b7285", "🚚", "pin-tow-live", 42),
        zIndexOffset: 1000,
      })
        .bindPopup(
          `<b>LIVE TOW TRUCK: ${activeSos.lockedBid.providerName}</b><br/>
           Driver: ${activeSos.lockedBid.driverName} (${activeSos.lockedBid.truckPlate})<br/>
           Remaining: <b>${tr.distanceRemainingKm} km</b> | ETA: <b>${tr.etaMinutes} min</b>`
        )
        .addTo(layer);

      if (tr.targetLat && tr.targetLng && tr.phase !== "COMPLETED") {
        L.polyline(
          [
            [tr.towLat, tr.towLng],
            [tr.targetLat, tr.targetLng],
          ],
          {
            color: "#0c8599",
            weight: 5,
            opacity: 0.92,
          }
        ).addTo(layer);
      }
    }

    // Smart Fit Bounds: zoom tight on live tow tracking if active, else fit circumference!
    if (tr?.active && tr?.towLat && tr?.targetLat) {
      const bounds = L.latLngBounds([
        [tr.towLat, tr.towLng],
        [tr.targetLat, tr.targetLng],
        [pickupLat, pickupLng],
      ]);
      map.fitBounds(bounds.pad(0.28), { maxZoom: 13 });
    } else {
      map.fitBounds(circle.getBounds(), { padding: [22, 22], maxZoom: radiusKm <= 50 ? 10 : radiusKm <= 100 ? 9 : 8 });
    }
  }, [origin.lat, origin.lng, radiusKm, providers, safetyResources, activeSos, showSafetyPins]);

  const tr = activeSos?.liveTracking;
  const phaseMeta = PHASE_LABELS[tr?.phase] || null;
  const gmapsLink = `https://www.google.com/maps?q=${origin.lat.toFixed(5)},${origin.lng.toFixed(5)}`;

  return (
    <Stack gap="xs">
      <Group justify="space-between" wrap="wrap" gap="xs">
        <Group gap="xs" wrap="wrap">
          <Badge color="red" variant="light" leftSection={<IconRadar size={12} />}>
            {radiusKm} km Circumference Active
          </Badge>
          <Badge color="orange" variant="dot">
            🔧 Mechanics
          </Badge>
          <Badge color="cyan" variant="dot">
            🚛 Tow (Cell-GPS Roaming)
          </Badge>
          <Badge color="teal" variant="dot">
            🕌⛪🏨 Safety & Shelters
          </Badge>
        </Group>

        <Group gap="xs">
          <SegmentedControl
            size="xs"
            value={mapStyle}
            onChange={setMapStyle}
            data={[
              { label: "Google Road", value: "roadmap" },
              { label: "Google Satellite", value: "hybrid" },
            ]}
          />
          <Button
            component="a"
            href={gmapsLink}
            target="_blank"
            rel="noreferrer"
            size="xs"
            variant="light"
            rightSection={<IconExternalLink size={13} />}
          >
            Open Google Maps
          </Button>
        </Group>
      </Group>

      <div className="roadside-map-wrapper">
        {/* UBER-STYLE FLOATING LIVE ETA OVERLAY WHEN TOW TRUCK IS LOCKED */}
        {activeSos?.lockedBid?.bidCode && tr?.phase && tr.phase !== "IDLE" && (
          <Paper
            className="map-floating-eta"
            shadow="lg"
            p="sm"
            radius="md"
            withBorder
            style={{ background: "rgba(255, 255, 255, 0.96)", backdropFilter: "blur(6px)" }}
          >
            <Group justify="space-between" wrap="nowrap" gap="xs">
              <Group gap="xs" wrap="nowrap">
                <IconTruck size={22} color="#0b7285" />
                <div>
                  <Group gap={6} wrap="wrap">
                    <Text size="xs" fw={800} c="dark">
                      {activeSos.lockedBid.providerName}
                    </Text>
                    {phaseMeta && (
                      <Badge size="xs" color={phaseMeta.color} variant="filled">
                        {phaseMeta.text}
                      </Badge>
                    )}
                  </Group>
                  <Text size="xs" c="dimmed">
                    Driver: {activeSos.lockedBid.driverName} • Plate: {activeSos.lockedBid.truckPlate || "ON-TOW"}
                  </Text>
                </div>
              </Group>

              <div style={{ textAlign: "right", minWidth: 92 }}>
                <Text size="lg" fw={800} c="cyan.8" lh={1.1}>
                  {tr.phase === "COMPLETED"
                    ? "DONE"
                    : tr.phase === "ARRIVED_AT_VEHICLE"
                      ? "ON SITE"
                      : `${tr.etaMinutes} min`}
                </Text>
                <Text size="xs" fw={600} c="dimmed">
                  {tr.phase === "COMPLETED"
                    ? "Delivered"
                    : `${tr.distanceRemainingKm} km away`}
                </Text>
              </div>
            </Group>
          </Paper>
        )}

        <div ref={mapElRef} className="roadside-map-container" />
      </div>

      <Group justify="space-between" wrap="wrap" gap={4}>
        <Text size="xs" c="dimmed">
          <IconNavigation size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
          Tip: Tap anywhere on the Google Map to reposition your breakdown GPS pin, or tap any marker for phone & directions.
        </Text>
        <Text size="xs" fw={600} c="blue.7">
          GPS: {origin.lat.toFixed(4)}, {origin.lng.toFixed(4)}
        </Text>
      </Group>
    </Stack>
  );
}
