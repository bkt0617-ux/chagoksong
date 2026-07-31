/**
 * Music Search API - Vercel Serverless Function
 * Proxies to Apple iTunes Search API
 * 
 * Usage: GET /api/search?q={query}
 * Response: { items: Song[] }
 */

export default async function handler(req, res) {
  // CORS 헤더
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { q } = req.query;

  if (!q || typeof q !== 'string') {
    return res.status(400).json({ error: 'Query parameter "q" is required' });
  }

  try {
    // Apple iTunes Search API 호출
    const itunesUrl = new URL('https://itunes.apple.com/search');
    itunesUrl.searchParams.append('term', q);
    itunesUrl.searchParams.append('media', 'music');
    itunesUrl.searchParams.append('entity', 'song');
    itunesUrl.searchParams.append('limit', '20');
    itunesUrl.searchParams.append('country', 'KR');

    const response = await fetch(itunesUrl.toString());
    if (!response.ok) {
      return res.status(response.status).json({ error: 'iTunes API error' });
    }

    const data = await response.json();

    // 결과를 차곡 앱 포맷으로 정규화
    const songs = (data.results || []).map((track) => ({
      provider: 'apple-itunes',
      providerSongId: track.trackId?.toString() || '',
      title: track.trackName || '',
      artist: track.artistName || '',
      album: track.collectionName || undefined,
      artworkUrl: track.artworkUrl100?.replace('100x100', '200x200') || undefined,
    }));

    return res.status(200).json({ items: songs });
  } catch (error) {
    console.error('Search error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
