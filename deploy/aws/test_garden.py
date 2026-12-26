"""課金・通信なしで AWS の制御フローと送信内容を確認する。"""
import contextlib
import io
import json
from pathlib import Path
import runpy
import subprocess
import unittest
from unittest.mock import patch

garden = runpy.run_path(str(Path(__file__).with_name("garden")))["main"].__globals__
APP = {"containerServiceName": garden["SERVICE"], "power": "micro", "scale": 1, "state": "READY",
       "tags": [garden["TAG"]], "url": "https://niwashigoto-app.example.ap-northeast-1.cs.amazonlightsail.com/"}
DB = {"name": garden["DB"], "engine": "mysql", "masterDatabaseName": "gardenjournal",
      "masterUsername": "gardenowner", "publiclyAccessible": False, "state": "available",
      "masterEndpoint": {"address": "db.example.ap-northeast-1.rds.amazonaws.com", "port": 3306},
      "tags": [garden["TAG"]], "relationalDatabaseBundleId": "small_2_0"}
CATALOG = {
    "get-container-service-powers": {"powers": [{"name": "Micro", "isActive": True, "ramSizeInGb": 1, "price": 10}]},
    "get-relational-database-bundles": {"bundles": [{"bundleId": "small_2_0", "isActive": True, "isEncrypted": True,
                                                    "ramSizeInGb": 2, "price": 30}]},
    "get-relational-database-blueprints": {"blueprints": [{"engine": "mysql", "blueprintId": "mysql_8_4",
                                                          "engineVersion": "8.4.3", "isEngineDefault": True}]},
}


class Rehearsal(unittest.TestCase):
    def setUp(self):
        self.calls = []
        self.api = {**CATALOG, "get-container-services": {"containerServices": [APP]},
                    "get-relational-database": {"relationalDatabase": DB},
                    "get-relational-database-master-user-password": {"masterUserPassword": "test-db-password"}}
        self.log = io.StringIO()
        self.stack = contextlib.ExitStack()
        self.addCleanup(self.stack.close)
        enter = self.stack.enter_context
        enter(contextlib.redirect_stdout(self.log))
        enter(patch("subprocess.run", side_effect=self.command))
        enter(patch("time.sleep"))
        enter(patch("sys.stdin.isatty", return_value=True))
        enter(patch("getpass.getpass", side_effect=["test.apps.googleusercontent.com", "test-google-secret"]))

    def command(self, cmd, **kwargs):
        self.calls.append(cmd)
        if cmd[0] == "curl":
            response = "401" if cmd[-1].endswith("/photo") else (
                "https://accounts.google.com/o/oauth2/auth?redirect_uri=" + APP["url"] + "auth/google/callback"
            )
            return subprocess.CompletedProcess(cmd, 0, response)
        if cmd[0] != "aws":
            self.assertIn(cmd[0], ("docker", "bash"))
            return subprocess.CompletedProcess(cmd, 0)
        action = cmd[2]
        if action.startswith("create-"):
            self.assertIn("file:///dev/stdin", cmd)
            self.api[action] = json.loads(kwargs["input"])
        if action == "push-container-image":
            label = cmd[cmd.index("--label") + 1]
            self.api["get-container-images"] = {"containerImages": [{"image": f':{garden["SERVICE"]}.{label}.2'}]}
            return subprocess.CompletedProcess(cmd, 0, "pushed")
        if action == "get-container-service-deployments":
            row = {**self.api["create-container-service-deployment"], "state": "ACTIVE", "version": 3}
            self.api[action] = {"deployments": [row]}
        return subprocess.CompletedProcess(cmd, 0, json.dumps(self.api[action]), "")

    def test_create_and_publish(self):
        with patch("builtins.input", side_effect=["CREATE 123", "DEPLOY 123"]):
            garden["provision"]("123", {}, {})
            garden["publish"]("123", *garden["resources"]())
        self.assertFalse(self.api["create-relational-database"]["publiclyAccessible"])
        self.assertEqual(self.api["create-container-service"]["scale"], 1)
        target = self.api["create-container-service-deployment"]
        self.assertEqual(target["publicEndpoint"]["healthCheck"]["path"], "/up")
        web = target["containers"]["web"]
        self.assertTrue(web["image"].endswith(".2"))
        self.assertEqual(web["environment"]["DB_PASSWORD"], "test-db-password")
        self.assertEqual(web["environment"]["GOOGLE_CLIENT_SECRET"], "test-google-secret")
        self.assertIn(["bash", "deploy/smoke", APP["url"].rstrip("/"), "--direct"], self.calls)
        for field in ("DB_PASSWORD", "APP_KEY", "GOOGLE_CLIENT_SECRET"):
            self.assertNotIn(web["environment"][field], self.log.getvalue() + str(self.calls))

    def test_existing_and_cancel(self):
        garden["provision"]("123", *garden["resources"]())
        with patch("builtins.input", return_value="no"), self.assertRaises(SystemExit):
            garden["provision"]("123", {}, {})
        self.assertFalse(any(cmd[0] == "aws" and cmd[2].startswith("create-") for cmd in self.calls))

    def test_reject_unsafe_target_or_expensive_plan(self):
        for bad in ({"publiclyAccessible": True}, {"tags": []}):
            self.api["get-relational-database"]["relationalDatabase"] = {**DB, **bad}
            with self.assertRaises(SystemExit):
                garden["resources"]()
        self.api["get-relational-database-bundles"] = {"bundles": []}
        with self.assertRaises(SystemExit):
            garden["provision"]("123", {}, {})
        with self.assertRaises(SystemExit):
            garden["origin"]({"url": "https://other.example.com/"})

    def test_redeploy_preserves_app_key(self):
        old = {"GARDEN_PLATFORM": "lightsail", "APP_KEY": "base64:unchanged", "DB_HOST": DB["masterEndpoint"]["address"],
               "GOOGLE_CLIENT_ID": "test.apps.googleusercontent.com", "GOOGLE_CLIENT_SECRET": "previous"}
        app = {**APP, "currentDeployment": {"version": 2, "containers": {"web": {"environment": old}}}}
        with patch("builtins.input", side_effect=["DEPLOY 123", "n"]):
            garden["publish"]("123", app, DB)
        env = self.api["create-container-service-deployment"]["containers"]["web"]["environment"]
        self.assertEqual(env["APP_KEY"], "base64:unchanged")
        self.assertEqual(env["GOOGLE_CLIENT_SECRET"], "previous")

    def test_wrong_google_callback_is_detected(self):
        with self.assertRaisesRegex(SystemExit, "コールバック"):
            garden["verify"]("https://wrong.example.com")


if __name__ == "__main__":
    unittest.main()
