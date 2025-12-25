import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { updateSong } from './updateSong';
import { addSong } from './addSong';
import { addArtist } from './addArtist';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

describe('updateSong', () => {
  const testImageBuffer = Buffer.from('dummy image content');
  const testAudioBuffer = Buffer.from('dummy audio content');
  const updatedImageBuffer = Buffer.from('updated image content');
  const updatedAudioBuffer = Buffer.from('updated audio content');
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

    const testArtist = await addArtist('Test Artist for Update', 'Test profile for update', testArtistImageFile);
    testArtistId = testArtist.id;

    // テスト用の曲を作成
    const testAudioFile = new File([testAudioBuffer], 'original-song.mp3', {
      type: 'audio/mpeg',
      lastModified: new Date().getTime(),
    });

    const testImageFile = new File([testImageBuffer], 'original-song.png', {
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

    const testSong = await addSong('Original Song', testArtistId, testAudioFile, testImageFile);
    testSongId = testSong.id;
  });

  afterAll(async () => {
    // テストデータを削除
    const testArtist = await prisma.artist.findFirst({
      where: { name: 'Test Artist for Update' },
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
        if (file.startsWith('test') || file.startsWith('original') || file.startsWith('updated')) {
          fs.unlinkSync(path.join(uploadDir, file));
        }
      });
    }

    await prisma.$disconnect();
  });

  it('should update song title, image, and audio files in the database', async () => {
    const updatedAudioFile = new File([updatedAudioBuffer], 'updated-song.mp3', {
      type: 'audio/mpeg',
      lastModified: new Date().getTime(),
    });

    const updatedImageFile = new File([updatedImageBuffer], 'updated-song.png', {
      type: 'image/png',
      lastModified: new Date().getTime(),
    });

    // エラー対策のためにFile.prototype.arrayBufferを上書き
    updatedAudioFile.arrayBuffer = async function() {
      return updatedAudioBuffer.buffer;
    };

    updatedImageFile.arrayBuffer = async function() {
      return updatedImageBuffer.buffer;
    };

    const originalSong = await prisma.song.findUnique({
      where: { id: testSongId },
    });

    if (!originalSong) {
      throw new Error('Original song not found');
    }

    const updatedSong = await updateSong(testSongId, 'Updated Song', updatedImageFile, updatedAudioFile);

    expect(updatedSong).toBeDefined();
    expect(updatedSong.title).toBe('Updated Song');
    expect(updatedSong.artistId).toBe(testArtistId);
    expect(updatedSong.image).toMatch(/^\/static\/uploads\/updated-song\.png$/);
    expect(updatedSong.audio).toMatch(/^\/static\/uploads\/updated-song\.mp3$/);

    // ファイルが実際に保存されていることを確認
    const uploadDir = path.join(process.cwd(), 'static', 'uploads');
    const audioFileName = updatedSong.audio.replace('/static/uploads/', '');
    const imageFileName = updatedSong.image?.replace('/static/uploads/', '');
    
    expect(fs.existsSync(path.join(uploadDir, audioFileName))).toBe(true);
    if (imageFileName) {
      expect(fs.existsSync(path.join(uploadDir, imageFileName))).toBe(true);
    }

    // データベースから取得して確認
    const savedSong = await prisma.song.findUnique({
      where: { id: updatedSong.id },
      include: { artist: true }
    });

    expect(savedSong).toBeDefined();
    expect(savedSong?.title).toBe('Updated Song');
    expect(savedSong?.artistId).toBe(testArtistId);
    expect(savedSong?.artist.name).toBe('Test Artist for Update');
  });
});

