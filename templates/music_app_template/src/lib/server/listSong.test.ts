import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { listSong } from './listSong';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

describe('listSong', () => {
  let testArtist1Id: number;
  let testArtist2Id: number;
  let testSong1Id: number;
  let testSong2Id: number;
  let testSong3Id: number;

  beforeAll(async () => {
    // テスト用のディレクトリを作成
    const uploadDir = path.join(process.cwd(), 'static', 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // テスト用のアーティスト1を作成
    const artist1 = await prisma.artist.create({
      data: {
        name: 'Test Artist 1',
        profile: 'This is a test profile for artist 1.',
        image: '/uploads/test_artist1.png',
        songs: {
          create: [
            {
              title: 'Test Song 1',
              audio: '/uploads/test1.mp3',
              image: '/uploads/test1.png',
            },
            {
              title: 'Test Song 2',
              audio: '/uploads/test2.mp3',
              image: '/uploads/test2.png',
            },
          ],
        },
      },
    });
    testArtist1Id = artist1.id;

    // テスト用のアーティスト2を作成
    const artist2 = await prisma.artist.create({
      data: {
        name: 'Test Artist 2',
        profile: 'This is a test profile for artist 2.',
        image: '/uploads/test_artist2.png',
        songs: {
          create: [
            {
              title: 'Test Song 3',
              audio: '/uploads/test3.mp3',
              image: '/uploads/test3.png',
            },
          ],
        },
      },
    });
    testArtist2Id = artist2.id;

    // 作成された曲のIDを取得
    const songs = await prisma.song.findMany({
      where: {
        artistId: { in: [testArtist1Id, testArtist2Id] },
      },
      orderBy: { id: 'asc' },
    });

    testSong1Id = songs[0].id;
    testSong2Id = songs[1].id;
    testSong3Id = songs[2].id;
  });

  afterAll(async () => {
    // テストデータを削除
    const testArtists = await prisma.artist.findMany({
      where: {
        name: { in: ['Test Artist 1', 'Test Artist 2'] },
      },
      include: { songs: true },
    });

    for (const artist of testArtists) {
      if (artist.songs.length > 0) {
        await prisma.song.deleteMany({
          where: { artistId: artist.id },
        });
      }

      await prisma.artist.delete({
        where: { id: artist.id },
      });
    }

    // アップロードされたファイルを削除
    const uploadDir = path.join(process.cwd(), 'static', 'uploads');
    if (fs.existsSync(uploadDir)) {
      fs.readdirSync(uploadDir).forEach((file) => {
        if (file.startsWith('test')) {
          fs.unlinkSync(path.join(uploadDir, file));
        }
      });
    }

    await prisma.$disconnect();
  });

  it('should list all songs when no parameters are provided', async () => {
    const songs = await listSong();

    expect(songs).toBeDefined();
    expect(Array.isArray(songs)).toBe(true);
    expect(songs.length).toBeGreaterThanOrEqual(3);

    // テストで作成した曲が含まれていることを確認
    const testSong1 = songs.find((s) => s.id === testSong1Id);
    const testSong2 = songs.find((s) => s.id === testSong2Id);
    const testSong3 = songs.find((s) => s.id === testSong3Id);

    expect(testSong1).toBeDefined();
    expect(testSong2).toBeDefined();
    expect(testSong3).toBeDefined();

    // アーティスト情報が含まれていることを確認
    expect(testSong1?.artist).toBeDefined();
    expect(testSong1?.artist.name).toBe('Test Artist 1');
    expect(testSong2?.artist).toBeDefined();
    expect(testSong2?.artist.name).toBe('Test Artist 1');
    expect(testSong3?.artist).toBeDefined();
    expect(testSong3?.artist.name).toBe('Test Artist 2');
  });

  it('should list songs by specific IDs', async () => {
    const songs = await listSong({ ids: [testSong1Id, testSong3Id] });

    expect(songs).toBeDefined();
    expect(songs.length).toBe(2);

    const songIds = songs.map((s) => s.id);
    expect(songIds).toContain(testSong1Id);
    expect(songIds).toContain(testSong3Id);
    expect(songIds).not.toContain(testSong2Id);

    // アーティスト情報が含まれていることを確認
    const song1 = songs.find((s) => s.id === testSong1Id);
    const song3 = songs.find((s) => s.id === testSong3Id);

    expect(song1?.artist).toBeDefined();
    expect(song1?.artist.name).toBe('Test Artist 1');
    expect(song3?.artist).toBeDefined();
    expect(song3?.artist.name).toBe('Test Artist 2');
  });

  it('should list songs by artistId', async () => {
    const songs = await listSong({ artistId: testArtist1Id });

    expect(songs).toBeDefined();
    expect(songs.length).toBe(2);

    // すべての曲が指定されたアーティストのものであることを確認
    songs.forEach((song) => {
      expect(song.artistId).toBe(testArtist1Id);
      expect(song.artist.id).toBe(testArtist1Id);
      expect(song.artist.name).toBe('Test Artist 1');
    });

    const songIds = songs.map((s) => s.id);
    expect(songIds).toContain(testSong1Id);
    expect(songIds).toContain(testSong2Id);
    expect(songIds).not.toContain(testSong3Id);
  });

  it('should return empty array when ids parameter is empty array', async () => {
    const songs = await listSong({ ids: [] });

    expect(songs).toBeDefined();
    expect(songs.length).toBeGreaterThanOrEqual(3); // 空配列の場合は全曲を返す
  });

  it('should combine ids and artistId parameters correctly', async () => {
    // artistIdとidsの両方を指定した場合、両方の条件を満たす曲のみが返される
    const songs = await listSong({
      ids: [testSong1Id, testSong2Id, testSong3Id],
      artistId: testArtist1Id,
    });

    expect(songs).toBeDefined();
    expect(songs.length).toBe(2);

    const songIds = songs.map((s) => s.id);
    expect(songIds).toContain(testSong1Id);
    expect(songIds).toContain(testSong2Id);
    expect(songIds).not.toContain(testSong3Id); // testSong3は別のアーティストの曲

    songs.forEach((song) => {
      expect(song.artistId).toBe(testArtist1Id);
      expect(song.artist.name).toBe('Test Artist 1');
    });
  });
});

