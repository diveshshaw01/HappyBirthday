const http = require('node:http');

const port = Number(process.env.PORT || 3000);
const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const bucket = process.env.SUPABASE_PHOTOS_BUCKET || 'birthday-photos';
const photoPaths = [
  process.env.PHOTO_1_PATH || 'marin-1.jpg',
  process.env.PHOTO_2_PATH || 'marin-2.jpg',
  process.env.PHOTO_3_PATH || 'marin-3.jpg'
];
const allowedOrigin = process.env.FRONTEND_ORIGIN || '*';

function sendJson(res, status, value) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(value));
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return sendJson(res, 204, {});
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/api/photos' && req.method === 'GET') {
    if (!supabaseUrl || !serviceKey) {
      return sendJson(res, 503, { error: 'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.' });
    }

    try {
      const response = await fetch(`${supabaseUrl}/storage/v1/object/sign/${encodeURIComponent(bucket)}`, {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ expiresIn: 3600, paths: photoPaths })
      });
      const result = await response.json();
      if (!response.ok) {
        console.error('Supabase Storage returned an error:', response.status, result);
        return sendJson(res, 502, { error: 'Could not load photos from Supabase Storage.' });
      }

      const signed = Array.isArray(result) ? result : result.signedURLs;
      if (!Array.isArray(signed) || signed.length !== photoPaths.length) {
        return sendJson(res, 502, { error: 'Supabase returned an unexpected photo response.' });
      }
      const photos = signed.map((item) => {
        const signedUrl = item.signedURL || item.signedUrl;
        return signedUrl ? (signedUrl.startsWith('http') ? signedUrl : `${supabaseUrl}/storage/v1${signedUrl}`) : null;
      });
      if (photos.some((url) => !url)) return sendJson(res, 502, { error: 'One or more photo files are missing from the bucket.' });
      return sendJson(res, 200, { photos });
    } catch (error) {
      console.error('Photo request failed:', error);
      return sendJson(res, 502, { error: 'Could not connect to Supabase Storage.' });
    }
  }
  return sendJson(res, 404, { error: 'Not found.' });
});

server.listen(port, () => console.log(`Sweet-Bday photo API listening on port ${port}`));
