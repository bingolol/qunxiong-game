/* 日月将沉 · 本地静态预览服务器（无依赖）
   用法：node serve.js [--port N] [--host H] [--port=N] [--host=H]
   文档根目录为 ./game，/ 即游戏入口，/zhanzhen.html 为布阵原型 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const argv = process.argv.slice(2);
let port = process.env.PORT || 7100;
let host = process.env.HOST || '127.0.0.1';
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--port' && argv[i + 1]) port = +argv[++i];
  else if (a === '--host' && argv[i + 1]) host = argv[++i];
  else if (a.startsWith('--port=')) port = +a.slice(7);
  else if (a.startsWith('--host=')) host = a.slice(7);
}

const ROOT = fs.existsSync(path.join(__dirname,'game','index.html')) ? path.join(__dirname,'game') : __dirname;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg',
  '.bin': 'application/octet-stream', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8'
};

http.createServer((req, res) => {
  try {
    let p = decodeURIComponent((req.url || '/').split('?')[0]);
    if (p === '/') p = '/index.html';
    const file = path.normalize(path.join(ROOT, p));
    if (!file.startsWith(ROOT)) { res.writeHead(403); res.end('forbidden'); return; }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(data);
    });
  } catch (e) { res.writeHead(500); res.end('error'); }
}).listen(port, host, () => console.log(`日月将沉预览：http://${host}:${port}/ （布阵原型：/zhanzhen.html）`));
