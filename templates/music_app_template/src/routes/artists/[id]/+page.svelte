<script lang="ts">
  import SongCard from '$lib/components/SongCard.svelte';

  // 仮アーティストデータ
  const artist = {
    id: 1,
    name: 'ミライノハナ',
    profile: '近未来の都市で生まれ育ち、電子音楽と伝統的な旋律を融合する架空のアーティストです。',
    image: '/img/artist_default.webp'
  };

  // 仮曲データ（SongWithArtist型に準拠）
  const songs = [
    {
      id: 101,
      title: 'ネオンの花',
      audio: '/uploads/neon_flower.mp3',
      image: '/img/song_default.webp',
      playCount: 123,
      artist: artist
    },
    {
      id: 102,
      title: '未来駅',
      audio: '/uploads/future_station.mp3',
      image: '/img/song_default.webp',
      playCount: 87,
      artist: artist
    },
    {
      id: 103,
      title: '電脳ドリーム',
      audio: '/uploads/digital_dream.mp3',
      image: '/img/song_default.webp',
      playCount: 45,
      artist: artist
    }
  ];
</script>

<div class="min-h-screen bg-gray-700 py-10 px-4">
  <!-- アーティスト情報 -->
  <div class="flex items-center bg-gray-800 rounded-lg p-6 mb-8">
    <img
      src={artist.image || '/img/artist_default.webp'}
      alt="アーティスト画像"
      class="w-32 h-32 object-cover rounded-full bg-gray-600 mr-8"
      loading="lazy"
    />
    <div>
      <h1 class="text-3xl font-bold text-white mb-2">{artist.name}</h1>
      <p class="text-gray-300">{artist.profile}</p>
    </div>
  </div>

  <!-- 曲一覧見出し -->
  <h2 class="text-2xl font-semibold text-white mb-4">曲一覧</h2>
  <!-- 曲リスト 横並び -->
  <div class="flex flex-row flex-wrap gap-6">
    {#each songs as song (song.id)}
      <SongCard {song} />
    {/each}
  </div>
</div>

