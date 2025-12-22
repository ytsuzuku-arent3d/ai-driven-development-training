<script>
  const SIZE = 8;
  const EMPTY = null;
  const BLACK = "B";
  const WHITE = "W";

  // 8方向
  const DIRS = [
    [0, 1], [1, 0], [0, -1], [-1, 0],
    [1, 1], [1, -1], [-1, -1], [-1, 1]
  ];

  // 盤面初期化
  function createInitialBoard() {
    const board = Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => EMPTY));
    board[3][3] = WHITE;
    board[3][4] = BLACK;
    board[4][3] = BLACK;
    board[4][4] = WHITE;
    return board;
  }

  // ストア（リアクティブな状態管理はここで）
  let board = createInitialBoard();
  let current = BLACK;
  let passed = false; // 両者置けない時の判断で使う
  let winner = null;

  // 指定の場所に置けるかどうか判定 + ひっくり返す石を返す
  function getFlippableStones(row, col, color, tempBoard = board) {
    // 範囲チェック
    if (row < 0 || row >= SIZE || col < 0 || col >= SIZE) return [];
    // 既に石が置かれているかチェック
    if (tempBoard[row][col] !== EMPTY) return [];

    const opponent = color === BLACK ? WHITE : BLACK;
    let toFlip = [];
    for (const [dx, dy] of DIRS) {
      let x = row + dx, y = col + dy;
      let line = [];

      while (
        x >= 0 && x < SIZE && y >= 0 && y < SIZE &&
        tempBoard[x][y] === opponent
      ) {
        line.push([x, y]);
        x += dx;
        y += dy;
      }
      if (
        line.length > 0 &&
        x >= 0 && x < SIZE && y >= 0 && y < SIZE &&
        tempBoard[x][y] === color
      ) {
        toFlip = toFlip.concat(line);
      }
    }
    return toFlip;
  }

  // 現手番が置ける全ての位置のリスト
  function getValidMoves(color, tempBoard = board) {
    let moves = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (getFlippableStones(r, c, color, tempBoard).length > 0)
          moves.push([r, c]);
      }
    }
    return moves;
  }

  // 置くときの処理
  function placeStone(row, col) {
    if (winner) return; // 終了済み
    // 範囲チェック
    if (row < 0 || row >= SIZE || col < 0 || col >= SIZE) return;
    const flips = getFlippableStones(row, col, current);
    if (flips.length === 0) return;

    // 石を置いてひっくり返す
    board = board.map((rowArr, i) => rowArr.slice());
    board[row][col] = current;
    for (const [r, c] of flips) {
      board[r][c] = current;
    }

    // 手番交代
    switchTurn();
  }

  function switchTurn() {
    const next = current === BLACK ? WHITE : BLACK;
    const moves = getValidMoves(next);

    if (moves.length > 0) {
      current = next;
      passed = false;
    } else {
      if (getValidMoves(current).length === 0) {
        // 両者置けない→終了
        endGame();
      } else {
        // 相手だけスキップ
        passed = true;
      }
    }
  }

  function endGame() {
    // 勝敗判定
    let b = 0, w = 0;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[r][c] === BLACK) b++;
        if (board[r][c] === WHITE) w++;
      }
    }
    if (b > w) winner = BLACK;
    else if (w > b) winner = WHITE;
    else winner = "draw";
  }

  function countStones(color) {
    let cnt = 0;
    for (let r = 0; r < SIZE; r++)
      for (let c = 0; c < SIZE; c++)
        if (board[r][c] === color) cnt++;
    return cnt;
  }

  function reset() {
    board = createInitialBoard();
    current = BLACK;
    passed = false;
    winner = null;
    // validMovesを明示的に再計算
    validMoves = getValidMoves(current) || [];
  }

  // ハイライトのため、今置ける場所
  let validMoves = [];
  $: validMoves = getValidMoves(current) || [];

  // 石の個数をリアクティブに計算
  let blackCount = 0;
  let whiteCount = 0;
  $: if (board) {
    blackCount = countStones(BLACK);
    whiteCount = countStones(WHITE);
  }

  // ゲーム終了チェック
  $: {
    if (!winner) {
      const totalMoves = getValidMoves(BLACK).length + getValidMoves(WHITE).length;
      const isFull = board.flat().every(cell => cell !== EMPTY);
      if (isFull || totalMoves === 0) {
        endGame();
      }
    }
  }
</script>

<style>
  .board {
    display: grid;
    grid-template-columns: repeat(8, 2.5rem);
    grid-template-rows: repeat(8, 2.5rem);
    gap: 2px;
    background: #156436;
    padding: 1rem;
    border-radius: 14px;
    width: max-content;
    margin: 1rem auto;
    box-shadow: 0 2px 6px #0003;
  }
  button.cell {
    width: 2.5rem;
    height: 2.5rem;
    background: #2e965d;
    border: 1px solid #185c34;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    padding: 0;
    position: relative;
    outline: none;
    transition: box-shadow 0.1s;
  }
  button.cell.valid {
    box-shadow: 0 0 0 2px #ffd700;
    z-index: 1;
  }
  .stone {
    width: 80%;
    height: 80%;
    border-radius: 50%;
  }
  .black {
    background: #232321;
    border: 2.5px solid #444;
  }
  .white {
    background: #f2f2ef;
    border: 2.5px solid #ccc;
  }
  .current-black {
    color: #232321;
  }
  .current-white {
    color: #f2f2ef;
  }
  .score-board {
    display: flex;
    gap: 1.5rem;
    justify-content: center;
    margin-top: 1rem;
    font-size: 1.2rem;
    align-items: center;
  }
  .winner {
    font-weight: bold;
    font-size: 1.3rem;
    color: #dbb400;
    text-shadow: 0 1px 4px #000;
  }
  .passed {
    color: #aaa;
    font-size: 1rem;
    margin-top: 0.6rem;
    text-align: center;
  }
  .reset-btn {
    display: block;
    margin: 2rem auto 0;
    padding: 0.7rem 2.2rem;
    background: #28bc78;
    border: none;
    color: white;
    font-size: 1rem;
    border-radius: 8px;
    cursor: pointer;
    font-weight: bold;
    box-shadow: 0 2px 6px #0002;
    transition: background 0.2s;
  }
  .reset-btn:hover {
    background: #1ead64;
  }
</style>

<div class="score-board">
  <span>
    <span class="stone black"></span>
    <span>黒: {blackCount}</span>
  </span>
  <span>
    <span class="stone white"></span>
    <span>白: {whiteCount}</span>
  </span>
  {#if !winner}
    <span>
      現在の手番: 
      <span class="stone {current === BLACK ? 'black current-black' : 'white current-white'}"
        style="margin-right: 0.4em; margin-left: 0.4em"></span>
      {current === BLACK ? '黒' : '白'}
    </span>
  {/if}
</div>

<div class="board">
  {#each board || [] as row, r}
    {#each row || [] as cell, c}
      <button
        class="cell {validMoves && validMoves.some(([vr, vc]) => vr === r && vc === c) ? 'valid' : ''}"
        on:click={() => placeStone(r, c)}
        disabled={!validMoves || !validMoves.some(([vr, vc]) => vr === r && vc === c) || winner}
        aria-label="cell"
      >
        {#if cell === BLACK}
          <span class="stone black"></span>
        {:else if cell === WHITE}
          <span class="stone white"></span>
        {:else if validMoves && validMoves.some(([vr, vc]) => vr === r && vc === c)}
          <span style="display:block;width:35%;height:35%;border-radius:50%;background:#ffd700;opacity:0.42;"></span>
        {/if}
      </button>
    {/each}
  {/each}
</div>

{#if winner}
  <div class="winner">
    ゲーム終了！ 
    {#if winner === "draw"}
      引き分け！
    {:else if winner === BLACK}
      黒の勝ち！
    {:else}
      白の勝ち！
    {/if}
  </div>
{:else if passed}
  <div class="passed">
    {current === BLACK ? "白" : "黒"}は置ける場所がありません。<br>
    手番をスキップします。
  </div>
{/if}

<button class="reset-btn" on:click={reset}>リセット</button>
