<script lang="ts">
  import { onMount } from "svelte";

  type Photo = {
    title: string;
    link: string;
    media: { m: string };
    distance?: number;
    distanceText?: string;
    description?: string;
    [key: string]: any;
  };

  let photos: Photo[] = [];
  let loading: boolean = true;
  let error: string | null = null;
  let minDistance = 0;
  let maxDistance = 0;
  let hoveredPhoto: Photo | null = null;
  let hoveredPhotoPosition: { left: number; top: number } | null = null;
  let tooltipX = 0;
  let tooltipY = 0;
  let tooltipTransform = 'translateX(-50%)';

  // 距離に基づいて位置を計算する関数
  function getPosition(distance: number): number {
    if (maxDistance === minDistance) return 5; // 左端を5%に設定
    // 左端を5%、右端を95%の範囲で配置（全体的に右にシフト）
    const minPercent = 5;
    const maxPercent = 95;
    return minPercent + ((distance - minDistance) / (maxDistance - minDistance)) * (maxPercent - minPercent);
  }

  // 目盛りの値を計算する関数
  function getScaleMarks(count: number): number[] {
    const marks: number[] = [];
    for (let i = 0; i <= count; i++) {
      marks.push(minDistance + ((maxDistance - minDistance) * i) / count);
    }
    return marks;
  }

  // 距離をフォーマットする関数
  function formatDistance(distance: number): string {
    if (distance >= 1_000_000_000) {
      return `${(distance / 1_000_000_000).toFixed(1)} billion`;
    } else if (distance >= 1_000_000) {
      return `${(distance / 1_000_000).toFixed(1)} million`;
    } else if (distance >= 1_000) {
      return `${(distance / 1_000).toFixed(1)} thousand`;
    }
    return distance.toString();
  }

  // DescriptionのHTMLを整形する関数
  function formatDescription(html: string): string {
    if (!html) return '';
    
    // HTMLタグを保持しつつ、基本的な整形を行う
    // 改行を<br>に変換（既にHTMLタグがある場合はそのまま）
    let formatted = html
      .replace(/\n/g, '<br>')
      .replace(/<p>/g, '<p>')
      .replace(/<\/p>/g, '</p>')
      .replace(/<br\s*\/?>/gi, '<br>');
    
    // リンクタグのtarget属性を追加（外部リンクを新しいタブで開く）
    formatted = formatted.replace(/<a\s+href="([^"]+)"/gi, '<a href="$1" target="_blank" rel="noopener noreferrer"');
    
    return formatted;
  }

  // 画像の位置を計算する関数（重なりを避ける）
  function calculatePositions(photos: Photo[]): Array<{ photo: Photo; left: number; top: number }> {
    // 画像の幅をパーセンテージで表現（100pxを仮定、コンテナ幅1200pxと仮定）
    const IMAGE_WIDTH_PERCENT = 8.33; // 100px / 1200px * 100
    const MIN_SPACING_PERCENT = 0.83; // 10px / 1200px * 100
    const VERTICAL_OFFSET = 120; // 縦方向のオフセット（px）
    
    const positions: Array<{ photo: Photo; left: number; top: number }> = [];
    const occupiedPositions: Array<{ left: number; top: number }> = [];
    
    photos.forEach((photo) => {
      if (!photo.distance) return;
      
      const horizontalPosition = getPosition(photo.distance);
      const leftPercent = horizontalPosition;
      
      // 重なりをチェック
      let top = 0;
      let hasOverlap = true;
      
      while (hasOverlap) {
        hasOverlap = occupiedPositions.some((occupied) => {
          const occupiedLeftPercent = occupied.left;
          const leftDiff = Math.abs(leftPercent - occupiedLeftPercent);
          const topDiff = Math.abs(top - occupied.top);
          
          // 横方向の重なりをチェック（画像幅 + 最小間隔）
          if (leftDiff < (IMAGE_WIDTH_PERCENT + MIN_SPACING_PERCENT)) {
            // 縦方向の重なりをチェック
            if (topDiff < VERTICAL_OFFSET) {
              return true;
            }
          }
          return false;
        });
        
        if (hasOverlap) {
          top += VERTICAL_OFFSET;
        }
      }
      
      positions.push({ photo, left: leftPercent, top });
      occupiedPositions.push({ left: leftPercent, top });
    });
    
    return positions;
  }

  function handlePhotoMouseEnter(photo: Photo, left: number, top: number, event: MouseEvent) {
    // 別の画像のToolTipを開いたら、既存のToolTipを閉じる
    hoveredPhoto = photo;
    hoveredPhotoPosition = { left, top };
    // 画像の下にToolTipを配置するため、画像の位置を基準に計算（固定位置）
    const containerRect = (event.currentTarget as HTMLElement).closest('.photo-timeline-container')?.getBoundingClientRect();
    if (containerRect) {
      const imageWidth = 100; // 画像の幅
      const imageHeight = 100; // 画像の高さ（仮定）
      const containerWidth = containerRect.width;
      const imageCenterX = containerRect.left + (left / 100) * containerWidth; // 画像の中心X座標
      const tooltipMaxWidth = 400; // ToolTipの最大幅
      const tooltipPadding = 20; // 画面端からの最小距離
      const tooltipEstimatedHeight = 500; // ToolTipの推定高さ（縦サイズを大きく）
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      
      // X座標の計算（画面内に収める）
      let calculatedX = imageCenterX;
      let transform = 'translateX(-50%)';
      
      if (left <= 5) {
        // 左端：画像の右側に表示
        calculatedX = imageCenterX + imageWidth / 2 + 10;
        transform = 'translateX(0%)';
        // 画面の左端からはみ出さないように調整
        if (calculatedX < tooltipPadding) {
          calculatedX = tooltipPadding;
        }
      } else if (left >= 95) {
        // 右端：画像の左側に表示
        calculatedX = imageCenterX - imageWidth / 2 - 10;
        transform = 'translateX(-100%)';
        // 画面の右端からはみ出さないように調整
        if (calculatedX + tooltipMaxWidth > viewportWidth - tooltipPadding) {
          calculatedX = viewportWidth - tooltipMaxWidth - tooltipPadding;
          transform = 'translateX(0%)'; // 左端揃えに変更
        }
      } else {
        // 中央：画像の下に中央揃え
        calculatedX = imageCenterX;
        transform = 'translateX(-50%)';
        // 画面の左端からはみ出さないように調整
        if (calculatedX - tooltipMaxWidth / 2 < tooltipPadding) {
          calculatedX = tooltipPadding + tooltipMaxWidth / 2;
        }
        // 画面の右端からはみ出さないように調整
        if (calculatedX + tooltipMaxWidth / 2 > viewportWidth - tooltipPadding) {
          calculatedX = viewportWidth - tooltipPadding - tooltipMaxWidth / 2;
        }
      }
      
      tooltipX = calculatedX;
      tooltipTransform = transform;
      
      // Y座標の計算（画面内に収める）
      let calculatedY = containerRect.top + top + imageHeight + 10; // 画像の下10px
      
      // 画面の下端からはみ出さないように調整
      if (calculatedY + tooltipEstimatedHeight > viewportHeight - tooltipPadding) {
        // 画像の上に表示
        calculatedY = containerRect.top + top - tooltipEstimatedHeight - 10;
        // それでも画面の上端からはみ出す場合は、画面内に収まるように調整
        if (calculatedY < tooltipPadding) {
          calculatedY = tooltipPadding;
        }
      }
      
      tooltipY = calculatedY;
    }
  }

  onMount(async () => {
    try {
      const res = await fetch('/api/photos');

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTPエラー: ${res.status} ${res.statusText}`);
      }

      const data = await res.json();

      if (data.error) {
        throw new Error(data.error);
      }

      // APIから返されたitemsを使用
      photos = data.items || [];
      
      // 最小距離と最大距離を計算
      if (photos.length > 0) {
        const distances = photos.map(p => p.distance || 0).filter(d => d > 0);
        if (distances.length > 0) {
          minDistance = Math.min(...distances);
          maxDistance = Math.max(...distances);
        }
      }
    } catch (e: unknown) {
      if (e instanceof Error) {
        error = e.message;
      } else {
        error = String(e);
      }
    } finally {
      loading = false;
    }
  });
</script>

<h1>NASA's Hubble & James Webb 最新天体写真</h1>

{#if loading}
  <p>読み込み中...</p>
{:else if error}
  <p style="color:red">{error}</p>
{:else if photos.length > 0}
  <div class="photo-timeline-container">
    <div class="photo-timeline">
      {#each calculatePositions(photos) as { photo, left, top }}
        {@const transformX = left <= 5 ? '0%' : left >= 95 ? '-100%' : '-50%'}
        <div 
          class="photo-item" 
          role="group"
          aria-label="写真: {photo.title}"
          style="left: {left}%; top: {top}px; transform: translateX({transformX});"
          on:mouseenter={(e) => handlePhotoMouseEnter(photo, left, top, e)}
          on:mouseleave={() => { hoveredPhoto = null; hoveredPhotoPosition = null; }}
        >
          <a href={photo.link} target="_blank" rel="noopener noreferrer">
            <img src={photo.media.m} alt={photo.title} />
          </a>
        </div>
      {/each}
    </div>
    <div class="scale-container">
      <div class="scale-line"></div>
      <div class="scale-marks">
        {#each getScaleMarks(5) as mark, i}
          <div class="scale-mark" style="left: {getPosition(mark)}%">
            <div class="scale-tick"></div>
            <div class="scale-label">{formatDistance(mark)} light-years</div>
          </div>
        {/each}
      </div>
    </div>
    
    {#if hoveredPhoto && hoveredPhotoPosition}
      <div 
        class="tooltip" 
        style="left: {tooltipX}px; top: {tooltipY}px; transform: {tooltipTransform};"
      >
        <div class="tooltip-title">{hoveredPhoto.title}</div>
        {#if hoveredPhoto.distanceText}
          <div class="tooltip-distance">Distance: {hoveredPhoto.distanceText}</div>
        {/if}
        {#if hoveredPhoto.description}
          <div class="tooltip-description">{@html formatDescription(hoveredPhoto.description)}</div>
        {/if}
      </div>
    {/if}
  </div>
{/if}

<style>
  .photo-timeline-container {
    width: 100%;
    padding: 2rem 0;
    position: relative;
  }

  .photo-timeline {
    position: relative;
    width: 100%;
    min-height: 400px;
    margin-bottom: 80px;
    padding: 0 50px; /* 左右にパディングを追加して画像が切れないようにする */
  }

  .photo-item {
    position: absolute;
    width: 100px;
    text-align: center;
    cursor: pointer;
  }

  .photo-item img {
    width: 100%;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    transition: transform 0.2s;
  }

  .photo-item:hover img {
    transform: scale(1.1);
    z-index: 10;
  }

  .tooltip {
    position: fixed;
    background-color: rgba(0, 0, 0, 0.9);
    color: white;
    padding: 12px 16px;
    border-radius: 8px;
    max-width: 400px;
    pointer-events: none;
    z-index: 1000;
    margin-top: 10px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  }

  .tooltip-title {
    font-weight: bold;
    font-size: 0.95rem;
    margin-bottom: 8px;
  }

  .tooltip-distance {
    font-size: 0.85rem;
    color: #a0d4ff;
    margin-bottom: 8px;
  }

  .tooltip-description {
    font-size: 0.8rem;
    line-height: 1.4;
    color: #e0e0e0;
    max-height: 400px;
    overflow-y: auto;
    overflow-x: hidden;
    padding-right: 4px;
  }

  .tooltip-description p {
    margin: 0.5rem 0;
  }

  .tooltip-description p:first-child {
    margin-top: 0;
  }

  .tooltip-description p:last-child {
    margin-bottom: 0;
  }

  .tooltip-description a {
    color: #a0d4ff;
    text-decoration: underline;
  }

  .tooltip-description a:hover {
    color: #ffffff;
  }

  .tooltip-description br {
    line-height: 1.4;
  }

  .tooltip-description::-webkit-scrollbar {
    width: 6px;
  }

  .tooltip-description::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.1);
    border-radius: 3px;
  }

  .tooltip-description::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.3);
    border-radius: 3px;
  }

  .tooltip-description::-webkit-scrollbar-thumb:hover {
    background: rgba(255, 255, 255, 0.5);
  }

  .scale-container {
    position: relative;
    width: 100%;
    margin-top: 2rem;
  }

  .scale-line {
    width: 100%;
    height: 2px;
    background-color: #333;
    position: relative;
  }

  .scale-marks {
    position: relative;
    width: 100%;
    margin-top: 0.5rem;
  }

  .scale-mark {
    position: absolute;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .scale-tick {
    width: 2px;
    height: 10px;
    background-color: #333;
    margin-bottom: 0.25rem;
  }

  .scale-label {
    font-size: 0.75rem;
    color: #666;
    white-space: nowrap;
  }
</style>
