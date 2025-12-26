<script lang="ts">
  import { onMount } from 'svelte';
  import ArtistCard from '$lib/components/ArtistCard.svelte';
  import SongCard from '$lib/components/SongCard.svelte';
  import type { ArtistWithSongs, SongWithArtist } from '$lib/type';

  let artists: ArtistWithSongs[] = [];
  let songs: SongWithArtist[] = [];

  // SSR考慮しwindow未定義時は何もしない
  onMount(async () => {
    // アーティスト一覧取得
    try {
      const res = await fetch('/api/artists');
      if (res.ok) {
        const fetched: ArtistWithSongs[] = await res.json();
        artists = fetched.map((a) => ({
          ...a,
          image: a.image && a.image !== '' ? a.image : '/img/artist_default.webp',
          profile: a.profile ?? null,
          songs: a.songs || []
        }));
      } else {
        artists = [];
      }
    } catch (e) {
      artists = [];
    }

    // 曲一覧取得
    try {
      const songRes = await fetch('/api/songs');
      if (songRes.ok) {
        const fetchedSongs: SongWithArtist[] = await songRes.json();
        // デフォルト画像補完
        songs = fetchedSongs.map((s) => ({
          ...s,
          image: s.image && s.image !== '' ? s.image : '/img/song_default.webp',
          artist: s.artist
            ? {
                // imageプロパティがnull許容になっていなければ、nullを許容するよう明示
                ...s.artist,
                image: s.artist.image && s.artist.image !== '' ? s.artist.image : '/img/artist_default.webp',
                profile: s.artist.profile ?? null
              }
            // 型エラー回避: 必ずartistオブジェクトを返す
            : {
                name: '',
                id: -1,
                profile: null,
                image: '/img/artist_default.webp'
              }
        }));
      } else {
        songs = [];
      }
    } catch (e) {
      songs = [];
    }
  });
</script>

<div class="min-h-screen bg-gray-700 px-6 py-8">
  <section class="mb-12">
    <h2 class="text-2xl font-bold text-gray-50 mb-6">アーティスト一覧</h2>
    <div class="flex flex-wrap gap-6">
      {#each artists as artist}
        <ArtistCard {artist} />
      {/each}
    </div>
  </section>

  <section>
    <h2 class="text-2xl font-bold text-gray-50 mb-6">曲一覧</h2>
    <div class="flex flex-wrap gap-6">
      {#each songs as song}
        <SongCard {song} />
      {/each}
    </div>
  </section>
</div>
