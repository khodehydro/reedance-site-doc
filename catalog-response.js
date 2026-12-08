const crypto = require('node:crypto');
const { gzip } = require('node:zlib');
const { promisify } = require('node:util');
const gzipAsync = promisify(gzip);
const MIN_GZIP_BYTES = 1024;

// Only use this for a public representation that does not vary by user.
function encodingQuality(header, target) {
  if (typeof header !== 'string') return target === 'identity' ? 1 : 0;
  let explicit, wildcard;
  for (const part of header.split(',')) {
    const [coding, ...parameters] = part.trim().split(';');
    const name = coding.trim().toLowerCase();
    if (name !== target && name !== '*') continue;
    let quality = 1;
    for (const parameter of parameters) {
      const match = /^\s*q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?)\s*$/i.exec(parameter);
      if (!match) { quality = 0; break; }
      quality = Number(match[1]);
    }
    if (name === target) explicit = quality;
    else wildcard = quality;
  }
  return explicit ?? (target === 'identity' ? (wildcard === 0 ? 0 : 1) : (wildcard ?? 0));
}
function acceptsGzip(header) { return encodingQuality(header, 'gzip') > 0; }
async function sendCatalog(req, res, body) {
  const payload = Buffer.from(JSON.stringify(body));
  // A weak validator is shared by semantically identical compressed and plain responses.
  const etag = 'W/"' + crypto.createHash('sha256').update(payload).digest('hex') + '"';
  const headers = {'Cache-Control':'private, no-cache', 'ETag':etag, 'Vary':'Accept-Encoding', 'X-Content-Type-Options':'nosniff'};
  const gzipAllowed = acceptsGzip(req.headers['accept-encoding']);
  const identityAllowed = encodingQuality(req.headers['accept-encoding'], 'identity') > 0;
  if (!gzipAllowed && !identityAllowed) {
    res.writeHead(406, {'Cache-Control':'no-store', 'Vary':'Accept-Encoding'});
    return res.end();
  }
  const requested = req.headers['if-none-match'];
  if (typeof requested === 'string' && requested.split(',').some(tag => tag.trim() === '*' || tag.trim().replace(/^W\//, '') === etag.slice(2))) {
    res.writeHead(304, headers);
    return res.end();
  }
  const compressed = gzipAllowed && (payload.length >= MIN_GZIP_BYTES || !identityAllowed);
  const bytes = compressed ? await gzipAsync(payload) : payload;
  res.writeHead(200, {...headers, 'Content-Type':'application/json; charset=utf-8', 'Content-Length':bytes.length, ...(compressed ? {'Content-Encoding':'gzip'} : {})});
  res.end(bytes);
}
module.exports = { sendCatalog, acceptsGzip, MIN_GZIP_BYTES };
