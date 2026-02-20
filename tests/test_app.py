import tempfile
import unittest

from app import create_app, init_db


class SalesContentCmsTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.db_path = f"{self.tempdir.name}/test.db"
        self.app = create_app(
            {
                "TESTING": True,
                "DATABASE": self.db_path,
                "SECRET_KEY": "test-secret",
            }
        )
        with self.app.app_context():
            init_db()
        self.client = self.app.test_client()

    def tearDown(self) -> None:
        self.tempdir.cleanup()

    def create_content(self, title: str, content_type: str = "proof_point", tags=None):
        if tags is None:
            tags = ["demo"]
        return self.client.post(
            "/api/content",
            json={
                "content_type": content_type,
                "title": title,
                "summary": "summary",
                "body": "body",
                "persona": "vp engineering",
                "competitor": "",
                "sales_stage": "evaluation",
                "owner": "RevOps",
                "source_url": "",
                "tags": tags,
                "status": "published",
            },
        )

    def test_create_via_ui_and_list(self) -> None:
        response = self.client.post(
            "/content",
            data={
                "content_type": "battle_card",
                "title": "AWS Objection Card",
                "summary": "Useful competitive card",
                "body": "Use these proof points against AWS objections",
                "persona": "director",
                "competitor": "AWS",
                "sales_stage": "discovery",
                "owner": "RevOps Enablement",
                "source_url": "",
                "tags": "aws,competitive",
                "status": "published",
            },
            follow_redirects=True,
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"AWS Objection Card", response.data)

    def test_api_crud(self) -> None:
        create_response = self.create_content("Cost Savings Proof")
        self.assertEqual(create_response.status_code, 201)
        item = create_response.get_json()
        item_id = item["id"]

        get_response = self.client.get(f"/api/content/{item_id}")
        self.assertEqual(get_response.status_code, 200)
        self.assertEqual(get_response.get_json()["title"], "Cost Savings Proof")

        update_response = self.client.put(
            f"/api/content/{item_id}",
            json={"title": "Updated Cost Savings Proof", "status": "archived"},
        )
        self.assertEqual(update_response.status_code, 200)
        self.assertEqual(update_response.get_json()["status"], "archived")

        delete_response = self.client.delete(f"/api/content/{item_id}")
        self.assertEqual(delete_response.status_code, 200)
        self.assertTrue(delete_response.get_json()["deleted"])

    def test_filters_work(self) -> None:
        self.create_content("General Proof Point", content_type="proof_point", tags=["proof", "cloud"])
        self.create_content("GCP Battle Card", content_type="battle_card", tags=["competitive", "gcp"])

        filtered = self.client.get("/api/content?content_type=battle_card")
        self.assertEqual(filtered.status_code, 200)
        self.assertEqual(len(filtered.get_json()), 1)
        self.assertEqual(filtered.get_json()[0]["title"], "GCP Battle Card")

        tag_filtered = self.client.get("/api/content?tag=cloud")
        self.assertEqual(tag_filtered.status_code, 200)
        self.assertEqual(len(tag_filtered.get_json()), 1)
        self.assertEqual(tag_filtered.get_json()[0]["title"], "General Proof Point")


if __name__ == "__main__":
    unittest.main()
