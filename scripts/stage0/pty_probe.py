#!/usr/bin/env python3
"""Run a program in a pseudo-terminal, type lines into it at given times, and stop after a deadline.

usage: pty_probe.py SECONDS 'step1|step2|...' -- program args...
Each step is "delay:text"; text is sent followed by carriage return. "\\e" sends Escape.
Prints the tail of the screen output (ANSI stripped) at the end.
"""
import os
import pty
import re
import select
import signal
import sys
import time

secs = float(sys.argv[1])
steps = [s.split(":", 1) for s in sys.argv[2].split("|") if s]
argv = sys.argv[sys.argv.index("--") + 1:]
pid, fd = pty.fork()
if pid == 0:
    os.execvpe(argv[0], argv, os.environ)
import fcntl, struct, termios
fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", 40, 120, 0, 0))
buf = b""
start = time.time()
queue = [(float(d), t) for d, t in steps]
while time.time() - start < secs:
    r, _, _ = select.select([fd], [], [], 0.1)
    if r:
        try:
            data = os.read(fd, 65536)
        except OSError:
            break
        if not data:
            break
        buf += data
    while queue and time.time() - start >= queue[0][0]:
        _, text = queue.pop(0)
        text = text.replace("\\e", "\x1b")
        if text == "\\r":
            os.write(fd, b"\r")
        else:
            os.write(fd, text.encode())
            time.sleep(0.3)
            os.write(fd, b"\r")
try:
    os.killpg(os.getpgid(pid), signal.SIGHUP)
except OSError:
    pass
try:
    os.kill(pid, signal.SIGKILL)
except OSError:
    pass
txt = re.sub(r"\x1b\[[0-9;?<>=]*[ -/]*[@-~]|\x1b\][^\x07]*(\x07|\x1b\\)|\x1b[()][0-9A-Za-z]|\x1b[=>]", "", buf.decode("utf-8", "replace"))
print(txt[-1500:])
