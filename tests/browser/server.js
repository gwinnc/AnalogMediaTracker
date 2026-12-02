const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml"
};
let serviceWorkerRevision = 0;

const server = http.createServer((request, response) => {
  const requestUrl = new URL(request.url, "http://127.0.0.1:4173");

  if (
    request.method === "POST" &&
    requestUrl.pathname === "/__test/bump-service-worker"
  ) {
    serviceWorkerRevision += 1;
    response.writeHead(204);
    response.end();
    return;
  }

  const relativePath =
    requestUrl.pathname === "/" ? "index.html" : requestUrl.pathname.slice(1);
  const filePath = path.resolve(root, relativePath);

  if (!filePath.startsWith(`${root}${path.sep}`)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, contents) => {
    if (error) {
      response.writeHead(error.code === "ENOENT" ? 404 : 500);
      response.end("Not found");
      return;
    }

    let responseBody = contents;
    if (requestUrl.pathname.endsWith("/service-worker.js")) {
      responseBody = contents.toString("utf8").replace(
        /const CACHE_NAME = "[^"]+";/,
        `const CACHE_NAME = "analog-media-tracker-e2e-${serviceWorkerRevision}";`
      );
    }

    response.writeHead(200, {
      "Cache-Control": "no-store",
      "Content-Type": contentTypes[path.extname(filePath)] || "application/octet-stream",
      "Service-Worker-Allowed": "/"
    });
    response.end(responseBody);
  });
});

server.listen(4173, "127.0.0.1");
