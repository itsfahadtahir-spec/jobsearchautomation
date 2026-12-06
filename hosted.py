import os
import re
from base64 import b64encode
from hashlib import sha256
from hmac import compare_digest
from pathlib import Path
from urllib.parse import urlsplit

from tracker import application as workspace


def private_workspace(app, username, password, origin):
    url = urlsplit(origin)
    if (not re.fullmatch(r"[A-Za-z0-9_.-]+", username)
            or not re.fullmatch(r"[\x21-\x7e]{24,}", password)
            or url.scheme != "https" or not url.hostname
            or url.username is not None or url.password is not None
            or origin != "https://" + url.netloc):
        raise ValueError("Set the workspace credentials and its exact HTTPS origin.")
    credential = b64encode(f"{username}:{password}".encode())
    expected = sha256(credential).digest()
    secure_headers = [
        ("Cache-Control", "no-store"),
        ("Strict-Transport-Security", "max-age=31536000"),
        ("X-Frame-Options", "DENY"),
    ]

    def respond(start_response, method, status, body, extra=()):
        start_response(status, [*secure_headers, *extra,
                                ("Content-Type", "text/plain; charset=utf-8"), ("Content-Length", str(len(body)))])
        return [b"" if method == "HEAD" else body]

    def application(environ, start_response):
        method = environ["REQUEST_METHOD"]
        if environ.get("PATH_INFO") == "/healthz" and method in {"GET", "HEAD"}:
            return respond(start_response, method, "200 OK", b"OK")
        scheme, _, supplied = environ.get("HTTP_AUTHORIZATION", "").partition(" ")
        if scheme.lower() != "basic" or not compare_digest(sha256(supplied.encode()).digest(), expected):
            return respond(start_response, method, "401 Unauthorized", b"Sign in to continue.", [
                ("WWW-Authenticate", 'Basic realm="Private Workspace", charset="UTF-8"'),
            ])
        if method not in {"GET", "HEAD"} and environ.get("HTTP_ORIGIN") != origin:
            return respond(start_response, method, "403 Forbidden", b"Open the workspace to save changes.")

        def start_private(status, headers, exc_info=None):
            return start_response(status, [
                *[(key, value) for key, value in headers if key.lower() != "cache-control"], *secure_headers,
            ], exc_info)

        return app(environ, start_private)

    return application


def main():
    from waitress import serve

    mount = Path(os.environ.get("WORKSPACE_HOSTED_VOLUME", "/data"))
    if not mount.is_mount():
        raise SystemExit("The workspace requires a mounted persistent volume.")
    try:
        app = private_workspace(workspace, os.environ.get("WORKSPACE_AUTH_USER", ""),
                                os.environ.get("WORKSPACE_AUTH_PASSWORD", ""),
                                os.environ.get("WORKSPACE_PUBLIC_ORIGIN", ""))
    except ValueError as error:
        raise SystemExit(str(error)) from None
    os.umask(0o077)
    serve(app, host="0.0.0.0", port=int(os.environ.get("PORT", "8080")))


if __name__ == "__main__":
    main()
