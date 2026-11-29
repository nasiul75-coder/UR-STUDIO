export const config = { runtime: 'edge' };

export default async function handler(req) {
  const { searchParams } = new URL(req.url);
  const fileId = searchParams.get('id');
  const token = searchParams.get('token');

  if (!fileId || !token) {
    return new Response('Missing file id or token', { status: 400 });
  }

  const headers = { Authorization: `Bearer ${token}` };
  const range = req.headers.get('range');
  if (range) headers.Range = range;

  const driveRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
    { headers }
  );

  if (!driveRes.ok && driveRes.status !== 206) {
    return new Response(`Drive error: ${driveRes.status}`, { status: driveRes.status });
  }

  const resHeaders = new Headers();
  ['content-type', 'content-length', 'content-range', 'accept-ranges'].forEach((h) => {
    const val = driveRes.headers.get(h);
    if (val) resHeaders.set(h, val);
  });
  resHeaders.set('Access-Control-Allow-Origin', '*');
  resHeaders.set('Cache-Control', 'no-store');

  return new Response(driveRes.body, { status: driveRes.status, headers: resHeaders });
}
