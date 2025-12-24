<script lang="ts">
  import SongCard from '$lib/components/SongCard.svelte';
  import type { SongWithArtist } from '$lib/type';

  // 仮のSongWithArtist型データ
  const mockFavoriteSongs: SongWithArtist[] = [
    {
      id: 1,
      title: "仮タイトル1",
      image: "",
      audio: "",
      artistId: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      artist: {
        id: 1,
        name: "仮アーティストA",
        image: "",
        profile: "このアーティストは仮です。",
        createdAt: new Date(),
        updatedAt: new Date()
      }
    },
    {
      id: 2,
      title: "仮タイトル2",
      image: "/img/song_default.webp",
      audio: "",
      artistId: 2,
      createdAt: new Date(),
      updatedAt: new Date(),
      artist: {
        id: 2,
        name: "仮アーティストB",
        image: "",
        profile: "仮のアーティスト紹介。",
        createdAt: new Date(),
        updatedAt: new Date()
      }
    }
  ];

  // 下記で配列を空にするとお気に入りゼロの表示を確認できます
  // const mockFavoriteSongs: SongWithArtist[] = [];
</script>

<div class="min-h-screen bg-gray-700 py-8">
  <div class="container mx-auto px-4">
    <h1 class="text-3xl font-bold text-white mb-6">お気に入り</h1>

    {#if mockFavoriteSongs.length === 0}
      <div class="bg-gray-800 text-white rounded-lg p-8 text-center shadow">
        お気に入りに追加されている曲はありません
      </div>
    {:else}
      <div class="flex flex-row flex-wrap gap-6">
        {#each mockFavoriteSongs as song (song.id)}
          <SongCard {song} />
        {/each}
      </div>
    {/if}
  </div>
</div>
