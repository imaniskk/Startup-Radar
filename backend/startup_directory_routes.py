"""Startup Directory job queries, independent of account and search routes."""

from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException


def is_demo_startup(record):
    return (record.get("name") or "").startswith("[DEMO] ") and (
        record.get("description") or ""
    ).startswith("[DEMO] ")


def register_startup_directory_routes(app, client):
    @app.get("/startups/{startup_id}/jobs")
    def get_startup_jobs(startup_id: UUID):
        """Return this startup's visible, open jobs whose deadlines have not passed."""
        try:
            startup = (
                client.table("startup")
                .select("startup_id,name,description")
                .eq("startup_id", str(startup_id))
                .limit(1)
                .execute()
            )
            if not startup.data:
                raise HTTPException(status_code=404, detail="Startup not found or not accessible.")
            jobs = (
                client.table("job_listing")
                .select("job_id,startup_id,title,description,location,status,date_posted,application_url,application_deadline")
                .eq("startup_id", str(startup_id))
                .eq("status", "open")
                .or_("application_deadline.is.null,application_deadline.gt." + datetime.now(timezone.utc).isoformat())
                .order("title")
                .execute()
            )
            return {
                "startup_id": str(startup_id),
                "is_demo": is_demo_startup(startup.data[0]),
                "jobs": jobs.data,
            }
        except HTTPException:
            raise
        except Exception:
            # Keep database errors and connection information out of API responses.
            raise HTTPException(status_code=503, detail="Unable to load jobs. Please try again.") from None
