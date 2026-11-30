"""A stand-in for an OpenAI-compatible transcription server (POST /v1/audio/transcriptions).

Parses the multipart body with Python's own email parser (not the plugin's code), checks the
Authorization header when one is required, and answers {"text": "..."} describing what it got.
Usage: mock_stt.py <port> <log.jsonl> [required-key]
"""
import json
import sys
from email.parser import BytesParser
from email.policy import default
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(sys.argv[1])
LOG = sys.argv[2]
KEY = sys.argv[3] if len(sys.argv) > 3 else None


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_POST(self):
        n = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(n)
        if self.path != "/v1/audio/transcriptions":
            return self.reply(404, {"error": {"message": "no such path " + self.path}})
        if KEY and self.headers.get("Authorization") != "Bearer " + KEY:
            return self.reply(401, {"error": {"message": "Incorrect API key provided"}})
        msg = BytesParser(policy=default).parsebytes(b"Content-Type: " + self.headers["Content-Type"].encode() + b"\r\n\r\n" + body)
        fields, file = {}, None
        for part in msg.iter_parts():
            name = part.get_param("name", header="content-disposition")
            if part.get_filename():
                file = {"name": part.get_filename(), "type": part.get_content_type(), "size": len(part.get_payload(decode=True))}
            else:
                fields[name] = part.get_content().strip()
        with open(LOG, "a") as f:
            f.write(json.dumps({"fields": fields, "file": file, "auth": self.headers.get("Authorization")}) + "\n")
        if file is None or file["size"] == 0:
            return self.reply(400, {"error": {"message": "no audio"}})
        marker = file["name"].split("-")[1].split(".")[0]
        self.reply(200, {"text": "piece" + marker})

    def reply(self, code, obj):
        data = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
