<script lang="ts">
  import SongCard from '$lib/components/SongCard.svelte';
  import type { ArtistWithSongs, SongWithArtist } from '$lib/type';
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { writable } from 'svelte/store';

  // SSR対応
  const artist = writable<ArtistWithSongs | null>(null);
  const songs = writable<SongWithArtist[]>([]);
  const isLoading = writable(true);

  // アーティストID取得（ルーティングパラメータ）
  let artistId: number | null = null;
  $: artistId = parseInt($page.params.id, 10);

  // fetch artist info
  async function fetchArtist(id: number) {
    // APIはFormData形式ではなくGETでの単機能
    const res = await fetch(`/api/artists?id=${id}`);
    // 仕様: /api/artists は配列返却（listArtist参照）
    if (!res.ok) throw new Error('アーティスト情報の取得に失敗しました');
    const data: ArtistWithSongs[] = await res.json();
    if (data.length === 0) throw new Error('アーティストが見つかりません');
    artist.set(data[0]);
    return data[0];
  }

  // fetch artist songs
  async function fetchSongs(id: number) {
    const res = await fetch(`/api/songs?artistId=${id}`);
    if (!res.ok) throw new Error('曲情報の取得に失敗しました');
    const data: SongWithArtist[] = await res.json();
    songs.set(data);
    return data;
  }

  // SSR/CSR両対応でマウント時にデータ取得
  onMount(async () => {
    // SSR等undefined対策
    if (typeof window === 'undefined') return;
    isLoading.set(true);
    try {
      await fetchArtist(artistId as number);
      await fetchSongs(artistId as number);
    } finally {
      isLoading.set(false);
    }
  });

  // アーティスト画像用（ストアを購読してリアクティブに更新）
  $: artistImage = $artist?.image && $artist.image !== '' 
    ? ($artist.image.startsWith('/') ? $artist.image : `/uploads/${$artist.image}`)
    : '/img/artist_default.webp';
</script>

<div class="min-h-screen bg-gray-700 py-10 px-4">
  {#if $isLoading}
    <div class="text-white text-center py-20">読み込み中...</div>
  {:else if $artist}
    <!-- アーティスト情報 -->
    <div class="flex items-center bg-gray-800 rounded-lg p-6 mb-8">
      <img
        src={artistImage}
        alt="アーティスト画像"
        class="w-32 h-32 object-cover rounded-full bg-gray-600 mr-8"
        loading="lazy"
      />
      <div>
        <h1 class="text-3xl font-bold text-white mb-2">{$artist.name}</h1>
        <p class="text-gray-300">{$artist.profile}</p>
      </div>
    </div>

    <!-- 曲一覧見出し -->
    <h2 class="text-2xl font-semibold text-white mb-4">曲一覧</h2>
    <!-- 曲リスト 横並び -->
    <div class="flex flex-row flex-wrap gap-6">
      {#if $songs.length === 0}
        <div class="text-gray-400 text-lg py-10">このアーティストの曲はありません。</div>
      {:else}
        {#each $songs as song (song.id)}
          <SongCard {song} />
        {/each}
      {/if}
    </div>
  {:else}
    <div class="text-red-400 text-center py-20">アーティスト情報が見つかりません。</div>
  {/if}
</div>
