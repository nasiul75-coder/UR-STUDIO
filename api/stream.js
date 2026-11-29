export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        'Access-Control-Allow-Headers': 'Range, Authorization, Content-Type',
      },
    });
  }

  const { searchParams } = new URL(req.url);
  const fileId = searchParams.get('id');
  const token = searchParams.get('token');

  if (!fileId || !token) {
    return new Response('Missing file id or token', { status: 400 });
  }

  const headers = { Authorization: `Bearer ${token}` };
  const range = req.headers.get('range');
  if (range) headers.Range = range;

  const driveUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`;
  const driveRes = await fetch(driveUrl, { method: req.method === 'HEAD' ? 'HEAD' : 'GET', headers });

  if (!driveRes.ok && driveRes.status !== 206) {
    return new Response(`Drive stream error (${driveRes.status})`, {
      status: driveRes.status,
      headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' },
    });
  }

  const resHeaders = new Headers();
  ['content-type', 'content-length', 'content-range', 'accept-ranges'].forEach((h) => {
    const val = driveRes.headers.get(h);
    if (val) resHeaders.set(h, val);
  });
  if (!resHeaders.has('accept-ranges')) resHeaders.set('accept-ranges', 'bytes');
  resHeaders.set('Access-Control-Allow-Origin', '*');
  resHeaders.set('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges');
  resHeaders.set('Cache-Control', 'no-store');

  return new Response(req.method === 'HEAD' ? null : driveRes.body, {
    status: driveRes.status,
    headers: resHeaders,
  });
}
