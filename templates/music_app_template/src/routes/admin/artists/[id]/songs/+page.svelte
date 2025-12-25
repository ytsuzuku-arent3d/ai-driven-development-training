<script lang="ts">
    import { onMount } from 'svelte';
    import { writable, get } from 'svelte/store';
    import { page } from '$app/stores';
    import type { SongWithArtist } from '$lib/type';

    // モーダル状態
    let showAddModal = writable(false);
    let showEditModal = writable(false);

    // 新規曲追加フォーム
    let newSongTitle = '';
    let newSongAudio: File | null = null;
    let newSongImage: File | null = null;
    let addSongError = '';
    let isSubmitting = false;

    // 編集フォーム
    let editSongId: number | null = null;
    let editSongTitle = '';
    let editSongAudio: File | null = null;
    let editSongImage: File | null = null;
    let editSongError = '';
    let isEditSubmitting = false;

    // 曲一覧
    let songs: SongWithArtist[] = [];
    let isSongsLoading = false;
    let fetchError = '';

    // 親からアーティストID取得
    $: artistId = $page.params.id;

    // 曲一覧を取得
    const fetchSongs = async () => {
        fetchError = '';
        isSongsLoading = true;
        let idNum: number | undefined = undefined;
        if (artistId && !isNaN(Number(artistId))) idNum = Number(artistId);

        if (idNum === undefined) {
            fetchError = 'アーティストIDが不正です';
            isSongsLoading = false;
            return;
        }
        const res = await fetch(`/api/songs?artistId=${idNum}`);
        if (!res.ok) {
            fetchError = '曲の取得に失敗しました';
            isSongsLoading = false;
            return;
        }
        songs = await res.json();
        isSongsLoading = false;
    };

    onMount(() => {
        fetchSongs();
    });

    // 新規追加モーダル
    const openAddModal = () => {
        newSongTitle = '';
        newSongAudio = null;
        newSongImage = null;
        addSongError = '';
        showAddModal.set(true);
    };

    // 編集モーダル
    const openEditModal = (song: SongWithArtist) => {
        editSongId = song.id;
        editSongTitle = song.title;
        editSongAudio = null;
        editSongImage = null;
        editSongError = '';
        showEditModal.set(true);
    };

    // ファイル入力ハンドラ
    const handleAudioChange = (e: Event) => {
        const target = e.target as HTMLInputElement;
        newSongAudio = target.files?.[0] || null;
    };

    const handleImageChange = (e: Event) => {
        const target = e.target as HTMLInputElement;
        newSongImage = target.files?.[0] || null;
    };

    // 編集用ファイル入力
    const handleEditAudioChange = (e: Event) => {
        const target = e.target as HTMLInputElement;
        editSongAudio = target.files?.[0] || null;
    };

    const handleEditImageChange = (e: Event) => {
        const target = e.target as HTMLInputElement;
        editSongImage = target.files?.[0] || null;
    };

    // 曲追加処理
    const addSong = async () => {
        addSongError = '';
        if (!newSongTitle || !artistId || !newSongAudio) {
            addSongError = '曲名・音声ファイルは必須です';
            return;
        }
        isSubmitting = true;
        const formData = new FormData();
        formData.append('title', newSongTitle);
        formData.append('artistId', artistId);
        formData.append('audio', newSongAudio);
        if (newSongImage) {
            formData.append('image', newSongImage);
        }

        const res = await fetch('/admin/api/songs', {
            method: 'POST',
            body: formData
        });

        isSubmitting = false;

        if (res.ok) {
            showAddModal.set(false);
            newSongTitle = '';
            newSongAudio = null;
            newSongImage = null;
            alert('曲が追加されました');
            await fetchSongs();
        } else {
            const err = await res.json();
            addSongError = err?.error || '曲の追加に失敗しました';
        }
    };

    // 曲編集処理
    const editSong = async () => {
        editSongError = '';
        if (!editSongId || !editSongTitle) {
            editSongError = '曲名は必須です';
            return;
        }
        isEditSubmitting = true;
        const formData = new FormData();
        formData.append('id', String(editSongId));
        formData.append('title', editSongTitle);
        // 音声ファイル/画像をアップロードする場合のみ送信
        if (editSongAudio) {
            formData.append('audio', editSongAudio);
        }
        if (editSongImage) {
            formData.append('image', editSongImage);
        }
        // artistIdもセット(i.e.スキーマによるプライマリ管理のため)
        if (artistId) {
            formData.append('artistId', artistId);
        }
        const res = await fetch('/admin/api/songs', {
            method: 'PUT',
            body: formData
        });

        isEditSubmitting = false;

        if (res.ok) {
            showEditModal.set(false);
            editSongId = null;
            editSongTitle = '';
            editSongAudio = null;
            editSongImage = null;
            alert('曲が編集されました');
            await fetchSongs();
        } else {
            const err = await res.json();
            editSongError = err?.error || '曲編集に失敗しました';
        }
    };

    // 画像パス解決（画像がなければデフォルト画像）
    function getSongImageUrl(song: SongWithArtist): string {
        if (song.image && song.image.trim() !== "") {
            // 既にパスが含まれている場合はそのまま使用、そうでなければ /uploads/ を追加
            if (song.image.startsWith('/')) {
                return song.image;
            }
            return `/uploads/${song.image}`;
        }
        return "/img/song_default.webp";
    }
    // 音声パス解決
    function getSongAudioUrl(song: SongWithArtist): string {
        // 既にパスが含まれている場合はそのまま使用、そうでなければ /uploads/ を追加
        if (song.audio.startsWith('/')) {
            return song.audio;
        }
        return `/uploads/${song.audio}`;
    }
</script>

<!-- 新規曲追加ボタン -->
<button
    class="bg-blue-500 text-white rounded px-4 py-2 mb-4"
    on:click={openAddModal}
>
    新規曲追加
</button>

<!-- 曲一覧テーブル -->
<div class="overflow-x-auto bg-gray-800 rounded mb-6">
    {#if isSongsLoading}
        <div class="flex justify-center py-8">
            <span class="text-white">読み込み中...</span>
        </div>
    {:else if fetchError}
        <div class="flex justify-center py-8">
            <span class="text-red-400">{fetchError}</span>
        </div>
    {:else if songs.length === 0}
        <div class="py-8 px-4 text-white">曲が登録されていません</div>
    {:else}
        <table class="min-w-full divide-y divide-gray-600 table-fixed">
            <thead>
                <tr>
                    <th class="px-4 py-2 text-left text-white w-1/4">曲名</th>
                    <th class="px-4 py-2 text-left text-white w-1/4">アートワーク</th>
                    <th class="px-4 py-2 text-left text-white w-1/2">再生プレビュー</th>
                    <th class="px-4 py-2 text-left text-white w-24">編集</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-gray-700">
                {#each songs as song}
                    <tr>
                        <td class="px-4 py-3 text-white break-all">{song.title}</td>
                        <td class="px-4 py-3">
                            <img
                                src={getSongImageUrl(song)}
                                alt="アートワーク"
                                class="rounded w-16 h-16 object-cover bg-gray-300"
                                loading="lazy"
                                width="64"
                                height="64"
                            />
                        </td>
                        <td class="px-4 py-3">
                            <audio
                                class="w-full"
                                src={getSongAudioUrl(song)}
                                controls
                                preload="none"
                            >
                                お使いのブラウザはaudio要素をサポートしていません
                            </audio>
                        </td>
                        <td class="px-4 py-3 text-center">
                            <button
                                class="bg-yellow-500 text-white py-1 px-3 rounded"
                                type="button"
                                on:click={() => openEditModal(song)}
                            >編集</button>
                        </td>
                    </tr>
                {/each}
            </tbody>
        </table>
    {/if}
</div>

{#if $showAddModal}
    <div class="fixed inset-0 flex items-center justify-center bg-gray-700 bg-opacity-75 z-50">
        <div class="bg-white rounded shadow-lg p-6 w-full max-w-md">
            <h2 class="text-xl font-bold mb-4">新規曲追加</h2>
            {#if addSongError}
                <p class="text-red-600 text-sm mb-2">{addSongError}</p>
            {/if}
            <label class="block mb-3">
                <span class="block mb-1">曲名<span class="text-red-500 ml-1">*</span></span>
                <input
                    type="text"
                    class="border rounded w-full p-2"
                    bind:value={newSongTitle}
                    disabled={isSubmitting}
                    required
                />
            </label>
            <label class="block mb-3">
                <span class="block mb-1">音声ファイル(.mp3等)<span class="text-red-500 ml-1">*</span></span>
                <input
                    type="file"
                    accept="audio/*"
                    class="border rounded w-full p-2"
                    on:change={handleAudioChange}
                    disabled={isSubmitting}
                    required
                />
            </label>
            <label class="block mb-4">
                <span class="block mb-1">曲画像(任意)</span>
                <input
                    type="file"
                    accept="image/*"
                    class="border rounded w-full p-2"
                    on:change={handleImageChange}
                    disabled={isSubmitting}
                />
            </label>
            <div class="flex justify-end space-x-2">
                <button
                    class="bg-gray-500 text-white rounded px-4 py-2"
                    type="button"
                    on:click={() => showAddModal.set(false)}
                    disabled={isSubmitting}
                >キャンセル</button>
                <button
                    class="bg-blue-500 text-white rounded px-4 py-2"
                    type="button"
                    on:click={addSong}
                    disabled={isSubmitting}
                >{isSubmitting ? '追加中...' : '追加'}</button>
            </div>
        </div>
    </div>
{/if}

{#if $showEditModal}
    <div class="fixed inset-0 flex items-center justify-center bg-gray-700 bg-opacity-75 z-50">
        <div class="bg-white rounded shadow-lg p-6 w-full max-w-md">
            <h2 class="text-xl font-bold mb-4">曲情報編集</h2>
            {#if editSongError}
                <p class="text-red-600 text-sm mb-2">{editSongError}</p>
            {/if}
            <label class="block mb-3">
                <span class="block mb-1">曲名<span class="text-red-500 ml-1">*</span></span>
                <input
                    type="text"
                    class="border rounded w-full p-2"
                    bind:value={editSongTitle}
                    disabled={isEditSubmitting}
                    required
                />
            </label>
            <label class="block mb-3">
                <span class="block mb-1">音声ファイル<br /><span class="text-gray-500 text-xs">(空欄なら変更しません)</span></span>
                <input
                    type="file"
                    accept="audio/*"
                    class="border rounded w-full p-2"
                    on:change={handleEditAudioChange}
                    disabled={isEditSubmitting}
                />
            </label>
            <label class="block mb-4">
                <span class="block mb-1">曲画像(任意)<br /><span class="text-gray-500 text-xs">(空欄なら変更しません)</span></span>
                <input
                    type="file"
                    accept="image/*"
                    class="border rounded w-full p-2"
                    on:change={handleEditImageChange}
                    disabled={isEditSubmitting}
                />
            </label>
            <div class="flex justify-end space-x-2">
                <button
                    class="bg-gray-500 text-white rounded px-4 py-2"
                    type="button"
                    on:click={() => showEditModal.set(false)}
                    disabled={isEditSubmitting}
                >キャンセル</button>
                <button
                    class="bg-blue-500 text-white rounded px-4 py-2"
                    type="button"
                    on:click={editSong}
                    disabled={isEditSubmitting}
                >{isEditSubmitting ? '保存中...' : '保存'}</button>
            </div>
        </div>
    </div>
{/if}
