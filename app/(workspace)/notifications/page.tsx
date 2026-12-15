import { requireWorkspaceUser } from "../workspace-access";
import { NotificationHistory } from "./notification-center";

// Require a valid workspace session even when opening history directly.
export default async function NotificationsPage() {
  await requireWorkspaceUser();
  return <NotificationHistory />;
}
