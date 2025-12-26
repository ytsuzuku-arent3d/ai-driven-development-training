import { json } from '@sveltejs/kit';
import { incrementPlayCount } from '$lib/server/incrementPlayCount';

export const PUT = async ({ params }) => {
  const songId = parseInt(params.id, 10);

  if (isNaN(songId)) {
    return json({ error: 'Invalid song ID' }, { status: 400 });
  }

  const updatedSong = await incrementPlayCount(songId);
  return json(updatedSong, { status: 200 });
};

