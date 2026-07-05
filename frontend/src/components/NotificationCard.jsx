import React from "react";
import {
  Card,
  CardContent,
  Typography,
  Chip,
  Box,
  IconButton,
  Tooltip,
} from "@mui/material";
import DoneIcon from "@mui/icons-material/Done";
import DeleteIcon from "@mui/icons-material/Delete";
import WorkIcon from "@mui/icons-material/Work";
import SchoolIcon from "@mui/icons-material/School";
import EventIcon from "@mui/icons-material/Event";

const TYPE_CONFIG = {
  Placement: { color: "secondary", icon: <WorkIcon fontSize="small" /> },
  Result: { color: "info", icon: <SchoolIcon fontSize="small" /> },
  Event: { color: "success", icon: <EventIcon fontSize="small" /> },
};

function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function NotificationCard({ notification, onMarkRead, onDelete, showActions = true }) {
  const type = notification.type || notification.Type || "Event";
  const config = TYPE_CONFIG[type] || TYPE_CONFIG.Event;
  const isRead = notification.isRead === true;
  const title = notification.title || notification.Message || notification.message || "";
  const message = notification.message || notification.Message || "";
  const createdAt = notification.createdAt || notification.Timestamp || "";

  return (
    <Card
      elevation={isRead ? 0 : 2}
      sx={{
        mb: 1.5,
        border: "1px solid",
        borderColor: isRead ? "grey.200" : "primary.light",
        borderLeft: isRead ? undefined : "4px solid",
        borderLeftColor: isRead ? undefined : "primary.main",
        bgcolor: isRead ? "grey.50" : "white",
        transition: "all 0.2s",
        "&:hover": { transform: "translateY(-1px)", boxShadow: 3 },
      }}
    >
      <CardContent sx={{ py: 1.5, "&:last-child": { pb: 1.5 } }}>
        <Box display="flex" alignItems="flex-start" justifyContent="space-between" gap={1}>
          <Box flex={1} minWidth={0}>
            <Box display="flex" alignItems="center" gap={1} mb={0.5} flexWrap="wrap">
              <Chip
                icon={config.icon}
                label={type}
                color={config.color}
                size="small"
                variant={isRead ? "outlined" : "filled"}
              />
              {!isRead && (
                <Chip label="New" size="small" color="primary" sx={{ height: 18, fontSize: "0.65rem" }} />
              )}
            </Box>

            <Typography
              variant="subtitle2"
              sx={{
                fontWeight: isRead ? 400 : 700,
                color: isRead ? "text.secondary" : "text.primary",
                mb: 0.3,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {title}
            </Typography>

            {message && message !== title && (
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: "0.8rem" }}>
                {message}
              </Typography>
            )}

            {createdAt && (
              <Typography variant="caption" color="text.disabled" display="block" mt={0.5}>
                {formatDate(createdAt)}
              </Typography>
            )}
          </Box>

          {showActions && (
            <Box display="flex" flexDirection="column" alignItems="center" gap={0.5}>
              {!isRead && onMarkRead && (
                <Tooltip title="Mark as read">
                  <IconButton size="small" color="primary" onClick={() => onMarkRead(notification.id)}>
                    <DoneIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
              {onDelete && (
                <Tooltip title="Delete">
                  <IconButton size="small" color="error" onClick={() => onDelete(notification.id)}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}

export default NotificationCard;
