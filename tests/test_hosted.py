import unittest
from base64 import b64encode
from unittest.mock import Mock

from hosted import private_workspace


class PrivateWorkspaceTest(unittest.TestCase):
    origin = "https://workspace.example"
    username = "owner"
    password = "fixture-pass-not-for-production"

    def setUp(self):
        self.route = Mock(side_effect=self.private_response)
        self.app = private_workspace(self.route, self.username, self.password, self.origin)

    def private_response(self, environ, start_response):
        start_response("200 OK", [("Content-Type", "text/plain"), ("Cache-Control", "public")])
        return [b"" if environ["REQUEST_METHOD"] == "HEAD" else b"private"]

    def request(self, path, method="GET", credentials=None, origin=None):
        environ = {"PATH_INFO": path, "REQUEST_METHOD": method}
        if credentials is not None:
            environ["HTTP_AUTHORIZATION"] = "Basic " + b64encode(credentials.encode()).decode()
        if origin is not None:
            environ["HTTP_ORIGIN"] = origin
        response = Mock()
        body = b"".join(self.app(environ, response))
        status, headers, *_ = response.call_args.args
        return status, dict(headers), body

    def test_read_paths_including_evidence_and_static_files_require_auth(self):
        for path in ("/", "/api/tracker", "/api/design-log", "/confirmation/example.png",
                     "/voice-media/draft.png", "/design-evidence/example.png", "/app.js"):
            with self.subTest(path=path):
                status, headers, body = self.request(path, "HEAD")
                self.assertEqual((status, body), ("401 Unauthorized", b""))
                self.assertTrue(headers["WWW-Authenticate"].startswith("Basic "))
                self.assertEqual(headers["Cache-Control"], "no-store")
        self.assertEqual(self.request("/", credentials=f"{self.username}:wrong")[0], "401 Unauthorized")
        self.route.assert_not_called()

    def test_write_routes_require_auth_and_the_exact_origin(self):
        credentials = f"{self.username}:{self.password}"
        for path in ("/api/progress", "/api/email-outreach", "/api/community-planning", "/api/screenshot-uploads", "/api/data-sync"):
            with self.subTest(path=path):
                self.assertEqual(self.request(path, "POST", origin=self.origin)[0], "401 Unauthorized")
                self.assertEqual(self.request(path, "POST", credentials)[0], "403 Forbidden")
                self.assertEqual(self.request(path, "POST", credentials, self.origin + ".other.test")[0],
                                 "403 Forbidden")
                status, headers, body = self.request(path, "POST", credentials, self.origin)
                self.assertEqual((status, body), ("200 OK", b"private"))
                self.assertEqual(headers["Cache-Control"], "no-store")
                self.assertEqual(headers["X-Frame-Options"], "DENY")
        self.assertEqual(self.route.call_count, 5)

    def test_health_check_has_no_workspace_data(self):
        self.assertEqual(self.request("/healthz")[::2], ("200 OK", b"OK"))
        self.assertEqual(self.request("/healthz", "POST")[0], "401 Unauthorized")
        self.route.assert_not_called()

    def test_incomplete_configuration_does_not_start(self):
        for config in (("", self.password, self.origin), (self.username, "", self.origin),
                       (self.username, "short", self.origin), (self.username, self.password, ""),
                       (self.username, self.password, "http://workspace.example"),
                       (self.username, self.password, "https://embedded@workspace.example"),
                       (self.username, self.password, self.origin + "/path")):
            with self.subTest(config=config):
                with self.assertRaises(ValueError):
                    private_workspace(self.route, *config)
