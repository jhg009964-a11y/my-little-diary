// 아주 작은 정적 서버: node serve.js <폴더> <포트>
const http = require("http"), fs = require("fs"), path = require("path");
const root = path.resolve(process.argv[2] || "."), port = +process.argv[3] || 5178;
const types = {".html":"text/html; charset=utf-8", ".js":"text/javascript", ".css":"text/css", ".png":"image/png", ".json":"application/json"};
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, buf) => {
    if (err) { res.writeHead(404); return res.end("not found"); }
    res.writeHead(200, {"Content-Type": types[path.extname(f)] || "application/octet-stream"}); res.end(buf);
  });
}).listen(port, "127.0.0.1", () => console.log("serving " + root + " on http://localhost:" + port));
