<script lang="ts">
  import type { ArtistWithSongs } from '$lib/type';

  export let artist: ArtistWithSongs;
</script>

<div class="flex flex-col items-center bg-gray-800 rounded-lg shadow-md p-4">
  <a href={`/artists/${artist.id}`} class="flex flex-col items-center w-full focus:outline-none focus:ring-2 focus:ring-white rounded transition">
    <img
      src={artist.image ? artist.image : '/img/artist_default.webp'}
      alt={artist.name}
      class="w-32 h-32 rounded-full object-cover mb-4 bg-gray-700"
      loading="lazy"
    />
    <span class="text-white text-lg font-semibold hover:underline">{artist.name}</span>
  </a>
</div>
