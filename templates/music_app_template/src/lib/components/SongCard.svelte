<script lang="ts">
  import type { SongWithArtist } from '$lib/type';
  import { favoriteIds, addToFavorite, removeFromFavorite } from '$lib/module/favorite';
  import { playSong } from '$lib/module/player';
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';

  export let song: SongWithArtist;

  // 画像パス制御
  const artworkSrc = song.image && song.image !== ''
    ? song.image
    : '/img/song_default.webp';

  /**
   * お気に入り追加処理
   */
  function handleAddFavorite() {
    addToFavorite(song.id);
  }

  /**
   * お気に入り削除処理
   */
  function handleRemoveFavorite() {
    removeFromFavorite(song.id);
  }

  /**
   * 曲再生処理 + 再生数表示のリアクティブ反映
   */
  async function handlePlaySong() {
    await playSong(song);

    // 再生回数インクリメントAPIはplayer.tsから呼ばれるためここではAPIのみでカウンタを更新
    // 正確な値をfetchし表示を反映
    if (typeof window !== 'undefined') {
      try {
        const res = await fetch(`/api/songs/${encodeURIComponent(song.id)}`);
        if (res.ok) {
          const data: SongWithArtist = await res.json();
          playCount = data.playCount;
        } else {
          // 応答エラー時は+1で暫定表示
          playCount = playCount + 1;
        }
      } catch {
        // 通信失敗時は+1で暫定表示
        playCount = playCount + 1;
      }
    }
  }

  // SSG/SSR考慮（window未定義時localStorage等アクセス注意）→ storeの内容取得はクライアントのみ
  let isClient = false;
  // SSR防止のためonMountで判断
  onMount(() => {
    isClient = typeof window !== 'undefined';
  });

  // ストアを購読してリアクティブに更新されるようにする
  // テンプレート内では$を使用するルールだが、リアクティブステートメント内でも$を使用可能
  $: isFavorite = isClient && get(favoriteIds).includes(song.id);

  // 再生数表示用state
  let playCount: number = song.playCount;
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
    <div class="text-xs text-gray-400 mt-1 w-full text-center">
      再生数: {playCount}回
    </div>
  </div>

  <!-- 下部: 操作ボタン -->
  <div class="flex justify-between items-center px-4 py-3 border-t border-gray-700">
    <!-- 再生ボタン -->
    {#if isClient}
      <button
        type="button"
        class="bg-white text-gray-800 rounded-full w-10 h-10 flex items-center justify-center shadow hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-white transition"
        aria-label="再生"
        on:click={handlePlaySong}
      >
        <!-- 再生アイコン（右向き三角） -->
        <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
          <polygon points="5,3 19,12 5,21" />
        </svg>
      </button>
    {:else}
      <!-- SSR時は再生ボタン無効 -->
      <button
        type="button"
        class="bg-white text-gray-800 rounded-full w-10 h-10 flex items-center justify-center shadow opacity-50 cursor-not-allowed"
        aria-label="再生（クライアントで有効）"
        disabled
        tabindex="-1"
      >
        <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
          <polygon points="5,3 19,12 5,21" />
        </svg>
      </button>
    {/if}

    <!-- お気に入りボタン -->
    {#if isClient}
      {#if isFavorite}
        <!-- 追加済み：お気に入りから削除 -->
        <button
          type="button"
          class="ml-4 text-red-400 hover:text-gray-400 transition"
          aria-label="お気に入りから削除"
          on:click={handleRemoveFavorite}
        >
          <!-- ハートアイコン（塗りつぶし） -->
          <svg class="w-6 h-6" fill="currentColor" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M12 20s-6.28-5.43-8.64-8.13c-1.7-2.01-1.36-5.14 1.13-6.35C6.04 4.1 8.1 5.47 9 7.09 9.9 5.47 11.96 4.1 13.51 5.52c2.49 1.2 2.83 4.33 1.13 6.35C18.28 14.57 12 20 12 20z"/>
          </svg>
        </button>
      {:else}
        <!-- 追加前：お気に入り追加 -->
        <button
          type="button"
          class="ml-4 text-gray-400 hover:text-red-400 transition"
          aria-label="お気に入りに追加"
          on:click={handleAddFavorite}
        >
          <!-- ハートアイコン（アウトライン） -->
          <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M12 20s-6.28-5.43-8.64-8.13c-1.7-2.01-1.36-5.14 1.13-6.35C6.04 4.1 8.1 5.47 9 7.09 9.9 5.47 11.96 4.1 13.51 5.52c2.49 1.2 2.83 4.33 1.13 6.35C18.28 14.57 12 20 12 20z"/>
          </svg>
        </button>
      {/if}
    {:else}
      <!-- SSRの場合: ボタン表示しない -->
      <button
        type="button"
        class="ml-4 text-gray-400 transition cursor-not-allowed"
        aria-label="お気に入り（クライアントで有効）"
        disabled
        tabindex="-1"
      >
        <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path d="M12 20s-6.28-5.43-8.64-8.13c-1.7-2.01-1.36-5.14 1.13-6.35C6.04 4.1 8.1 5.47 9 7.09 9.9 5.47 11.96 4.1 13.51 5.52c2.49 1.2 2.83 4.33 1.13 6.35C18.28 14.57 12 20 12 20z"/>
        </svg>
      </button>
    {/if}
  </div>
</div>
