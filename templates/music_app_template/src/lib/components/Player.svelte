<script lang="ts">
  // 仮のデータ
  const artwork = "/img/song_default.webp";
  const songTitle = "曲タイトル";
  const artistName = "アーティスト名";
  const isPlaying = true;
  const currentTime = 85; // 秒
  const duration = 221; // 秒
  const volume = 70;

  function formatTime(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
</script>

<div class="fixed bottom-0 left-0 w-full bg-gray-800 text-white z-50">
  <div class="flex items-center justify-between w-full px-8 py-4">
    <!-- 曲情報(左) -->
    <div class="flex items-center min-w-0">
      <img src={artwork} alt="カバー画像" class="w-16 h-16 rounded object-cover mr-4" />
      <div class="min-w-0">
        <div class="font-bold text-lg truncate">{songTitle}</div>
        <div class="text-sm text-gray-300 truncate">{artistName}</div>
      </div>
    </div>
    <!-- 再生コントロール(中央) -->
    <div class="flex flex-col items-center flex-1 px-8">
      <div class="flex items-center space-x-4">
        <button
          type="button"
          aria-label={isPlaying ? "一時停止" : "再生"}
          class="w-12 h-12 flex items-center justify-center rounded-full bg-white shadow text-gray-800 hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-white"
        >
          {#if isPlaying}
            <!-- 一時停止アイコン -->
            <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/>
              <rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/>
            </svg>
          {:else}
            <!-- 再生アイコン -->
            <svg xmlns="http://www.w3.org/2000/svg" class="w-8 h-8" viewBox="0 0 20 20" fill="currentColor">
              <polygon points="6,4 17,10 6,16" fill="currentColor"/>
            </svg>
          {/if}
        </button>
        <!-- 再生進捗表示修正 -->
        <div class="flex items-center space-x-2 w-64">
          <span class="text-xs min-w-fit">{formatTime(currentTime)}</span>
          <span class="text-xs min-w-fit">/ {formatTime(duration)}</span>
          <div class="relative w-40 h-1 bg-gray-600 rounded-lg overflow-hidden">
            <div
              class="absolute top-0 left-0 h-1 bg-white rounded transition-all"
              style="width: {Math.min(100, (currentTime/duration)*100)}%;"
            ></div>
          </div>
        </div>
      </div>
    </div>
    <!-- 音量(右) -->
    <div class="flex items-center space-x-2">
      <!-- スピーカーアイコン -->
      <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-gray-200" viewBox="0 0 24 24" fill="currentColor">
        <path d="M3 10v4h4l5 5V5l-5 5H3z"/>
        <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v8.06A4.992 4.992 0 0 0 16.5 12z"/>
      </svg>
      <!-- 音量スライダー(ダミー) -->
      <input
        type="range"
        min="0"
        max="100"
        value={volume}
        class="w-20 accent-white"
        aria-label="音量"
        readonly
      />
    </div>
  </div>
</div>

