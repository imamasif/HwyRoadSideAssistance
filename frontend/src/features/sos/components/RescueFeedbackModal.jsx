import React, { useState } from "react";
import { Button, Group, Modal, Rating, Stack, Switch, Text, Textarea, TextInput } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { sosApi } from "../api/sosApi.js";

export default function RescueFeedbackModal({ opened, onClose, activeSos, onSubmitted }) {
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    reviewerName: activeSos?.motoristName || "Sarah Patel",
    overallRating: 5,
    responseSpeedRating: 5,
    professionalismRating: 5,
    fairPricingRating: 5,
    wouldRecommend: true,
    comment: "",
  });

  if (!activeSos?.lockedBid) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await sosApi.submitReview({
        sosCode: activeSos.sosCode,
        ...form,
      });
      notifications.show({
        title: "Review Submitted!",
        message: `${activeSos.lockedBid.providerName} rating updated to ${res.providerStats.rating} ★`,
        color: "teal",
      });
      if (onSubmitted) onSubmitted(res);
      onClose();
    } catch (err) {
      notifications.show({ title: "Review failed", message: err.message, color: "red" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`Rate & Review ${activeSos.lockedBid.providerName}`}
      radius="md"
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="sm">
          <TextInput
            label="Your Name"
            required
            value={form.reviewerName}
            onChange={(e) => setForm({ ...form, reviewerName: e.target.value })}
          />

          <Group justify="space-between">
            <Text size="sm" fw={600}>
              Overall Rescue Experience
            </Text>
            <Rating
              size="lg"
              value={form.overallRating}
              onChange={(val) => setForm({ ...form, overallRating: val })}
            />
          </Group>

          <Group justify="space-between">
            <Text size="sm">Arrival Speed & Live Map Accuracy</Text>
            <Rating
              value={form.responseSpeedRating}
              onChange={(val) => setForm({ ...form, responseSpeedRating: val })}
            />
          </Group>

          <Group justify="space-between">
            <Text size="sm">Driver Safety & Family Care</Text>
            <Rating
              value={form.professionalismRating}
              onChange={(val) => setForm({ ...form, professionalismRating: val })}
            />
          </Group>

          <Group justify="space-between">
            <Text size="sm">Fair Bidding Price</Text>
            <Rating
              value={form.fairPricingRating}
              onChange={(val) => setForm({ ...form, fairPricingRating: val })}
            />
          </Group>

          <Switch
            label="I would recommend this tow truck service to stranded drivers & CAA members"
            checked={form.wouldRecommend}
            onChange={(e) => setForm({ ...form, wouldRecommend: e.currentTarget.checked })}
          />

          <Textarea
            label="Your Feedback"
            placeholder="Share how fast they arrived, cab warmth for family, handling of your vehicle..."
            minRows={3}
            value={form.comment}
            onChange={(e) => setForm({ ...form, comment: e.target.value })}
          />

          <Button type="submit" color="orange" loading={submitting} fullWidth>
            Submit Rescue Feedback
          </Button>
        </Stack>
      </form>
    </Modal>
  );
}
