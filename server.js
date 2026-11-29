const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const publicFolder = __dirname;
const puzzleFile = path.join(__dirname, "data", "sudoku-puzzles.json");
const port = Number(process.env.PORT) || 3000;
const contentTypes = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json"
};

function sendJson(response, statusCode, data) {
  response.writeHead(statusCode, { "Content-Type": "application/json" });
  response.end(JSON.stringify(data));
}

function getPuzzles() {
  return JSON.parse(fs.readFileSync(puzzleFile, "utf8"));
}

function handleApi(request, response, url) {
  if (request.method === "GET" && url.pathname === "/api/sudoku/puzzle") {
    const difficulty = url.searchParams.get("difficulty") || "easy";
    const puzzles = getPuzzles().filter(function (puzzle) {
      return puzzle.difficulty === difficulty;
    });

    if (puzzles.length === 0) {
      sendJson(response, 404, { error: "No puzzles found for that difficulty." });
      return;
    }

    const puzzle = puzzles[Math.floor(Math.random() * puzzles.length)];
    sendJson(response, 200, {
      id: puzzle.id,
      difficulty: puzzle.difficulty,
      puzzle: puzzle.puzzle
    });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/sudoku/check") {
    let bodyText = "";
    let tooLarge = false;

    request.on("data", function (chunk) {
      if (tooLarge) {
        return;
      }

      bodyText += chunk;
      if (bodyText.length > 1024) {
        tooLarge = true;
        sendJson(response, 413, { error: "Request is too large." });
      }
    });

    request.on("end", function () {
      if (tooLarge) {
        return;
      }

      let body;
      try {
        body = JSON.parse(bodyText);
      } catch (error) {
        sendJson(response, 400, { error: "Send valid JSON." });
        return;
      }

      if (
        !body ||
        typeof body.puzzleId !== "string" ||
        typeof body.grid !== "string" ||
        !/^\d{81}$/.test(body.grid)
      ) {
        sendJson(response, 400, { error: "Send a puzzle ID and an 81-digit grid." });
        return;
      }

      const puzzle = getPuzzles().find(function (item) {
        return item.id === body.puzzleId;
      });

      if (!puzzle) {
        sendJson(response, 404, { error: "Puzzle not found." });
        return;
      }

      sendJson(response, 200, { solved: body.grid === puzzle.solution });
    });
    return;
  }

  sendJson(response, 404, { error: "API route not found." });
}

function servePage(request, response, url) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { "Content-Type": "text/plain" });
    response.end("Method not allowed.");
    return;
  }

  let filePath;
  try {
    const requestedPath = decodeURIComponent(url.pathname);
    filePath = requestedPath === "/"
      ? path.join(publicFolder, "main.html")
      : path.resolve(publicFolder, "." + requestedPath);
  } catch (error) {
    response.writeHead(400, { "Content-Type": "text/plain" });
    response.end("Invalid page path.");
    return;
  }

  if (filePath !== publicFolder && !filePath.startsWith(publicFolder + path.sep)) {
    response.writeHead(403, { "Content-Type": "text/plain" });
    response.end("Forbidden.");
    return;
  }

  fs.readFile(filePath, function (error, file) {
    if (error) {
      response.writeHead(404, { "Content-Type": "text/plain" });
      response.end("Page not found.");
      return;
    }

    const contentType = contentTypes[path.extname(filePath)] || "application/octet-stream";
    response.writeHead(200, { "Content-Type": contentType });
    response.end(request.method === "HEAD" ? undefined : file);
  });
}

const server = http.createServer(function (request, response) {
  const url = new URL(request.url, "http://localhost");

  if (url.pathname.startsWith("/api/")) {
    handleApi(request, response, url);
    return;
  }

  servePage(request, response, url);
});

server.listen(port, function () {
  console.log("Website running at http://localhost:" + port);
});
