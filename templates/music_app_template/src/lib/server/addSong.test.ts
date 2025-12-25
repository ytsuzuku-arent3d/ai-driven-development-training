import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { addSong } from './addSong';
import { addArtist } from './addArtist';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

describe('addSong', () => {
  const testImageBuffer = Buffer.from('dummy image content');
  const testAudioBuffer = Buffer.from('dummy audio content');
  let testArtistId: number;

  beforeAll(async () => {
    // テスト用のディレクトリを作成
    const uploadDir = path.join(process.cwd(), 'static', 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // テスト用のアーティストを作成
    const testImageFile = new File([testImageBuffer], 'test-artist.png', {
      type: 'image/png',
      lastModified: new Date().getTime(),
    });

    // エラー対策のためにFile.prototype.arrayBufferを上書き
    testImageFile.arrayBuffer = async function() {
      return testImageBuffer.buffer;
    };

    const testArtist = await addArtist('Test Artist for Song', 'Test profile for song', testImageFile);
    testArtistId = testArtist.id;
  });

  afterAll(async () => {
    // テストデータを削除
    const testArtist = await prisma.artist.findFirst({
      where: { name: 'Test Artist for Song' },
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

  it('should add a new song with audio and image files to the database', async () => {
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

    const song = await addSong('Test Song', testArtistId, testAudioFile, testImageFile);

    expect(song).toBeDefined();
    expect(song.title).toBe('Test Song');
    expect(song.artistId).toBe(testArtistId);
    expect(song.audio).toMatch(/^\/uploads\/[a-f0-9-]+\.mp3$/);
    expect(song.image).toMatch(/^\/uploads\/[a-f0-9-]+\.png$/);

    // ファイルが実際に保存されていることを確認
    const uploadDir = path.join(process.cwd(), 'static', 'uploads');
    const audioFileName = song.audio.replace('/uploads/', '');
    const imageFileName = song.image?.replace('/uploads/', '');
    
    expect(fs.existsSync(path.join(uploadDir, audioFileName))).toBe(true);
    if (imageFileName) {
      expect(fs.existsSync(path.join(uploadDir, imageFileName))).toBe(true);
    }

    // データベースから取得して確認
    const savedSong = await prisma.song.findUnique({
      where: { id: song.id },
      include: { artist: true }
    });

    expect(savedSong).toBeDefined();
    expect(savedSong?.title).toBe('Test Song');
    expect(savedSong?.artistId).toBe(testArtistId);
    expect(savedSong?.artist.name).toBe('Test Artist for Song');
  });

  it('should add a new song without image file to the database', async () => {
    const testAudioFile = new File([testAudioBuffer], 'test-song-no-image.mp3', {
      type: 'audio/mpeg',
      lastModified: new Date().getTime(),
    });

    // エラー対策のためにFile.prototype.arrayBufferを上書き
    testAudioFile.arrayBuffer = async function() {
      return testAudioBuffer.buffer;
    };

    const song = await addSong('Test Song Without Image', testArtistId, testAudioFile, null);

    expect(song).toBeDefined();
    expect(song.title).toBe('Test Song Without Image');
    expect(song.artistId).toBe(testArtistId);
    expect(song.audio).toMatch(/^\/uploads\/[a-f0-9-]+\.mp3$/);
    expect(song.image).toBeNull();

    // 音声ファイルが実際に保存されていることを確認
    const uploadDir = path.join(process.cwd(), 'static', 'uploads');
    const audioFileName = song.audio.replace('/uploads/', '');
    expect(fs.existsSync(path.join(uploadDir, audioFileName))).toBe(true);
  });
});

