import { PrismaClient, type Song } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export async function updateSong(
  id: number, 
  title: string, 
  imageFile?: File,
  audioFile?: File
): Promise<Song> {
  const uploadDir = path.join(process.cwd(), 'static', 'uploads');
  
  // ディレクトリが存在しない場合は作成
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  let imagePath: string | null = null;
  let audioPath: string | null = null;

  if (imageFile) {
    const imageExt = path.extname(imageFile.name);
    const imageFileName = `${uuidv4()}${imageExt}`;
    const imageFilePath = path.join(uploadDir, imageFileName);
    const buffer = await imageFile.arrayBuffer();
    fs.writeFileSync(imageFilePath, Buffer.from(buffer));
    imagePath = `/uploads/${imageFileName}`;
  }

  if (audioFile) {
    const audioExt = path.extname(audioFile.name);
    const audioFileName = `${uuidv4()}${audioExt}`;
    const audioFilePath = path.join(uploadDir, audioFileName);
    const buffer = await audioFile.arrayBuffer();
    fs.writeFileSync(audioFilePath, Buffer.from(buffer));
    audioPath = `/uploads/${audioFileName}`;
  }

  const updatedSong = await prisma.song.update({
    where: { id },
    data: {
      title,
      ...(imagePath && { image: imagePath }),
      ...(audioPath && { audio: audioPath })
    }
  });

  return updatedSong;
}
