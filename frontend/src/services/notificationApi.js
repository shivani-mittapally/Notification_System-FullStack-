import axios from "axios";

// ─── Mock fallback data (used when external API is unreachable) ───────────────
export const MOCK_NOTIFICATIONS = [
  { ID: "mock-1",  Type: "Placement", Message: "Google SWE hiring drive – 2026 batch",           Timestamp: "2026-04-22 17:51:30" },
  { ID: "mock-2",  Type: "Placement", Message: "Microsoft internship applications open",           Timestamp: "2026-04-22 17:50:00" },
  { ID: "mock-3",  Type: "Result",    Message: "Mid-semester results published",                   Timestamp: "2026-04-22 17:49:54" },
  { ID: "mock-4",  Type: "Result",    Message: "Project-review scores uploaded",                   Timestamp: "2026-04-22 17:48:30" },
  { ID: "mock-5",  Type: "Result",    Message: "External assessment results live",                 Timestamp: "2026-04-22 17:47:10" },
  { ID: "mock-6",  Type: "Event",     Message: "Tech-Fest 2026 registrations open",               Timestamp: "2026-04-22 17:46:00" },
  { ID: "mock-7",  Type: "Event",     Message: "Farewell ceremony – 7 PM Auditorium",             Timestamp: "2026-04-22 17:45:18" },
  { ID: "mock-8",  Type: "Placement", Message: "CSX Corporation hiring – apply by Friday",        Timestamp: "2026-04-22 17:44:42" },
  { ID: "mock-9",  Type: "Result",    Message: "Semester end project review scores out",           Timestamp: "2026-04-22 17:43:00" },
  { ID: "mock-10", Type: "Event",     Message: "Annual cultural night – register now",             Timestamp: "2026-04-22 17:42:30" },
  { ID: "mock-11", Type: "Placement", Message: "Advanced Micro Devices Inc. hiring",              Timestamp: "2026-04-22 17:41:00" },
  { ID: "mock-12", Type: "Result",    Message: "Lab examination results published",                Timestamp: "2026-04-22 17:40:10" },
  { ID: "mock-13", Type: "Placement", Message: "Amazon SDE-1 off-campus drive",                   Timestamp: "2026-04-22 17:39:00" },
  { ID: "mock-14", Type: "Event",     Message: "Hackathon 2026 – team registration open",         Timestamp: "2026-04-22 17:38:00" },
  { ID: "mock-15", Type: "Result",    Message: "Internals marks uploaded to student portal",       Timestamp: "2026-04-22 17:37:00" },
];

// ─── Axios instance for external evaluation API (proxied via Vite dev server) ─
const externalApi = axios.create({
  baseURL: "/evaluation-service",
  timeout: 8000,
});

// ─── Axios instance for local backend ────────────────────────────────────────
const localApi = axios.create({
  baseURL: "/api",
  timeout: 8000,
  headers: { "Content-Type": "application/json" },
});

localApi.interceptors.response.use(
  (r) => r,
  (err) => Promise.reject(new Error(err?.response?.data?.error || err.message))
);

// ─── External API fetch with transparent mock fallback ───────────────────────
export async function fetchExternalNotifications(params = {}) {
  try {
    const res = await externalApi.get("/notifications", { params });
    const items = res.data?.notifications || [];
    if (items.length === 0) throw new Error("empty_response");
    return { items, isMock: false };
  } catch {
    // Fallback: filter and paginate mock data locally
    let items = [...MOCK_NOTIFICATIONS];
    if (params.notification_type) {
      items = items.filter((n) => n.Type === params.notification_type);
    }
    const limit = parseInt(params.limit) || items.length;
    const page  = parseInt(params.page)  || 1;
    return { items: items.slice((page - 1) * limit, page * limit), isMock: true };
  }
}

// ─── Local backend CRUD ───────────────────────────────────────────────────────
export const createNotification = (data) =>
  localApi.post("/notifications", data).then((r) => r.data);

export const getLocalNotifications = (params = {}) =>
  localApi.get("/notifications", { params }).then((r) => r.data);

export const markAsRead = (id) =>
  localApi.patch(`/notifications/${id}/read`).then((r) => r.data);

export const markAllAsRead = () =>
  localApi.patch("/notifications/read-all").then((r) => r.data);

export const deleteNotification = (id) =>
  localApi.delete(`/notifications/${id}`).then((r) => r.data);

export default localApi;
