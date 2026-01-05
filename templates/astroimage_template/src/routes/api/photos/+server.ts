import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

async function fetchWithBun(url: string): Promise<Response> {
  if (typeof Bun === 'undefined') {
    return fetch(url, {
      headers: {
        'Accept': 'application/json',
      }
    });
  }

  // Bun環境でのSSL証明書検証エラーを回避（開発環境のみ）
  const https = await import('https');
  const http = await import('http');
  const { URL } = await import('url');
  
  const parsedUrl = new URL(url);
  const options = {
    hostname: parsedUrl.hostname,
    port: parsedUrl.port || 443,
    path: parsedUrl.pathname + parsedUrl.search,
    method: 'GET',
    headers: {
      'Accept': 'application/json',
    },
    rejectUnauthorized: false // 開発環境のみ
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        const response = new Response(data, {
          status: res.statusCode || 200,
          statusText: res.statusMessage || 'OK',
          headers: res.headers as any
        });
        resolve(response);
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.end();
  });
}

async function fetchFlickrFeed(url: string): Promise<any[]> {
  const res = await fetchWithBun(url);

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`HTTPエラー: ${res.status} ${res.statusText}. レスポンス: ${errorText.substring(0, 200)}`);
  }

  const text = await res.text();
  
  // JSONP形式の可能性があるため、先頭/末尾の不要な文字を削除
  let jsonText = text.trim();
  if (jsonText.startsWith('jsonFlickrFeed(')) {
    jsonText = jsonText.slice(15, -1); // jsonFlickrFeed(...) の括弧を削除
  }
  
  let data;
  try {
    data = JSON.parse(jsonText);
  } catch (parseError) {
    throw new Error(`JSON解析エラー: ${parseError instanceof Error ? parseError.message : '不明'}. レスポンスの先頭: ${jsonText.substring(0, 200)}`);
  }
  
  if (!data.items) {
    return [];
  }
  
  return data.items;
}

export const GET: RequestHandler = async () => {
  try {
    // 複数のFlickrフィードURL（100件取得）
    const urls = [
      "https://www.flickr.com/services/feeds/photos_public.gne?ids=144614754@N02&format=json&nojsoncallback=1",
      "https://www.flickr.com/services/feeds/photos_public.gne?ids=50785054@N03&format=json&nojsoncallback=1"
    ];
    
    // すべてのフィードからデータを取得
    const allItemsPromises = urls.map(url => 
      fetchFlickrFeed(url).catch(error => {
        console.error(`フィード取得エラー (${url}):`, error);
        return []; // エラーが発生した場合は空配列を返す
      })
    );
    
    const allItemsArrays = await Promise.all(allItemsPromises);
    const allItems = allItemsArrays.flat(); // すべてのアイテムを1つの配列に統合
    
    // 距離を抽出して数値と文字列を返す関数
    function extractDistance(description: string): { distance: number; distanceText: string } | null {
      if (!description) return null;
      
      // 距離のパターンを検索（例: "60 million light-years", "2.5 billion light-years", "5,500 light-years"）
      // カンマを含む数値もマッチするように修正
      const patterns = [
        // billion light-years
        /([\d,]+\.?\d*)\s*billion\s*light-?years?/i,
        // million light-years
        /([\d,]+\.?\d*)\s*million\s*light-?years?/i,
        // thousand light-years
        /([\d,]+\.?\d*)\s*thousand\s*light-?years?/i,
        // 単純に light-years のみ（million/billion/thousand がない場合）
        /([\d,]+\.?\d*)\s*light-?years?/i,
      ];
      
      for (const pattern of patterns) {
        const match = description.match(pattern);
        if (match) {
          // カンマを削除してから数値に変換
          const numericString = match[1].replace(/,/g, '');
          const value = parseFloat(numericString);
          if (isNaN(value)) continue;
          
          // 距離の文字列を抽出（マッチした部分全体をそのまま使用）
          const distanceText = match[0];
          let distance: number;
          
          // 単位に応じて変換
          if (pattern.source.includes('billion')) {
            distance = value * 1_000_000_000;
          } else if (pattern.source.includes('million')) {
            distance = value * 1_000_000;
          } else if (pattern.source.includes('thousand')) {
            distance = value * 1_000;
          } else {
            // 単位が明示されていない場合は、そのままの値を使用（light-years単位）
            distance = value;
          }
          
          return { distance, distanceText };
        }
      }
      
      return null;
    }
    
    // 距離が記載されているアイテムのみをフィルター
    const filteredItems = allItems
      .map((item: any) => {
        const distanceInfo = extractDistance(item.description || '');
        if (!distanceInfo) return null;
        
        return {
          ...item,
          distance: distanceInfo.distance,
          distanceText: distanceInfo.distanceText
        };
      })
      .filter((item: any) => item !== null)
      .sort((a: any, b: any) => a.distance - b.distance); // 距離の近い順にソート
    
    return json({
      items: filteredItems
    });
  } catch (error) {
    console.error('Flickr API エラー:', error);
    const errorMessage = error instanceof Error ? error.message : "不明なエラーが発生しました";
    return json(
      { 
        error: errorMessage
      },
      { status: 500 }
    );
  }
};

