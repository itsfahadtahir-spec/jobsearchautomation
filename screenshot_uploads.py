import json
import re
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path
from uuid import uuid4


MAX_FILES = 8
MAX_FILE_SIZE = 8 * 1024 * 1024
MAX_REQUEST_SIZE = 40 * 1024 * 1024
MAX_NOTE = 600
UPLOAD_ID = re.compile(r"[a-f0-9]{32}\Z")
IMAGE_TYPES = (
    (b"\x89PNG\r\n\x1a\n", "png", "image/png"),
    (b"\xff\xd8\xff", "jpg", "image/jpeg"),
)


class UploadInputError(ValueError):
    pass


def image_type(body):
    for magic, extension, mime in IMAGE_TYPES:
        if body.startswith(magic):
            return extension, mime
    if len(body) >= 12 and body.startswith(b"RIFF") and body[8:12] == b"WEBP":
        return "webp", "image/webp"
    raise UploadInputError("Only PNG, JPEG, or WebP screenshots can be uploaded.")


def clean_note(value):
    if not isinstance(value, str):
        raise UploadInputError("The note is not valid.")
    note = " ".join(value.split())
    if len(note) > MAX_NOTE:
        raise UploadInputError("Keep the note under 600 characters.")
    if any(ord(character) < 32 for character in note):
        raise UploadInputError("The note is not valid.")
    return note


class ScreenshotUploads:
    def __init__(self, database):
        self.path = Path(database)
        self.directory = self.path.parent / "screenshot-uploads"

    def connect(self):
        self.path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        db = sqlite3.connect(self.path)
        db.execute("""
            CREATE TABLE IF NOT EXISTS uploads (
                id TEXT PRIMARY KEY,
                batch_id TEXT NOT NULL,
                at TEXT NOT NULL,
                note TEXT NOT NULL,
                original_name TEXT NOT NULL,
                filename TEXT NOT NULL,
                mime TEXT NOT NULL,
                size INTEGER NOT NULL,
                sha256 TEXT NOT NULL
            )
        """)
        return db

    def row_public(self, row):
        return {
            "id": row["id"], "batch_id": row["batch_id"], "at": row["at"], "note": row["note"],
            "original_name": row["original_name"], "url": "/screenshot-upload/" + row["id"],
            "mime": row["mime"], "size": row["size"], "sha256": row["sha256"],
        }

    def list(self):
        with closing(self.connect()) as db:
            db.row_factory = sqlite3.Row
            rows = db.execute("""
                SELECT id, batch_id, at, note, original_name, filename, mime, size, sha256
                FROM uploads ORDER BY at DESC, rowid DESC LIMIT 100
            """).fetchall()
        return {"uploads": [self.row_public(dict(row)) for row in rows]}

    def save(self, note, files):
        note = clean_note(note)
        if not files or len(files) > MAX_FILES:
            raise UploadInputError("Choose between 1 and 8 screenshots.")
        if self.directory.is_symlink():
            raise OSError("Unsafe upload directory")
        self.directory.mkdir(mode=0o700, parents=True, exist_ok=True)
        batch_id = uuid4().hex
        written = []
        rows = []
        try:
            for original_name, body in files:
                if not isinstance(original_name, str) or not isinstance(body, bytes):
                    raise UploadInputError("The upload is not valid.")
                if not body or len(body) > MAX_FILE_SIZE:
                    raise UploadInputError("Each screenshot must be an image under 8 MB.")
                extension, mime = image_type(body)
                upload_id = uuid4().hex
                filename = upload_id + "." + extension
                path = self.directory / filename
                with path.open("xb") as output:
                    output.write(body)
                path.chmod(0o600)
                written.append(path)
                rows.append({
                    "id": upload_id, "batch_id": batch_id, "at": datetime.now(timezone.utc).isoformat(),
                    "note": note, "original_name": Path(original_name).name[:180] or "screenshot." + extension,
                    "filename": filename, "mime": mime, "size": len(body), "sha256": sha256(body).hexdigest(),
                })
            with closing(self.connect()) as db, db:
                db.executemany("""
                    INSERT INTO uploads(id, batch_id, at, note, original_name, filename, mime, size, sha256)
                    VALUES (:id, :batch_id, :at, :note, :original_name, :filename, :mime, :size, :sha256)
                """, rows)
        except Exception:
            for path in written:
                try:
                    path.unlink()
                except FileNotFoundError:
                    pass
            raise
        return {"saved": len(rows), "batch_id": batch_id, "uploads": [self.row_public(row) for row in rows]}

    def delete(self, upload_id):
        if not UPLOAD_ID.fullmatch(upload_id or ""):
            raise UploadInputError("That upload is not valid.")
        with closing(self.connect()) as db, db:
            db.row_factory = sqlite3.Row
            row = db.execute("SELECT filename FROM uploads WHERE id = ?", (upload_id,)).fetchone()
            if not row:
                return False
            db.execute("DELETE FROM uploads WHERE id = ?", (upload_id,))
        try:
            target = self.directory / row["filename"]
            if not target.is_symlink():
                target.unlink()
        except FileNotFoundError:
            pass
        return True

    def image(self, upload_id):
        if not UPLOAD_ID.fullmatch(upload_id or ""):
            raise FileNotFoundError
        with closing(self.connect()) as db:
            db.row_factory = sqlite3.Row
            row = db.execute("SELECT filename, mime, size FROM uploads WHERE id = ?", (upload_id,)).fetchone()
        if not row:
            raise FileNotFoundError
        path = self.directory / row["filename"]
        if self.directory.is_symlink() or path.is_symlink() or not path.is_file():
            raise FileNotFoundError
        with path.open("rb") as stream:
            body = stream.read(MAX_FILE_SIZE + 1)
        if len(body) != row["size"] or len(body) > MAX_FILE_SIZE:
            raise FileNotFoundError
        return row["mime"], body


def multipart_upload(environ):
    content_type = environ.get("CONTENT_TYPE", "")
    if not content_type.startswith("multipart/form-data"):
        raise UploadInputError("Use the screenshot upload box.")
    try:
        length = int(environ.get("CONTENT_LENGTH") or "0")
    except ValueError:
        length = 0
    if not 0 < length <= MAX_REQUEST_SIZE:
        raise UploadInputError("The upload is too large.")
    import cgi
    form = cgi.FieldStorage(fp=environ["wsgi.input"], environ=environ, keep_blank_values=True)
    note = form.getfirst("note", "")
    files = []
    for key in ("images", "image", "files", "file"):
        if key not in form:
            continue
        fields = form[key]
        if not isinstance(fields, list):
            fields = [fields]
        for field in fields:
            if not getattr(field, "filename", ""):
                continue
            body = field.file.read(MAX_FILE_SIZE + 1)
            files.append((field.filename, body))
    return note, files


def response_json(data):
    return json.dumps(data, ensure_ascii=False).encode()
