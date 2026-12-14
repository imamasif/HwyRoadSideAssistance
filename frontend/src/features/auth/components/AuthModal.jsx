import React, { useState } from "react";
import {
  Alert,
  Button,
  Divider,
  Group,
  Modal,
  PasswordInput,
  SegmentedControl,
  Select,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useAuth } from "../context/AuthContext.jsx";

const CLUB_OPTIONS = [
  { value: "NONE", label: "No Roadside Club" },
  { value: "CAA_BASIC", label: "CAA Basic (Canada)" },
  { value: "CAA_PLUS", label: "CAA Plus (Canada)" },
  { value: "CAA_PREMIER", label: "CAA Premier (Canada)" },
  { value: "AAA", label: "AAA Roadside (USA)" },
  { value: "VISA_INFINITE", label: "Visa Infinite Roadside" },
  { value: "MASTERCARD_WORLD_ELITE", label: "Mastercard World Elite Roadside" },
  { value: "AMEX_PLATINUM", label: "Amex Platinum Roadside" },
  { value: "TD_AUTO_CLUB", label: "TD Auto Club Roadside" },
];

export default function AuthModal({ opened, onClose }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    email: "motorist@hwyrescue.ca",
    phone: "416-555-0192",
    password: "Rescue123!",
    role: "MOTORIST",
    roadsideProvider: "CAA_PLUS",
    memberNumber: "",
  });

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(form.email, form.password);
        notifications.show({ title: "Signed in", message: "Welcome back to HwyRescue!", color: "teal" });
      } else {
        await register(form);
        notifications.show({
          title: "Account created",
          message: "Your HwyRescue profile is ready.",
          color: "teal",
        });
      }
      onClose();
    } catch (err) {
      notifications.show({ title: "Auth failed", message: err.message, color: "red" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal opened={opened} onClose={onClose} title="HwyRescue Account (Motorist / Tow / Mechanic)" radius="md">
      <Stack gap="sm">
        <SegmentedControl
          fullWidth
          value={mode}
          onChange={setMode}
          data={[
            { label: "Sign In", value: "login" },
            { label: "Create Account", value: "register" },
          ]}
        />

        {mode === "login" && (
          <Alert color="blue" variant="light" title="One-Click Demo Logins (Password: Rescue123!)">
            <Group gap="xs" mt={6} wrap="wrap">
              <Button
                size="xs"
                variant="light"
                onClick={() => setForm((f) => ({ ...f, email: "motorist@hwyrescue.ca", password: "Rescue123!" }))}
              >
                Motorist (CAA)
              </Button>
              <Button
                size="xs"
                variant="light"
                color="teal"
                onClick={() => setForm((f) => ({ ...f, email: "tow1@hwyrescue.ca", password: "Rescue123!" }))}
              >
                Tow Operator
              </Button>
              <Button
                size="xs"
                variant="light"
                color="orange"
                onClick={() => setForm((f) => ({ ...f, email: "mechanic@hwyrescue.ca", password: "Rescue123!" }))}
              >
                Mechanic
              </Button>
            </Group>
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <Stack gap="xs">
            {mode === "register" && (
              <>
                <TextInput
                  label="Full Name"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
                <TextInput
                  label="Cell Phone Number"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
                <Select
                  label="Account Role"
                  value={form.role}
                  onChange={(val) => setForm({ ...form, role: val || "MOTORIST" })}
                  data={[
                    { value: "MOTORIST", label: "Motorist / Driver" },
                    { value: "TOW_OPERATOR", label: "Tow Truck Operator" },
                    { value: "MECHANIC", label: "Car Mechanic / Service Centre" },
                  ]}
                />
                <Select
                  label="CAA / AAA / Credit Card Roadside Plan"
                  value={form.roadsideProvider}
                  onChange={(val) => setForm({ ...form, roadsideProvider: val || "NONE" })}
                  data={CLUB_OPTIONS}
                />
                {form.roadsideProvider !== "NONE" && (
                  <TextInput
                    label="Membership / Card Benefit ID (Optional)"
                    value={form.memberNumber}
                    onChange={(e) => setForm({ ...form, memberNumber: e.target.value })}
                  />
                )}
              </>
            )}

            <TextInput
              label="Email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <PasswordInput
              label="Password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />

            <Divider my={4} />
            <Button type="submit" loading={submitting} fullWidth size="md">
              {mode === "login" ? "Sign In" : "Create Free Account"}
            </Button>
            <Text size="xs" c="dimmed" ta="center">
              Emergency SOS works even without signing in — accounts save your vehicle & CAA/Card details.
            </Text>
          </Stack>
        </form>
      </Stack>
    </Modal>
  );
}
