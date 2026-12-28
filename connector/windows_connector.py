import json, os, queue, re, threading, time
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse, unquote
from urllib.request import Request, urlopen, HTTPRedirectHandler, build_opener
from urllib.error import HTTPError, URLError
import tkinter as tk
from tkinter import ttk, messagebox

APP_NAME = "CINESTRX Network Connector"
DEFAULT_WORKER = "https://isp-movie-website.power19899891.workers.dev"
VIDEO = re.compile(r"\.(mkv|mp4|m4v|webm|avi|mov|mpg|mpeg|ts|m3u8)$", re.I)
MAX_PAGES, MAX_FILES, MAX_DEPTH = 35, 700, 5
CONFIG_DIR = Path(os.environ.get("APPDATA", str(Path.home()))) / "CINESTRX"
CONFIG_FILE = CONFIG_DIR / "connector.json"

def allowed_host(host):
    host = (host or "").lower().strip("[]")
    if host in ("moviehaat.net", "www.moviehaat.net", "cdn2.moviehaat.net"):
        return True
    try:
        p = [int(x) for x in host.split(".")]
        if len(p) != 4 or any(x < 0 or x > 255 for x in p): return False
        return p[0] == 10 or (p[0] == 172 and 16 <= p[1] <= 31) or (p[0] == 192 and p[1] == 168)
    except Exception:
        return False

def safe_url(raw, base=None):
    u = urlparse(urljoin(base or "", raw))
    if u.scheme not in ("http", "https") or not allowed_host(u.hostname) or u.username or u.password:
        return None
    return u

class Anchors(HTMLParser):
    def __init__(self):
        super().__init__()
        self.hrefs = []
    def handle_starttag(self, tag, attrs):
        if tag.lower() == "a":
            href = dict(attrs).get("href")
            if href: self.hrefs.append(href.strip())

def http_json(url, method="GET", token=None, payload=None, origin=None, timeout=25):
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers = {"Accept": "application/json", "User-Agent": "CINESTRX-Windows-Connector/1.0"}
    if data is not None: headers["Content-Type"] = "application/json"
    if token: headers["Authorization"] = "Bearer " + token
    if origin: headers["Origin"] = origin
    req = Request(url, data=data, headers=headers, method=method)
    with urlopen(req, timeout=timeout) as response:
        raw = response.read(2_000_000)
        return json.loads(raw.decode("utf-8")) if raw else {}

class SameHostRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        old = urlparse(req.full_url)
        new = safe_url(newurl)
        if not new or new.netloc.lower() != old.netloc.lower() or new.scheme != old.scheme:
            raise HTTPError(req.full_url, code, "Blocked cross-origin or downgrade redirect", headers, fp)
        return super().redirect_request(req, fp, code, msg, headers, newurl)

SOURCE_OPENER = build_opener(SameHostRedirect)

def clean_error(exc):
    if isinstance(exc, HTTPError):
        try:
            body = exc.read(1000).decode("utf-8", "replace")
            try: return json.loads(body).get("error", "HTTP " + str(exc.code))
            except Exception: return "HTTP " + str(exc.code)
        except Exception: return "HTTP " + str(exc.code)
    return str(exc)

class ConnectorApp:
    def __init__(self, root):
        self.root = root
        self.root.title(APP_NAME)
        self.root.geometry("620x420")
        self.root.minsize(540, 380)
        self.events = queue.Queue()
        self.stop_event = threading.Event()
        self.worker = None
        self.config = self.load_config()
        self.build_ui()
        self.root.after(250, self.process_events)
        if self.config.get("token"):
            self.url_var.set(self.config.get("worker", DEFAULT_WORKER))
            self.token_var.set(self.config["token"])
            self.set_status("সংরক্ষিত সংযোগ পাওয়া গেছে। Start Connector চাপুন।")

    def load_config(self):
        try: return json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
        except Exception: return {}

    def save_config(self):
        CONFIG_DIR.mkdir(parents=True, exist_ok=True)
        CONFIG_FILE.write_text(json.dumps({"worker": self.url_var.get().strip().rstrip("/"), "token": self.token_var.get().strip()}, indent=2), encoding="utf-8")
        try: os.chmod(CONFIG_FILE, 0o600)
        except Exception: pass

    def build_ui(self):
        outer = ttk.Frame(self.root, padding=18)
        outer.pack(fill="both", expand=True)
        ttk.Label(outer, text="CINESTRX", font=("Segoe UI", 20, "bold")).pack(anchor="w")
        ttk.Label(outer, text="Windows 11 · ISP / BDIX Movie Import", font=("Segoe UI", 10)).pack(anchor="w", pady=(0, 16))
        ttk.Label(outer, text="CINESTRX Worker URL").pack(anchor="w")
        self.url_var = tk.StringVar(value=DEFAULT_WORKER)
        ttk.Entry(outer, textvariable=self.url_var).pack(fill="x", pady=(4, 10))
        ttk.Label(outer, text="One-time Connector Key (Admin Panel থেকে কপি করুন)").pack(anchor="w")
        self.token_var = tk.StringVar()
        ttk.Entry(outer, textvariable=self.token_var, show="•").pack(fill="x", pady=(4, 12))
        buttons = ttk.Frame(outer); buttons.pack(fill="x")
        self.start_btn = ttk.Button(buttons, text="Start Connector", command=self.start); self.start_btn.pack(side="left")
        self.stop_btn = ttk.Button(buttons, text="Stop", command=self.stop, state="disabled"); self.stop_btn.pack(side="left", padx=8)
        self.status_var = tk.StringVar(value="Admin Panel থেকে Connector Key তৈরি করে এখানে দিন।")
        ttk.Label(outer, textvariable=self.status_var, wraplength=570).pack(anchor="w", pady=(16, 8))
        ttk.Label(outer, text="Activity").pack(anchor="w")
        self.log = tk.Text(outer, height=9, wrap="word", state="disabled", font=("Consolas", 9))
        self.log.pack(fill="both", expand=True, pady=(4, 0))

    def set_status(self, message):
        self.events.put(("status", message))

    def add_log(self, message):
        self.events.put(("log", time.strftime("%H:%M:%S") + "  " + message))

    def process_events(self):
        try:
            while True:
                kind, message = self.events.get_nowait()
                if kind == "status": self.status_var.set(message)
                else:
                    self.log.configure(state="normal")
                    self.log.insert("end", message + "\n")
                    self.log.see("end")
                    self.log.configure(state="disabled")
        except queue.Empty: pass
        self.root.after(250, self.process_events)

    def start(self):
        worker = self.url_var.get().strip().rstrip("/")
        token = self.token_var.get().strip()
        if not worker.startswith("https://") or len(token) < 32:
            messagebox.showerror(APP_NAME, "সঠিক HTTPS Worker URL এবং Connector Key দিন।")
            return
        self.save_config()
        self.stop_event.clear()
        self.start_btn.configure(state="disabled")
        self.stop_btn.configure(state="normal")
        self.worker = threading.Thread(target=self.loop, args=(worker, token), daemon=True)
        self.worker.start()

    def stop(self):
        self.stop_event.set()
        self.set_status("Connector বন্ধ হচ্ছে…")
        self.start_btn.configure(state="normal")
        self.stop_btn.configure(state="disabled")

    def loop(self, worker, token):
        self.add_log("Cloud-এর সাথে সংযোগ স্থাপন করা হচ্ছে।")
        last_heartbeat = 0
        while not self.stop_event.is_set():
            try:
                if time.time() - last_heartbeat > 25:
                    http_json(worker + "/api/connector/status", token=token, timeout=12)
                    last_heartbeat = time.time()
                    self.set_status("Connected · Import job-এর অপেক্ষায় আছে।")
                result = http_json(worker + "/api/connector/jobs/next", token=token, timeout=12)
                job = result.get("job")
                if not job:
                    self.stop_event.wait(5)
                    continue
                self.add_log("স্ক্যান শুরু: " + str(job.get("label", job.get("source_id"))))
                self.set_status("স্ক্যান চলছে: " + str(job.get("label", "")))
                try:
                    stats = self.scan_job(worker, token, job)
                    http_json(worker + "/api/connector/jobs/" + job["run_id"] + "/complete", "POST", token,
                              {"status": "success", **stats}, timeout=20)
                    self.add_log("সম্পন্ন: " + str(stats["files_found"]) + " files, " + str(stats["movies_created"]) + " নতুন মুভি।")
                    self.set_status("স্ক্যান সম্পন্ন · " + str(stats["movies_created"]) + " নতুন মুভি যোগ হয়েছে।")
                except Exception as scan_exc:
                    scan_message = clean_error(scan_exc)
                    try:
                        http_json(worker + "/api/connector/jobs/" + job["run_id"] + "/complete", "POST", token,
                                  {"status": "error", "error": scan_message}, timeout=20)
                    except Exception:
                        pass
                    self.add_log("এই Source স্ক্যান হয়নি: " + scan_message)
                    self.set_status("এই Source স্ক্যান হয়নি; পরের Source পরীক্ষা করা হবে।")
            except Exception as exc:
                message = clean_error(exc)
                self.add_log("সমস্যা: " + message)
                self.set_status("সংযোগ/স্ক্যান সমস্যা: " + message)
                self.stop_event.wait(8)
        self.add_log("Connector বন্ধ হয়েছে।")

    def scan_job(self, worker, token, job):
        root = safe_url(job.get("base_url"))
        if not root: raise RuntimeError("Source URL অনুমোদিত নয়।")
        root_url = root.geturl()
        root_origin = root.scheme + "://" + root.netloc
        queue_items = [(root_url, 0)]
        seen_pages, seen_files = set(), set()
        pages = 0
        while queue_items and pages < MAX_PAGES and len(seen_files) < MAX_FILES:
            page_url, depth = queue_items.pop(0)
            if page_url in seen_pages: continue
            seen_pages.add(page_url)
            req = Request(page_url, headers={"User-Agent": "CINESTRX-Windows-Connector/1.0", "Accept": "text/html,*/*;q=0.5"})
            with SOURCE_OPENER.open(req, timeout=15) as response:
                final = safe_url(response.geturl())
                if not final or final.netloc != root.netloc: raise RuntimeError("Source অন্য host-এ redirect করেছে; নিরাপত্তার জন্য বন্ধ করা হয়েছে।")
                ctype = response.headers.get("Content-Type", "")
                if "html" not in ctype and "text/plain" not in ctype: raise RuntimeError("এই Source HTML folder listing দেয় না।")
                html = response.read(1_500_001)
                if len(html) > 1_500_000: raise RuntimeError("Folder page খুব বড়।")
            pages += 1
            parser = Anchors()
            parser.feed(html.decode("utf-8", "replace"))
            for href in parser.hrefs:
                u = safe_url(href, page_url)
                root_prefix = root.path if root.path.endswith("/") else root.path + "/"
                if not u or u.netloc != root.netloc or not (u.path == root.path or u.path.startswith(root_prefix)): continue
                full = u.geturl()
                if VIDEO.search(u.path):
                    seen_files.add(full)
                    if len(seen_files) >= MAX_FILES: break
                elif depth < MAX_DEPTH and u.path.endswith("/") and full not in seen_pages and len(queue_items) < 400:
                    queue_items.append((full, depth + 1))
        files = [{"url": url, "path": urlparse(url).path} for url in sorted(seen_files)]
        if not files: raise RuntimeError("কোনো ভিডিও ফাইল পাওয়া যায়নি; folder listing বা network access পরীক্ষা করুন।")
        token_result = http_json(worker + "/api/connector/import-token", token=token, timeout=12)
        total_files = total_created = total_links = 0
        for offset in range(0, len(files), 100):
            batch = files[offset:offset + 100]
            imported = http_json(worker + "/api/network-import", "POST", payload={
                "token": token_result["token"], "source_url": root_url, "files": batch
            }, origin=root_origin, timeout=90)
            total_files += int(imported.get("files_found", len(batch)))
            total_created += int(imported.get("movies_created", 0))
            total_links += int(imported.get("links_added", 0))
        return {"pages_scanned": pages, "files_found": total_files,
                "movies_created": total_created, "links_added": total_links}

def main():
    root = tk.Tk()
    ConnectorApp(root)
    root.mainloop()

if __name__ == "__main__":
    main()
