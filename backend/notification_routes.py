from uuid import UUID

from fastapi import Depends, HTTPException
from httpx import HTTPError
from postgrest.exceptions import APIError

from database import supabase

def execute(query, message="Unable to load notifications. Please try again."):
    try:
        return query.execute().data
    except (APIError, HTTPError):
        raise HTTPException(503, message) from None

def create_notification(client, *, user_id, type, title, body=None, link=None):
    try:
        return client.rpc(
            "radar_create_notification",
            {
                "p_user_id": str(user_id),
                "p_type": type,
                "p_title": title,
                "p_body": body,
                "p_link": link,
            },
        ).execute().data
    except (APIError, HTTPError):
        return None

def register_notification_routes(app, authenticated_account):
    @app.get("/notifications")
    def list_notifications(account=Depends(authenticated_account)):
        client, user = account
        return execute(
            client.table("notification")
            .select("*")
            .eq("user_id", str(user.id))
            .order("created_at", desc=True)
            .limit(30)
        )
    @app.get("/notifications/unread-count")
    def unread_count(account=Depends(authenticated_account)):
        client, user = account
        rows = execute(
            client.table("notification")
            .select("notification_id")
            .eq("user_id", str(user.id))
            .is_("read_at", "null")
        )
        return {"count": len(rows or [])}
    @app.patch("/notifications/{notification_id}/read")
    def mark_read(notification_id: UUID, account=Depends(authenticated_account)):
        client, user = account
        from datetime import datetime, timezone
        rows = execute(
            client.table("notification")
            .update({"read_at": datetime.now(timezone.utc).isoformat()})
            .eq("notification_id", str(notification_id))
            .eq("user_id", str(user.id))
            .is_("read_at", "null")
        )
        if not rows:
            # already read or missing — reload
            existing = execute(
                client.table("notification")
                .select("*")
                .eq("notification_id", str(notification_id))
                .eq("user_id", str(user.id))
            )
            if not existing:
                raise HTTPException(404, "Notification not found.")
            return existing[0]
        return rows[0]
    @app.post("/notifications/read-all")
    def mark_all_read(account=Depends(authenticated_account)):
        client, user = account
        from datetime import datetime, timezone
        execute(
            client.table("notification")
            .update({"read_at": datetime.now(timezone.utc).isoformat()})
            .eq("user_id", str(user.id))
            .is_("read_at", "null")
        )
        return {"ok": True}