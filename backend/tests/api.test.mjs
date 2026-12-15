import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { seedDatabaseIfEmpty } from "../src/seed/seedData.js";

const TEST_MONGO_URI = "mongodb://127.0.0.1:27017/hwy_roadside_test";

let server;
let baseUrl;

async function api(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const body = await res.json();
  return { status: res.status, body };
}

describe("HwyRoadSideAssistance End-to-End API & MongoDB Flow", () => {
  before(async () => {
    await connectDatabase(TEST_MONGO_URI);
    await mongoose.connection.dropDatabase();
    await seedDatabaseIfEmpty();

    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  });

  it("returns healthy status with connected MongoDB", async () => {
    const { status, body } = await api("/api/health");
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.database.connected, true);
  });

  it("registers and logs in a new motorist account", async () => {
    const reg = await api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        fullName: "Test Driver",
        email: "driver.test@example.com",
        phone: "416-555-9999",
        password: "Password123!",
        role: "MOTORIST",
        roadsideProvider: "VISA_INFINITE",
        memberNumber: "VISA-4499",
      }),
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.body.token);

    const login = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "driver.test@example.com", password: "Password123!" }),
    });
    assert.equal(login.status, 200);
    assert.equal(login.body.user.roadsideMembership.provider, "VISA_INFINITE");
  });

  it("expands mechanics & tow trucks across 50 / 100 / 200 km and detects Cell-GPS Roaming tow trucks", async () => {
    const r50 = await api("/api/providers/nearby?lat=43.518&lng=-80.145&radiusKm=50&type=ALL");
    const r100 = await api("/api/providers/nearby?lat=43.518&lng=-80.145&radiusKm=100&type=ALL");
    const r200 = await api("/api/providers/nearby?lat=43.518&lng=-80.145&radiusKm=200&type=ALL");

    assert.equal(r50.status, 200);
    assert.ok(r50.body.counts.mechanics >= 3, "Expected Canadian Tire/Costco/Rockwood within 50 km");
    assert.ok(r100.body.counts.total > r50.body.counts.total, "100 km radius should include more providers");
    assert.ok(r200.body.counts.total > r100.body.counts.total, "200 km radius should include Barrie & London");

    const roamingTruck = r50.body.providers.find((p) => p.providerCode === "TOW-ROAM1");
    assert.ok(roamingTruck, "Roaming truck from Mississauga should be detected within 50 km via cell GPS!");
    assert.equal(roamingTruck.isRoamingOutsideHome, true);
    assert.equal(roamingTruck.locationSource, "CELL_GPS_ROAMING");
  });

  it("adds a new Mechanic location and updates Tow Truck live cell-phone GPS", async () => {
    const mech = await api("/api/providers", {
      method: "POST",
      body: JSON.stringify({
        type: "MECHANIC",
        brandChain: "Active Green+Ross",
        businessName: "Active Green+Ross Hwy 6 Auto",
        contactName: "Omar Farooq",
        phone: "519-555-8821",
        address: "330 Speedvale Ave E",
        city: "Guelph",
        region: "ON",
        lat: 43.562,
        lng: -80.248,
        servicesOffered: ["Tires", "Brakes", "Alternator"],
      }),
    });
    assert.equal(mech.status, 201);
    assert.equal(mech.body.provider.brandChain, "Active Green+Ross");

    const gps = await api("/api/providers/TOW-401A/live-gps", {
      method: "PATCH",
      body: JSON.stringify({ cellTrackingEnabled: true, lat: 43.525, lng: -80.19 }),
    });
    assert.equal(gps.status, 200);
    assert.equal(gps.body.provider.liveGps.cellTrackingEnabled, true);
  });

  it("returns family & harsh winter safety resources (Uber, Motels, Masjids, Churches, Synagogues, Warming Centres)", async () => {
    const res = await api(
      "/api/safety/nearby?lat=43.518&lng=-80.145&radiusKm=50&hasSmallKids=true&weather=BLIZZARD_BLACK_ICE"
    );
    assert.equal(res.status, 200);
    assert.equal(res.body.advisory.level, "CRITICAL_FAMILY_WINTER");
    assert.ok(res.body.uberRide.deepLinkUrl.includes("m.uber.com"));
    assert.ok(res.body.counts.motelsHotels >= 2);
    assert.ok(res.body.counts.faithCenters >= 3);
    assert.ok(res.body.counts.warmingShelters >= 1);
    assert.ok(res.body.emergencyContacts.length >= 4);
  });

  it("runs complete SOS -> Multi-Bid -> Atomic Lock -> Uber Live Tracking Countdown -> Payment/CAA Receipt -> Review", async () => {
    // 1. Create SOS
    const createdSos = await api("/api/sos", {
      method: "POST",
      body: JSON.stringify({
        motoristName: "Amina Khan",
        motoristPhone: "647-555-3210",
        vehicle: {
          make: "Toyota",
          model: "Sienna Hybrid",
          year: 2023,
          color: "Midnight Blue",
          licensePlate: "FAM-882",
          drivetrain: "AWD",
        },
        issueType: "SNOW_DITCH_WINCH",
        issueDescription: "Slid into snowy shoulder with 2 kids in back.",
        pickup: { lat: 43.518, lng: -80.145, address: "Hwy 401 WB km 299" },
        dropoff: {
          lat: 43.568,
          lng: -80.269,
          address: "10 Woodlawn Rd E, Guelph",
          mechanicCode: "MECH-CT01",
          mechanicName: "Canadian Tire Auto Service - Guelph",
        },
        searchRadiusKm: 100,
        hasFamilyWithKids: true,
        kidsCount: 2,
        weatherCondition: "BLIZZARD_BLACK_ICE",
        roadsideCoverage: { provider: "CAA", membershipId: "CAA-991022" },
      }),
    });
    assert.equal(createdSos.status, 201);
    const sosCode = createdSos.body.sos.sosCode;

    // 2. Two Tow Trucks Submit Competing Bids
    const bid1 = await api("/api/bids", {
      method: "POST",
      body: JSON.stringify({
        sosCode,
        providerCode: "TOW-401A",
        bidPrice: 145,
        etaMinutes: 14,
        includesWinch: true,
        includesWarmCabSeats: 4,
        notes: "Heavy winch + heated 4-seat crew cab for family.",
      }),
    });
    assert.equal(bid1.status, 201);

    const bid2 = await api("/api/bids", {
      method: "POST",
      body: JSON.stringify({
        sosCode,
        providerCode: "TOW-ROAM1",
        bidPrice: 128,
        etaMinutes: 18,
        includesWinch: true,
        includesWarmCabSeats: 3,
      }),
    });
    assert.equal(bid2.status, 201);

    // 3. Motorist Commits & Locks Winning Bid #1
    const locked = await api(`/api/bids/${bid1.body.bid.bidCode}/commit`, { method: "POST" });
    assert.equal(locked.status, 200);
    assert.equal(locked.body.sos.status, "EN_ROUTE_TO_PICKUP");
    assert.equal(locked.body.sos.liveTracking.active, true);
    const initialDist = locked.body.sos.liveTracking.distanceRemainingKm;
    assert.ok(initialDist > 0);

    // 4. Attempting to lock second bid must fail cleanly with 409 Conflict!
    const dupLock = await api(`/api/bids/${bid2.body.bid.bidCode}/commit`, { method: "POST" });
    assert.equal(dupLock.status, 409);

    // 5. Uber-Style Live Tracking Countdown Steps (Approaching -> Arrived -> Towing -> Completed)
    const step1 = await api(`/api/sos/${sosCode}/tracking/step`, {
      method: "POST",
      body: JSON.stringify({ stepFraction: 0.45 }),
    });
    assert.equal(step1.status, 200);
    assert.ok(step1.body.tracking.distanceRemainingKm < initialDist, "Distance remaining must decrease as truck moves closer");

    const stepArrived = await api(`/api/sos/${sosCode}/tracking/step`, {
      method: "POST",
      body: JSON.stringify({ stepFraction: 0.65 }),
    });
    assert.equal(stepArrived.status, 200);
    assert.equal(stepArrived.body.tracking.phase, "ARRIVED_AT_VEHICLE");

    const stepTowing = await api(`/api/sos/${sosCode}/tracking/step`, {
      method: "POST",
      body: JSON.stringify({ stepFraction: 0.3 }),
    });
    assert.equal(stepTowing.status, 200);
    assert.equal(stepTowing.body.tracking.phase, "TOWING_TO_DROPOFF");

    const stepDone = await api(`/api/sos/${sosCode}/tracking/step`, {
      method: "POST",
      body: JSON.stringify({ stepFraction: 0.9 }),
    });
    assert.equal(stepDone.status, 200);
    assert.equal(stepDone.body.tracking.phase, "COMPLETED");

    // 6. Online Payment + CAA Reimbursement Claim Receipt
    const pay = await api("/api/payments/checkout", {
      method: "POST",
      body: JSON.stringify({
        sosCode,
        payerName: "Amina Khan",
        paymentMethod: "CREDIT_CARD",
        cardNumber: "4532015112830366",
        cardBrand: "Visa Infinite",
        region: "ON",
        tipAmount: 15,
      }),
    });
    assert.equal(pay.status, 201);
    assert.equal(pay.body.payment.status, "PAID");
    assert.ok(pay.body.payment.claimReferenceCode.startsWith("CLM-CAA-"));
    assert.ok(pay.body.payment.estimatedReimbursementAmount > 0);

    // 7. Submit Rescue Review & Feedback
    const rev = await api("/api/reviews", {
      method: "POST",
      body: JSON.stringify({
        sosCode,
        reviewerName: "Amina Khan",
        overallRating: 5,
        responseSpeedRating: 5,
        professionalismRating: 5,
        fairPricingRating: 5,
        comment: "Life-saver in a blizzard with my 2 kids! Watched the tow truck live on the map.",
      }),
    });
    assert.equal(rev.status, 201);
    assert.equal(rev.body.providerStats.rating, 5);
  });

  it("includes Mr. Lube + Tires, generates instant competing tow offers, starts arrival countdown on lock & lets chosen tow truck acknowledge dispatch", async () => {
    const near = await api("/api/providers/nearby?lat=43.518&lng=-80.145&radiusKm=50&type=MECHANIC");
    assert.equal(near.status, 200);
    const mrLube = near.body.providers.find((p) => p.brandChain === "Mr. Lube + Tires");
    assert.ok(mrLube, "Expected Mr. Lube + Tires in nearby mechanics");

    const sos = await api("/api/sos", {
      method: "POST",
      body: JSON.stringify({
        motoristName: "Tariq Driver",
        motoristPhone: "905-555-7777",
        vehicle: { make: "Nissan", model: "Rogue", year: 2021, color: "Silver", drivetrain: "AWD" },
        issueType: "FLAT_TIRE",
        pickup: { lat: 43.518, lng: -80.145, address: "Hwy 401 WB" },
        dropoff: {
          lat: mrLube.homeLocation.lat,
          lng: mrLube.homeLocation.lng,
          address: mrLube.address,
          mechanicCode: mrLube.providerCode,
          mechanicName: mrLube.businessName,
        },
        searchRadiusKm: 100,
      }),
    });
    assert.equal(sos.status, 201);
    const sosCode = sos.body.sos.sosCode;

    // Request automatic competing offers from nearest/roaming tow trucks
    const offers = await api(`/api/bids/sos/${sosCode}/request-offers`, { method: "POST" });
    assert.equal(offers.status, 201);
    assert.ok(offers.body.bids.length >= 2, "Expected multiple competing tow offers");

    // Lock chosen bid -> starts countdown timer (estimatedArrivalAt) & notifies driver
    const locked = await api(`/api/bids/${offers.body.bids[0].bidCode}/commit`, { method: "POST" });
    assert.equal(locked.status, 200);
    assert.ok(locked.body.sos.lockedBid.estimatedArrivalAt, "Arrival countdown timestamp must be set");
    assert.ok(locked.body.sos.lockedBid.driverNotifiedAt, "Driver notification timestamp must be set");
    assert.equal(locked.body.sos.lockedBid.driverAcknowledged, false);

    // Chosen tow truck checks assigned jobs and confirms dispatch
    const assigned = await api(`/api/sos?providerCode=${locked.body.sos.lockedBid.providerCode}`);
    assert.equal(assigned.status, 200);
    assert.ok(assigned.body.requests.some((r) => r.sosCode === sosCode));

    const ack = await api(`/api/sos/${sosCode}/driver-acknowledge`, { method: "POST" });
    assert.equal(ack.status, 200);
    assert.equal(ack.body.sos.lockedBid.driverAcknowledged, true);
    const feed = await api(`/api/dispatch/tow-feed/${locked.body.sos.lockedBid.providerCode}`);
    assert.equal(feed.status, 200);
    assert.ok(feed.body.wonDispatches.some((w) => w.sosCode === sosCode));
    assert.ok(feed.body.alerts.some((a) => a.eventType === "BID_WON" && a.sosCode === sosCode));
  });
});
