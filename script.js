// VARIABLES:
// Tracks whether the player is in "tutorial" or "endless" mode
let currentMode = "tutorial";
let endlessLevel = 1;

// Board dimensions (Tutorial = 3x4, Endless = 5x11)
let gridRows = 3;
let gridCols = 4;

// Tracks which piece ID is in each board cell (null = empty)
let boardState = [];

// Tracks which piece ID is locked as the starter piece in Endless Mode
let lockedPieceId = null;

// Tracks which piece is currently selected or being dragged
let selectedPieceId = 0;
let draggedPieceId = null;

// Tracks which specific square (row, col) inside the piece the player grabbed
let grabOffsetRow = 0;
let grabOffsetCol = 0;

// Active list of pieces for the current mode
let pieces = [];

// TUTORIAL PIECES (4 shapes = 12 squares for the 3x4 grid)
const tutorialPieces = [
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

// ENDLESS MODE PIECES (12 shapes = 55 squares matching your 5x11 Kanoodle diagram)
const endlessPiecesTemplate = [
  {
    id: 0,
    color: "#0000ff", // Blue long L (5 squares)
    placed: false,
    shape: [
      [1, 1],
      [1, 0],
      [1, 0],
      [1, 0]
    ]
  },
  {
    id: 1,
    color: "#808080", // Grey Plus / Cross (5 squares)
    placed: false,
    shape: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 1, 0]
    ]
  },
  {
    id: 2,
    color: "#00ffff", // Cyan large L (5 squares)
    placed: false,
    shape: [
      [1, 1, 1],
      [0, 0, 1],
      [0, 0, 1]
    ]
  },
  {
    id: 3,
    color: "#ff00ff", // Magenta W-stairs (5 squares)
    placed: false,
    shape: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 1]
    ]
  },
  {
    id: 4,
    color: "#ff0000", // Red P-pentomino (5 squares)
    placed: false,
    shape: [
      [1, 1, 1],
      [0, 1, 1]
    ]
  },
  {
    id: 5,
    color: "#ff8c00", // Orange small L (4 squares)
    placed: false,
    shape: [
      [1, 0, 0],
      [1, 1, 1]
    ]
  },
  {
    id: 6,
    color: "#800080", // Purple 4-line (4 squares)
    placed: false,
    shape: [
      [1, 1, 1, 1]
    ]
  },
  {
    id: 7,
    color: "#ff7f7f", // Salmon Y-pentomino (5 squares)
    placed: false,
    shape: [
      [0, 1],
      [1, 1],
      [0, 1],
      [0, 1]
    ]
  },
  {
    id: 8,
    color: "#00cc00", // Lime N-pentomino (5 squares)
    placed: false,
    shape: [
      [1, 0],
      [1, 1],
      [0, 1],
      [0, 1]
    ]
  },
  {
    id: 9,
    color: "#d8f8d8", // Mint 2x2 square (4 squares)
    placed: false,
    shape: [
      [1, 1],
      [1, 1]
    ]
  },
  {
    id: 10,
    color: "#ffffff", // White 3-corner L (3 squares)
    placed: false,
    shape: [
      [1, 1],
      [0, 1]
    ]
  },
  {
    id: 11,
    color: "#ffff00", // Yellow U-pentomino (5 squares)
    placed: false,
    shape: [
      [1, 1],
      [0, 1],
      [1, 1]
    ]
  }
];

// FUNCTION:
// Creates a deep copy of a piece list so rotations and placed states start fresh
function clonePieces(template) {
  return template.map((p) => ({
    id: p.id,
    color: p.color,
    placed: false,
    shape: p.shape.map((row) => [...row])
  }));
}

// FUNCTION:
// Rotates any 2D shape matrix 90 degrees clockwise
function rotateMatrix(matrix) {
  const oldRows = matrix.length;
  const oldCols = matrix[0].length;
  const rotated = [];

  for (let c = 0; c < oldCols; c++) {
    const newRow = [];
    for (let r = oldRows - 1; r >= 0; r--) {
      newRow.push(matrix[r][c]);
    }
    rotated.push(newRow);
  }
  return rotated;
}

// FUNCTION:
// Builds the grid cells and resets boardState
function createBoard(rows, cols) {
  const board = document.getElementById("puzzleBoard");
  board.innerHTML = "";

  // Hides the win banner whenever a new board starts or resets
  document.getElementById("winBanner").classList.add("hidden");

  boardState = Array.from({ length: rows }, () => Array(cols).fill(null));

  // Uses 44px cells for the 11-column Endless board, 60px for Tutorial
  const cellSize = currentMode === "endless" ? 44 : 60;
  board.classList.toggle("endless", currentMode === "endless");
  board.style.gridTemplateColumns = `repeat(${cols}, ${cellSize}px)`;
  board.style.gridTemplateRows = `repeat(${rows}, ${cellSize}px)`;

  for (let i = 0; i < rows * cols; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;

    const cell = document.createElement("div");
    cell.classList.add("grid-cell");
    cell.dataset.row = r;
    cell.dataset.col = c;

    cell.addEventListener("dragover", (event) => {
      event.preventDefault();
    });

    cell.addEventListener("drop", (event) => {
      event.preventDefault();
      if (draggedPieceId !== null) {
        const startRow = r - grabOffsetRow;
        const startCol = c - grabOffsetCol;
        tryPlacePiece(draggedPieceId, startRow, startCol);
      }
    });

    // Clicking a player-placed cell returns that piece to the tray (starter piece stays locked)
    cell.addEventListener("click", () => {
      const occupantId = boardState[r][c];
      if (occupantId !== null && occupantId !== lockedPieceId) {
        removePieceFromBoard(occupantId);
      }
    });

    board.appendChild(cell);
  }
}

// FUNCTION:
// Places one random piece with a random rotation onto the 5x11 Endless board
function placeRandomStarterPiece() {
  const randomIndex = Math.floor(Math.random() * pieces.length);
  const starter = pieces[randomIndex];

  // Applies 0, 1, 2, or 3 clockwise 90-degree rotations
  const turns = Math.floor(Math.random() * 4);
  for (let t = 0; t < turns; t++) {
    starter.shape = rotateMatrix(starter.shape);
  }

  // Picks a valid random top-left position inside the 5x11 grid
  const maxRow = gridRows - starter.shape.length;
  const maxCol = gridCols - starter.shape[0].length;
  const startRow = Math.floor(Math.random() * (maxRow + 1));
  const startCol = Math.floor(Math.random() * (maxCol + 1));

  for (let r = 0; r < starter.shape.length; r++) {
    for (let c = 0; c < starter.shape[0].length; c++) {
      if (starter.shape[r][c] === 1) {
        boardState[startRow + r][startCol + c] = starter.id;
      }
    }
  }

  starter.placed = true;
  lockedPieceId = starter.id;

  // Selects the first available unplaced piece
  const nextAvailable = pieces.find((p) => !p.placed);
  selectedPieceId = nextAvailable ? nextAvailable.id : 0;
}

// FUNCTION:
// Starts or resets the current mode ("tutorial" or "endless")
function startGameMode(mode) {
  currentMode = mode;
  lockedPieceId = null;

  if (mode === "tutorial") {
    gridRows = 3;
    gridCols = 4;
    pieces = clonePieces(tutorialPieces);
    selectedPieceId = 0;
    document.getElementById("modeTitle").textContent = "Tutorial";
    document.getElementById("nextModeBtn").textContent = "Try Endless Mode!";
    createBoard(gridRows, gridCols);
    document.getElementById("statusMessage").textContent =
      "Tutorial: Fit all 4 pieces into the 3×4 grid!";
  } else {
    gridRows = 5;
    gridCols = 11;
    pieces = clonePieces(endlessPiecesTemplate);
    document.getElementById("modeTitle").textContent = `Endless Mode — Puzzle #${endlessLevel}`;
    document.getElementById("nextModeBtn").textContent = "Next Endless Level";
    createBoard(gridRows, gridCols);
    placeRandomStarterPiece();
    document.getElementById("statusMessage").textContent =
      "One piece is already placed—fit all remaining pieces around it!";
  }

  updateBoardDisplay();
  renderPieces();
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

    card.draggable = !piece.placed;

    card.addEventListener("click", () => {
      if (!piece.placed) {
        selectedPieceId = piece.id;
        renderPieces();
      }
    });

    card.addEventListener("dragstart", () => {
      selectedPieceId = piece.id;
      draggedPieceId = piece.id;
    });

    const rows = piece.shape.length;
    const cols = piece.shape[0].length;
    card.style.gridTemplateColumns = `repeat(${cols}, 24px)`;
    card.style.gridTemplateRows = `repeat(${rows}, 24px)`;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = document.createElement("div");
        if (piece.shape[r][c] === 1) {
          cell.classList.add("piece-square");
          cell.style.width = "24px";
          cell.style.height = "24px";
          cell.style.backgroundColor = piece.color;

          cell.addEventListener("mousedown", () => {
            grabOffsetRow = r;
            grabOffsetCol = c;
          });
        } else {
          cell.classList.add("piece-empty");
          cell.style.width = "24px";
          cell.style.height = "24px";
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

  piece.shape = rotateMatrix(piece.shape);
  renderPieces();
}
// FUNCTION:
// Flips (mirrors) the selected piece horizontally
function flipSelectedPiece() {
  const piece = pieces.find((p) => p.id === selectedPieceId);
  if (!piece || piece.placed) return;

  // Reverses each row in the 2D shape array to mirror left-to-right
  piece.shape = piece.shape.map((row) => [...row].reverse());
  renderPieces();
}


// FUNCTION:
// Checks if a piece fits at (startRow, startCol) and places it if valid
function tryPlacePiece(pieceId, startRow, startCol) {
  const piece = pieces.find((p) => p.id === pieceId);
  const status = document.getElementById("statusMessage");
  if (!piece || piece.placed) return;

  for (let r = 0; r < piece.shape.length; r++) {
    for (let c = 0; c < piece.shape[0].length; c++) {
      if (piece.shape[r][c] === 1) {
        const targetRow = startRow + r;
        const targetCol = startCol + c;

        if (
          targetRow < 0 ||
          targetRow >= gridRows ||
          targetCol < 0 ||
          targetCol >= gridCols
        ) {
          status.textContent = "That piece doesn't fit inside the border there—try another spot or rotate!";
          return;
        }

        if (boardState[targetRow][targetCol] !== null) {
          status.textContent = "Another piece is already in that spot!";
          return;
        }
      }
    }
  }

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
  checkWin();
}

// FUNCTION:
// Removes a player-placed piece from the board so the player can move it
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
      cell.classList.toggle("locked", occupantId === lockedPieceId);
    } else {
      cell.style.backgroundColor = "#ecf0f1";
      cell.classList.remove("occupied", "locked");
    }
  });
}

// FUNCTION:
// Checks if all pieces are placed on the board
function checkWin() {
  const allPlaced = pieces.every((piece) => piece.placed === true);

  if (allPlaced) {
    document.getElementById("winBanner").classList.remove("hidden");
    document.getElementById("statusMessage").textContent = "Puzzle complete!";
  }
}

// BUTTON & KEYBOARD EVENTS:
document.getElementById("rotateBtn").addEventListener("click", rotateSelectedPiece);

document.getElementById("flipBtn").addEventListener("click", flipSelectedPiece);

document.addEventListener("keydown", (event) => {
  if (event.key === "r" || event.key === "R") {
    rotateSelectedPiece();
  } else if (event.key === "f" || event.key === "F") {
    flipSelectedPiece();
  }
});

document.getElementById("resetBtn").addEventListener("click", () => {
  if (currentMode === "tutorial") {
    startGameMode("tutorial");
  } else {
    // Resets player pieces while keeping the current starter piece in place
    for (let r = 0; r < gridRows; r++) {
      for (let c = 0; c < gridCols; c++) {
        if (boardState[r][c] !== lockedPieceId) {
          boardState[r][c] = null;
        }
      }
    }
    pieces.forEach((p) => {
      if (p.id !== lockedPieceId) {
        p.placed = false;
      }
    });
    document.getElementById("winBanner").classList.add("hidden");
    document.getElementById("statusMessage").textContent = "Board cleared (starter piece kept)!";
    updateBoardDisplay();
    renderPieces();
  }
});

document.getElementById("nextModeBtn").addEventListener("click", () => {
  if (currentMode === "tutorial") {
    startGameMode("endless");
  } else {
    endlessLevel += 1;
    startGameMode("endless");
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "r" || event.key === "R") {
    rotateSelectedPiece();
  }
});



// Starts the game in Tutorial mode
startGameMode("tutorial");