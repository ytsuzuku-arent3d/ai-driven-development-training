<script lang="ts">
  // 型定義 (本来$lib/typeからimport)
  type Artist = {
    id: number;
    name: string;
    profile?: string | null;
    image?: string | null;
  };

  type SongWithArtist = {
    id: number;
    title: string;
    artistId: number;
    audio: string;
    image?: string | null;
    playCount: number;
    artist: Artist;
  };

  // 仮のアーティストデータ
  const artists: Artist[] = [
    {
      id: 1,
      name: '空想 太郎',
      profile: 'ジャンルレスな空想音楽家。架空の街で活動中。',
      image: '/img/artist_default.webp'
    },
    {
      id: 2,
      name: '妄想 花子',
      profile: 'ノスタルジックな旋律と優しい歌声が特徴。',
      image: ''
    }
  ];

  // 仮の曲データ
  const songs: SongWithArtist[] = [
    {
      id: 101,
      title: "夜空を駆ける",
      artistId: 1,
      audio: '/uploads/sample1.mp3',
      image: '',
      playCount: 300,
      artist: artists[0]
    },
    {
      id: 102,
      title: "春風ドライブ",
      artistId: 2,
      audio: '/uploads/sample2.mp3',
      image: '/img/song_default.webp',
      playCount: 120,
      artist: artists[1]
    }
  ];

  import ArtistCard from '$lib/components/ArtistCard.svelte';
  import SongCard from '$lib/components/SongCard.svelte';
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
