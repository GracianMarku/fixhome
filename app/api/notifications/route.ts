import { authorize } from "@/lib/auth";
import { accessError, apiError, privateHeaders } from "@/lib/customer-api";
import { getNotificationCounts, getRequestVersion, listNotifications } from "@/lib/notifications";

// Ordinary reads return the full history. Polls can send their previous counts.
export async function GET(request: Request) {
  const access = await authorize();
  if (!access.user) return accessError(access.status);
  const user = access.user;
  const identity = `${user.id}:${user.role}`;

  try {
    const [counts, requestVersion] = await Promise.all([
      getNotificationCounts(user),
      request.headers.get("X-Sync-Requests") === "1" ? getRequestVersion(user) : null,
    ]);
    const version = `${identity}:${counts.total}:${counts.unread}`;
    const unchanged = request.headers.get("X-Notification-Version") === version;
    const notifications = unchanged ? undefined : await listNotifications(user);
    const unreadCount = notifications?.filter(item => !item.readAt).length ?? counts.unread;
    return Response.json({ identity, notifications, unreadCount, version, requestVersion }, { headers: privateHeaders });
  } catch {
    return apiError(500, "Njoftimet nuk u ngarkuan. Provoni përsëri.");
  }
}
