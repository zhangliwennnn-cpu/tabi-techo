"""WSGI entry point for hosting the static build on PythonAnywhere.

The deploy script uploads a single dist.zip (the API uploads one file per
request, and the build has ~700 font files). On start-up, or when /__deploy is
requested, this module unpacks the newest zip into DIST. nginx then serves
DIST through a static-files mapping for "/"; requests that miss a static file
fall through to `application`, which serves from DIST as a fallback.
"""
import mimetypes
import os
import shutil
import zipfile

HOME = os.path.expanduser("~")
BASE = os.path.join(HOME, "tabi-techo")
ZIP = os.path.join(BASE, "dist.zip")
DIST = os.path.join(BASE, "dist")
MARKER = os.path.join(BASE, ".extracted")

mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("application/javascript", ".js")


def extract_if_needed():
    """Unpacks dist.zip into DIST when the zip is newer than the last extraction."""
    if not os.path.exists(ZIP):
        return "no zip"
    zip_mtime = os.path.getmtime(ZIP)
    if os.path.exists(MARKER) and os.path.getmtime(MARKER) >= zip_mtime and os.path.isdir(DIST):
        return "up to date"
    staging = DIST + ".new"
    shutil.rmtree(staging, ignore_errors=True)
    with zipfile.ZipFile(ZIP) as zf:
        zf.extractall(staging)
    old = DIST + ".old"
    shutil.rmtree(old, ignore_errors=True)
    if os.path.isdir(DIST):
        os.rename(DIST, old)
    os.rename(staging, DIST)
    shutil.rmtree(old, ignore_errors=True)
    with open(MARKER, "w") as fh:
        fh.write(str(zip_mtime))
    return "extracted"


try:
    STATUS = extract_if_needed()
except Exception as exc:  # keep the app up even if extraction fails
    STATUS = "error: %s" % exc


def application(environ, start_response):
    global STATUS
    path = environ.get("PATH_INFO", "/")
    if path == "/__deploy":
        STATUS = extract_if_needed()
        body = STATUS.encode()
        start_response("200 OK", [("Content-Type", "text/plain"), ("Cache-Control", "no-store")])
        return [body]

    rel = path.lstrip("/") or "index.html"
    full = os.path.normpath(os.path.join(DIST, rel))
    if not full.startswith(DIST) or not os.path.isfile(full):
        full = os.path.join(DIST, "index.html")
    if not os.path.isfile(full):
        start_response("503 Service Unavailable", [("Content-Type", "text/plain")])
        return [("Site not deployed yet (%s)" % STATUS).encode()]

    ctype = mimetypes.guess_type(full)[0] or "application/octet-stream"
    cache = "no-cache" if full.endswith(".html") else "public, max-age=31536000, immutable"
    with open(full, "rb") as fh:
        body = fh.read()
    start_response("200 OK", [("Content-Type", ctype), ("Cache-Control", cache), ("Content-Length", str(len(body)))])
    return [body]
