import { writable, type Writable } from 'svelte/store';

const FAVORITE_KEY = 'favoriteSongIds';

/**
 * type FavoriteIds = number[]
 */
export type FavoriteIds = number[];

/**
 * localStorageからお気に入りIDリストを取得する
 */
function getFavoriteFromStorage(): FavoriteIds {
    if (typeof window === 'undefined') return [];
    const raw = window.localStorage.getItem(FAVORITE_KEY);
    try {
        if (raw) {
            const ids = JSON.parse(raw);
            if (Array.isArray(ids) && ids.every((id) => typeof id === 'number')) {
                return ids;
            }
        }
        return [];
    } catch {
        return [];
    }
}

/**
 * localStorageにお気に入りIDリストを書き込む
 */
function setFavoriteToStorage(ids: FavoriteIds) {
    if (typeof window !== 'undefined') {
        window.localStorage.setItem(FAVORITE_KEY, JSON.stringify(ids));
    }
}

/**
 * お気に入りIDリストのストア
 */
export const favoriteIds: Writable<FavoriteIds> = writable(getFavoriteFromStorage());

/**
 * お気に入り追加
 */
export function addToFavorite(songId: number) {
    favoriteIds.update((ids) => {
        if (!ids.includes(songId)) {
            const newIds = [...ids, songId];
            setFavoriteToStorage(newIds);
            return newIds;
        }
        return ids;
    });
}

/**
 * お気に入り削除
 */
export function removeFromFavorite(songId: number) {
    favoriteIds.update((ids) => {
        if (ids.includes(songId)) {
            const newIds = ids.filter((id) => id !== songId);
            setFavoriteToStorage(newIds);
            return newIds;
        }
        return ids;
    });
}

/**
 * お気に入り取得
 */
export function getFavorite(): FavoriteIds {
    return getFavoriteFromStorage();
}

