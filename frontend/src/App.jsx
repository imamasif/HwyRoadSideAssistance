import React, { useCallback, useEffect, useState } from "react";
import {
  AppShell,
  Badge,
  Burger,
  Button,
  Card,
  Divider,
  Group,
  NavLink,
  Paper,
  SegmentedControl,
  Select,
  Stack,
  Switch,
  Text,
  Title,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  IconAlertTriangle,
  IconGps,
  IconHeartHandshake,
  IconLogin,
  IconLogout,
  IconPhoneCall,
  IconPlus,
  IconRadar,
  IconShieldCheck,
  IconTool,
  IconTruck,
} from "@tabler/icons-react";
import AuthModal from "./features/auth/components/AuthModal.jsx";
import { useAuth } from "./features/auth/context/AuthContext.jsx";
import RoadsideMap from "./features/map/components/RoadsideMap.jsx";
import { providersApi } from "./features/providers/api/providersApi.js";
import NearbyProvidersPanel from "./features/providers/components/NearbyProvidersPanel.jsx";
import RegisterProviderModal from "./features/providers/components/RegisterProviderModal.jsx";
import TowDriverConsole from "./features/providers/components/TowDriverConsole.jsx";
import { safetyApi } from "./features/safety/api/safetyApi.js";
import FamilySafetyHub from "./features/safety/components/FamilySafetyHub.jsx";
import { sosApi } from "./features/sos/api/sosApi.js";
import LiveBiddingBoard from "./features/sos/components/LiveBiddingBoard.jsx";
import LiveTrackingCard from "./features/sos/components/LiveTrackingCard.jsx";
import PaymentCheckoutModal from "./features/sos/components/PaymentCheckoutModal.jsx";
import RescueFeedbackModal from "./features/sos/components/RescueFeedbackModal.jsx";
import SosWizardCard from "./features/sos/components/SosWizardCard.jsx";

// Default countryside highway breakdown coordinate (Hwy 401 near Rockwood / Guelph / Milton, ON)
const DEFAULT_ORIGIN = { lat: 43.518, lng: -80.145 };

export default function App() {
  const { user, logout } = useAuth();
  const [navOpened, { toggle: toggleNav, close: closeNav }] = useDisclosure(false);
  const [authModalOpened, { open: openAuth, close: closeAuth }] = useDisclosure(false);
  const [addProviderOpened, { open: openAddProvider, close: closeAddProvider }] = useDisclosure(false);
  const [paymentOpened, { open: openPayment, close: closePayment }] = useDisclosure(false);
  const [reviewOpened, { open: openReview, close: closeReview }] = useDisclosure(false);

  const [activeTab, setActiveTab] = useState("sos");
  const [origin, setOrigin] = useState(DEFAULT_ORIGIN);
  const [radiusKm, setRadiusKm] = useState(100);
  const [weatherCondition, setWeatherCondition] = useState("SNOW_WINDY");
  const [hasFamilyWithKids, setHasFamilyWithKids] = useState(true);
  const [showSafetyPins, setShowSafetyPins] = useState(true);

  const [nearbyProviders, setNearbyProviders] = useState([]);
  const [providerCounts, setProviderCounts] = useState({});
  const [allProviders, setAllProviders] = useState([]);
  const [safetyData, setSafetyData] = useState(null);

  const [sosList, setSosList] = useState([]);
  const [activeSosCode, setActiveSosCode] = useState("");
  const [activeSos, setActiveSos] = useState(null);
  const [bids, setBids] = useState([]);
  const [selectedDropoffMechanic, setSelectedDropoffMechanic] = useState(null);

  const loadDirectoryAndSafety = useCallback(async () => {
    try {
      const [nearRes, allRes, safRes] = await Promise.all([
        providersApi.searchNearby({
          lat: origin.lat,
          lng: origin.lng,
          radiusKm,
          type: "ALL",
          weather: weatherCondition,
        }),
        providersApi.listAll("ALL"),
        safetyApi.searchNearby({
          lat: origin.lat,
          lng: origin.lng,
          radiusKm,
          hasSmallKids: hasFamilyWithKids,
          weather: weatherCondition,
        }),
      ]);
      setNearbyProviders(nearRes.providers || []);
      setProviderCounts(nearRes.counts || {});
      setAllProviders(allRes.providers || []);
      setSafetyData(safRes);
    } catch (err) {
      notifications.show({ title: "Data sync error", message: err.message, color: "red" });
    }
  }, [origin.lat, origin.lng, radiusKm, weatherCondition, hasFamilyWithKids]);

  const loadSosRequests = useCallback(async (preferredCode = null) => {
    try {
      const res = await sosApi.list({ status: "ALL" });
      const list = res.requests || [];
      setSosList(list);
      const chosenCode = preferredCode || activeSosCode || list[0]?.sosCode || "";
      if (chosenCode) {
        setActiveSosCode(chosenCode);
        const found = list.find((s) => s.sosCode === chosenCode) || list[0];
        if (found) {
          setActiveSos(found);
          const bidRes = await sosApi.listBids(found.sosCode);
          setBids(bidRes.bids || []);
        }
      }
    } catch (err) {
      notifications.show({ title: "SOS load error", message: err.message, color: "red" });
    }
  }, [activeSosCode]);

  useEffect(() => {
    loadDirectoryAndSafety();
  }, [loadDirectoryAndSafety]);

  useEffect(() => {
    loadSosRequests();
  }, []);

  async function handleSelectSosCode(code) {
    setActiveSosCode(code);
    try {
      const [sosRes, bidRes] = await Promise.all([sosApi.getByCode(code), sosApi.listBids(code)]);
      setActiveSos(sosRes.sos);
      setBids(bidRes.bids || []);
      if (sosRes.sos?.pickup?.lat && sosRes.sos?.pickup?.lng) {
        setOrigin({ lat: sosRes.sos.pickup.lat, lng: sosRes.sos.pickup.lng });
      }
    } catch (err) {
      notifications.show({ title: "Could not load SOS", message: err.message, color: "red" });
    }
  }

  function handleDetectBrowserGps() {
    if (!navigator.geolocation) {
      notifications.show({
        title: "GPS unavailable",
        message: "Tap anywhere on the Google Map to place your exact breakdown pin.",
        color: "orange",
      });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        };
        setOrigin(next);
        notifications.show({
          title: "Live GPS Locked!",
          message: `Updated breakdown location to ${next.lat}, ${next.lng}.`,
          color: "teal",
        });
      },
      () => {
        notifications.show({
          title: "Using Hwy 401 Countryside Demo GPS",
          message: "Location permission declined — you can also click anywhere on the map to relocate.",
          color: "blue",
        });
      }
    );
  }

  const mechanics = nearbyProviders.filter((p) => p.type === "MECHANIC");
  const openSosList = sosList.filter((s) => s.status === "OPEN_FOR_BIDS");

  return (
    <AppShell
      header={{ height: { base: 64, sm: 68 } }}
      navbar={{ width: 270, breakpoint: "md", collapsed: { mobile: !navOpened } }}
      padding="md"
    >
      {/* Responsive Top Header */}
      <AppShell.Header px="md" style={{ background: "#0b192c", color: "#ffffff", borderBottom: "1px solid #1e3554" }}>
        <Group h="100%" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Burger opened={navOpened} onClick={toggleNav} hiddenFrom="md" size="sm" color="white" />
            <IconTruck size={28} color="#3bc9db" />
            <div>
              <Group gap={6} wrap="nowrap">
                <Title order={4} c="white" lh={1.1}>
                  HwyRescue
                </Title>
                <Badge color="cyan" variant="filled" size="xs" visibleFrom="xs">
                  USA & CANADA 24/7
                </Badge>
              </Group>
              <Text size="xs" c="gray.4" visibleFrom="sm">
                Countryside Breakdown SOS • Live Tow Bidding • Uber-Style Tracking • Family Winter Shelter
              </Text>
            </div>
          </Group>

          <Group gap="xs" wrap="nowrap">
            <Button
              component="a"
              href="tel:911"
              color="red"
              size="xs"
              leftSection={<IconPhoneCall size={14} />}
            >
              911
            </Button>
            <Button
              variant="light"
              color="cyan"
              size="xs"
              visibleFrom="sm"
              leftSection={<IconGps size={14} />}
              onClick={handleDetectBrowserGps}
            >
              My GPS
            </Button>
            {user ? (
              <Group gap={6} wrap="nowrap">
                <Badge color="teal" variant="light" visibleFrom="sm">
                  {user.fullName}
                </Badge>
                <Button size="xs" variant="subtle" color="gray.3" onClick={logout} leftSection={<IconLogout size={14} />}>
                  Out
                </Button>
              </Group>
            ) : (
              <Button size="xs" variant="white" c="dark" leftSection={<IconLogin size={14} />} onClick={openAuth}>
                Sign In
              </Button>
            )}
          </Group>
        </Group>
      </AppShell.Header>

      {/* Responsive Left Sidebar */}
      <AppShell.Navbar p="sm" style={{ background: "#ffffff" }}>
        <Stack justify="space-between" h="100%">
          <Stack gap="xs">
            <Paper p="sm" radius="md" withBorder bg="blue.0">
              <Text size="xs" fw={800} c="blue.9" mb={6}>
                <IconRadar size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                SEARCH CIRCUMFERENCE
              </Text>
              <SegmentedControl
                fullWidth
                size="xs"
                color="blue"
                value={String(radiusKm)}
                onChange={(v) => setRadiusKm(Number(v))}
                data={[
                  { label: "50 km", value: "50" },
                  { label: "100 km", value: "100" },
                  { label: "200 km", value: "200" },
                ]}
              />
              <Group justify="space-between" mt={8}>
                <Text size="xs" c="dimmed">
                  Mechanics: <b>{providerCounts.mechanics || 0}</b>
                </Text>
                <Text size="xs" c="dimmed">
                  Tows: <b>{(providerCounts.towTrucks || 0) + (providerCounts.roadsideTechs || 0)}</b>
                </Text>
              </Group>
              <Text size="xs" c="cyan.8" fw={700} mt={2}>
                Cell-GPS Roaming Tows: {providerCounts.roamingCellGps || 0}
              </Text>
            </Paper>

            <NavLink
              active={activeTab === "sos"}
              label="SOS, Bids & Live Tow Map"
              description="Broadcast SOS, lock bid & track tow live"
              leftSection={<IconAlertTriangle size={18} color="#e03131" />}
              onClick={() => {
                setActiveTab("sos");
                closeNav();
              }}
              variant="filled"
            />
            <NavLink
              active={activeTab === "providers"}
              label="Mechanics & Tow Trucks"
              description="Canadian Tire, Costco, 24/7 Shops"
              leftSection={<IconTool size={18} color="#e8590c" />}
              rightSection={<Badge size="xs">{providerCounts.total || 0}</Badge>}
              onClick={() => {
                setActiveTab("providers");
                closeNav();
              }}
            />
            <NavLink
              active={activeTab === "safety"}
              label="Family & Winter Safety Hub"
              description="Uber, Motels, Masjids, Churches, Shelters"
              leftSection={<IconHeartHandshake size={18} color="#099268" />}
              rightSection={
                <Badge size="xs" color={hasFamilyWithKids ? "orange" : "teal"}>
                  {safetyData?.counts?.total || 0}
                </Badge>
              }
              onClick={() => {
                setActiveTab("safety");
                closeNav();
              }}
            />
            <NavLink
              active={activeTab === "driver"}
              label="Tow Driver & Cell-GPS Console"
              description="Roaming GPS Beacon & Submit Bids"
              leftSection={<IconTruck size={18} color="#0b7285" />}
              rightSection={
                <Badge size="xs" color="cyan">
                  {openSosList.length} Open
                </Badge>
              }
              onClick={() => {
                setActiveTab("driver");
                closeNav();
              }}
            />

            <Divider my={4} />

            <Button
              variant="light"
              color="teal"
              size="xs"
              fullWidth
              leftSection={<IconPlus size={14} />}
              onClick={openAddProvider}
            >
              Add Tow Truck or Mechanic
            </Button>

            <Button
              variant="default"
              size="xs"
              fullWidth
              leftSection={<IconGps size={14} />}
              onClick={handleDetectBrowserGps}
            >
              Use My Phone/Laptop GPS
            </Button>
          </Stack>

          <Paper p="xs" radius="md" withBorder bg="teal.0">
            <Group gap={6} wrap="nowrap">
              <IconShieldCheck size={18} color="#099268" style={{ flexShrink: 0 }} />
              <Text size="xs" c="teal.9" fw={600} lh={1.3}>
                CAA, AAA & Credit Card Roadside friendly — instant itemized claim receipts!
              </Text>
            </Group>
          </Paper>
        </Stack>
      </AppShell.Navbar>

      {/* Main Content */}
      <AppShell.Main>
        <Stack gap="md" maw={1380} mx="auto">
          {/* Interactive Google Map Always Visible on SOS & Providers & Safety Views */}
          {activeTab !== "driver" && (
            <Card shadow="sm" padding="md" radius="md" withBorder>
              <Stack gap="sm">
                <Group justify="space-between" wrap="wrap" gap="xs">
                  <Group gap="xs" wrap="wrap">
                    <Select
                      size="xs"
                      w={280}
                      placeholder="Select Active SOS Request"
                      value={activeSosCode}
                      onChange={(val) => val && handleSelectSosCode(val)}
                      data={sosList.map((s) => ({
                        value: s.sosCode,
                        label: `${s.sosCode} (${s.status.replaceAll("_", " ")}) — ${s.vehicle.make} ${s.vehicle.model}`,
                      }))}
                    />
                    <Switch
                      size="xs"
                      label="Show Shelters/Motels on Map"
                      checked={showSafetyPins}
                      onChange={(e) => setShowSafetyPins(e.currentTarget.checked)}
                    />
                  </Group>

                  <SegmentedControl
                    size="xs"
                    value={String(radiusKm)}
                    onChange={(v) => setRadiusKm(Number(v))}
                    data={[
                      { label: "50 km", value: "50" },
                      { label: "100 km", value: "100" },
                      { label: "200 km", value: "200" },
                    ]}
                  />
                </Group>

                <RoadsideMap
                  origin={origin}
                  radiusKm={radiusKm}
                  providers={nearbyProviders}
                  safetyResources={safetyData?.resources || []}
                  activeSos={activeSos}
                  showSafetyPins={showSafetyPins}
                  onPickOrigin={(coords) => setOrigin(coords)}
                  onSelectDropoffMechanic={(mech) => {
                    setSelectedDropoffMechanic(mech);
                    notifications.show({
                      title: "Drop-Off Mechanic Selected",
                      message: `${mech.businessName} selected as your tow drop-off.`,
                      color: "green",
                    });
                  }}
                />
              </Stack>
            </Card>
          )}

          {/* TAB 1: SOS, LIVE BIDDING & UBER-STYLE LIVE TRACKING */}
          {activeTab === "sos" && (
            <Stack gap="md">
              {/* Uber-Style Live Tracking Card appears automatically when Tow Truck is Locked! */}
              <LiveTrackingCard
                activeSos={activeSos}
                onTrackingUpdated={(updated) => {
                  setActiveSos(updated);
                  setSosList((prev) => prev.map((s) => (s.sosCode === updated.sosCode ? updated : s)));
                }}
                onOpenPayment={openPayment}
                onOpenReview={openReview}
              />

              {/* Live Competing Bids Board */}
              <LiveBiddingBoard
                activeSos={activeSos}
                bids={bids}
                onBidLocked={(lockedSos) => {
                  setActiveSos(lockedSos);
                  loadSosRequests(lockedSos.sosCode);
                }}
                onRefresh={() => activeSosCode && handleSelectSosCode(activeSosCode)}
              />

              {/* Broadcast New Breakdown SOS Form */}
              <SosWizardCard
                origin={origin}
                radiusKm={radiusKm}
                mechanics={mechanics}
                user={user}
                selectedDropoffMechanic={selectedDropoffMechanic}
                weatherCondition={weatherCondition}
                hasFamilyWithKids={hasFamilyWithKids}
                onWeatherChange={setWeatherCondition}
                onFamilyChange={setHasFamilyWithKids}
                onSosCreated={(created) => {
                  setActiveSos(created);
                  setActiveSosCode(created.sosCode);
                  setBids([]);
                  loadSosRequests(created.sosCode);
                }}
              />
            </Stack>
          )}

          {/* TAB 2: NEARBY MECHANICS & TOW TRUCKS DIRECTORY */}
          {activeTab === "providers" && (
            <NearbyProvidersPanel
              providers={nearbyProviders}
              counts={providerCounts}
              radiusKm={radiusKm}
              selectedDropoffMechanic={selectedDropoffMechanic}
              onSelectDropoffMechanic={(mech) => {
                setSelectedDropoffMechanic(mech);
                setActiveTab("sos");
                notifications.show({
                  title: "Drop-Off Mechanic Set!",
                  message: `${mech.businessName} is pre-filled in your SOS form.`,
                  color: "green",
                });
              }}
              onOpenAddProvider={openAddProvider}
            />
          )}

          {/* TAB 3: FAMILY WITH KIDS & HARSH WINTER SAFETY HUB */}
          {activeTab === "safety" && <FamilySafetyHub safetyData={safetyData} radiusKm={radiusKm} />}

          {/* TAB 4: TOW TRUCK DRIVER & CELL-GPS ROAMING CONSOLE */}
          {activeTab === "driver" && (
            <TowDriverConsole
              allProviders={allProviders}
              openSosList={openSosList}
              origin={origin}
              onBidSubmitted={(sosCode) => {
                loadSosRequests(sosCode);
                setActiveTab("sos");
              }}
              onGpsUpdated={() => loadDirectoryAndSafety()}
            />
          )}
        </Stack>
      </AppShell.Main>

      {/* Modals */}
      <AuthModal opened={authModalOpened} onClose={closeAuth} />
      <RegisterProviderModal
        opened={addProviderOpened}
        onClose={closeAddProvider}
        origin={origin}
        onCreated={() => loadDirectoryAndSafety()}
      />
      <PaymentCheckoutModal
        opened={paymentOpened}
        onClose={closePayment}
        activeSos={activeSos}
        onPaid={() => activeSosCode && handleSelectSosCode(activeSosCode)}
      />
      <RescueFeedbackModal
        opened={reviewOpened}
        onClose={closeReview}
        activeSos={activeSos}
        onSubmitted={() => {
          if (activeSosCode) handleSelectSosCode(activeSosCode);
          loadDirectoryAndSafety();
        }}
      />
    </AppShell>
  );
}
