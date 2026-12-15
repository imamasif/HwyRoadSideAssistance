import React, { useState } from "react";
import {
  Button,
  Grid,
  Modal,
  NumberInput,
  SegmentedControl,
  Select,
  Stack,
  Switch,
  TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { providersApi } from "../api/providersApi.js";

const MECHANIC_BRANDS = [
  "Canadian Tire Auto Service",
  "Mr. Lube + Tires",
  "Costco Tire Centre",
  "Midas Auto Service",
  "Active Green+Ross",
  "Kal Tire",
  "Firestone Complete Auto Care",
  "Independent 24/7",
];

export default function RegisterProviderModal({ opened, onClose, origin, onCreated }) {
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    type: "TOW_TRUCK",
    brandChain: "Independent 24/7",
    businessName: "",
    contactName: "",
    phone: "",
    email: "",
    address: "",
    city: "Guelph",
    region: "ON",
    homeLat: origin?.lat || 43.54,
    homeLng: origin?.lng || -80.22,
    cellTrackingEnabled: true,
    serviceRadiusKm: 150,
    is24Hours: true,
    workingHours: "Open 24/7",
    truckType: "Flatbed Tow Truck + Winch",
    truckPlate: "",
    baseHookFee: 75,
    perKmRate: 2.8,
  });

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        lat: Number(form.homeLat),
        lng: Number(form.homeLng),
        servicesOffered:
          form.type === "MECHANIC"
            ? ["Engine Repair", "Tires", "Brakes", "Battery & Alternator"]
            : ["Flatbed Tow", "Winch-Out", "Battery Boost", "Tire Change"],
      };
      const res = await providersApi.create(payload);
      notifications.show({
        title: "Registered Successfully!",
        message: `${res.provider.businessName} is now live in the roadside directory & real-time Tow Portal!`,
        color: "teal",
      });
      if (onCreated) onCreated(res.provider);
      onClose();
    } catch (err) {
      notifications.show({ title: "Registration failed", message: err.message, color: "red" });
    } finally {
      setSubmitting(false);
    }
  }

  const isTow = form.type !== "MECHANIC";

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Register Tow Truck Company or Car Mechanic Location"
      size="lg"
      radius="md"
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="sm">
          <SegmentedControl
            fullWidth
            value={form.type}
            onChange={(val) =>
              setForm((prev) => ({
                ...prev,
                type: val,
                brandChain: val === "MECHANIC" ? "Canadian Tire Auto Service" : "Independent Fleet",
              }))
            }
            data={[
              { label: "Tow Truck Service", value: "TOW_TRUCK" },
              { label: "Car Mechanic / Service Centre", value: "MECHANIC" },
              { label: "Mobile Roadside Van", value: "ROADSIDE_TECH" },
            ]}
          />

          <Grid gutter="xs">
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <TextInput
                label="Business / Shop Name"
                placeholder={isTow ? "e.g., Northern Star 24/7 Flatbed" : "e.g., Mr. Lube + Tires - Oakville"}
                required
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              {form.type === "MECHANIC" ? (
                <Select
                  label="Service Chain / Brand"
                  data={MECHANIC_BRANDS}
                  value={form.brandChain}
                  onChange={(val) => setForm({ ...form, brandChain: val || "Independent 24/7" })}
                />
              ) : (
                <TextInput
                  label="Fleet / Network Name"
                  value={form.brandChain}
                  onChange={(e) => setForm({ ...form, brandChain: e.target.value })}
                />
              )}
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <TextInput
                label="Driver / Manager Name"
                required
                value={form.contactName}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <TextInput
                label="24/7 Dispatch / Shop Phone"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <TextInput
                label="Dispatch Email (Receives Live SOS & Bid-Won Email Alerts)"
                type="email"
                placeholder="dispatch@yourtowcompany.ca"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <TextInput
                label="Street Address"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 8, sm: 4 }}>
              <TextInput
                label="City"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 4, sm: 2 }}>
              <TextInput
                label="Prov/State"
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 4 }}>
              <NumberInput
                label="Home Latitude"
                decimalScale={5}
                value={form.homeLat}
                onChange={(val) => setForm({ ...form, homeLat: Number(val) || 43.54 })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 4 }}>
              <NumberInput
                label="Home Longitude"
                decimalScale={5}
                value={form.homeLng}
                onChange={(val) => setForm({ ...form, homeLng: Number(val) || -80.22 })}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 4 }}>
              <NumberInput
                label="Service Radius (km)"
                min={10}
                max={300}
                value={form.serviceRadiusKm}
                onChange={(val) => setForm({ ...form, serviceRadiusKm: Number(val) || 150 })}
              />
            </Grid.Col>
          </Grid>

          {isTow && (
            <>
              <Grid gutter="xs">
                <Grid.Col span={{ base: 12, sm: 6 }}>
                  <TextInput
                    label="Truck Type"
                    value={form.truckType}
                    onChange={(e) => setForm({ ...form, truckType: e.target.value })}
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 6, sm: 3 }}>
                  <TextInput
                    label="Truck Plate"
                    value={form.truckPlate}
                    onChange={(e) => setForm({ ...form, truckPlate: e.target.value.toUpperCase() })}
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 6, sm: 3 }}>
                  <NumberInput
                    label="Base Hook ($)"
                    value={form.baseHookFee}
                    onChange={(val) => setForm({ ...form, baseHookFee: Number(val) || 75 })}
                  />
                </Grid.Col>
              </Grid>

              <Switch
                label="Enable Live Cell-Phone GPS Roaming Detection (Allows helping motorists near my phone even outside my home depot)"
                checked={form.cellTrackingEnabled}
                onChange={(e) => setForm({ ...form, cellTrackingEnabled: e.currentTarget.checked })}
                color="cyan"
                fw={600}
              />
            </>
          )}

          <Switch
            label="Open 24/7 Emergency Service"
            checked={form.is24Hours}
            onChange={(e) => setForm({ ...form, is24Hours: e.currentTarget.checked })}
          />

          <Button type="submit" color="teal" loading={submitting} fullWidth size="md">
            Save & Publish to Roadside Map & Tow Portal
          </Button>
        </Stack>
      </form>
    </Modal>
  );
}
