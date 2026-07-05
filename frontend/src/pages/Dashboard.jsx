import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Box, Typography, CircularProgress, Alert, Select, MenuItem,
  FormControl, InputLabel, Button, Stack, Chip, Divider,
  Badge, Paper, Snackbar,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import NotificationsIcon from "@mui/icons-material/Notifications";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import NotificationCard from "../components/NotificationCard";
import { fetchExternalNotifications } from "../services/notificationApi";

// ── Read-state via localStorage ───────────────────────────────────────────────
const READ_KEY = "campus_read_ids";
function getReadIds() {
  try { return new Set(JSON.parse(localStorage.getItem(READ_KEY) || "[]")); }
  catch { return new Set(); }
}
function saveReadId(id) {
  const s = getReadIds(); s.add(id);
  localStorage.setItem(READ_KEY, JSON.stringify([...s]));
}
function saveAllReadIds(ids) {
  const s = getReadIds(); ids.forEach((id) => s.add(id));
  localStorage.setItem(READ_KEY, JSON.stringify([...s]));
}

const TYPE_OPTIONS = ["All", "Placement", "Result", "Event"];
const TYPE_COLORS  = { Placement: "secondary", Result: "info", Event: "success" };
const PAGE_SIZE = 20;

function StatCard({ label, value, color = "text.primary" }) {
  return (
    <Paper elevation={0} sx={{
      flex: 1, p: 2, border: "1px solid", borderColor: "grey.200",
      borderRadius: 2, textAlign: "center",
    }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="h4" fontWeight={700} color={color}>{value}</Typography>
    </Paper>
  );
}

export default function Dashboard() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [readIds, setReadIds]   = useState(getReadIds);
  const [page, setPage]         = useState(1);
  const [hasMore, setHasMore]   = useState(true);
  const [isMock, setIsMock]     = useState(false);
  const [snack, setSnack]       = useState("");
  const loadedPages = useRef(new Set());

  // ── Fetch data ──────────────────────────────────────────────────────────────
  const load = useCallback(async (reset = true) => {
    setLoading(true);
    setError("");
    const currentPage = reset ? 1 : page;
    try {
      const params = { limit: PAGE_SIZE, page: currentPage };
      if (typeFilter !== "All") params.notification_type = typeFilter;

      const { items, isMock: mock } = await fetchExternalNotifications(params);
      setIsMock(mock);
      setHasMore(items.length === PAGE_SIZE);

      if (reset) {
        setNotifications(items);
        setPage(2);
        loadedPages.current = new Set([1]);
      } else {
        if (!loadedPages.current.has(currentPage)) {
          loadedPages.current.add(currentPage);
          setNotifications((prev) => [...prev, ...items]);
          setPage(currentPage + 1);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [typeFilter, page]);

  useEffect(() => { load(true); }, [typeFilter]); // eslint-disable-line

  // ── SSE: listen for real-time new notifications from backend ────────────────
  useEffect(() => {
    const es = new EventSource("/api/notifications/stream");
    es.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === "NEW_NOTIFICATION") {
          setNotifications((prev) => [msg.payload, ...prev]);
          setSnack(`New ${msg.payload.type} notification received!`);
        }
      } catch { /* ignore parse errors */ }
    };
    return () => es.close();
  }, []);

  // ── Read state handlers ─────────────────────────────────────────────────────
  const handleMarkRead = (id) => {
    saveReadId(id);
    setReadIds(getReadIds());
  };
  const handleMarkAllRead = () => {
    const ids = notifications.map((n) => n.ID || n.id);
    saveAllReadIds(ids);
    setReadIds(getReadIds());
  };
  const handleRemove = (id) =>
    setNotifications((prev) => prev.filter((n) => (n.ID || n.id) !== id));

  // ── Normalise external API field names (ID/Type/Message/Timestamp) ──────────
  const normalised = notifications.map((n) => ({
    id:        n.ID || n.id,
    type:      n.Type || n.type,
    title:     n.Message || n.title || n.message,
    message:   n.Message || n.message || n.title,
    createdAt: n.Timestamp || n.createdAt,
    isRead:    readIds.has(n.ID || n.id),
  }));

  const unread = normalised.filter((n) => !n.isRead).length;
  const byType = TYPE_OPTIONS.slice(1).reduce((acc, t) => {
    acc[t] = normalised.filter((n) => n.type === t).length;
    return acc;
  }, {});

  return (
    <Box>
      {/* Mock data warning */}
      {isMock && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          ⚠️ Evaluation API unreachable — showing sample data. Start your backend and open
          the app at <strong>http://localhost:3000</strong> to see live notifications.
        </Alert>
      )}

      {/* Stats row */}
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} mb={3}>
        <StatCard label="Total"     value={normalised.length} />
        <StatCard label="Unread"    value={unread}             color="primary.main" />
        <StatCard label="Placement" value={byType.Placement || 0} color="secondary.main" />
        <StatCard label="Result"    value={byType.Result    || 0} color="info.main" />
        <StatCard label="Event"     value={byType.Event     || 0} color="success.main" />
      </Stack>

      {/* Controls */}
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} mb={3}
             alignItems={{ sm: "center" }} flexWrap="wrap">
        <FormControl size="small" sx={{ minWidth: 170 }}>
          <InputLabel>Filter by Type</InputLabel>
          <Select value={typeFilter} label="Filter by Type"
                  onChange={(e) => setTypeFilter(e.target.value)}>
            {TYPE_OPTIONS.map((t) => (
              <MenuItem key={t} value={t}>
                {t !== "All" && (
                  <Chip size="small" label={t} color={TYPE_COLORS[t]}
                        sx={{ mr: 1, height: 18, fontSize: "0.65rem" }} />
                )}
                {t}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Button variant="outlined" startIcon={<RefreshIcon />}
                onClick={() => load(true)} disabled={loading} size="small">
          Refresh
        </Button>

        {unread > 0 && (
          <Button variant="outlined" color="secondary" startIcon={<DoneAllIcon />}
                  onClick={handleMarkAllRead} size="small">
            Mark All Read ({unread})
          </Button>
        )}

        {typeFilter !== "All" && (
          <Chip label={`Type: ${typeFilter}`} color={TYPE_COLORS[typeFilter]}
                onDelete={() => setTypeFilter("All")} size="small" />
        )}
      </Stack>

      <Divider sx={{ mb: 2 }} />

      {/* List header */}
      <Box display="flex" alignItems="center" gap={1} mb={2}>
        <Badge badgeContent={unread} color="error" max={99}>
          {unread > 0
            ? <NotificationsActiveIcon color="primary" />
            : <NotificationsIcon color="action" />}
        </Badge>
        <Typography variant="h6" fontWeight={700}>All Notifications</Typography>
        <Typography variant="body2" color="text.secondary">
          ({normalised.length} loaded)
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}
               action={<Button size="small" onClick={() => load(true)}>Retry</Button>}>
          {error}
        </Alert>
      )}

      {loading && normalised.length === 0 && (
        <Box display="flex" justifyContent="center" alignItems="center"
             py={10} flexDirection="column" gap={2}>
          <CircularProgress />
          <Typography color="text.secondary">Loading notifications…</Typography>
        </Box>
      )}

      {!loading && !error && normalised.length === 0 && (
        <Alert severity="info">
          No notifications found{typeFilter !== "All" ? ` for type "${typeFilter}"` : ""}.
        </Alert>
      )}

      {/* Notification cards — unread shown bold/highlighted, read shown muted */}
      {normalised.map((n) => (
        <NotificationCard
          key={n.id}
          notification={n}
          onMarkRead={handleMarkRead}
          onDelete={handleRemove}
        />
      ))}

      {/* Pagination */}
      {hasMore && normalised.length > 0 && (
        <Box textAlign="center" mt={3} mb={2}>
          <Button variant="outlined" onClick={() => load(false)} disabled={loading} size="large">
            {loading
              ? <><CircularProgress size={16} sx={{ mr: 1 }} />Loading…</>
              : "Load More"}
          </Button>
        </Box>
      )}
      {!hasMore && normalised.length > 0 && (
        <Typography variant="caption" color="text.disabled"
                    display="block" textAlign="center" mt={2}>
          All {normalised.length} notifications loaded
        </Typography>
      )}

      {/* SSE toast */}
      <Snackbar
        open={!!snack} autoHideDuration={4000}
        onClose={() => setSnack("")} message={snack}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      />
    </Box>
  );
}
