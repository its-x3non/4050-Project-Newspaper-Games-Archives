const gridElement = document.getElementById("sudoku-grid");
const statusElement = document.getElementById("game-status");
const newPuzzleButton = document.getElementById("new-puzzle");
const checkPuzzleButton = document.getElementById("check-puzzle");

let currentPuzzleId = "";

function showMessage(message) {
  statusElement.textContent = message;
}

function drawPuzzle(puzzle) {
  currentPuzzleId = puzzle.id;
  gridElement.textContent = "";

  for (let index = 0; index < puzzle.puzzle.length; index += 1) {
    const row = Math.floor(index / 9);
    const column = index % 9;
    const value = puzzle.puzzle[index];
    const cell = document.createElement("input");

    cell.className = "sudoku-cell";
    cell.type = "text";
    cell.inputMode = "numeric";
    cell.maxLength = 1;
    cell.setAttribute("role", "gridcell");
    cell.setAttribute("aria-label", "Row " + (row + 1) + ", column " + (column + 1));

    if (column === 2 || column === 5) {
      cell.classList.add("block-right");
    }
    if (row === 2 || row === 5) {
      cell.classList.add("block-bottom");
    }

    if (value !== "0") {
      cell.value = value;
      cell.readOnly = true;
      cell.classList.add("given");
    } else {
      cell.addEventListener("input", function () {
        cell.value = cell.value.replace(/[^1-9]/g, "").slice(0, 1);
      });
    }

    gridElement.appendChild(cell);
  }
}

async function loadPuzzle() {
  showMessage("Loading puzzle...");
  try {
    const response = await fetch("/api/sudoku/puzzle?difficulty=easy");
    const puzzle = await response.json();

    if (!response.ok) {
      throw new Error(puzzle.error || "Could not load a puzzle.");
    }

    drawPuzzle(puzzle);
    showMessage("Puzzle loaded. Fill in the empty squares.");
  } catch (error) {
    showMessage("Could not load a puzzle. Please try again.");
    console.error(error);
  }
}

async function checkPuzzle() {
  const cells = gridElement.querySelectorAll(".sudoku-cell");
  let grid = "";

  cells.forEach(function (cell) {
    grid += cell.value || "0";
  });

  showMessage("Checking puzzle...");
  try {
    const response = await fetch("/api/sudoku/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ puzzleId: currentPuzzleId, grid: grid })
    });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not check the puzzle.");
    }

    showMessage(result.solved ? "Correct! You solved the puzzle." : "Not solved yet. Keep trying!");
  } catch (error) {
    showMessage("Could not check the puzzle. Please try again.");
    console.error(error);
  }
}

newPuzzleButton.addEventListener("click", loadPuzzle);
checkPuzzleButton.addEventListener("click", checkPuzzle);
loadPuzzle();