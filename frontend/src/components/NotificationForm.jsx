import React, { useState } from "react";
import {
  Box,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  Alert,
  Typography,
  Paper,
} from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import { createNotification } from "../services/notificationApi";

function NotificationForm({ onCreated }) {
  const [form, setForm] = useState({ title: "", message: "", type: "Placement" });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.message.trim()) {
      setError("Title and message are required.");
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const result = await createNotification(form);
      setSuccess("Notification created successfully!");
      setForm({ title: "", message: "", type: "Placement" });
      if (onCreated) onCreated(result.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper elevation={0} sx={{ p: 3, border: "1px solid", borderColor: "grey.200", borderRadius: 2 }}>
      <Typography variant="h6" gutterBottom>
        Create Notification
      </Typography>

      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box display="flex" flexDirection="column" gap={2}>
        <TextField
          label="Title"
          name="title"
          value={form.title}
          onChange={handleChange}
          fullWidth
          size="small"
          required
        />
        <TextField
          label="Message"
          name="message"
          value={form.message}
          onChange={handleChange}
          fullWidth
          multiline
          rows={3}
          size="small"
          required
        />
        <FormControl size="small" fullWidth>
          <InputLabel>Type</InputLabel>
          <Select name="type" value={form.type} label="Type" onChange={handleChange}>
            <MenuItem value="Placement">Placement</MenuItem>
            <MenuItem value="Result">Result</MenuItem>
            <MenuItem value="Event">Event</MenuItem>
          </Select>
        </FormControl>
        <Button
          variant="contained"
          startIcon={<SendIcon />}
          onClick={handleSubmit}
          disabled={loading}
          fullWidth
        >
          {loading ? "Creating..." : "Create Notification"}
        </Button>
      </Box>
    </Paper>
  );
}

export default NotificationForm;
