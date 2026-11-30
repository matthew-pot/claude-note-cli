#!/usr/bin/env python3
"""Messages API stand-in that drives the agent's tools. The last user text decides:
  "EDIT:<path>|<old>|<new>"  a Read tool call, then an Edit tool call, then "EDITED <path>";
  "BASH:<command>"           a Bash tool call, then "RAN";
  "SLOW"                     starts a reply and never finishes it (for interrupting);
  anything else              "REPLY:<text>".
Logs every request as one JSON line.

usage: mock_tools.py PORT LOGFILE
"""
import json
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(sys.argv[1])
LOG = sys.argv[2]
REPLY = sys.argv[3] if len(sys.argv) > 3 else "MOCK-OK"


def sse(event, data):
    return f"event: {event}\ndata: {json.dumps(data)}\n\n".encode()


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
                "shape": [[m.get("role")] + ([p.get("type") + (":" + p.get("text", "")[:20] if p.get("type") == "text" else "") for p in m["content"]] if isinstance(m.get("content"), list) else ["str:" + str(m.get("content"))[:20]]) for m in (body or {}).get("messages", [])],
                "user_texts": [part.get("text") if isinstance(part, dict) else part
                               for m in (body or {}).get("messages", []) if m.get("role") == "user"
                               for part in (m.get("content") if isinstance(m.get("content"), list) else [m.get("content")])
                               if (isinstance(part, str)) or (isinstance(part, dict) and part.get("type") == "text" and not part.get("text", "").startswith("<"))],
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
        msgs = body.get("messages", [])
        # Claude Code merges consecutive messages of one role, so the order of parts is not a
        # reliable clock. Each prompt occurrence k gets its own tool IDs; the step is read from
        # which of those IDs already have results.
        prompts = []
        result_ids = set()
        for m in msgs:
            if m.get("role") != "user":
                continue
            c = m.get("content")
            parts = c if isinstance(c, list) else [{"type": "text", "text": c}]
            for part in parts:
                if part.get("type") == "tool_result":
                    result_ids.add(part.get("tool_use_id"))
                elif part.get("type") == "text" and not part.get("text", "").startswith("<"):
                    prompts.append(part["text"])
        first_text = prompts[-1] if prompts else ""
        k = len(prompts)
        rid = lambda name: f"toolu_{name}_{k}"
        blocks = []
        if first_text.startswith("EDIT:"):
            path, old, new = first_text[5:].split("|", 2)
            if rid("read") not in result_ids:
                blocks = [{"type": "tool_use", "id": rid("read"), "name": "Read", "input": {"file_path": path}}]
            elif rid("edit") not in result_ids:
                blocks = [{"type": "tool_use", "id": rid("edit"), "name": "Edit", "input": {"file_path": path, "old_string": old, "new_string": new}}]
            else:
                blocks = [{"type": "text", "text": "EDITED " + path}]
        elif first_text.startswith("BASH:"):
            if rid("bash") not in result_ids:
                blocks = [{"type": "tool_use", "id": rid("bash"), "name": "Bash", "input": {"command": first_text[5:], "description": "probe"}}]
            else:
                blocks = [{"type": "text", "text": "RAN"}]
        elif first_text.startswith("SLOW"):
            # starts answering, then waits: the client interrupts
            self.send_response(200)
            self.send_header("content-type", "text/event-stream")
            self.end_headers()
            self.wfile.write(sse("message_start", {"type": "message_start", "message": {
                "id": "msg_slow", "type": "message", "role": "assistant", "model": model, "content": [],
                "stop_reason": None, "stop_sequence": None, "usage": {"input_tokens": 10, "output_tokens": 0}}}))
            self.wfile.write(sse("content_block_start", {"type": "content_block_start", "index": 0, "content_block": {"type": "text", "text": ""}}))
            self.wfile.write(sse("content_block_delta", {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": "thinking slowly"}}))
            self.wfile.flush()
            import time
            try:
                for _ in range(300):
                    time.sleep(0.1)
                    self.wfile.write(b": keep\n\n")
                    self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError):
                pass
            return
        else:
            blocks = [{"type": "text", "text": "REPLY:" + first_text}]
        stop = "tool_use" if blocks[0]["type"] == "tool_use" else "end_turn"
        self.send_response(200)
        self.send_header("content-type", "text/event-stream")
        self.end_headers()
        w = self.wfile.write
        w(sse("message_start", {"type": "message_start", "message": {
            "id": "msg_mock", "type": "message", "role": "assistant", "model": model, "content": [],
            "stop_reason": None, "stop_sequence": None, "usage": {"input_tokens": 10, "output_tokens": 0}}}))
        for i, b in enumerate(blocks):
            if b["type"] == "text":
                w(sse("content_block_start", {"type": "content_block_start", "index": i, "content_block": {"type": "text", "text": ""}}))
                w(sse("content_block_delta", {"type": "content_block_delta", "index": i, "delta": {"type": "text_delta", "text": b["text"]}}))
            else:
                w(sse("content_block_start", {"type": "content_block_start", "index": i, "content_block": {"type": "tool_use", "id": b["id"], "name": b["name"], "input": {}}}))
                w(sse("content_block_delta", {"type": "content_block_delta", "index": i, "delta": {"type": "input_json_delta", "partial_json": json.dumps(b["input"])}}))
            w(sse("content_block_stop", {"type": "content_block_stop", "index": i}))
        w(sse("message_delta", {"type": "message_delta", "delta": {"stop_reason": stop, "stop_sequence": None}, "usage": {"output_tokens": 3}}))
        w(sse("message_stop", {"type": "message_stop"}))
        self.wfile.flush()


ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
