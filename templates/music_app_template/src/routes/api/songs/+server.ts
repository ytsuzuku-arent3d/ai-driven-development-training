import { json } from '@sveltejs/kit';
import { listSong } from '$lib/server/listSong';

export async function GET({ url }) {
  const ids = url.searchParams.getAll('ids').flatMap(v => 
    v
      .split(',')
      .map((id: string) => id.trim())
      .filter(Boolean)
      .map(Number)
      .filter(id => !isNaN(id))
  );
  const artistIdRaw = url.searchParams.get('artistId');
  const artistId = artistIdRaw ? parseInt(artistIdRaw, 10) : undefined;

  const songs = await listSong({
    ids: ids.length > 0 ? ids : undefined,
    artistId: artistId,
  });

  return json(songs, { status: 200 });
}
