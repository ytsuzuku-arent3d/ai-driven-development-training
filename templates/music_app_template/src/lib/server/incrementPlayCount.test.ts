import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { incrementPlayCount } from './incrementPlayCount';
import { addSong } from './addSong';
import { addArtist } from './addArtist';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

describe('incrementPlayCount', () => {
  const testImageBuffer = Buffer.from('dummy image content');
  const testAudioBuffer = Buffer.from('dummy audio content');
  let testArtistId: number;
  let testSongId: number;

  beforeAll(async () => {
    // テスト用のディレクトリを作成
    const uploadDir = path.join(process.cwd(), 'static', 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // テスト用のアーティストを作成
    const testArtistImageFile = new File([testImageBuffer], 'test-artist.png', {
      type: 'image/png',
      lastModified: new Date().getTime(),
    });

    // エラー対策のためにFile.prototype.arrayBufferを上書き
    testArtistImageFile.arrayBuffer = async function() {
      return testImageBuffer.buffer;
    };

    const testArtist = await addArtist('Test Artist for PlayCount', 'Test profile for playCount', testArtistImageFile);
    testArtistId = testArtist.id;

    // テスト用の曲を作成
    const testAudioFile = new File([testAudioBuffer], 'test-song.mp3', {
      type: 'audio/mpeg',
      lastModified: new Date().getTime(),
    });

    const testImageFile = new File([testImageBuffer], 'test-song.png', {
      type: 'image/png',
      lastModified: new Date().getTime(),
    });

    // エラー対策のためにFile.prototype.arrayBufferを上書き
    testAudioFile.arrayBuffer = async function() {
      return testAudioBuffer.buffer;
    };

    testImageFile.arrayBuffer = async function() {
      return testImageBuffer.buffer;
    };

    const testSong = await addSong('Test Song for PlayCount', testArtistId, testAudioFile, testImageFile);
    testSongId = testSong.id;
  });

  afterAll(async () => {
    // テストデータを削除
    const testArtist = await prisma.artist.findFirst({
      where: { name: 'Test Artist for PlayCount' },
      include: { songs: true }
    });

    if (testArtist) {
      if (testArtist.songs.length > 0) {
        await prisma.song.deleteMany({
          where: { artistId: testArtist.id }
        });
      }

      await prisma.artist.delete({
        where: { id: testArtist.id }
      });
    }

    // アップロードされたファイルを削除
    const uploadDir = path.join(process.cwd(), 'static', 'uploads');
    if (fs.existsSync(uploadDir)) {
      fs.readdirSync(uploadDir).forEach(file => {
        const filePath = path.join(uploadDir, file);
        const stats = fs.statSync(filePath);
        // テスト実行中に作成されたファイルを削除（UUID形式のファイル名）
        if (stats.isFile()) {
          fs.unlinkSync(filePath);
        }
      });
    }

    await prisma.$disconnect();
  });

  it('should increment playCount by 1', async () => {
    // 初期状態を確認（playCountは0のはず）
    const originalSong = await prisma.song.findUnique({
      where: { id: testSongId },
    });

    if (!originalSong) {
      throw new Error('Test song not found');
    }

    const initialPlayCount = originalSong.playCount;

    // 再生回数を1カウントアップ
    const updatedSong = await incrementPlayCount(testSongId);

    expect(updatedSong).toBeDefined();
    expect(updatedSong.playCount).toBe(initialPlayCount + 1);

    // データベースから取得して確認
    const savedSong = await prisma.song.findUnique({
      where: { id: testSongId },
    });

    expect(savedSong).toBeDefined();
    expect(savedSong?.playCount).toBe(initialPlayCount + 1);
  });

  it('should increment playCount multiple times correctly', async () => {
    // 初期状態を確認
    const beforeSong = await prisma.song.findUnique({
      where: { id: testSongId },
    });

    if (!beforeSong) {
      throw new Error('Test song not found');
    }

    const initialPlayCount = beforeSong.playCount;

    // 3回カウントアップ
    await incrementPlayCount(testSongId);
    await incrementPlayCount(testSongId);
    const finalSong = await incrementPlayCount(testSongId);

    expect(finalSong.playCount).toBe(initialPlayCount + 3);

    // データベースから取得して確認
    const savedSong = await prisma.song.findUnique({
      where: { id: testSongId },
    });

    expect(savedSong).toBeDefined();
    expect(savedSong?.playCount).toBe(initialPlayCount + 3);
  });

  it('should not modify other song properties', async () => {
    // 曲の情報を取得
    const beforeSong = await prisma.song.findUnique({
      where: { id: testSongId },
    });

    if (!beforeSong) {
      throw new Error('Test song not found');
    }

    const originalTitle = beforeSong.title;
    const originalArtistId = beforeSong.artistId;
    const originalAudio = beforeSong.audio;
    const originalImage = beforeSong.image;

    // 再生回数をカウントアップ
    const updatedSong = await incrementPlayCount(testSongId);

    // 他のプロパティが変更されていないことを確認
    expect(updatedSong.title).toBe(originalTitle);
    expect(updatedSong.artistId).toBe(originalArtistId);
    expect(updatedSong.audio).toBe(originalAudio);
    expect(updatedSong.image).toBe(originalImage);
    expect(updatedSong.playCount).toBe(beforeSong.playCount + 1);
  });
});

