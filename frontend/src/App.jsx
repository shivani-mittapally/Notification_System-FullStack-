import React from "react";
import { BrowserRouter, Routes, Route, NavLink, useLocation } from "react-router-dom";
import { ThemeProvider, CssBaseline } from "@mui/material";
import {
  AppBar, Toolbar, Typography, Box, Container,
  Tabs, Tab, useMediaQuery, Chip,
} from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import SchoolIcon from "@mui/icons-material/School";
import theme from "./theme";
import Dashboard from "./pages/Dashboard";
import PriorityPage from "./pages/PriorityPage";

function NavTabs() {
  const location = useLocation();
  const value = location.pathname.startsWith("/priority") ? 1 : 0;
  return (
    <Tabs
      value={value}
      textColor="inherit"
      indicatorColor="secondary"
      sx={{ "& .MuiTab-root": { minHeight: 52, fontWeight: 600, fontSize: "0.9rem" } }}
    >
      <Tab
        icon={<NotificationsIcon fontSize="small" />}
        iconPosition="start"
        label="All Notifications"
        component={NavLink}
        to="/"
      />
      <Tab
        icon={<EmojiEventsIcon fontSize="small" />}
        iconPosition="start"
        label="Priority Inbox"
        component={NavLink}
        to="/priority"
      />
    </Tabs>
  );
}

function Layout() {
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <AppBar position="sticky" elevation={2}>
        <Toolbar sx={{ gap: 1.5 }}>
          <SchoolIcon sx={{ fontSize: 28 }} />
          <Box flex={1}>
            <Typography variant="h6" fontWeight={700} lineHeight={1.2}>
              {isMobile ? "Campus Notifications" : "Campus Notification Platform"}
            </Typography>
            {!isMobile && (
              <Typography variant="caption" sx={{ opacity: 0.75 }}>
                Placements · Events · Results — Pre-Authorised Access
              </Typography>
            )}
          </Box>
          {isMobile && (
            <Chip label="Pre-Auth" size="small"
                  sx={{ bgcolor: "rgba(255,255,255,0.15)", color: "white", fontWeight: 600 }} />
          )}
        </Toolbar>
        <Box sx={{ bgcolor: "primary.dark" }}>
          <Container maxWidth="lg">
            <NavTabs />
          </Container>
        </Box>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: { xs: 2, md: 4 } }}>
        <Routes>
          <Route path="/"         element={<Dashboard />} />
          <Route path="/priority" element={<PriorityPage />} />
        </Routes>
      </Container>
    </Box>
  );
}

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Layout />
      </BrowserRouter>
    </ThemeProvider>
  );
}
