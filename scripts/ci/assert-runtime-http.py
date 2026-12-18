"""Exercise the actual built image against a disposable synthetic database."""

import json
import subprocess
import sys
import time
from html.parser import HTMLParser
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import ProxyHandler, Request, build_opener

base = sys.argv[1]
token = "ci-runtime-only"
opener = build_opener(ProxyHandler({}))


def request(path, authorization=None, accept="*/*", payload=None):
    headers = {"Accept": accept}
    if authorization is not None:
        headers["Authorization"] = authorization
    data = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(payload).encode()
    try:
        response = opener.open(Request(base + path, data=data, headers=headers), timeout=15)
    except HTTPError as error:
        response = error
    with response:
        return response.status, response.headers, response.read(8 * 1024 * 1024)


deadline = time.monotonic() + 600
while time.monotonic() < deadline:
    if subprocess.check_output(
        ["docker", "inspect", "--format", "{{.State.Running}}", sys.argv[2]], text=True
    ).strip() != "true":
        raise AssertionError("Disposable application build/server exited before readiness")
    try:
        status, headers, body = request("/", accept="text/html")
        if status == 200:
            break
    except (URLError, TimeoutError, ConnectionError):
        pass
    time.sleep(2)
else:
    raise AssertionError("Actual production build never served its homepage within 600s")

html = body.decode()
assert "Shipyard" in html
assert "NEXT_REDIRECT" not in html and "__next-page-redirect" not in html


class Assets(HTMLParser):
    paths = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        path = attrs.get("src") if tag == "script" else attrs.get("href")
        if path and path.startswith("/_next/static/") and path.endswith((".js", ".css")):
            self.paths.add(path)


assets = Assets()
assets.feed(html)
assert any(path.endswith(".js") for path in assets.paths)
assert any(path.endswith(".css") for path in assets.paths)
for path in sorted(assets.paths):
    status, headers, body = request(path)
    assert status == 200 and body, f"Missing compiled asset: {path}"
    assert ("text/css" if path.endswith(".css") else "javascript") in headers.get(
        "Content-Type", ""
    )

# The public badge URL must not reveal whether a private launch exists.
status, headers, body = request("/api/embed/products/smoke-product-draft")
assert status == 404 and body == b"Badge not found"
status, headers, body = request("/api/embed/products/smoke-product-two?theme=dark")
assert status == 200 and headers.get("Content-Type", "").startswith("image/svg+xml")
assert b"<svg" in body
status, _, body = request("/api/search/suggestions?q=Private%20CI%20Draft")
assert status == 200 and b"smoke-product-draft" not in body
status, _, body = request("/products/smoke-product-draft", accept="text/html")
assert status in (200, 404) and b"Private CI Draft" not in body
status, _, body = request("/api/homepage/feed")
assert status == 200 and "items" in json.loads(body) and b"smoke-product-draft" not in body

# Worker and payment callbacks must reach their own authentication handlers.
refresh_path = "/api/billing/plan-grants/refresh"
refresh_payload = {"productIds": ["smoke-product-two"]}
for path in (refresh_path, "/api/homepage/refresh"):
    status, _, _ = request(path, "Bearer invalid", payload=refresh_payload)
    assert status == 401, f"{path} accepted a bad worker token or failed to reach its handler"
status, _, body = request(refresh_path, "Bearer ci-runtime-worker", payload=refresh_payload)
assert status == 200 and json.loads(body) == {"success": True, "productCount": 1}
status, _, body = request("/api/webhooks/dodo", payload={"type": "payment.succeeded"})
assert status == 400 and json.loads(body) == {"error": "invalid webhook"}

status, headers, body = request("/api/products")
assert status == 401 and json.loads(body) == {"error": "unauthorized"}
assert headers.get("WWW-Authenticate") == "Bearer"
assert "private" in headers.get("Cache-Control", "")
# Next appends separate Vary field lines. HTTPMessage.get() returns only the
# first one, so combine every field before checking the case-insensitive tokens.
vary_lines = headers.get_all("Vary", [])
vary = {value.strip().lower() for line in vary_lines for value in line.split(",")}
assert "authorization" in vary, f"Missing Authorization variation: {vary_lines}"
status, _, body = request("/api/products", "Bearer incorrect-fixture-token")
assert status == 401 and json.loads(body) == {"error": "unauthorized"}
status, _, body = request("/api/products?limit=0", "Bearer " + token)
assert status == 400 and json.loads(body) == {"error": "invalid_pagination"}
status, _, body = request("/api/products?limit=1&planId=smoke-other-plan", "Bearer " + token)
first = json.loads(body)
assert status == 200 and first["hasMore"] is True and first["nextCursor"]
assert [item["id"] for item in first["items"]] == ["smoke-product-two"]
item = first["items"][0]
assert item["plan"]["id"] == "smoke-plan"
# Production deliberately rejects an insecure localhost public base URL and
# returns the canonical HTTPS origin rather than leaking the fixture address.
assert item["url"] == "https://shipyardhq.dev/products/smoke-product-two"
assert not ({"userId", "subscriptionId", "planGrants"} & item.keys())
status, _, body = request(
    "/api/products?limit=1&cursor=" + quote(first["nextCursor"]), "Bearer " + token
)
second = json.loads(body)
assert status == 200 and second["hasMore"] is False and second["nextCursor"] is None
assert [item["id"] for item in second["items"]] == ["smoke-product-one"]

# The configured custom image loader serves local files unchanged and uses the
# external media service for remote transformations. Next's /_next/image is
# intentionally disabled; native Sharp/WebP is checked separately in the image.
status, headers, body = request("/runtime-smoke.png", accept="image/png")
assert status == 200 and headers.get("Content-Type", "").startswith("image/png")
assert body[:8] == b"\x89PNG\r\n\x1a\n" and len(body) > 24
assert int.from_bytes(body[16:20], "big") == 32
assert int.from_bytes(body[20:24], "big") == 32

# /categories combines the proxy discovery links with a prerendered preconnect.
# Wait through its 60-second cache lifetime and read the regenerated entry.
deadline = time.monotonic() + 120
saw_stale = False
while time.monotonic() < deadline:
    status, headers, _ = request("/categories", accept="text/html")
    assert status == 200, f"/categories returned {status}"
    cache_state = headers.get("x-nextjs-cache")
    links = ", ".join(headers.get_all("Link", []))
    for link in (
        '</.well-known/api-catalog>; rel="api-catalog"',
        '</llms.txt>; rel="service-doc"',
    ):
        assert links.count(link) == 1, f"Expected one {link} on {cache_state}: {links}"
    if saw_stale and cache_state == "HIT":
        break
    if cache_state == "STALE":
        saw_stale = True
    time.sleep(1)
else:
    raise AssertionError(f"/categories never went from STALE to HIT (last state: {cache_state})")

print(json.dumps({"checks": ["homepage", "compiled-js-css", "products-auth", "products-db-pagination", "plan-isolation", "launch-privacy", "private-field-boundary", "local-image-http", "discovery-links-after-revalidation"], "assetCount": len(assets.paths), "authorizationVary": "authorization" in vary, "database": "isolated synthetic PostgreSQL"}))
