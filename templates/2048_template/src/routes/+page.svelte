<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import {
		initializeBoard,
		moveBoard,
		canMove,
		hasWon,
		addRandomTile,
		type Board,
		type Direction
	} from '$lib/game';

	let board: Board = initializeBoard();
	let score = 0;
	let gameOver = false;
	let won = false;
	let gameStarted = false;
	let showNameInput = false;
	let playerName = '';
	let rankings: Array<{ player: string; points: number }> = [];
	let loading = false;

	function handleKeyDown(event: KeyboardEvent) {
		if (gameOver) return;

		let direction: Direction | null = null;

		switch (event.key) {
			case 'ArrowUp':
				direction = 'up';
				break;
			case 'ArrowDown':
				direction = 'down';
				break;
			case 'ArrowLeft':
				direction = 'left';
				break;
			case 'ArrowRight':
				direction = 'right';
				break;
			default:
				return;
		}

		event.preventDefault();
		makeMove(direction);
	}

	function makeMove(direction: Direction) {
		if (gameOver) return;

		const { board: newBoard, score: moveScore, moved } = moveBoard(board, direction);

		if (!moved) {
			return; // 動かなかった場合は何もしない
		}

		board = newBoard;
		score += moveScore;

		// 勝利チェック
		if (!won && hasWon(board)) {
			won = true;
		}

		// 新しいタイルを追加
		board = addRandomTile(board);

		// ゲームオーバーチェック
		if (!canMove(board)) {
			gameOver = true;
			showNameInput = true;
		}
	}

	async function submitScore() {
		if (!playerName.trim()) {
			return;
		}

		loading = true;
		try {
			// スコアを送信
			const response = await fetch('/api/scores', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					player: playerName.trim(),
					points: score
				})
			});

			if (!response.ok) {
				throw new Error('Failed to submit score');
			}

			// ランキングを取得
			await fetchRankings();
			showNameInput = false;
		} catch (error) {
			console.error('Error submitting score:', error);
		} finally {
			loading = false;
		}
	}

	async function fetchRankings() {
		try {
			const response = await fetch('/api/scores');
			if (response.ok) {
				rankings = await response.json();
			}
		} catch (error) {
			console.error('Error fetching rankings:', error);
		}
	}

	function resetGame() {
		board = initializeBoard();
		score = 0;
		gameOver = false;
		won = false;
		gameStarted = true;
		showNameInput = false;
		playerName = '';
	}

	function getTileColor(value: number | null): string {
		if (value === null) return '#cdc1b4';
		const colors: Record<number, string> = {
			2: '#eee4da',
			4: '#ede0c8',
			8: '#f2b179',
			16: '#f59563',
			32: '#f67c5f',
			64: '#f65e3b',
			128: '#edcf72',
			256: '#edcc61',
			512: '#edc850',
			1024: '#edc53f',
			2048: '#edc22e'
		};
		return colors[value] || '#3c3a32';
	}

	function getTextColor(value: number | null): string {
		if (value === null) return 'transparent';
		return value <= 4 ? '#776e65' : '#f9f6f2';
	}

	onMount(async () => {
		if (typeof window !== 'undefined') {
			window.addEventListener('keydown', handleKeyDown);
			gameStarted = true;
			// 初期ランキングを取得
			await fetchRankings();
		}
	});

	onDestroy(() => {
		if (typeof window !== 'undefined') {
			window.removeEventListener('keydown', handleKeyDown);
		}
	});
</script>

<div class="game-container">
	<div class="header">
		<h1>2048</h1>
		<div class="score-container">
			<div class="score-box">
				<div class="score-label">スコア</div>
				<div class="score-value">{score}</div>
			</div>
		</div>
	</div>

	<div class="controls">
		<button class="new-game-btn" on:click={resetGame}>新しいゲーム</button>
	</div>

	{#if won && !gameOver}
		<div class="message won-message">
			<p>🎉 2048を作りました！</p>
			<p>続けて遊べます</p>
		</div>
	{/if}

	{#if gameOver}
		<div class="message game-over-message">
			<p>ゲームオーバー</p>
			{#if showNameInput}
				<div class="name-input-container">
					<input
						type="text"
						class="name-input"
						placeholder="ユーザー名を入力"
						bind:value={playerName}
						maxlength="20"
						on:keydown={(e) => {
							if (e.key === 'Enter' && playerName.trim()) {
								submitScore();
							}
						}}
						autofocus
					/>
					<button
						class="submit-btn"
						on:click={submitScore}
						disabled={!playerName.trim() || loading}
					>
						{loading ? '送信中...' : 'スコアを送信'}
					</button>
				</div>
			{:else}
				<button class="retry-btn" on:click={resetGame}>もう一度</button>
			{/if}
		</div>
	{/if}

	<div class="board-container">
		<div class="board">
			{#each Array(16) as _, i}
				{@const row = Math.floor(i / 4)}
				{@const col = i % 4}
				{@const value = board[row][col]}
				<div class="tile" style="background-color: {getTileColor(value)}; color: {getTextColor(value)}">
					{#if value !== null}
						{value}
					{/if}
				</div>
			{/each}
		</div>
	</div>

	<div class="scoreboard-container">
		<h2 class="scoreboard-title">ランキング</h2>
		{#if rankings.length > 0}
			<div class="scoreboard">
				{#each rankings as ranking, index}
					<div class="scoreboard-item">
						<span class="rank">#{index + 1}</span>
						<span class="player-name">{ranking.player}</span>
						<span class="player-score">{ranking.points.toLocaleString()}</span>
					</div>
				{/each}
			</div>
		{:else}
			<p class="no-rankings">まだランキングがありません</p>
		{/if}
	</div>

	<div class="instructions">
		<p>矢印キーでタイルを動かします</p>
		<p>同じ数字のタイルを合体させて2048を作りましょう！</p>
	</div>
</div>

<style>
	:global(body) {
		margin: 0;
		padding: 0;
		font-family: 'Clear Sans', 'Helvetica Neue', Arial, sans-serif;
		background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
		min-height: 100vh;
	}

	.game-container {
		max-width: 500px;
		margin: 0 auto;
		padding: 20px;
	}

	.header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 20px;
	}

	h1 {
		margin: 0;
		font-size: 48px;
		font-weight: bold;
		color: #f9f6f2;
		text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
	}

	.score-container {
		display: flex;
		gap: 10px;
	}

	.score-box {
		background: #bbada0;
		border-radius: 6px;
		padding: 8px 16px;
		min-width: 100px;
		text-align: center;
	}

	.score-label {
		font-size: 12px;
		font-weight: bold;
		color: #eee4da;
		text-transform: uppercase;
	}

	.score-value {
		font-size: 24px;
		font-weight: bold;
		color: #ffffff;
	}

	.controls {
		margin-bottom: 20px;
		text-align: center;
	}

	.new-game-btn {
		background: #8f7a66;
		color: #f9f6f2;
		border: none;
		border-radius: 6px;
		padding: 12px 24px;
		font-size: 16px;
		font-weight: bold;
		cursor: pointer;
		transition: background 0.2s;
	}

	.new-game-btn:hover {
		background: #9f8a76;
	}

	.new-game-btn:active {
		transform: scale(0.98);
	}

	.message {
		position: fixed;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		background: rgba(255, 255, 255, 0.95);
		border-radius: 10px;
		padding: 30px;
		text-align: center;
		z-index: 1000;
		box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
	}

	.won-message {
		background: rgba(237, 194, 46, 0.95);
	}

	.won-message p {
		margin: 10px 0;
		font-size: 24px;
		font-weight: bold;
		color: #776e65;
	}

	.game-over-message p {
		margin: 10px 0;
		font-size: 24px;
		font-weight: bold;
		color: #776e65;
	}

	.retry-btn {
		background: #8f7a66;
		color: #f9f6f2;
		border: none;
		border-radius: 6px;
		padding: 12px 24px;
		font-size: 16px;
		font-weight: bold;
		cursor: pointer;
		margin-top: 20px;
		transition: background 0.2s;
	}

	.retry-btn:hover {
		background: #9f8a76;
	}

	.board-container {
		background: #bbada0;
		border-radius: 10px;
		padding: 10px;
		margin-bottom: 20px;
	}

	.board {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		grid-template-rows: repeat(4, 1fr);
		gap: 10px;
		aspect-ratio: 1;
	}

	.tile {
		background: #cdc1b4;
		border-radius: 6px;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 32px;
		font-weight: bold;
		transition: all 0.15s ease-in-out;
	}

	.tile:not(:empty) {
		animation: appear 0.2s;
	}

	@keyframes appear {
		from {
			transform: scale(0);
		}
		to {
			transform: scale(1);
		}
	}

	.instructions {
		text-align: center;
		color: #f9f6f2;
		font-size: 14px;
		line-height: 1.6;
	}

	.instructions p {
		margin: 5px 0;
	}

	.name-input-container {
		margin-top: 20px;
		display: flex;
		flex-direction: column;
		gap: 15px;
		align-items: center;
	}

	.name-input {
		width: 100%;
		max-width: 300px;
		padding: 12px;
		font-size: 16px;
		border: 2px solid #8f7a66;
		border-radius: 6px;
		text-align: center;
		outline: none;
	}

	.name-input:focus {
		border-color: #9f8a76;
		box-shadow: 0 0 0 3px rgba(143, 122, 102, 0.2);
	}

	.submit-btn {
		background: #8f7a66;
		color: #f9f6f2;
		border: none;
		border-radius: 6px;
		padding: 12px 24px;
		font-size: 16px;
		font-weight: bold;
		cursor: pointer;
		transition: background 0.2s;
		width: 100%;
		max-width: 300px;
	}

	.submit-btn:hover:not(:disabled) {
		background: #9f8a76;
	}

	.submit-btn:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.scoreboard-container {
		background: rgba(255, 255, 255, 0.1);
		border-radius: 10px;
		padding: 20px;
		margin-bottom: 20px;
	}

	.scoreboard-title {
		margin: 0 0 15px 0;
		font-size: 24px;
		font-weight: bold;
		color: #f9f6f2;
		text-align: center;
		text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.3);
	}

	.scoreboard {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.scoreboard-item {
		display: grid;
		grid-template-columns: 40px 1fr auto;
		gap: 10px;
		align-items: center;
		background: rgba(255, 255, 255, 0.2);
		border-radius: 6px;
		padding: 10px 15px;
	}

	.rank {
		font-weight: bold;
		color: #f9f6f2;
		font-size: 18px;
	}

	.player-name {
		color: #f9f6f2;
		font-size: 16px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.player-score {
		color: #f9f6f2;
		font-size: 16px;
		font-weight: bold;
	}

	.no-rankings {
		text-align: center;
		color: #f9f6f2;
		font-size: 14px;
		margin: 10px 0;
		opacity: 0.8;
	}
</style>

