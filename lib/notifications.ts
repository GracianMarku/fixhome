import "server-only";

import { getSql } from "./db";
import type { SessionUser } from "@/types/next-auth";

export type NotificationItem = {
  id: number;
  requestId: number;
  message: string;
  createdAt: string;
  readAt: string | null;
};

// Resolve each link through an accessible request, including after a role change.
export async function listNotifications(user: SessionUser) {
  return (await getSql()`
    SELECT n.id, n.service_request_id AS "requestId", n.message,
           n.created_at AS "createdAt", n.read_at AS "readAt"
    FROM notifications n JOIN service_requests r ON r.id = n.service_request_id
    WHERE n.recipient_id = ${user.id} AND (${user.role === "Admin"} OR r.customer_id = ${user.id})
    ORDER BY n.created_at DESC, n.id DESC
  `) as NotificationItem[];
}

// New rows and read receipts change these counts. Avoid transferring unchanged history.
export async function getNotificationCounts(user: SessionUser) {
  const [counts] = await getSql()`
    SELECT count(*)::int AS total, count(*) FILTER (WHERE n.read_at IS NULL)::int AS unread
    FROM notifications n JOIN service_requests r ON r.id = n.service_request_id
    WHERE n.recipient_id = ${user.id} AND (${user.role === "Admin"} OR r.customer_id = ${user.id})
  `;
  return counts;
}

// Match both the recipient and the opened request. A retry keeps the original timestamp.
export async function markNotificationRead(user: SessionUser, id: number, requestId: number | null) {
  const [notification] = await getSql()`
    UPDATE notifications n SET read_at = COALESCE(n.read_at, CURRENT_TIMESTAMP)
    FROM service_requests r
    WHERE n.id = ${id} AND n.recipient_id = ${user.id} AND r.id = n.service_request_id
      AND (${requestId}::int IS NULL OR r.id = ${requestId})
      AND (${user.role === "Admin"} OR r.customer_id = ${user.id})
    RETURNING n.id, n.read_at AS "readAt"
  `;
  return notification;
}

// Detect changes even without a notification, such as cancellation or a team rename.
export async function getRequestVersion(user: SessionUser) {
  const admin = user.role === "Admin";
  const [row] = await getSql()`
    SELECT md5(concat_ws(':', count(*), sum(extract(epoch FROM r.updated_at)),
             sum(extract(epoch FROM t.updated_at)),
             CASE WHEN ${admin} THEN sum(extract(epoch FROM p.updated_at)) END,
             CASE WHEN ${admin} THEN (SELECT sum(extract(epoch FROM updated_at)) FROM teams) END
           )) AS version
    FROM service_requests r
    JOIN profiles p ON p.id = r.customer_id
    LEFT JOIN teams t ON t.id = r.team_id
    WHERE ${admin} OR r.customer_id = ${user.id}
  `;
  return row.version as string;
}
