# notification_system_design.md

---

# Stage 1

## REST API Design — Campus Notification Platform

### Core Actions the Platform Supports

| Action | Method | Endpoint | Description |
|---|---|---|---|
| Fetch all notifications | GET | `/api/notifications` | Returns paginated list for logged-in student |
| Fetch single notification | GET | `/api/notifications/:id` | Returns one notification by ID |
| Create notification (HR/Admin) | POST | `/api/notifications` | Creates a new notification |
| Mark one as read | PATCH | `/api/notifications/:id/read` | Marks one notification read |
| Mark all as read | PATCH | `/api/notifications/read-all` | Bulk mark-read |
| Delete notification | DELETE | `/api/notifications/:id` | Soft/hard delete |
| Get priority inbox | GET | `/api/notifications/priority` | Returns top-N sorted by weight + recency |

---

### JSON Schemas

#### Request Headers (all endpoints)
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer <token>"
}
```
> Note: For this evaluation, users are pre-authorised. The `Authorization` header is present but validation is skipped.

---

#### POST /api/notifications — Request Body
```json
{
  "title": "Google SWE Hiring Drive",
  "message": "Applications open for 2026 batch. Apply by Friday.",
  "type": "Placement"
}
```

#### POST /api/notifications — Response (201 Created)
```json
{
  "success": true,
  "data": {
    "id": "b283218f-ea5a-4b7c-93a9-1f2f240d64b0",
    "title": "Google SWE Hiring Drive",
    "message": "Applications open for 2026 batch. Apply by Friday.",
    "type": "Placement",
    "isRead": false,
    "createdAt": "2026-04-22T17:51:18.000Z"
  }
}
```

#### GET /api/notifications — Query Parameters
```
?limit=20&page=1&type=Placement
```

#### GET /api/notifications — Response (200 OK)
```json
{
  "success": true,
  "notifications": [
    {
      "id": "b283218f-ea5a-4b7c-93a9-1f2f240d64b0",
      "title": "Google SWE Hiring Drive",
      "type": "Placement",
      "isRead": false,
      "createdAt": "2026-04-22T17:51:18.000Z"
    }
  ],
  "total": 150,
  "page": 1,
  "limit": 20
}
```

#### PATCH /api/notifications/:id/read — Response (200 OK)
```json
{
  "success": true,
  "data": { "id": "...", "isRead": true }
}
```

#### Error Response (any endpoint)
```json
{
  "success": false,
  "error": "Notification not found"
}
```

---

### Real-Time Notification Mechanism

**Chosen approach: Server-Sent Events (SSE)**

```
GET /api/notifications/stream
```

- Client opens a persistent HTTP connection to `/api/notifications/stream`.
- Server pushes events whenever a new notification is created.
- Lighter than WebSockets; works over plain HTTP; no extra library on client.

**Server-side (Node.js/Express):**
```js
app.get('/api/notifications/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);
  notificationEmitter.on('new', send);
  req.on('close', () => notificationEmitter.off('new', send));
});
```

**Client-side (React):**
```js
const es = new EventSource('/api/notifications/stream');
es.onmessage = (e) => {
  const notif = JSON.parse(e.data);
  setNotifications(prev => [notif, ...prev]);
};
```

---

# Stage 2

## Database Choice — PostgreSQL

**Why PostgreSQL?**
- Structured data (known schema: id, studentId, type, message, isRead, createdAt).
- ACID compliance — crucial for reliable notification delivery.
- Native support for `ENUM` types (Event, Result, Placement).
- Indexing, pagination, and aggregation support out of the box.
- Better suited than MongoDB when relationships are well-defined and query patterns are known.

---

### DB Schema

```sql
CREATE TYPE notification_type AS ENUM ('Event', 'Result', 'Placement');

CREATE TABLE students (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(255) NOT NULL,
  email       VARCHAR(255) UNIQUE NOT NULL,
  created_at  TIMESTAMP DEFAULT NOW()
);

CREATE TABLE notifications (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id        UUID REFERENCES students(id) ON DELETE CASCADE,
  title             VARCHAR(500) NOT NULL,
  message           TEXT NOT NULL,
  notification_type notification_type NOT NULL,
  is_read           BOOLEAN DEFAULT FALSE,
  created_at        TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_notifications_student_read
  ON notifications(student_id, is_read);

CREATE INDEX idx_notifications_student_created
  ON notifications(student_id, created_at DESC);

CREATE INDEX idx_notifications_type
  ON notifications(notification_type);
```

---

### SQL Queries for Stage 1 APIs

**GET /api/notifications (paginated)**
```sql
SELECT id, title, message, notification_type, is_read, created_at
FROM notifications
WHERE student_id = $1
ORDER BY created_at DESC
LIMIT $2 OFFSET $3;
```

**GET /api/notifications/:id**
```sql
SELECT * FROM notifications
WHERE id = $1 AND student_id = $2;
```

**POST /api/notifications**
```sql
INSERT INTO notifications (student_id, title, message, notification_type)
VALUES ($1, $2, $3, $4)
RETURNING *;
```

**PATCH /api/notifications/:id/read**
```sql
UPDATE notifications
SET is_read = TRUE
WHERE id = $1 AND student_id = $2
RETURNING *;
```

**PATCH /api/notifications/read-all**
```sql
UPDATE notifications
SET is_read = TRUE
WHERE student_id = $1 AND is_read = FALSE;
```

---

### Problems as Data Volume Grows

1. **Table scan slowdowns** — Querying 5M rows without indexes is O(n).
2. **Index bloat** — Over-indexing increases write cost and storage.
3. **Hot rows** — Frequently read students cause cache eviction.
4. **Connection pool exhaustion** — 50,000 concurrent students overwhelm a single DB.

### Solutions

| Problem | Solution |
|---|---|
| Slow reads | Composite index on `(student_id, is_read, created_at)` |
| Scale reads | Read replicas (PostgreSQL streaming replication) |
| Old data | Partition `notifications` table by `created_at` (monthly) |
| Hot data | Redis cache for unread counts per student |
| Write load | Message queue (BullMQ/RabbitMQ) to decouple writes |

---

# Stage 3

## Query Analysis

**Original query:**
```sql
SELECT * FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt ASC;
```

### Is this query accurate?
Functionally correct — it returns unread notifications for student 1042 in ascending chronological order. However it has several problems.

### Why is it slow?
1. **No composite index** — PostgreSQL does a sequential scan across 5M rows filtering by two columns.
2. **`SELECT *`** — fetches all columns including large `message` TEXT fields, increasing I/O.
3. **`ORDER BY createdAt ASC`** — sorting 5M unread rows is expensive without an index on `(studentID, isRead, createdAt)`.

### What to change

```sql
-- Step 1: Add composite index
CREATE INDEX idx_notif_student_unread_date
  ON notifications(student_id, is_read, created_at DESC);

-- Step 2: Optimised query
SELECT id, title, notification_type, created_at
FROM notifications
WHERE student_id = 1042 AND is_read = FALSE
ORDER BY created_at DESC
LIMIT 50;
```

**Computational cost improvement:**
- Before: O(n) full table scan → ~5M row evaluation.
- After: O(log n) B-tree index lookup → ~few hundred rows, sub-millisecond.

---

### Should we index every column?

**No.** The advice is bad for the following reasons:
- Indexes add overhead on every `INSERT`, `UPDATE`, and `DELETE`.
- 5M notifications × frequent updates (marking read) = expensive index maintenance.
- Unnecessary indexes waste disk space and slow down writes significantly.
- Only index columns that appear in `WHERE`, `ORDER BY`, or `JOIN` clauses with high selectivity.

**Recommended indexes only:**
```sql
CREATE INDEX idx_notif_student_unread_date ON notifications(student_id, is_read, created_at DESC);
CREATE INDEX idx_notif_type ON notifications(notification_type);
```

---

### Query: Students with Placement notifications in last 7 days

```sql
SELECT DISTINCT student_id
FROM notifications
WHERE notification_type = 'Placement'
  AND created_at >= NOW() - INTERVAL '7 days';
```

---

# Stage 4

## Performance Strategy — Reducing DB Load on Page Load

**Problem:** DB overwhelmed because every student page load fires a DB query.

### Strategy 1: Server-Side Caching with Redis

**How it works:** Cache each student's unread notification list in Redis with a TTL of 30–60 seconds.

```
GET /api/notifications
  → Check Redis key: `notifs:student:1042`
  → HIT: return cached JSON
  → MISS: query DB, store in Redis with TTL=60s, return result
```

**Tradeoffs:**
| Pro | Con |
|---|---|
| Sub-millisecond reads after first request | Stale data up to TTL seconds |
| Dramatically reduces DB connections | Extra infrastructure (Redis) |
| Per-student isolation | Cache invalidation complexity on write |

---

### Strategy 2: HTTP Cache Headers + CDN

Set `Cache-Control` headers so browsers cache responses:
```http
Cache-Control: private, max-age=30
ETag: "abc123"
```

**Tradeoffs:**
| Pro | Con |
|---|---|
| Zero server cost for cached responses | Not suitable for personal data at scale |
| Works for public notification banners | Must invalidate on update |

---

### Strategy 3: SSE / WebSocket (Push instead of Poll)

Instead of fetching on every page load, keep one persistent SSE connection open. Server pushes new notifications as events.

**Tradeoffs:**
| Pro | Con |
|---|---|
| Eliminates repeated polling | Server must hold open connections (memory) |
| Real-time UX | Requires connection management and heartbeats |
| DB queried only on new events | Reconnect logic needed on network drop |

---

### Strategy 4: Unread Count Cache

Only cache the **unread count** (a single integer) in Redis. Fetch full list only when user actually opens the notification panel.

```
GET /api/notifications/unread-count → Redis: O(1)
GET /api/notifications → DB: only when panel is opened
```

**Best balance of simplicity and performance.**

---

### Recommended Combined Approach

1. Redis cache for unread counts (invalidated on new notification).
2. SSE for real-time push (replaces page-load polling).
3. Paginated DB queries with composite indexes.
4. Background workers (BullMQ) to handle bulk inserts asynchronously.

---

# Stage 5

## Bulk Notify — Shortcomings and Redesign

### Original pseudocode
```
function notify_all(student_ids: array, message: string):
    for student_id in student_ids:
        send_email(student_id, message)   # calls Email API
        save_to_db(student_id, message)   # DB insert
        push_to_app(student_id, message)  # real-time push
```

### Shortcomings

1. **Sequential loop** — 50,000 students processed one by one. Total time = 50,000 × (email_latency + db_latency + push_latency). Could take hours.
2. **No error recovery** — if `send_email` fails at student 200, the remaining 49,800 are abandoned with no retry.
3. **Tightly coupled operations** — DB save and email are in the same transaction. If email fails, the DB row is still inserted (or not, if we roll back). Either way is wrong.
4. **Blocking the server** — This runs synchronously and blocks the event loop.
5. **No idempotency** — If the job crashes midway and is restarted, students 1–200 get duplicate emails.

### Should DB save and email send happen together?

**No.** These are separate concerns with different failure modes:
- DB save should happen first and always — it is the source of truth.
- Email delivery is best-effort and can be retried independently.
- Coupling them means a transient email failure could prevent the notification from being saved.

### Redesigned approach — Queue-based fan-out

```
function notify_all(student_ids: array, message: string):
    batch_id = generate_uuid()

    # Step 1: Save all notifications to DB in a single bulk insert
    bulk_insert_notifications(student_ids, message, batch_id)

    # Step 2: Enqueue one job per student for email (async, retriable)
    for student_id in student_ids:
        enqueue_job(queue="email_queue", payload={
            student_id: student_id,
            message: message,
            batch_id: batch_id,
            attempt: 1
        })

    # Step 3: Push real-time in-app via SSE/WebSocket broadcast
    broadcast_to_all(student_ids, message)


# Worker (runs independently, in parallel)
function email_worker(job):
    try:
        send_email(job.student_id, job.message)
        mark_email_sent(job.student_id, job.batch_id)
    except EmailAPIError as e:
        if job.attempt < 3:
            re_enqueue(job, delay=exponential_backoff(job.attempt))
        else:
            log_failure(job.student_id, job.batch_id, e)
```

### Key improvements
| Concern | Solution |
|---|---|
| Speed | Parallel workers process email queue concurrently |
| Failure at student 200 | Queue retries only failed jobs, not the entire batch |
| Decoupling | DB insert always succeeds; email is best-effort with retries |
| Idempotency | `batch_id` + `student_id` prevents duplicate inserts |
| Observability | Failed jobs logged with reason and student ID |

---

# Stage 6

## Priority Inbox — Approach and Algorithm

### Priority Score Formula

```
score = typeWeight × 10¹²  +  timestamp_ms
```

**Type weights:**
- Placement → 3 (highest)
- Result → 2
- Event → 1

This ensures type always dominates recency (a 10¹² multiplier dwarfs any timestamp difference), but within the same type, newer notifications rank higher.

### Finding Top 10 Efficiently

For a fixed dataset: sort all notifications by score descending, slice top N. O(n log n).

### Maintaining Top 10 as New Notifications Arrive

**Option A — Re-sort on each update (current implementation):**
- O(n log n) per new notification.
- Acceptable for n < 10,000. Simple, correct.

**Option B — Min-Heap of size N:**
- Maintain a min-heap of size 10.
- For each new notification: compute score. If score > heap.min, replace min and re-heapify. O(log N) per update.
- Optimal for continuous streaming.

**Implementation used:** Option A (re-sort), since the external API is polled and n is small (< 200 per request). If the notification count grew to millions, Option B (min-heap) would be used.

### Code

See `backend/services/priorityService.js` and `frontend/src/components/PriorityInbox.jsx`.

The frontend:
1. Fetches all available notifications from the external API.
2. Applies client-side priority sort using the score formula.
3. Slices top N (adjustable via slider: 5, 10, 15, 20, 50).
4. Supports filter by notification type.
5. Tracks viewed notifications in `localStorage` to distinguish new vs viewed.
