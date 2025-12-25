import { PrismaClient, type Song } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

/**
 * 曲を追加する
 * @param title 曲名
 * @param artistId アーティストのID
 * @param audioFile 音声ファイル
 * @param imageFile 曲画像ファイル（省略可能）
 * @returns 追加された曲情報
 */
export async function addSong(
  title: string,
  artistId: number,
  audioFile: File,
  imageFile?: File | null
): Promise<Song> {
  // アップロードディレクトリを設定
  const uploadDir = path.join(process.cwd(), 'static', 'uploads');

  // 音声ファイル保存
  const audioExt = path.extname(audioFile.name);
  const audioFileName = `${uuidv4()}${audioExt}`;
  const audioFilePath = path.join(uploadDir, audioFileName);
  const audioBuffer = await audioFile.arrayBuffer();
  fs.writeFileSync(audioFilePath, Buffer.from(audioBuffer));
  const audioUrl = `/uploads/${audioFileName}`;

  // 画像ファイル保存（省略の場合はnull）
  let imageUrl: string | null = null;
  if (imageFile) {
    const imageExt = path.extname(imageFile.name);
    const imageFileName = `${uuidv4()}${imageExt}`;
    const imageFilePath = path.join(uploadDir, imageFileName);
    const imageBuffer = await imageFile.arrayBuffer();
    fs.writeFileSync(imageFilePath, Buffer.from(imageBuffer));
    imageUrl = `/uploads/${imageFileName}`;
  }

  // 曲情報をデータベースに保存
  const song = await prisma.song.create({
    data: {
      title,
      artistId,
      audio: audioUrl,
      image: imageUrl
    }
  });

  return song;
}
