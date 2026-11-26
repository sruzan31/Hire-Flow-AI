#!/usr/bin/env python3
"""
Hire Flow AI - Production HTTP Microservice for Resume Parsing
Exposes GET /health and POST /parse for Render deployment.
Uses Python standard library ThreadingHTTPServer so no extra web framework dependencies are required.
"""

import json
import os
import tempfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from parser import parse_document


MAX_RESUME_SIZE_MB = max(1, int(os.environ.get("MAX_RESUME_SIZE_MB", "10")))
MAX_UPLOAD_BYTES = MAX_RESUME_SIZE_MB * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx"}


class ResumeParserHandler(BaseHTTPRequestHandler):
    def _send_json(self, status_code: int, payload: dict) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        if self.path in ("/", "/health"):
            self._send_json(
                200,
                {
                    "success": True,
                    "status": "healthy",
                    "service": "Hire Flow AI Resume Parser",
                    "version": "2.0.0",
                    "maxUploadMb": MAX_RESUME_SIZE_MB,
                },
            )
            return
        self._send_json(404, {"success": False, "error": "Not found"})

    def do_POST(self) -> None:
        if self.path != "/parse":
            self._send_json(404, {"success": False, "error": "Not found"})
            return

        raw_length = self.headers.get("Content-Length")
        if raw_length is None:
            self._send_json(411, {"success": False, "error": "Content-Length header is required"})
            return

        try:
            content_length = int(raw_length)
        except ValueError:
            self._send_json(400, {"success": False, "error": "Invalid Content-Length header"})
            return

        if content_length <= 0:
            self._send_json(400, {"success": False, "error": "Empty request body"})
            return

        if content_length > MAX_UPLOAD_BYTES:
            self._send_json(
                413,
                {
                    "success": False,
                    "error": f"Uploaded file exceeds maximum allowed size of {MAX_RESUME_SIZE_MB} MB",
                },
            )
            return

        filename = os.path.basename(self.headers.get("X-Filename", "resume.pdf"))
        _, ext = os.path.splitext(filename)
        if ext.lower() not in ALLOWED_EXTENSIONS:
            self._send_json(
                400,
                {
                    "success": False,
                    "error": f"Unsupported file extension '{ext or 'none'}'. Permitted formats: .pdf, .doc, .docx",
                },
            )
            return

        raw_bytes = self.rfile.read(content_length)
        if len(raw_bytes) != content_length:
            self._send_json(400, {"success": False, "error": "Incomplete request body"})
            return

        tmp_path = None
        try:
            with tempfile.NamedTemporaryFile(delete=False, suffix=ext.lower()) as tmp:
                tmp.write(raw_bytes)
                tmp_path = tmp.name

            result = parse_document(tmp_path)
            result["filename"] = filename
            self._send_json(200, result)
        except Exception as exc:
            self._send_json(500, {"success": False, "error": str(exc)})
        finally:
            if tmp_path and os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass

    def log_message(self, format: str, *args) -> None:
        print(f"[resume-parser] {self.address_string()} - {format % args}")


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer(("0.0.0.0", port), ResumeParserHandler)
    print(f"Hire Flow AI Resume Parser listening on 0.0.0.0:{port}")
    server.serve_forever()
