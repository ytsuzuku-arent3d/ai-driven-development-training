import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export async function updateArtist(id: number, name: string, profile: string, imageFile?: File) {
  let imagePath = null;

  if (imageFile) {
    // 画像ファイルを保存するパスを設定
    const uploadDir = path.join(process.cwd(), 'static', 'uploads');
    
    // ディレクトリが存在しない場合は作成
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    const imageExt = path.extname(imageFile.name);
    const imageFileName = `${uuidv4()}${imageExt}`;
    const filePath = path.join(uploadDir, imageFileName);

    // 画像ファイルを保存
    const buffer = await imageFile.arrayBuffer();
    fs.writeFileSync(filePath, Buffer.from(buffer));

    imagePath = `/uploads/${imageFileName}`;
  }

  // アーティスト情報をデータベースで更新
  const updatedArtist = await prisma.artist.update({
    where: { id },
    data: {
      name,
      profile,
      ...(imagePath && { image: imagePath }),
    },
  });

  return updatedArtist;
}
