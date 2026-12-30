import fs from 'node:fs';
import path from 'node:path';
// Panel istekleri, dosya yükleme ve ses için istenen bayt aralıkları.
const MIME = {
  '.svg': 'image/svg+xml',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.flac': 'audio/flac',
};
function json(res, obj, status = 200) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(obj));
}
async function body(req, limit = 256000) {
  let size = 0,
    parts = [];
  for await (const b of req) {
    size += b.length;
    if (size > limit) throw Error('Dosya/istek boyutu sınırı aşıldı');
    parts.push(b);
  }
  return Buffer.concat(parts);
}
async function parse(req) {
  return JSON.parse((await body(req)).toString('utf8') || '{}');
}
function sendFile(req, res, p) {
  if (!fs.existsSync(p) || !fs.statSync(p).isFile())
    return json(res, { error: 'Dosya bulunamadı' }, 404);
  const size = fs.statSync(p).size;
  const headers = {
    'Content-Type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-cache',
  };
  const range = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
  if (range && size) {
    let start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    let end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
    if (start > end || start >= size) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` });
      return res.end();
    }
    res.writeHead(206, {
      ...headers,
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': end - start + 1,
    });
    return fs.createReadStream(p, { start, end }).pipe(res);
  }
  res.writeHead(200, { ...headers, 'Content-Length': size });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(p).pipe(res);
}
export { json, body, parse, sendFile };
