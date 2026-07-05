# Campus Notification Platform

Full-stack notification system for Affordmed Campus Hiring Evaluation.

## Quick Start

### Backend (Port 5000)
```bash
cd backend
npm install
npm run dev        # or: npm start
```

### Frontend (Port 3000)
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:3000

---

## Project Structure

```
project/
├── backend/
│   ├── app.js                          # Express app setup
│   ├── server.js                       # Entry point
│   ├── middleware/loggerMiddleware.js  # Structured file-based logging
│   ├── controllers/notificationController.js
│   ├── routes/notificationRoutes.js
│   ├── services/
│   │   ├── notificationService.js     # External API + local CRUD
│   │   └── priorityService.js         # Priority scoring algorithm
│   ├── models/Notification.js
│   ├── database/db.js                 # In-memory store
│   └── queue/notificationQueue.js     # Async job queue
└── frontend/
    └── src/
        ├── App.jsx                    # Router + MUI theme
        ├── pages/
        │   ├── Dashboard.jsx          # All Notifications page
        │   └── PriorityPage.jsx       # Priority Inbox page
        ├── components/
        │   ├── NotificationCard.jsx   # Card with read/delete actions
        │   ├── PriorityInbox.jsx      # Top-N priority view with controls
        │   └── NotificationForm.jsx   # Create local notification
        └── services/notificationApi.js
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/notifications/external | Proxy external evaluation API |
| GET | /api/notifications/priority | Top-N priority notifications |
| POST | /api/notifications | Create local notification |
| GET | /api/notifications | List local notifications |
| GET | /api/notifications/:id | Get single notification |
| PATCH | /api/notifications/:id/read | Mark as read |
| PATCH | /api/notifications/read-all | Mark all as read |
| DELETE | /api/notifications/:id | Delete notification |

### Query Parameters
- `limit` – page size
- `page` – page number
- `notification_type` – filter: Placement | Result | Event
- `n` – top-N for priority inbox (default 10)

## Stage Coverage

| Stage | Description | Status |
|-------|-------------|--------|
| 1 | REST API design & real-time mechanism | ✅ |
| 2 | DB schema, storage strategy | ✅ In-memory with documented schema |
| 3 | Query optimisation analysis | ✅ |
| 4 | Caching & performance strategy | ✅ |
| 5 | Bulk notify redesign with queue | ✅ |
| 6 | Priority Inbox with Top-N algorithm | ✅ |
| 7 | Frontend with MUI, 2 pages, read tracking | ✅ |

## Priority Algorithm

Score = `typeWeight × 10¹²  +  timestamp_ms`

- Placement → weight 3 (highest)
- Result → weight 2
- Event → weight 1

Same-weight notifications are ranked by most-recent timestamp.

## Logging

All logs are written to `backend/logs/app.log` as structured JSON lines. No `console.log` is used in business logic per evaluation requirements.
