"""Run from api with python -m unittest -v test_assistant."""

import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool

import main


class AssistantTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        self.addCleanup(engine.dispose)
        self.enterContext(patch.object(main, "engine", engine))
        self.enterContext(patch.dict("os.environ", {"SEED_DEMO": "0"}))
        self.client = self.enterContext(TestClient(main.app))
        self.enquiry = {
            "name": "Thandi Mokoena",
            "service": "Deep cleaning",
            "suburb": "Bellville",
            "message": "I need a deep clean on Saturday.",
        }
        response = self.client.post("/api/leads", json=self.enquiry)
        self.assertEqual(response.status_code, 201, response.text)
        self.path = f'/api/leads/{response.json()["id"]}'

    def suggestion(self):
        response = self.client.get(self.path + "/suggestion")
        self.assertEqual(response.status_code, 200, response.text)
        suggestion = response.json()
        self.assertTrue(suggestion["reason"])
        return suggestion

    def test_drafts_a_question_without_changing_the_lead(self):
        before = self.client.get("/api/leads").json()
        suggestion = self.suggestion()
        self.assertEqual(suggestion["action"], "ask_bedrooms")
        self.assertIn("bedrooms", suggestion["draft"])
        self.assertEqual(self.suggestion(), suggestion)
        self.assertEqual(self.client.get("/api/leads").json(), before)

    def test_edited_enquiry_uses_latest_message(self):
        response = self.client.put(
            self.path,
            json={
                **self.enquiry,
                "message": "I have three bedrooms. Please call me after 5.",
            },
        )
        self.assertEqual(response.status_code, 200, response.text)
        suggestion = self.suggestion()
        self.assertEqual(suggestion["action"], "propose_callback")
        self.assertIsNone(suggestion["draft"])

    def test_callback_request_takes_priority_over_missing_bedroom_count(self):
        response = self.client.put(
            self.path, json={**self.enquiry, "message": "Please call me after 5."}
        )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(self.suggestion()["action"], "propose_callback")

    def test_quote_request_asks_for_missing_details_before_review(self):
        for message, action in (
            ("How much for a deep clean?", "ask_bedrooms"),
            ("How much for a deep clean of three bedrooms?", "review_quote"),
        ):
            with self.subTest(message=message):
                response = self.client.put(
                    self.path, json={**self.enquiry, "message": message}
                )
                self.assertEqual(response.status_code, 200, response.text)
                suggestion = self.suggestion()
                self.assertEqual(suggestion["action"], action)
                self.assertTrue(suggestion["draft"])

    def test_unrecognised_service_is_referred_for_review(self):
        response = self.client.put(
            self.path, json={**self.enquiry, "service": "Web design"}
        )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(self.suggestion()["action"], "handoff")

    def test_booked_and_closed_leads_need_no_follow_up(self):
        for stage in ("Booked", "Closed"):
            with self.subTest(stage=stage):
                response = self.client.patch(
                    self.path + "/stage", json={"stage": stage}
                )
                self.assertEqual(response.status_code, 200, response.text)
                suggestion = self.suggestion()
                self.assertEqual(suggestion["action"], "no_action")
                self.assertIsNone(suggestion["draft"])

    def test_unknown_lead_returns_not_found(self):
        response = self.client.get("/api/leads/999/suggestion")
        self.assertEqual(response.status_code, 404, response.text)
