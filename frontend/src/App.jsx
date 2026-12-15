import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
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
  Stepper,
  Switch,
  Text,
  Title,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  IconAlertTriangle,
  IconBellRinging,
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
  // Strict sequential rescue wizard: 0 = Step 1 (Request Help), 1 = Step 2 (Choose Tow Offer), 2 = Step 3 (Live Tracking & Timer)
  const [wizardStep, setWizardStep] = useState(0);

  const [origin, setOrigin] = useState(DEFAULT_ORIGIN);
  const [gpsStatus, setGpsStatus] = useState("detecting"); // detecting | live | demo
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
  const stepPanelRef = useRef(null);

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

  const loadSosRequests = useCallback(
    async (preferredCode = null, silent = false) => {
      try {
        const res = await sosApi.list({ status: "ALL" });
        const list = res.requests || [];
        setSosList(list);
        const chosenCode = preferredCode || activeSosCode;
        if (chosenCode) {
          const found = list.find((s) => s.sosCode === chosenCode);
          if (found) {
            setActiveSos(found);
            const bidRes = await sosApi.listBids(found.sosCode);
            setBids(bidRes.bids || []);
          }
        }
      } catch (err) {
        if (!silent) {
          notifications.show({ title: "SOS load error", message: err.message, color: "red" });
        }
      }
    },
    [activeSosCode]
  );

  // AUTO-TRACK LIVE USER GPS ON APP OPEN
  useEffect(() => {
    if (!navigator.geolocation) {
      setGpsStatus("demo");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        };
        setOrigin(next);
        setGpsStatus("live");
      },
      () => {
        setGpsStatus("demo");
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  }, []);

  useEffect(() => {
    loadDirectoryAndSafety();
  }, [loadDirectoryAndSafety]);

  useEffect(() => {
    loadSosRequests(null, true);
  }, []);

  // Poll every 6s so Motorist & Tow Driver Dispatch Console stay synchronized live
  useEffect(() => {
    const id = setInterval(() => {
      loadSosRequests(activeSosCode || null, true);
    }, 6000);
    return () => clearInterval(id);
  }, [activeSosCode, loadSosRequests]);

  async function handleSelectExistingSos(code) {
    if (!code) {
      setActiveSosCode("");
      setActiveSos(null);
      setBids([]);
      setWizardStep(0);
      return;
    }
    setActiveSosCode(code);
    try {
      const [sosRes, bidRes] = await Promise.all([sosApi.getByCode(code), sosApi.listBids(code)]);
      setActiveSos(sosRes.sos);
      setBids(bidRes.bids || []);
      if (sosRes.sos?.pickup?.lat && sosRes.sos?.pickup?.lng) {
        setOrigin({ lat: sosRes.sos.pickup.lat, lng: sosRes.sos.pickup.lng });
      }
      // Jump straight to the exact sequential step for this SOS
      setWizardStep(sosRes.sos?.lockedBid?.bidCode ? 2 : 1);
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
    setGpsStatus("detecting");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        };
        setOrigin(next);
        setGpsStatus("live");
        notifications.show({
          title: "Live GPS Locked!",
          message: `Tracking your live coordinates: ${next.lat}, ${next.lng}.`,
          color: "teal",
        });
      },
      () => {
        setGpsStatus("demo");
        notifications.show({
          title: "Using Hwy 401 Countryside Corridor",
          message: "Location permission declined — you can also click anywhere on the map to relocate.",
          color: "blue",
        });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  const mechanics = nearbyProviders.filter((p) => p.type === "MECHANIC");
  const allMechanics = allProviders.filter((p) => p.type === "MECHANIC");
  const openSosList = sosList.filter((s) => s.status === "OPEN_FOR_BIDS");
  const activeAssignedDispatches = sosList.filter(
    (s) => s.lockedBid?.providerCode && s.status !== "COMPLETED" && s.status !== "CANCELLED"
  );

  // Only show live SOS pins/routes on map when on Step 2 or Step 3 (or if an SOS is active)
  const mapActiveSos = wizardStep > 0 ? activeSos : null;

  return (
    <AppShell
      header={{ height: { base: 64, sm: 68 } }}
      navbar={{ width: 275, breakpoint: "md", collapsed: { mobile: !navOpened } }}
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
                  HwyHelp
                </Title>
                <Badge
                  color={gpsStatus === "live" ? "green" : "cyan"}
                  variant="filled"
                  size="xs"
                  visibleFrom="xs"
                >
                  {gpsStatus === "live" ? "● LIVE GPS TRACKED" : "USA & CANADA 24/7"}
                </Badge>
              </Group>
              <Text size="xs" c="gray.4" visibleFrom="sm">
                Step 1: Location & Drop-off → Step 2: Compare Tow Bids → Step 3: Green Lock & Live Arrival Timer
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
              color={gpsStatus === "live" ? "green" : "cyan"}
              size="xs"
              visibleFrom="sm"
              leftSection={<IconGps size={14} />}
              onClick={handleDetectBrowserGps}
            >
              {gpsStatus === "live" ? "Live GPS" : "My GPS"}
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
              label="Request Roadside Help"
              description="Step 1 → 2 → 3 Guided Flow"
              leftSection={<IconAlertTriangle size={18} color="#e03131" />}
              onClick={() => {
                setActiveTab("sos");
                closeNav();
              }}
              variant="filled"
            />
            <NavLink
              active={activeTab === "providers"}
              label="Mechanics & Tow Directory"
              description="Mr. Lube, Canadian Tire, Costco"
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
              description="Uber, Motels, Masjids, Churches"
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
              label="Tow Driver Dispatch Console"
              description={
                activeAssignedDispatches.length
                  ? `${activeAssignedDispatches.length} WON BID — Assist Motorist!`
                  : "Cell-GPS Beacon & Submit Bids"
              }
              leftSection={
                activeAssignedDispatches.length ? (
                  <IconBellRinging size={18} color="#2b8a3e" />
                ) : (
                  <IconTruck size={18} color="#0b7285" />
                )
              }
              rightSection={
                activeAssignedDispatches.length ? (
                  <Badge size="xs" color="green" variant="filled">
                    {activeAssignedDispatches.length} WON!
                  </Badge>
                ) : (
                  <Badge size="xs" color="cyan">
                    {openSosList.length} Open
                  </Badge>
                )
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
              Re-Center My Live GPS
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
          {/* Interactive Google Map Always Visible on SOS, Providers & Safety Views */}
          {activeTab !== "driver" && (
            <Card shadow="sm" padding="md" radius="md" withBorder>
              <Stack gap="sm">
                <Group justify="space-between" wrap="wrap" gap="xs">
                  <Group gap="xs" wrap="wrap">
                    <Select
                      size="xs"
                      w={290}
                      clearable
                      placeholder="Resume an Active / Existing SOS..."
                      value={activeSosCode || null}
                      onChange={(val) => handleSelectExistingSos(val || "")}
                      data={sosList.map((s) => ({
                        value: s.sosCode,
                        label: `${s.sosCode} (${s.status.replaceAll("_", " ")}) — ${s.vehicle.make} ${s.vehicle.model}`,
                      }))}
                    />
                    <Switch
                      size="xs"
                      label="Show Shelters/Motels"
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
                  activeSos={mapActiveSos}
                  showSafetyPins={showSafetyPins}
                  onPickOrigin={(coords) => {
                    setOrigin(coords);
                    setGpsStatus("live");
                  }}
                  onSelectDropoffMechanic={(mech) => {
                    setSelectedDropoffMechanic(mech);
                    setWizardStep(0);
                    notifications.show({
                      title: "Drop-Off Destination Selected",
                      message: `${mech.businessName} selected in Step 1.`,
                      color: "green",
                    });
                  }}
                />
              </Stack>
            </Card>
          )}

          {/* Helpful hint if user's live GPS is > 200 km outside Ontario demo corridor */}
          {activeTab !== "driver" && nearbyProviders.length === 0 && (
            <Alert color="blue" title="Your Live GPS is Outside Our Seeded Demo Corridor">
              <Group justify="space-between" wrap="wrap" gap="xs">
                <Text size="xs">
                  No shops are registered within {radiusKm} km of ({origin.lat.toFixed(3)}, {origin.lng.toFixed(3)}) yet.
                  You can still type any custom drop-off address below, add a local shop, or switch to our Hwy 401 live corridor (Mr. Lube, Canadian Tire, Costco, Midas + Roaming Tows).
                </Text>
                <Group gap="xs">
                  <Button size="xs" color="blue" onClick={() => setOrigin(DEFAULT_ORIGIN)}>
                    Load Hwy 401 Corridor
                  </Button>
                  <Button size="xs" variant="light" color="teal" onClick={openAddProvider}>
                    Add Local Shop Here
                  </Button>
                </Group>
              </Group>
            </Alert>
          )}

          {/* TAB 1: STRICT SEQUENTIAL 3-STEP RESCUE FLOW (STEP 1 -> STEP 2 -> STEP 3) */}
          {activeTab === "sos" && (
            <Stack gap="md" ref={stepPanelRef}>
              <Paper p="md" radius="md" withBorder bg="white">
                <Stepper
                  active={wizardStep}
                  onStepClick={(stepIndex) => {
                    if (stepIndex === 0) setWizardStep(0);
                    if (stepIndex === 1 && activeSos) setWizardStep(1);
                    if (stepIndex === 2 && activeSos?.lockedBid?.bidCode) setWizardStep(2);
                  }}
                  color="green"
                  size="sm"
                >
                  <Stepper.Step
                    label="Step 1: Request Help"
                    description="GPS, Drop-off & Issue"
                  />
                  <Stepper.Step
                    label="Step 2: Choose Tow Offer"
                    description={
                      activeSos
                        ? activeSos.lockedBid?.bidCode
                          ? "Winner Locked (Green)"
                          : `${bids.length} Live Bids Ready`
                        : "Compare nearby tow bids"
                    }
                    allowStepSelect={Boolean(activeSos)}
                  />
                  <Stepper.Step
                    label="Step 3: Live Tracking & Timer"
                    description={
                      activeSos?.lockedBid?.bidCode
                        ? "Countdown & Distance Live"
                        : "Starts when bid locked"
                    }
                    allowStepSelect={Boolean(activeSos?.lockedBid?.bidCode)}
                  />
                </Stepper>
              </Paper>

              {/* STEP 1 PANEL */}
              {wizardStep === 0 && (
                <SosWizardCard
                  origin={origin}
                  gpsStatus={gpsStatus}
                  radiusKm={radiusKm}
                  mechanics={mechanics}
                  allMechanics={allMechanics}
                  user={user}
                  selectedDropoffMechanic={selectedDropoffMechanic}
                  weatherCondition={weatherCondition}
                  hasFamilyWithKids={hasFamilyWithKids}
                  onDetectGps={handleDetectBrowserGps}
                  onSelectDropoffMechanic={(mech) => setSelectedDropoffMechanic(mech)}
                  onWeatherChange={setWeatherCondition}
                  onFamilyChange={setHasFamilyWithKids}
                  onSosCreated={(created, initialBids = []) => {
                    setActiveSos(created);
                    setActiveSosCode(created.sosCode);
                    setBids(initialBids);
                    setWizardStep(1); // Automatically advance Step 1 -> Step 2!
                    loadSosRequests(created.sosCode, true);
                    setTimeout(() => {
                      stepPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }, 120);
                  }}
                />
              )}

              {/* STEP 2 PANEL */}
              {wizardStep === 1 && (
                <LiveBiddingBoard
                  activeSos={activeSos}
                  bids={bids}
                  onBackToStep1={() => setWizardStep(0)}
                  onGoToTracking={() => setWizardStep(2)}
                  onBidLocked={(lockedSos) => {
                    setActiveSos(lockedSos);
                    setWizardStep(2); // Automatically advance Step 2 -> Step 3 (Green Timer & Live Map)!
                    loadSosRequests(lockedSos.sosCode, true);
                    setTimeout(() => {
                      stepPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }, 120);
                  }}
                  onRefresh={() => activeSosCode && loadSosRequests(activeSosCode)}
                />
              )}

              {/* STEP 3 PANEL */}
              {wizardStep === 2 && (
                <LiveTrackingCard
                  activeSos={activeSos}
                  onViewBids={() => setWizardStep(1)}
                  onStartNewRequest={() => {
                    setActiveSosCode("");
                    setActiveSos(null);
                    setBids([]);
                    setWizardStep(0);
                  }}
                  onTrackingUpdated={(updated) => {
                    setActiveSos(updated);
                    setSosList((prev) => prev.map((s) => (s.sosCode === updated.sosCode ? updated : s)));
                  }}
                  onOpenPayment={openPayment}
                  onOpenReview={openReview}
                />
              )}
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
                setWizardStep(0);
                notifications.show({
                  title: "Drop-Off Destination Selected!",
                  message: `${mech.businessName} is ready in Step 1 — choose your issue and click Request Help!`,
                  color: "green",
                });
              }}
              onOpenAddProvider={openAddProvider}
            />
          )}

          {/* TAB 3: FAMILY WITH KIDS & HARSH WINTER SAFETY HUB */}
          {activeTab === "safety" && <FamilySafetyHub safetyData={safetyData} radiusKm={radiusKm} />}

          {/* TAB 4: TOW TRUCK DRIVER DISPATCH & CELL-GPS CONSOLE */}
          {activeTab === "driver" && (
            <TowDriverConsole
              allProviders={allProviders}
              allSosList={sosList}
              openSosList={openSosList}
              origin={origin}
              onBidSubmitted={(sosCode) => {
                loadSosRequests(sosCode);
                setActiveTab("sos");
                setWizardStep(1);
              }}
              onDispatchUpdated={(sosCode) => loadSosRequests(sosCode)}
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
        onPaid={() => activeSosCode && loadSosRequests(activeSosCode)}
      />
      <RescueFeedbackModal
        opened={reviewOpened}
        onClose={closeReview}
        activeSos={activeSos}
        onSubmitted={() => {
          if (activeSosCode) loadSosRequests(activeSosCode);
          loadDirectoryAndSafety();
        }}
      />
    </AppShell>
  );
}
