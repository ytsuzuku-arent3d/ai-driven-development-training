<script lang="ts">
  import type { SongWithArtist } from '$lib/type';

  export let song: SongWithArtist;

  // 画像パス制御
  const artworkSrc = song.image && song.image !== ''
    ? song.image
    : '/img/song_default.webp';

  // アーティスト画像パス(要件には表示不要のため省略)
</script>

<div class="bg-gray-800 rounded-lg shadow-md overflow-hidden flex flex-col items-stretch w-64">
  <!-- アートワーク -->
  <img
    src={artworkSrc}
    alt="アルバムアート"
    class="w-full h-48 object-cover bg-gray-700"
    loading="lazy"
  />

  <!-- 中央: 曲情報 -->
  <div class="flex flex-col flex-grow justify-center items-center p-4">
    <div class="text-lg font-semibold text-white text-center truncate w-full" title={song.title}>
      {song.title}
    </div>
    <a
      href={`/artists/${song.artist.id}`}
      class="text-sm text-gray-300 hover:underline mt-1 truncate w-full text-center"
      title={song.artist.name}
    >
      {song.artist.name}
    </a>
  </div>

  <!-- 下部: 操作ボタン -->
  <div class="flex justify-between items-center px-4 py-3 border-t border-gray-700">
    <!-- 再生ボタン -->
    <button
      type="button"
      class="bg-white text-gray-800 rounded-full w-10 h-10 flex items-center justify-center shadow hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-white transition"
      aria-label="再生"
      disabled
    >
      <!-- 再生アイコン（右向き三角） -->
      <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
        <polygon points="5,3 19,12 5,21" />
      </svg>
    </button>

    <!-- お気に入りボタン -->
    <button
      type="button"
      class="ml-4 text-gray-400 hover:text-red-400 transition"
      aria-label="お気に入りに追加"
      disabled
    >
      <!-- ハートアイコン（アウトライン） -->
      <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path d="M12 20s-6.28-5.43-8.64-8.13c-1.7-2.01-1.36-5.14 1.13-6.35C6.04 4.1 8.1 5.47 9 7.09 9.9 5.47 11.96 4.1 13.51 5.52c2.49 1.2 2.83 4.33 1.13 6.35C18.28 14.57 12 20 12 20z"/>
      </svg>
    </button>
  </div>
</div>
