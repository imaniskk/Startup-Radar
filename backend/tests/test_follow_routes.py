import os
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock
from uuid import uuid4

from fastapi import FastAPI
from fastapi.testclient import TestClient
from postgrest.exceptions import APIError

os.environ.setdefault("SUPABASE_URL", "https://example.supabase.co")
os.environ.setdefault("SUPABASE_KEY", "sb_publishable_test")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import account_routes
from account_routes import register_account_routes


class FollowRouteTests(unittest.TestCase):
    def setUp(self):
        self.follower_id = uuid4()
        self.profile_id = uuid4()
        self.query = MagicMock()
        for method in ("select", "eq", "insert", "delete", "order"):
            getattr(self.query, method).return_value = self.query
        self.query.execute.return_value = SimpleNamespace(data=[])
        self.client_db = MagicMock()
        self.client_db.table.return_value = self.query
        self.public_db = MagicMock()
        self.public_db.rpc.return_value.execute.return_value = SimpleNamespace(data=[{
            "followers_count": 4,
            "following_count": 2,
        }])
        account_routes.supabase = self.public_db

        app = FastAPI()
        register_account_routes(
            app,
            lambda: (self.client_db, SimpleNamespace(id=self.follower_id)),
        )
        self.http = TestClient(app)

    def test_public_profile_counts_use_the_aggregate_function(self):
        response = self.http.get(f"/profiles/{self.profile_id}/follow-counts")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"followers_count": 4, "following_count": 2})
        self.public_db.rpc.assert_called_once_with(
            "profile_follow_counts", {"profile_id": str(self.profile_id)}
        )

    def test_follow_status_is_scoped_to_the_signed_in_user(self):
        self.query.execute.return_value = SimpleNamespace(data=[{"followed_id": str(self.profile_id)}])

        response = self.http.get(f"/account/follows/{self.profile_id}")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"following": True})
        self.client_db.table.assert_called_once_with("profile_follow")
        self.query.eq.assert_any_call("follower_id", str(self.follower_id))
        self.query.eq.assert_any_call("followed_id", str(self.profile_id))

    def test_follow_is_idempotent_and_uses_the_authenticated_id(self):
        response = self.http.put(f"/account/follows/{self.profile_id}")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"following": True})
        self.client_db.table.assert_called_once_with("profile_follow")
        self.query.insert.assert_called_once_with({
            "follower_id": str(self.follower_id),
            "followed_id": str(self.profile_id),
        })

    def test_duplicate_follow_is_successful(self):
        self.query.execute.side_effect = APIError({
            "code": "23505", "message": "duplicate", "details": "", "hint": "",
        })

        response = self.http.put(f"/account/follows/{self.profile_id}")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"following": True})

    def test_missing_profile_foreign_key_is_reported_as_not_found(self):
        self.query.execute.side_effect = APIError({
            "code": "23503", "message": "foreign key failure", "details": "", "hint": "",
        })

        response = self.http.put(f"/account/follows/{self.profile_id}")

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["detail"], "Profile not found.")

    def test_unfollow_is_scoped_to_the_authenticated_id(self):
        response = self.http.delete(f"/account/follows/{self.profile_id}")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"following": False})
        self.query.eq.assert_any_call("follower_id", str(self.follower_id))
        self.query.eq.assert_any_call("followed_id", str(self.profile_id))

    def test_following_yourself_is_rejected(self):
        response = self.http.put(f"/account/follows/{self.follower_id}")

        self.assertEqual(response.status_code, 400)
        self.query.insert.assert_not_called()


if __name__ == "__main__":
    unittest.main()
