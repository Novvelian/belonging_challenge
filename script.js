// VARIABLES:
// Board dimensions (can be square or rectangle)
let gridRows = 3;
let gridCols = 4;

// Tracks which piece ID is in each board cell (null = empty)
let boardState = [];

// Tracks which piece is currently selected or being dragged
let selectedPieceId = 0;
let draggedPieceId = null;

// Tracks which specific square (row, col) inside the piece the player grabbed
let grabOffsetRow = 0;
let grabOffsetCol = 0;

// ARRAY OF OBJECTS:
// Defines the unique block pieces for Level 1 (total = 12 squares)
const pieces = [
  {
    id: 0,
    color: "#e74c3c", // Red L-piece (3 squares)
    placed: false,
    shape: [
      [1, 0],
      [1, 1]
    ]
  },
  {
    id: 1,
    color: "#3498db", // Blue T-piece (4 squares)
    placed: false,
    shape: [
      [1, 1, 1],
      [0, 1, 0]
    ]
  },
  {
    id: 2,
    color: "#2ecc71", // Green Line-piece (3 squares)
    placed: false,
    shape: [
      [1],
      [1],
      [1]
    ]
  },
  {
    id: 3,
    color: "#f39c12", // Orange Domino-piece (2 squares)
    placed: false,
    shape: [
      [1, 1]
    ]
  }
];

// FUNCTION:
// Builds the grid cells and resets boardState
function createBoard(rows, cols) {
  const board = document.getElementById("puzzleBoard");
  board.innerHTML = "";

  // Hides the win banner whenever a new board starts or resets
  document.getElementById("winBanner").classList.add("hidden");

  // Creates a 2D array filled with null to track placed pieces
  boardState = Array.from({ length: rows }, () => Array(cols).fill(null));

  board.style.gridTemplateColumns = `repeat(${cols}, 60px)`;
  board.style.gridTemplateRows = `repeat(${rows}, 60px)`;

  for (let i = 0; i < rows * cols; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;

    const cell = document.createElement("div");
    cell.classList.add("grid-cell");
    cell.dataset.row = r;
    cell.dataset.col = c;

    // EVENT: Allows dragging a piece over this grid square
    cell.addEventListener("dragover", (event) => {
      event.preventDefault();
    });

    // EVENT: Places the dragged piece using the grabbed square as the anchor point
    cell.addEventListener("drop", (event) => {
      event.preventDefault();
      if (draggedPieceId !== null) {
        const startRow = r - grabOffsetRow;
        const startCol = c - grabOffsetCol;
        tryPlacePiece(draggedPieceId, startRow, startCol);
      }
    });

    // EVENT: Clicking an occupied cell removes that piece back to the tray
    cell.addEventListener("click", () => {
      const occupantId = boardState[r][c];
      if (occupantId !== null) {
        removePieceFromBoard(occupantId);
      }
    });

    board.appendChild(cell);
  }
}

// FUNCTION:
// Displays all unique block pieces inside the pieceTray
function renderPieces() {
  const tray = document.getElementById("pieceTray");
  tray.innerHTML = "";

  pieces.forEach((piece) => {
    const card = document.createElement("div");
    card.classList.add("piece-card");

    if (piece.id === selectedPieceId && !piece.placed) {
      card.classList.add("selected");
    }
    if (piece.placed) {
      card.classList.add("placed");
    }

    // Enables dragging only if the piece is not already on the board
    card.draggable = !piece.placed;

    // EVENT: Selects the piece when clicked
    card.addEventListener("click", () => {
      if (!piece.placed) {
        selectedPieceId = piece.id;
        renderPieces();
      }
    });

    // EVENT: Stores which piece is being dragged
    card.addEventListener("dragstart", () => {
      selectedPieceId = piece.id;
      draggedPieceId = piece.id;
    });
    
    const rows = piece.shape.length;
    const cols = piece.shape[0].length;
    card.style.gridTemplateColumns = `repeat(${cols}, 28px)`;
    card.style.gridTemplateRows = `repeat(${rows}, 28px)`;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = document.createElement("div");
        if (piece.shape[r][c] === 1) {
          cell.classList.add("piece-square");
          cell.style.backgroundColor = piece.color;

          // EVENT: Records which exact square of the block the mouse pressed down on
          cell.addEventListener("mousedown", () => {
            grabOffsetRow = r;
            grabOffsetCol = c;
          });
        } else {
          cell.classList.add("piece-empty");
        }
        card.appendChild(cell);
      }
    }

    tray.appendChild(card);
  });
}

// FUNCTION:
// Rotates the selected piece 90 degrees clockwise
function rotateSelectedPiece() {
  const piece = pieces.find((p) => p.id === selectedPieceId);
  if (!piece || piece.placed) return;

  const oldRows = piece.shape.length;
  const oldCols = piece.shape[0].length;
  const rotated = [];

  for (let c = 0; c < oldCols; c++) {
    const newRow = [];
    for (let r = oldRows - 1; r >= 0; r--) {
      newRow.push(piece.shape[r][c]);
    }
    rotated.push(newRow);
  }

  piece.shape = rotated;
  renderPieces();
}

// FUNCTION:
// Checks if a piece fits at (startRow, startCol) and places it if valid
function tryPlacePiece(pieceId, startRow, startCol) {
  const piece = pieces.find((p) => p.id === pieceId);
  const status = document.getElementById("statusMessage");
  if (!piece || piece.placed) return;

  // Checks every filled square (1) in the piece's shape
  for (let r = 0; r < piece.shape.length; r++) {
    for (let c = 0; c < piece.shape[0].length; c++) {
      if (piece.shape[r][c] === 1) {
        const targetRow = startRow + r;
        const targetCol = startCol + c;

        // Prevents placing outside the board edges
        if (
          targetRow < 0 ||
          targetRow >= gridRows ||
          targetCol < 0 ||
          targetCol >= gridCols
        ) {
          status.textContent = "That piece doesn't fit inside the border there—try another spot or rotate!";
          return;
        }

        // Prevents overlapping an already placed piece
        if (boardState[targetRow][targetCol] !== null) {
          status.textContent = "Another piece is already in that spot!";
          return;
        }
      }
    }
  }

  // Places the piece into boardState
  for (let r = 0; r < piece.shape.length; r++) {
    for (let c = 0; c < piece.shape[0].length; c++) {
      if (piece.shape[r][c] === 1) {
        boardState[startRow + r][startCol + c] = piece.id;
      }
    }
  }

  piece.placed = true;
  draggedPieceId = null;
  status.textContent = "Nice! Keep fitting everyone into the shared space.";
  updateBoardDisplay();
  renderPieces();

// Checks if every piece now fits into the shared space
  checkWin();
}


// FUNCTION:
// Removes a placed piece from the board so the player can move it
function removePieceFromBoard(pieceId) {
  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      if (boardState[r][c] === pieceId) {
        boardState[r][c] = null;
      }
    }
  }

  const piece = pieces.find((p) => p.id === pieceId);
  if (piece) {
    piece.placed = false;
    selectedPieceId = piece.id;
  }

  document.getElementById("statusMessage").textContent = "Piece returned to the tray.";
  updateBoardDisplay();
  renderPieces();
}

// FUNCTION:
// Colors the board cells to match boardState
function updateBoardDisplay() {
  const cells = document.querySelectorAll(".grid-cell");
  cells.forEach((cell) => {
    const r = Number(cell.dataset.row);
    const c = Number(cell.dataset.col);
    const occupantId = boardState[r][c];

    if (occupantId !== null) {
      const piece = pieces.find((p) => p.id === occupantId);
      cell.style.backgroundColor = piece.color;
      cell.classList.add("occupied");
    } else {
      cell.style.backgroundColor = "#ecf0f1";
      cell.classList.remove("occupied");
    }
  });
}

// BUTTON & KEYBOARD EVENTS:
document.getElementById("rotateBtn").addEventListener("click", rotateSelectedPiece);

document.getElementById("resetBtn").addEventListener("click", () => {
  pieces.forEach((p) => (p.placed = false));
  createBoard(gridRows, gridCols);
  renderPieces();
  document.getElementById("statusMessage").textContent = "Board reset! Drag pieces onto the grid.";
});

document.addEventListener("keydown", (event) => {
  if (event.key === "r" || event.key === "R") {
    rotateSelectedPiece();
  }
});



// FUNCTION:
// Checks if all pieces are placed and no empty squares remain
function checkWin() {
  const allPlaced = pieces.every((piece) => piece.placed === true);

  if (allPlaced) {
    document.getElementById("winBanner").classList.remove("hidden");
    document.getElementById("statusMessage").textContent = "Puzzle complete!";
  }
}
// Initializes the game
createBoard(gridRows, gridCols);
renderPieces();