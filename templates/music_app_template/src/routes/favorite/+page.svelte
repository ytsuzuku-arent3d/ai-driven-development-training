<script lang="ts">
  import { onMount } from 'svelte';
  import { get as getStore } from 'svelte/store';
  import { favoriteIds, getFavorite } from '$lib/module/favorite';
  import SongCard from '$lib/components/SongCard.svelte';
  import type { SongWithArtist } from '$lib/type';

  let favoriteSongs: SongWithArtist[] = [];
  let isLoading = true;

  // SSR対応
  let isClient = false;

  // 初回マウントでお気に入り取得
  onMount(async () => {
    isClient = typeof window !== 'undefined';
    if (!isClient) {
      isLoading = false;
      return;
    }
    await loadFavoriteSongs();
  });

  // お気に入りが変わったら再取得
  $: if (isClient) {
    // $favoriteIdsはカスタムルールによりscript内では使わずgetStoreで読む
    const ids = getStore(favoriteIds);
    // SSRやマウント前はundefinedになる可能性も考慮
    if (Array.isArray(ids)) {
      refreshFavoriteSongs(ids);
    }
  }

  // 比較用
  let prevIds: number[] = [];

  async function refreshFavoriteSongs(currentIds: number[]) {
    // 配列同値なら変化なし
    const currentIdsSorted = currentIds.slice().sort();
    const prevIdsSorted = prevIds.slice().sort();
    if (JSON.stringify(currentIdsSorted) === JSON.stringify(prevIdsSorted)) {
      return;
    }
    
    // お気に入りが空になった場合は即座にクリア
    if (currentIds.length === 0) {
      favoriteSongs = [];
      prevIds = [];
      return;
    }
    
    // お気に入りが減った場合（解除された場合）、即座に現在のリストから削除
    const removedIds = prevIds.filter(id => !currentIds.includes(id));
    if (removedIds.length > 0) {
      // 即座に画面を更新（UX向上のため）
      favoriteSongs = favoriteSongs.filter(song => currentIds.includes(song.id));
    }
    
    prevIds = currentIds.slice();
    
    // お気に入りが増えた場合や、初回ロードの場合はAPIから取得
    const addedIds = currentIds.filter(id => !prevIdsSorted.includes(id));
    if (addedIds.length > 0 || prevIdsSorted.length === 0) {
      await loadFavoriteSongs();
    }
  }

  async function loadFavoriteSongs() {
    if (!isClient) {
      favoriteSongs = [];
      isLoading = false;
      return;
    }
    isLoading = true;

    // ストアから現在のお気に入りIDを取得
    const currentFavoriteIds = getStore(favoriteIds);
    
    if (!Array.isArray(currentFavoriteIds) || currentFavoriteIds.length === 0) {
      favoriteSongs = [];
      isLoading = false;
      return;
    }

    // API fetch
    const idsParam = currentFavoriteIds.join(',');
    const res = await fetch(`/api/songs?ids=${idsParam}`);
    if (res.ok) {
      const fetchedSongs: SongWithArtist[] = await res.json();
      
      // 現在のお気に入りIDリストでフィルタリング（お気に入りから削除された曲を除外）
      const filteredSongs = fetchedSongs.filter(song => currentFavoriteIds.includes(song.id));
      
      // デフォルト画像適用
      favoriteSongs = filteredSongs.map((s) => ({
        ...s,
        image: s.image && s.image !== '' ? s.image : '/img/song_default.webp',
        artist: s.artist
          ? {
              ...s.artist,
              image: s.artist.image && s.artist.image !== '' ? s.artist.image : '/img/artist_default.webp',
              profile: s.artist.profile ?? null
            }
          : {
              name: '',
              id: -1,
              profile: null,
              image: '/img/artist_default.webp'
            }
      }));
    } else {
      favoriteSongs = [];
    }
    isLoading = false;
  }
</script>

<div class="min-h-screen bg-gray-700 py-8">
  <div class="container mx-auto px-4">
    <h1 class="text-3xl font-bold text-white mb-6">お気に入り</h1>

    {#if isLoading}
      <div class="text-white text-center py-20">読み込み中...</div>
    {:else if favoriteSongs.length === 0}
      <div class="bg-gray-800 text-white rounded-lg p-8 text-center shadow">
        お気に入りに追加されている曲はありません
      </div>
    {:else}
      <div class="flex flex-row flex-wrap gap-6">
        {#each favoriteSongs as song (song.id)}
          <SongCard {song} />
        {/each}
      </div>
    {/if}
  </div>
</div>
