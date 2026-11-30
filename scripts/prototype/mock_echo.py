#!/usr/bin/env python3
"""Messages API stand-in that answers with the last user text (REPLY:<text>) and logs every user text it was sent.

usage: mock_messages.py PORT LOGFILE [REPLY]
"""
import json
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(sys.argv[1])
LOG = sys.argv[2]
REPLY = sys.argv[3] if len(sys.argv) > 3 else "MOCK-OK"


def sse(event, data):
    return f"event: {event}\ndata: {json.dumps(data)}\n\n".encode()


def user_texts(body):
    out = []
    for m in (body or {}).get("messages", []):
        if m.get("role") != "user":
            continue
        c = m.get("content")
        if isinstance(c, str):
            out.append(c)
        else:
            for part in c or []:
                if part.get("type") == "text" and not part.get("text", "").startswith("<"):
                    out.append(part["text"])
    return out


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _log(self, body):
        with open(LOG, "a") as f:
            f.write(json.dumps({
                "port": PORT, "method": self.command, "path": self.path,
                "auth": self.headers.get("authorization"),
                "x_api_key": self.headers.get("x-api-key"),
                "model": (body or {}).get("model"),
                "user_texts": user_texts(body),
            }) + "\n")

    def do_GET(self):
        self._log(None)
        if self.path.startswith("/v1/models"):
            out = json.dumps({"data": [{"id": "mock-model", "type": "model", "display_name": "Mock"}], "has_more": False}).encode()
            self.send_response(200)
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(out)))
            self.end_headers()
            self.wfile.write(out)
            return
        self.send_response(404)
        self.end_headers()

    def do_HEAD(self):
        self.send_response(200)
        self.end_headers()

    def do_POST(self):
        n = int(self.headers.get("content-length") or 0)
        raw = self.rfile.read(n) if n else b"{}"
        try:
            body = json.loads(raw)
        except ValueError:
            body = {}
        self._log(body)
        if "count_tokens" in self.path:
            out = b'{"input_tokens": 10}'
            self.send_response(200)
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(out)))
            self.end_headers()
            self.wfile.write(out)
            return
        model = body.get("model", "mock")
        texts = user_texts(body)
        global REPLY
        REPLY = "REPLY:" + (texts[-1] if texts else "")
        usage = {"input_tokens": 10, "output_tokens": 3}
        if not body.get("stream"):
            out = json.dumps({"id": "msg_mock", "type": "message", "role": "assistant", "model": model,
                              "content": [{"type": "text", "text": REPLY}], "stop_reason": "end_turn",
                              "stop_sequence": None, "usage": usage}).encode()
            self.send_response(200)
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(out)))
            self.end_headers()
            self.wfile.write(out)
            return
        self.send_response(200)
        self.send_header("content-type", "text/event-stream")
        self.end_headers()
        w = self.wfile.write
        w(sse("message_start", {"type": "message_start", "message": {
            "id": "msg_mock", "type": "message", "role": "assistant", "model": model, "content": [],
            "stop_reason": None, "stop_sequence": None, "usage": {"input_tokens": 10, "output_tokens": 0}}}))
        w(sse("content_block_start", {"type": "content_block_start", "index": 0, "content_block": {"type": "text", "text": ""}}))
        w(sse("content_block_delta", {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": REPLY}}))
        w(sse("content_block_stop", {"type": "content_block_stop", "index": 0}))
        w(sse("message_delta", {"type": "message_delta", "delta": {"stop_reason": "end_turn", "stop_sequence": None}, "usage": {"output_tokens": 3}}))
        w(sse("message_stop", {"type": "message_stop"}))
        self.wfile.flush()


ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
