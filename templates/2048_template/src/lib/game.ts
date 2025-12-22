export type Direction = 'up' | 'down' | 'left' | 'right';

export type Board = (number | null)[][];

export interface GameState {
	board: Board;
	score: number;
	gameOver: boolean;
	won: boolean;
}

const BOARD_SIZE = 4;

/**
 * 空の盤面を作成
 */
export function createEmptyBoard(): Board {
	return Array(BOARD_SIZE)
		.fill(null)
		.map(() => Array(BOARD_SIZE).fill(null));
}

/**
 * ランダムな位置に新しいタイルを追加
 */
export function addRandomTile(board: Board): Board {
	const emptyCells: [number, number][] = [];
	
	for (let i = 0; i < BOARD_SIZE; i++) {
		for (let j = 0; j < BOARD_SIZE; j++) {
			if (board[i][j] === null) {
				emptyCells.push([i, j]);
			}
		}
	}
	
	if (emptyCells.length === 0) {
		return board;
	}
	
	const [row, col] = emptyCells[Math.floor(Math.random() * emptyCells.length)];
	const newBoard = board.map(row => [...row]);
	// 90%の確率で2、10%の確率で4
	newBoard[row][col] = Math.random() < 0.9 ? 2 : 4;
	
	return newBoard;
}

/**
 * ゲーム開始時の初期盤面を作成
 */
export function initializeBoard(): Board {
	const board = createEmptyBoard();
	// 2枚のタイルを追加
	return addRandomTile(addRandomTile(board));
}

/**
 * 盤面を指定方向に回転（左に動かす処理に統一するため）
 */
function rotateBoard(board: Board, times: number): Board {
	let rotated = board.map(row => [...row]);
	
	for (let t = 0; t < times; t++) {
		const newBoard = createEmptyBoard();
		for (let i = 0; i < BOARD_SIZE; i++) {
			for (let j = 0; j < BOARD_SIZE; j++) {
				newBoard[j][BOARD_SIZE - 1 - i] = rotated[i][j];
			}
		}
		rotated = newBoard;
	}
	
	return rotated;
}

/**
 * 1行を左に動かす（合体を含む）
 */
function moveRowLeft(row: (number | null)[]): { row: (number | null)[]; score: number } {
	// nullを除いた配列を作成
	const filtered = row.filter(cell => cell !== null) as number[];
	const merged: (number | null)[] = [];
	let score = 0;
	let i = 0;
	
	while (i < filtered.length) {
		if (i < filtered.length - 1 && filtered[i] === filtered[i + 1]) {
			// 合体
			const mergedValue = filtered[i] * 2;
			merged.push(mergedValue);
			score += mergedValue;
			i += 2; // 2つをスキップ
		} else {
			merged.push(filtered[i]);
			i += 1;
		}
	}
	
	// 残りをnullで埋める
	while (merged.length < BOARD_SIZE) {
		merged.push(null);
	}
	
	return { row: merged, score };
}

/**
 * 盤面を左に動かす
 */
function moveLeft(board: Board): { board: Board; score: number; moved: boolean } {
	let totalScore = 0;
	let moved = false;
	const newBoard: Board = [];
	
	for (let i = 0; i < BOARD_SIZE; i++) {
		const originalRow = board[i].map(cell => cell);
		const { row, score } = moveRowLeft(board[i]);
		newBoard.push(row);
		totalScore += score;
		
		// 変化があったかチェック
		if (JSON.stringify(originalRow) !== JSON.stringify(row)) {
			moved = true;
		}
	}
	
	return { board: newBoard, score: totalScore, moved };
}

/**
 * 盤面を指定方向に動かす
 */
export function moveBoard(board: Board, direction: Direction): { board: Board; score: number; moved: boolean } {
	let rotated = board;
	let rotationCount = 0;
	
	// すべての方向を「左」に統一
	switch (direction) {
		case 'up':
			rotated = rotateBoard(board, 3);
			rotationCount = 1;
			break;
		case 'down':
			rotated = rotateBoard(board, 1);
			rotationCount = 3;
			break;
		case 'right':
			rotated = rotateBoard(board, 2);
			rotationCount = 2;
			break;
		case 'left':
			rotated = board;
			rotationCount = 0;
			break;
	}
	
	const { board: movedBoard, score, moved } = moveLeft(rotated);
	
	// 元の方向に戻す
	const finalBoard = rotateBoard(movedBoard, rotationCount);
	
	return { board: finalBoard, score, moved };
}

/**
 * 盤面に動ける手があるかチェック
 */
export function canMove(board: Board): boolean {
	// 空きマスがあるかチェック
	for (let i = 0; i < BOARD_SIZE; i++) {
		for (let j = 0; j < BOARD_SIZE; j++) {
			if (board[i][j] === null) {
				return true;
			}
		}
	}
	
	// 隣接する同じ数字があるかチェック
	for (let i = 0; i < BOARD_SIZE; i++) {
		for (let j = 0; j < BOARD_SIZE; j++) {
			const current = board[i][j];
			if (current === null) continue;
			
			// 右隣
			if (j < BOARD_SIZE - 1 && board[i][j + 1] === current) {
				return true;
			}
			// 下隣
			if (i < BOARD_SIZE - 1 && board[i + 1][j] === current) {
				return true;
			}
		}
	}
	
	return false;
}

/**
 * 2048のタイルがあるかチェック
 */
export function hasWon(board: Board): boolean {
	for (let i = 0; i < BOARD_SIZE; i++) {
		for (let j = 0; j < BOARD_SIZE; j++) {
			if (board[i][j] === 2048) {
				return true;
			}
		}
	}
	return false;
}

