import { PrismaClient, type Song } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

export async function updateSong(
  id: number, 
  title: string, 
  imageFile?: File,
  audioFile?: File
): Promise<Song> {
  let imagePath: string | null = null;
  let audioPath: string | null = null;

  if (imageFile) {
    const uploadDir = path.join(process.cwd(), 'static', 'uploads');
    // ディレクトリが存在しない場合は作成
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    const filePath = path.join(uploadDir, imageFile.name);
    const buffer = await imageFile.arrayBuffer();
    fs.writeFileSync(filePath, Buffer.from(buffer));
    imagePath = `/static/uploads/${imageFile.name}`;
  }

  if (audioFile) {
    const uploadDir = path.join(process.cwd(), 'static', 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    const filePath = path.join(uploadDir, audioFile.name);
    const buffer = await audioFile.arrayBuffer();
    fs.writeFileSync(filePath, Buffer.from(buffer));
    audioPath = `/static/uploads/${audioFile.name}`;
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
