import type { SongWithArtist } from '$lib/type';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * 曲一覧/検索
 * @param params
 *   - ids: 曲IDリスト (例: [1,2,3])
 *   - artistId: アーティストID
 * いずれも省略時は全曲返す
 */
export async function listSong(params?: { ids?: number[]; artistId?: number }): Promise<SongWithArtist[]> {
  const where: any = {};

  if (params?.ids && Array.isArray(params.ids) && params.ids.length > 0) {
    where.id = { in: params.ids };
  }

  if (typeof params?.artistId === 'number') {
    where.artistId = params.artistId;
  }

  const songs = await prisma.song.findMany({
    where,
    include: { artist: true }
  });

  return songs;
}
