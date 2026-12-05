import os
import sys
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

from fastapi import FastAPI
from pydantic import ValidationError

os.environ.setdefault("SUPABASE_URL", "https://example.supabase.co")
os.environ.setdefault("SUPABASE_KEY", "sb_publishable_test")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from career_chatbot_routes import (
    CareerChatRequest,
    build_gemini_input,
    parse_gemini_response,
    register_career_chatbot_routes,
)


class CareerChatbotTests(unittest.TestCase):
    def test_pasted_context_requires_explicit_consent(self):
        with self.assertRaises(ValidationError):
            CareerChatRequest(message="Give me tips.", context_text="My resume")

        request = CareerChatRequest(
            message="Give me tips.",
            context_text="  My resume  ",
            context_consent=True,
        )
        self.assertEqual(request.context_text, "My resume")
        self.assertIn("My resume", build_gemini_input(request))

    def test_chat_input_does_not_add_unselected_account_or_app_data(self):
        request = CareerChatRequest(message="Find a product role in Boston.")
        prompt = build_gemini_input(request)
        self.assertIn("Current applicant message:", prompt)
        self.assertNotIn("Applicant-provided resume/application text", prompt)
        self.assertIn("Do not assume or request access to their profile", prompt)
        self.assertIn("cannot browse the web", prompt)
        self.assertIn("Do not invent current openings", prompt)

    def test_chatbot_calls_gemini_without_search_tools(self):
        app = FastAPI()
        register_career_chatbot_routes(app, lambda: None)
        endpoint = next(route.endpoint for route in app.routes if route.path == "/career-chatbot/message")
        response = Mock(is_error=False)
        response.json.return_value = {"output_text": "Share a posting and I can offer feedback."}

        with patch.dict(
            os.environ,
            {"GEMINI_API_KEY": "test-key", "GEMINI_MODEL": "gemini-3.5-flash-lite"},
        ), patch("career_chatbot_routes.require_role"), patch(
            "career_chatbot_routes.httpx.post", return_value=response
        ) as post:
            endpoint(CareerChatRequest(message="Find jobs."), account=(None, None))

        payload = post.call_args.kwargs["json"]
        self.assertNotIn("tools", payload)

    def test_response_extracts_unique_http_citations(self):
        result = parse_gemini_response({
            "steps": [{
                "type": "model_output",
                "content": [{
                    "type": "text",
                    "text": "Found a role.",
                    "annotations": [
                        {"type": "url_citation", "title": "Company", "url": "https://example.com/jobs/1"},
                        {"type": "url_citation", "title": "Company", "url": "https://example.com/jobs/1"},
                        {"type": "url_citation", "title": "Unsafe", "url": "javascript:alert(1)"},
                    ],
                }],
            }],
        })
        self.assertEqual(result["reply"], "Found a role.")
        self.assertEqual(result["citations"], [{
            "title": "Company",
            "url": "https://example.com/jobs/1",
        }])


if __name__ == "__main__":
    unittest.main()
