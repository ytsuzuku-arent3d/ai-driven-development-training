import { PrismaClient, type Song } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * 曲の再生回数を1カウントアップする
 * @param songId 曲のID
 * @returns 更新された曲情報
 */
export async function incrementPlayCount(songId: number): Promise<Song> {
  const updatedSong = await prisma.song.update({
    where: { id: songId },
    data: {
      playCount: {
        increment: 1
      }
    }
  });

  return updatedSong;
}

