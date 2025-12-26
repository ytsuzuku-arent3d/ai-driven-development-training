import { writable, readable, get, type Writable, type Readable } from 'svelte/store';
import type { SongWithArtist } from '../type';

// SSR対応: window未定義の場合はオーディオ操作をスキップ
const isBrowser: boolean = typeof window !== 'undefined';

// ストア
export const isPlaying: Writable<boolean> = writable(false);
export const currentSong: Writable<SongWithArtist | null> = writable(null);
export const currentAudio: Writable<HTMLAudioElement | null> = writable(null);
export const audioDuration: Writable<number> = writable(0);
export const playbackTime: Readable<number> = readable(0, (set) => {
  let interval: ReturnType<typeof setInterval> | undefined;
  if (!isBrowser) return () => {};

  // audioのcurrentTimeを監視
  const unsub = currentAudio.subscribe((audio) => {
    if (interval) clearInterval(interval);
    if (audio) {
      interval = setInterval(() => {
        set(audio.currentTime ?? 0);
      }, 250);
    } else {
      set(0);
    }
  });
  return () => {
    unsub();
    if (interval) clearInterval(interval);
  };
});
export const currentVolume: Writable<number> = writable(1.0);

// 再生中のイベント管理用
let endedHandler: (() => void) | null = null;
let loadedMetadataHandler: (() => void) | null = null;

function cleanupAudioEvents(audio: HTMLAudioElement | null) {
  if (!audio) return;
  if (endedHandler) audio.removeEventListener('ended', endedHandler);
  if (loadedMetadataHandler) audio.removeEventListener('loadedmetadata', loadedMetadataHandler);
}

// 再生数インクリメントAPI呼び出し関数
async function incrementPlayCount(songId: number): Promise<void> {
  if (!isBrowser) return;
  // PUT /api/songs/[id]
  await fetch(`/api/songs/${encodeURIComponent(songId)}`, {
    method: 'PUT'
  });
}

// 再生機能
export async function playSong(song: SongWithArtist): Promise<void> {
  if (!isBrowser || !song.audio) return;

  const previousAudio = get(currentAudio);
  const prevSong = get(currentSong);

  // 同じ曲なら再開
  if (
    previousAudio !== null &&
    prevSong !== null &&
    prevSong.id === song.id
  ) {
    previousAudio.play();
    isPlaying.set(true);
    return;
  }

  // 別曲なら一度停止・イベントクリーンアップ
  if (previousAudio !== null) {
    previousAudio.pause();
    cleanupAudioEvents(previousAudio);
  }

  // 再生数インクリメントAPIを呼び出す
  if (song.id !== undefined && song.id !== null) {
    // 非同期で呼び出し、awaitしなくてもOK（awaitも問題ない）
    incrementPlayCount(song.id);
  }

  // 新規オーディオ作成
  const audio = new window.Audio(song.audio);

  // 音量
  const volume = get(currentVolume);
  audio.volume = volume;

  // 曲再生終了時
  endedHandler = () => {
    isPlaying.set(false);
  };
  audio.addEventListener('ended', endedHandler);

  // メタデータ読み込み時(長さ取得)
  loadedMetadataHandler = () => {
    audioDuration.set(audio.duration);
  };
  audio.addEventListener('loadedmetadata', loadedMetadataHandler);

  // ストア更新
  currentAudio.set(audio);
  currentSong.set(song);

  try {
    await audio.play();
    isPlaying.set(true);

    // duration: 初回の時点で読み込めてる場合セット
    if (typeof audio.duration === 'number' && !isNaN(audio.duration) && audio.duration > 0) {
      audioDuration.set(audio.duration);
    }
  } catch (err) {
    // 再生エラー詳細出力
    isPlaying.set(false);
    // eslint-disable-next-line no-console
    console.error('[Player] 再生エラー', {
      function: 'playSong',
      songId: song.id,
      audioUrl: song.audio,
      error: err
    });
    // 必要ならUI通知用: 本モジュールではconsoleのみ
  }
}

// 停止機能
export function stopSong(): void {
  if (!isBrowser) return;
  const audio = get(currentAudio);

  if (audio !== null) {
    audio.pause();
    isPlaying.set(false);
    // paused状態だが再度playSongで続きから再生される
  }
}

// 音量調整機能
export function setVolume(volume: number): void {
  currentVolume.set(volume);
  if (!isBrowser) return;
  const audio = get(currentAudio);
  if (audio !== null) {
    audio.volume = volume;
  }
}

// 現在の再生位置（秒単位）を取得する
export function getCurrentPlaybackTime(): number {
  if (!isBrowser) return 0;
  const audio = get(currentAudio);
  if (audio !== null) {
    return audio.currentTime;
  }
  return 0;
}

// 再生中の曲の総再生時間（秒単位）を取得する
export function getAudioDuration(): number {
  if (!isBrowser) return 0;
  const audio = get(currentAudio);
  if (audio !== null && typeof audio.duration === 'number' && !isNaN(audio.duration)) {
    return audio.duration;
  }
  return get(audioDuration);
}
