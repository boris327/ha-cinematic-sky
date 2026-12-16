"""Exercise the actual bundle in isolated headless Chrome; no HA credentials."""
import http.server
import json
import os
from pathlib import Path
import subprocess
import sys
import threading

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ".artifacts"
OUT.mkdir(exist_ok=True)
done = threading.Event()
result = {}

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, *args):
        pass

    def do_POST(self):
        data = self.rfile.read(int(self.headers["Content-Length"]))
        if self.path == "/result":
            result.update(json.loads(data))
            (OUT / "browser-result.json").write_text(json.dumps(result, indent=2), encoding="utf8")
        else:
            name = self.path.rsplit("/", 1)[-1]
            (OUT / (name + ".png" if self.path.startswith("/snapshot/") else name)).write_bytes(data)
        self.send_response(200)
        self.end_headers()
        if self.path == "/result":
            done.set()

server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
chrome = os.environ.get("CHROME_PATH", r"C:\Program Files\Google\Chrome\Application\chrome.exe")
args = [chrome, "--headless=new", "--enable-unsafe-swiftshader", "--no-first-run",
        "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
        "--autoplay-policy=no-user-gesture-required", "--window-size=1440,1000",
        "--user-data-dir=" + str(OUT / "chrome-profile"),
        f"http://127.0.0.1:{server.server_port}/tests/browser.html"]
if "--screenshots" in sys.argv:
    for name, width, height, query in [("desktop", 1440, 1000, ""), ("mobile", 500, 844, ""), ("studio", 1440, 1000, "?studio")]:
        capture = [arg for arg in args[:-1] if not arg.startswith("--window-size")]
        page="tests/mobile.html" if name=="mobile" else "studio-demo.html"+query
        capture += [f"--window-size={width},{height}", "--hide-scrollbars", "--virtual-time-budget=3000",
                    "--screenshot=" + str(OUT / (name + ".png")),
                    f"http://127.0.0.1:{server.server_port}/{page}"]
        subprocess.run(capture, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=40, check=True,
                       creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    server.shutdown()
    print("Screenshots saved to " + str(OUT))
    raise SystemExit(0)
with (OUT / "chrome.log").open("w") as log:
    process = subprocess.Popen(args, stdout=log, stderr=log,
                               creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    try:
        if not done.wait(60):
            result.update(ok=False, error="Browser check timed out")
    finally:
        process.terminate()
        process.wait(timeout=10)
        server.shutdown()
print(json.dumps(result, indent=2))
raise SystemExit(0 if result.get("ok") else 1)
