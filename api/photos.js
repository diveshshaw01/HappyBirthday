module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', process.env.FRONTEND_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });

  const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_PHOTOS_BUCKET || 'birthday-photos';
  const paths = [
    process.env.PHOTO_1_PATH || 'marin-1.jpg',
    process.env.PHOTO_2_PATH || 'marin-2.jpg',
    process.env.PHOTO_3_PATH || 'marin-3.jpg'
  ];

  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({ error: 'Supabase is not configured.' });
  }

  try {
    const response = await fetch(`${supabaseUrl}/storage/v1/object/sign/${encodeURIComponent(bucket)}`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ expiresIn: 3600, paths })
    });
    const result = await response.json();
    if (!response.ok) {
      console.error('Supabase Storage error:', response.status, result);
      return res.status(502).json({ error: 'Could not load photos from Supabase Storage.' });
    }

    const signed = Array.isArray(result) ? result : result.signedURLs;
    if (!Array.isArray(signed) || signed.length !== paths.length) {
      return res.status(502).json({ error: 'Supabase returned an unexpected photo response.' });
    }
    const photos = signed.map((item) => {
      const url = item.signedURL || item.signedUrl;
      return url ? (url.startsWith('http') ? url : `${supabaseUrl}/storage/v1${url}`) : null;
    });
    if (photos.some((url) => !url)) {
      return res.status(502).json({ error: 'One or more photo files are missing from the bucket.' });
    }
    return res.status(200).json({ photos });
  } catch (error) {
    console.error('Photo request failed:', error);
    return res.status(502).json({ error: 'Could not connect to Supabase Storage.' });
  }
};
