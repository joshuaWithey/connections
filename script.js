const MOVEMENT_TIMING = 1000;
const BOUNCE_TIMING = 200;
const SHAKE_TIMING = 500;
const SHUFFLE_FADE_TIMING = 300;
const POPUP_FADE_TIMING = 300;
const POPUP_TIMING = 2000;
const CATEGORY_TIMING = 500;

const svgNS = "http://www.w3.org/2000/svg";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const container = document.querySelector("#resultsPage");
const fireworks = new Fireworks.default(container, {
  autoresize: true,
  intensity: 20,
  hue: { min: 0, max: 360 },
  mouse: {
    click: true,
    move: false,
    max: 3,
  },
});

const data = {
  puzzleDate: "08/12/2026",
  author: "Joshua Withey",
  puzzleNumber: 1,
  groups: [
    {
      name: "First word in Glee songs",
      answers: ["Gold", "Empire", "Paradise", "Jessie's"],
      colour: "green",
    },
    {
      name: "Survivor Winners",
      answers: ["George", "Hayley", "Parvati", "David"],
      colour: "yellow",
    },
    {
      name: "Ending with 'Island'",
      answers: ["Love", "FBoy", "Temptation", "Treasure"],
      colour: "blue",
    },
    {
      name: "Things you bury",
      answers: ["Time Capsule", "Hatchet", "Bone", "Seed"],
      colour: "purple",
    },
  ],
};

const previouslyCorrectAnswers =
  JSON.parse(localStorage.getItem("correctAnswers")) ?? [];
const state = {
  lives: Number(localStorage.getItem("lives") ?? 4),
  attemptedAnswers: JSON.parse(localStorage.getItem("attemptedAnswers")) ?? [],
  solved: JSON.parse(localStorage.getItem("solved")) ?? false,
  correctAnswers: previouslyCorrectAnswers,
  selected: [],
  tileOptions: getRandomPermutation(
    data.groups
      .flatMap((x) => x.answers)
      .filter(
        (x) => !previouslyCorrectAnswers.flatMap((a) => a.answers).includes(x),
      ),
  ),
  submitButtonBlocked: false,
};

function setState(newState) {
  Object.assign(state, newState);
  localStorage.setItem("lives", state.lives);
  localStorage.setItem(
    "attemptedAnswers",
    JSON.stringify(state.attemptedAnswers),
  );
  localStorage.setItem("correctAnswers", JSON.stringify(state.correctAnswers));
  localStorage.setItem("solved", JSON.stringify(state.solved));
  renderPage();
}

const tileGroup = document.querySelector(".tileGroup");
const splashPage = document.getElementById("splash");
const playButton = document.getElementById("playButton");
const resultsPage = document.getElementById("resultsPage");
const shuffleButton = document.getElementById("shuffleButton");
const submitButton = document.getElementById("submitButton");
const deselectButton = document.getElementById("deselectButton");
const resultsButton = document.getElementById("resultsButton");
const popup = document.getElementById("popup");
const mistakesGroup = document.getElementById("mistakesGroup");
const splashH1 = document.getElementById("splashH1");
const splashH2 = document.getElementById("splashH2");
const livesSpan = document.getElementById("lives");
const resultsTable = document.getElementById("resultsTable");
const resultsH1 = document.getElementById("resultsH1");

const lifeDotTemplate = `
  <svg width="15" height="10" aria-hidden="true">
    <circle cx="5" cy="5" r="5" fill="#5a594e"></circle>
  </svg>
`;

function renderPage() {
  // const solved = state.correctAnswers.length === 4;
  const solved = state.solved;
  // Draw the splash page
  if (solved) {
    splashH1.innerHTML = "Nice work!";
    splashH2.innerHTML = "Great job on today's puzzle!";
    playButton.innerHTML = "Admire puzzle";
  }
  if (state.lives === 0) {
    fireworks.stop();
    splashH2.innerHTML = "You're out of guesses.";
    playButton.innerHTML = "Admire puzzle";
    resultsH1.innerHTML = "Better luck next time.";
  } else {
    fireworks.start();
    setTimeout(() => {
      resultsH1.innerHTML = "Happy Birthday Zarzy!";
    }, 500);
  }
  if (
    state.correctAnswers.length > 0 &&
    state.correctAnswers.length < 4 &&
    state.lives !== 0
  ) {
    splashH2.innerText = `You have ${state.correctAnswers.length}/4 categories. Keep going!`;
    playButton.innerHTML = "Continue";
  }
  // Draw the guessed categories
  tileGroup.replaceChildren();
  state.correctAnswers.forEach((answerGroup) => {
    const categoryContainer = document.createElement("div");
    categoryContainer.classList.add(answerGroup.colour);
    categoryContainer.classList.add("categoryContainer");
    const categoryText = document.createElement("p");
    categoryText.innerHTML = answerGroup.name;
    categoryText.classList.add("categoryHeading");
    categoryContainer.append(categoryText);
    const categoryAnswers = document.createElement("p");
    categoryAnswers.innerHTML = `${answerGroup.answers[0]}, ${answerGroup.answers[1]}, ${answerGroup.answers[2]}, ${answerGroup.answers[3]}`;
    categoryAnswers.classList.add("categoryAnswers");
    categoryContainer.append(categoryAnswers);
    tileGroup.append(categoryContainer);
    if (!answerGroup.animated) {
      answerGroup.animated = true;
      animateCategory(categoryContainer);
    }
  });

  // Draw the currently available options
  state.tileOptions.forEach((answer, index) => {
    const buttonContainer = document.createElement("div");
    buttonContainer.classList.add("buttonContainer");
    const button = document.createElement("button");
    button.classList.add("buttonTile");
    button.classList.toggle("selected", state.selected.includes(answer));
    button.disabled =
      state.selected.length === 4 && !state.selected.includes(answer);
    button.id = `tile_${index}`;
    button.addEventListener("pointerup", tileRelease);
    button.addEventListener("pointerdown", tilePress);
    const buttonText = document.createElement("span");
    buttonText.classList.add("tileText");
    buttonText.innerHTML = answer;
    button.append(buttonText);
    buttonContainer.append(button);
    tileGroup.append(buttonContainer);
    if (buttonText.scrollWidth > button.clientWidth - 10) {
      buttonText.style.fontSize = "0.7em";
    }
  });
  // Lives
  livesSpan.innerHTML = Array.from(
    { length: state.lives },
    () => lifeDotTemplate,
  ).join("");
  // Buttons
  shuffleButton.classList.toggle("hiddenButton", state.lives === 0 || solved);
  submitButton.classList.toggle("hiddenButton", state.lives === 0 || solved);
  deselectButton.classList.toggle("hiddenButton", state.lives === 0 || solved);
  mistakesGroup.classList.toggle("hiddenButton", state.lives === 0 || solved);
  resultsButton.classList.toggle(
    "hiddenButton",
    !(state.lives === 0 || solved),
  );
  submitButton.classList.toggle(
    "solid",
    state.selected.length === 4 && !state.submitButtonBlocked,
  );
  submitButton.disabled =
    state.selected.length !== 4 || state.submitButtonBlocked;
  deselectButton.disabled = state.selected.length === 0;

  // Draw results table
  resultsTable.replaceChildren();
  for (let i = 0; i < state.attemptedAnswers.length; i++) {
    for (let j = 0; j < state.attemptedAnswers[i].length; j++) {
      // Find the colour associated with the guess
      const guess = state.attemptedAnswers[i][j];
      const colour = data.groups.find((group) =>
        group.answers.includes(guess),
      ).colour;
      const colourDiv = document.createElement("div");
      colourDiv.classList.add(colour, "resultsCell");
      resultsTable.append(colourDiv);
    }
  }
}
renderPage();

function startPuzzle() {
  splashPage.classList.add("hidden");
}

function backToPuzzle() {
  splashPage.classList.add("hidden");
  resultsPage.classList.add("hidden");
}

function showResults() {
  splashPage.classList.add("hidden");
  resultsPage.classList.remove("hidden");
}

function tileRelease() {
  if (this.disabled) return;
  setState({ submitButtonBlocked: false });
  const tileText = this.children[0].innerHTML;
  if (state.selected.includes(tileText)) {
    setState({ selected: state.selected.filter((x) => x != tileText) });
  } else {
    setState({ selected: [...state.selected, tileText] });
  }
  this.classList.remove("isHeld");
}

function tilePress() {
  if (this.disabled) return;
  this.classList.add("isHeld");
}

async function bounceTile(tile) {
  tile.animate(
    [
      { transform: "translateY(0px)" },
      { transform: "translateY(-10px)" },
      { transform: "translateY(0px)" }, // Return to start
    ],
    {
      duration: BOUNCE_TIMING,
      easing: "ease-in-out",
    },
  );
  await sleep(BOUNCE_TIMING / 2);
}

async function animateCategory(category) {
  category.animate(
    [
      { opacity: 0, transform: "scale(1.2)" }, // Starting state (enlarged)
      { opacity: 1, transform: "scale(1)" }, // Ending state (normal)
    ],
    {
      duration: CATEGORY_TIMING,
      easing: "ease-out",
    },
  );
}

function shakeTile(tile) {
  tile.classList.add("shaking");
  tile.animate(
    [
      { transform: "translateX(0px)" },
      { transform: "translateX(-10px)" },
      { transform: "translateX(10px)" },
      { transform: "translateX(-10px)" },
      { transform: "translateX(10px)" },
      { transform: "translateX(0px)" }, // Return to start
    ],
    {
      duration: SHAKE_TIMING,
      easing: "ease-in-out",
    },
  );
}

async function showPopupMessage(text) {
  popup.innerHTML = text;
  popup.classList.add("display");
  const fadeIn = popup.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: POPUP_FADE_TIMING,
    easing: "ease-out",
  });
  await Promise.all([fadeIn.finished]);
  await sleep(POPUP_TIMING);
  const fadeOut = popup.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: POPUP_FADE_TIMING,
    easing: "ease-out",
  });
  await Promise.all([fadeOut.finished]);
  popup.classList.remove("display");
}

async function submit() {
  setState({ submitButtonBlocked: true });
  // how many of the selected element match on of the groups
  // If we've already tried this answer, notify and return early
  for (let i = 0; i < state.attemptedAnswers.length; i++) {
    const numDifferingElements = new Set(state.selected).difference(
      new Set(state.attemptedAnswers[i]),
    ).size;
    if (numDifferingElements === 0) {
      showPopupMessage("Already guessed!");
      return;
    }
  }

  // Bounce the selected tiles
  const selectedTiles = document.querySelectorAll(".buttonTile.selected");
  for (const tile of selectedTiles) {
    await bounceTile(tile);
  }
  await sleep(500);
  for (let i = 0; i < data.groups.length; i++) {
    const numDifferingElements = new Set(state.selected).difference(
      new Set(data.groups[i].answers),
    ).size;
    if (numDifferingElements === 0) {
      moveSuccesfulAnswer(data.groups[i]);
      return;
    } else if (state.lives === 1) {
      showPopupMessage("Next time...");
    } else if (numDifferingElements === 1) {
      showPopupMessage("One away...");
    }
  }
  // Shake wrong answer
  for (const tile of selectedTiles) {
    shakeTile(tile);
  }
  setTimeout(() => {
    setState({
      attemptedAnswers: [...state.attemptedAnswers, state.selected],
      lives: state.lives - 1,
    });
    if (state.lives === 0) {
      puzzleLost();
    }
  }, SHAKE_TIMING);
  submitButton.classList.remove("solid");
}

async function puzzleLost() {
  // set selected to 0
  // Move the correct answers
  // Compute what answer groups haven't been solved
  const unmovedAnswers = data.groups.filter(
    (x) => !state.correctAnswers.flatMap((y) => y.name).includes(x.name),
  );
  await sleep(500);
  setState({ selected: [] });
  await sleep(500);
  for (let i = 0; i < unmovedAnswers.length; i++) {
    moveUnsuccesfulAnswer(unmovedAnswers[i]);
    await sleep(CATEGORY_TIMING + MOVEMENT_TIMING);
  }
  resultsPage.classList.remove("hidden");
}

function resetPuzzle() {
  setState({
    lives: 4,
    attemptedAnswers: [],
    selected: [],
    correctAnswers: [],
    tileOptions: getRandomPermutation([
      ...data.groups[0].answers,
      ...data.groups[1].answers,
      ...data.groups[2].answers,
      ...data.groups[3].answers,
    ]),
    submitButtonBlocked: false,
    solved: false,
  });
  resultsPage.classList.add("hidden");
}

async function moveSuccesfulAnswer(answerGroup) {
  const itemsToMove = state.selected.filter(
    (x) => state.tileOptions.indexOf(x) > 3,
  );

  // Find unselected words currently in row 1
  const emptyItemSpaces = state.tileOptions.filter(
    (item, index) => index < 4 && !state.selected.includes(item),
  );

  // swap them in the array
  const updatedTileOptions = state.tileOptions.map((item) => {
    const emptyIdx = emptyItemSpaces.indexOf(item);
    if (emptyIdx !== -1) return itemsToMove[emptyIdx];

    const moveIdx = itemsToMove.indexOf(item);
    if (moveIdx !== -1) return emptyItemSpaces[moveIdx];

    return item;
  });

  // get DOM buttons in the EXACT same order as itemsToMove and emptyItemSpaces
  const allTiles = [...document.querySelectorAll(".buttonTile")];
  const tilesToMove = itemsToMove.map((word) =>
    allTiles.find((tile) => tile.textContent.trim() === word),
  );
  const emptySpaces = emptyItemSpaces.map((word) =>
    allTiles.find((tile) => tile.textContent.trim() === word),
  );

  const animations = tilesToMove.map((tile, i) =>
    swapElementsAnimated(tile, emptySpaces[i]),
  );
  await Promise.all(animations);

  setState({
    correctAnswers: [
      ...state.correctAnswers,
      { ...answerGroup, animated: false },
    ],
    tileOptions: updatedTileOptions.filter((x) => !state.selected.includes(x)),
    attemptedAnswers: [...state.attemptedAnswers, state.selected],
    selected: [],
  });
  if (state.correctAnswers.length === 4) {
    await sleep(CATEGORY_TIMING);
    setState({ solved: true });
    await sleep(1500);
    resultsPage.classList.remove("hidden");
  }
}

async function moveUnsuccesfulAnswer(answerGroup) {
  const itemsToMove = answerGroup.answers.filter(
    (x) => state.tileOptions.indexOf(x) > 3,
  );

  // Find unselected words currently in row 1
  const emptyItemSpaces = state.tileOptions.filter(
    (item, index) => index < 4 && !answerGroup.answers.includes(item),
  );

  // swap them in the array
  const updatedTileOptions = state.tileOptions.map((item) => {
    const emptyIdx = emptyItemSpaces.indexOf(item);
    if (emptyIdx !== -1) return itemsToMove[emptyIdx];

    const moveIdx = itemsToMove.indexOf(item);
    if (moveIdx !== -1) return emptyItemSpaces[moveIdx];

    return item;
  });

  // get DOM buttons in the EXACT same order as itemsToMove and emptyItemSpaces
  const allTiles = [...document.querySelectorAll(".buttonTile")];
  const tilesToMove = itemsToMove.map((word) =>
    allTiles.find((tile) => tile.textContent.trim() === word),
  );
  const emptySpaces = emptyItemSpaces.map((word) =>
    allTiles.find((tile) => tile.textContent.trim() === word),
  );

  const animations = tilesToMove.map((tile, i) =>
    swapElementsAnimated(tile, emptySpaces[i]),
  );
  await Promise.all(animations);

  setState({
    correctAnswers: [
      ...state.correctAnswers,
      { ...answerGroup, animated: false },
    ],
    tileOptions: updatedTileOptions.filter(
      (x) => !answerGroup.answers.includes(x),
    ),
  });
}

async function share() {
  try {
    let output = `${data.puzzleDate}\nZonnections #${data.puzzleNumber}\n`;
    for (let i = 0; i < state.attemptedAnswers.length; i++) {
      let row = "";
      for (let j = 0; j < state.attemptedAnswers[i].length; j++) {
        const guess = state.attemptedAnswers[i][j];
        const colour = data.groups.find((group) =>
          group.answers.includes(guess),
        ).colour;
        switch (colour) {
          case "yellow":
            row += "🟨";
            break;
          case "blue":
            row += "🟦";
            break;
          case "green":
            row += "🟩";
            break;
          case "purple":
            row += "🟪";
            break;
        }
      }
      output += `${row}\n`;
    }

    const plainTextContent = `${output}${window.location.href}`;

    await navigator.clipboard.writeText(plainTextContent);

    showPopupMessage("Copied to clipboard");
  } catch (err) {
    console.error("Failed to copy text:", err);
  }
}

function deselectAll() {
  setState({ selected: [] });
}

async function shuffle() {
  shuffleButton.disabled = true;
  setState({ tileOptions: getRandomPermutation(state.tileOptions) });
  const allTiles = document.querySelectorAll(".buttonTile");
  for (let i = 0; i < allTiles.length; i++) {
    const innerText = allTiles[i].children[0];
    innerText.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: SHUFFLE_FADE_TIMING,
      easing: "ease-out",
    });
  }
  await sleep(SHUFFLE_FADE_TIMING);
  shuffleButton.disabled = false;
}

function getRandomPermutation(array) {
  const result = [...array]; // Copy array to avoid mutating the original

  for (let i = result.length - 1; i > 0; i--) {
    // Pick a random index from 0 to i - 1
    const j = Math.floor(Math.random() * i);

    // Swap elements at i and j
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function swapElements(el1, el2) {
  // Create a temporary placeholder
  const temp = document.createElement("div");
  // Put the placeholder where el1 is
  el1.replaceWith(temp);
  // Move el1 to where el2 is
  el2.replaceWith(el1);
  // Move el2 to the placeholder's spot
  temp.replaceWith(el2);
}

function swapElementsAnimated(el1, el2) {
  // Record the starting positions of both buttons
  const rectA = el1.getBoundingClientRect();
  const rectB = el2.getBoundingClientRect();

  swapElements(el1, el2);

  // Measure their new positions immediately after the swap
  const newRectA = el1.getBoundingClientRect();
  const newRectB = el2.getBoundingClientRect();

  // Calculate the distance each button moved
  const deltaXA = rectA.left - newRectA.left;
  const deltaYA = rectA.top - newRectA.top;

  const deltaXB = rectB.left - newRectB.left;
  const deltaYB = rectB.top - newRectB.top;

  // Animate from their old coordinates to their new coordinates
  const timing = {
    duration: MOVEMENT_TIMING,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)", // Smooth deceleration
  };

  const anim1 = el1.animate(
    [
      { transform: `translate(${deltaXA}px, ${deltaYA}px)` },
      { transform: "translate(0, 0)" },
    ],
    timing,
  );

  const anim2 = el2.animate(
    [
      { transform: `translate(${deltaXB}px, ${deltaYB}px)` },
      { transform: "translate(0, 0)" },
    ],
    timing,
  );
  return Promise.all([anim1.finished, anim2.finished]);
}
