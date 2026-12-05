import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { apiRequest } from "../lib/api";
import "./NotificationBell.css";

export default function NotificationBell() {
  const { session } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState("");
  const panelRef = useRef(null);

  async function refresh() {
    if (!session?.access_token) return;
    try {
      const [list, count] = await Promise.all([
        apiRequest("/notifications", { token: session.access_token }),
        apiRequest("/notifications/unread-count", { token: session.access_token }),
      ]);
      setItems(list);
      setUnread(count.count || 0);
      setError("");
    } catch (failure) {
      setError(failure.message);
    }
  }

  useEffect(() => {
    if (!session?.access_token) return undefined;
    refresh();
    const id = setInterval(refresh, 30000);
    return () => clearInterval(id);
  }, [session?.access_token]);

  useEffect(() => {
    function onClick(event) {
      if (panelRef.current && !panelRef.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function onOpen() {
    setOpen((value) => !value);
    if (!open) await refresh();
  }

  async function markRead(notification) {
    if (notification.read_at || !session?.access_token) return;
    try {
      const updated = await apiRequest(`/notifications/${notification.notification_id}/read`, {
        token: session.access_token,
        method: "PATCH",
      });
      setItems((current) =>
        current.map((item) =>
          item.notification_id === updated.notification_id ? updated : item
        )
      );
      setUnread((count) => Math.max(0, count - 1));
    } catch (failure) {
      setError(failure.message);
    }
  }

  async function markAllRead() {
    if (!session?.access_token || unread === 0) return;
    try {
      await apiRequest("/notifications/read-all", {
        token: session.access_token,
        method: "POST",
      });
      setItems((current) =>
        current.map((item) => ({
          ...item,
          read_at: item.read_at || new Date().toISOString(),
        }))
      );
      setUnread(0);
    } catch (failure) {
      setError(failure.message);
    }
  }

  if (!session?.access_token) return null;

  return (
    <div className="notification-bell" ref={panelRef}>
      <button
        type="button"
        className="account-button account-button-secondary notification-bell-button"
        onClick={onOpen}
        aria-expanded={open}
        aria-label={unread ? `${unread} unread notifications` : "Notifications"}
      >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
      {unread > 0 ? <span className="notification-badge">{unread > 9 ? "9+" : unread}</span> : null}
      </button>
      {open && (
        <div className="notification-panel" role="menu">
          <div className="notification-panel-header">
            <strong>Notifications</strong>
            <button type="button" className="text-button" onClick={markAllRead} disabled={!unread}>
              Mark all read
            </button>
          </div>
          {error && <p className="notification-error" role="alert">{error}</p>}
          {!items.length && <p className="notification-empty">No notifications yet.</p>}
          <ul className="notification-list">
            {items.map((item) => (
              <li key={item.notification_id} className={item.read_at ? "is-read" : "is-unread"}>
                <Link
                  to={item.link || "/account"}
                  onClick={() => {
                    markRead(item);
                    setOpen(false);
                  }}
                >
                  <span className="notification-title">{item.title}</span>
                  {item.body ? <span className="notification-body">{item.body}</span> : null}
                  <span className="notification-time">
                    {new Date(item.created_at).toLocaleString(undefined, {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}