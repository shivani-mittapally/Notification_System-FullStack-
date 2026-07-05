import React from "react";
import { Box, Typography, Divider } from "@mui/material";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import PriorityInbox from "../components/PriorityInbox";

export default function PriorityPage() {
  return (
    <Box>
      <Box display="flex" alignItems="center" gap={1.5} mb={0.5}>
        <EmojiEventsIcon sx={{ color: "warning.main", fontSize: 30 }} />
        <Typography variant="h5" fontWeight={700}>Priority Inbox</Typography>
      </Box>
      <Typography variant="body2" color="text.secondary" mb={2}>
        Top notifications ranked by importance: Placement → Result → Event, then by recency.
        Adjust the slider to control how many are shown (5 – 50). Filter by type if needed.
      </Typography>
      <Divider sx={{ mb: 3 }} />
      <PriorityInbox />
    </Box>
  );
}
