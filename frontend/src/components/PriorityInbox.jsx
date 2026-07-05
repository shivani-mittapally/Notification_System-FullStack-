import React, { useState, useEffect, useCallback } from "react";
import {
  Box, Typography, CircularProgress, Alert, Slider, Select,
  MenuItem, FormControl, InputLabel, Button, Chip, Paper,
  Divider, Stack, Tooltip,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import StarIcon from "@mui/icons-material/Star";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import NotificationCard from "./NotificationCard";
import { fetchExternalNotifications } from "../services/notificationApi";

const TYPE_OPTIONS = ["All", "Placement", "Result", "Event"];
const TYPE_WEIGHTS = { Placement: 3, Result: 2, Event: 1 };

function calculateScore(n) {
  const weight = TYPE_WEIGHTS[n.Type || n.type] || 0;
  const ts = new Date(n.Timestamp || n.createdAt || 0).getTime();
  return weight * 1e12 + ts;
}

// ── Viewed tracking (localStorage) ─────────────────────────────────────────
const PKEY = "campus_priority_viewed";
function getViewedIds() {
  try { return new Set(JSON.parse(localStorage.getItem(PKEY) || "[]")); }
  catch { return new Set(); }
}
function markViewed(ids) {
  const s = getViewedIds(); ids.forEach((id) => s.add(id));
  localStorage.setItem(PKEY, JSON.stringify([...s]));
}

const RANK_COLORS = ["#f59e0b", "#9ca3af", "#d97706", "#3b82f6"];

export default function PriorityInbox() {
  const [allNotifs, setAllNotifs]   = useState([]);
  const [displayed, setDisplayed]   = useState([]);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState("");
  const [topN, setTopN]             = useState(10);
  const [typeFilter, setTypeFilter] = useState("All");
  const [viewedIds, setViewedIds]   = useState(getViewedIds());
  const [isMock, setIsMock]         = useState(false);
  const [totalPool, setTotalPool]   = useState(0);

  // ── Fetch large batch, sort client-side ─────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { items, isMock: mock } = await fetchExternalNotifications({ limit: 100, page: 1 });
      setIsMock(mock);
      setAllNotifs(items);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Recompute top-N whenever inputs change ──────────────────────────────────
  useEffect(() => {
    let filtered = allNotifs;
    if (typeFilter !== "All") {
      filtered = allNotifs.filter((n) => (n.Type || n.type) === typeFilter);
    }
    setTotalPool(filtered.length);

    // Sort by score DESC → slice top N
    const sorted = [...filtered].sort((a, b) => calculateScore(b) - calculateScore(a));
    const top = sorted.slice(0, topN);
    setDisplayed(top);

    // Mark as viewed
    const ids = top.map((n) => n.ID || n.id);
    markViewed(ids);
    setViewedIds(getViewedIds());
  }, [allNotifs, topN, typeFilter]);

  const normalised = displayed.map((n) => ({
    id:        n.ID || n.id,
    type:      n.Type || n.type,
    title:     n.Message || n.title || n.message,
    message:   n.Message || n.message || n.title,
    createdAt: n.Timestamp || n.createdAt,
    isRead:    viewedIds.has(n.ID || n.id),
    _score:    calculateScore(n),
  }));

  return (
    <Box>
      {isMock && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          ⚠️ Evaluation API unreachable — showing sample data. Real notifications will load at localhost:3000.
        </Alert>
      )}

      {/* Controls panel */}
      <Paper elevation={0} sx={{ p: 2.5, mb: 3, border: "1px solid", borderColor: "grey.200", borderRadius: 2 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={3} alignItems={{ sm: "flex-end" }}>
          <Box flex={1}>
            <Typography variant="body2" fontWeight={600} gutterBottom>
              Top N Notifications:&nbsp;
              <Chip label={topN} size="small" color="primary" sx={{ fontWeight: 700 }} />
            </Typography>
            <Slider
              value={topN} min={5} max={50} step={5}
              onChange={(_, v) => setTopN(v)}
              marks={[5, 10, 15, 20, 30, 50].map((v) => ({ value: v, label: String(v) }))}
              valueLabelDisplay="auto"
              sx={{ maxWidth: 380 }}
            />
          </Box>

          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Filter Type</InputLabel>
            <Select value={typeFilter} label="Filter Type"
                    onChange={(e) => setTypeFilter(e.target.value)}>
              {TYPE_OPTIONS.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
            </Select>
          </FormControl>

          <Button variant="contained" startIcon={<RefreshIcon />}
                  onClick={load} disabled={loading}>
            Refresh
          </Button>
        </Stack>
      </Paper>

      {/* Priority legend */}
      <Box display="flex" gap={1} flexWrap="wrap" mb={2} alignItems="center">
        <Typography variant="body2" color="text.secondary" fontWeight={500}>
          Scoring:
        </Typography>
        <Tooltip title="Weight 3 — highest priority">
          <Chip icon={<StarIcon />} label="Placement (3)" color="secondary" size="small" />
        </Tooltip>
        <Tooltip title="Weight 2">
          <Chip label="Result (2)" color="info" size="small" />
        </Tooltip>
        <Tooltip title="Weight 1 — lowest priority">
          <Chip label="Event (1)" color="success" size="small" />
        </Tooltip>
        <Typography variant="caption" color="text.disabled" ml={1}>
          · ties broken by most recent timestamp
        </Typography>
      </Box>

      <Divider sx={{ mb: 2 }} />

      {loading && (
        <Box display="flex" justifyContent="center" alignItems="center"
             py={8} flexDirection="column" gap={2}>
          <CircularProgress />
          <Typography color="text.secondary">Computing priority inbox…</Typography>
        </Box>
      )}

      {error && !loading && (
        <Alert severity="error"
               action={<Button size="small" onClick={load}>Retry</Button>}>
          {error}
        </Alert>
      )}

      {!loading && !error && normalised.length === 0 && (
        <Alert severity="info">
          No notifications found{typeFilter !== "All" ? ` for type "${typeFilter}"` : ""}.
        </Alert>
      )}

      {/* Ranked list with gold/silver/bronze badges */}
      {!loading && normalised.map((n, idx) => (
        <Box key={n.id} display="flex" alignItems="flex-start" gap={1.5}>
          <Box sx={{
            minWidth: 30, height: 30, borderRadius: "50%", mt: 1.5, flexShrink: 0,
            bgcolor: RANK_COLORS[Math.min(idx, 3)],
            color: "white", display: "flex", alignItems: "center",
            justifyContent: "center", fontSize: "0.72rem", fontWeight: 800,
          }}>
            {idx === 0 ? <EmojiEventsIcon sx={{ fontSize: 16 }} /> : idx + 1}
          </Box>
          <Box flex={1}>
            <NotificationCard notification={n} showActions={false} />
          </Box>
        </Box>
      ))}

      {!loading && normalised.length > 0 && (
        <Typography variant="caption" color="text.disabled"
                    display="block" textAlign="center" mt={2}>
          Showing top {normalised.length} of {totalPool} notifications
          {typeFilter !== "All" ? ` (${typeFilter} only)` : ""}
        </Typography>
      )}
    </Box>
  );
}
