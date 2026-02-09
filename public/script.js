let players = [];
let alive = [];
let impostorIndexes = [];
let word = "";
let round = 1;

let currentPlayer = 0;
let revealed = false;
let timerInterval;

// ---------- SETUP ----------
function renderNameInputs() {
  nameInputs.innerHTML = "";
  for (let i = 0; i < playersInput.value; i++) {
    const input = document.createElement("input");
    input.placeholder = `Player ${i + 1} Name`;
    nameInputs.appendChild(input);
  }
}

async function generateWord(category) {
  const res = await fetch("/api/generateWord", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category })
  });
  const data = await res.json();
  return data.word;
}

async function startGame() {
  const count = +playersInput.value;
  const impostors = +impostorsInput.value;

  if (impostors >= count) return alert("Too many impostors.");

  word = await generateWord(categorySelect.value);

  players = [...nameInputs.children].map((i, idx) => ({
    name: i.value || `Player ${idx + 1}`,
    role: "civilian",
    alive: true
  }));

  alive = players.map((_, i) => i);

  while (impostorIndexes.length < impostors) {
    const r = Math.floor(Math.random() * players.length);
    if (!impostorIndexes.includes(r)) {
      impostorIndexes.push(r);
      players[r].role = "impostor";
    }
  }

  setup.classList.add("hidden");
  startRound();
}

// ---------- ROUND ----------
function startRound() {
  currentPlayer = 0;
  playerView.classList.remove("hidden");
  updatePlayer();
}

function updatePlayer() {
  const p = alive[currentPlayer];
  playerTitle.innerText = `${players[p].name} (Round ${round})`;
  roleText.innerText = "Tap to reveal role";
  revealed = false;
}

function revealRole() {
  if (revealed) return;
  revealed = true;

  const p = players[alive[currentPlayer]];
  roleText.innerText =
    p.role === "impostor"
      ? "❌ YOU ARE THE IMPOSTOR"
      : `🟢 CIVILIAN\nWord: ${word}`;
}

function nextPlayer() {
  if (!revealed) return;

  currentPlayer++;
  if (currentPlayer >= alive.length) {
    playerView.classList.add("hidden");
    startTimer();
  } else updatePlayer();
}

// ---------- TIMER ----------
function startTimer() {
  timerView.classList.remove("hidden");
  let time = +timerInput.value * 60;

  timerInterval = setInterval(() => {
    timerText.innerText =
      `${Math.floor(time / 60)}:${(time % 60).toString().padStart(2, "0")}`;
    time--;

    if (time < 0) {
      clearInterval(timerInterval);
      timerView.classList.add("hidden");
      startVoting();
    }
  }, 1000);
}

// ---------- VOTING ----------
let votes = {};
let voterIndex = 0;
let selectedVote = null;

function startVoting() {
  votes = {};
  voterIndex = 0;
  voteView.classList.remove("hidden");
  renderVote();
}

function renderVote() {
  const voter = alive[voterIndex];
  voteTitle.innerText = `${players[voter].name}, vote`;

  voteOptions.innerHTML = "";
  selectedVote = null;

  alive.forEach(i => {
    if (i === voter) return;
    const btn = document.createElement("button");
    btn.innerText = players[i].name;
    btn.onclick = () => {
      [...voteOptions.children].forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
      selectedVote = i;
    };
    voteOptions.appendChild(btn);
  });
}

function submitVote() {
  if (selectedVote === null) return;
  votes[selectedVote] = (votes[selectedVote] || 0) + 1;
  voterIndex++;

  if (voterIndex >= alive.length) {
    voteView.classList.add("hidden");
    resolveVote();
  } else renderVote();
}

// ---------- RESOLUTION ----------
function resolveVote() {
  const eliminated = Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
  players[eliminated].alive = false;
  alive = alive.filter(i => i != eliminated);

  checkWin();
}

function checkWin() {
  const aliveImpostors = alive.filter(i => players[i].role === "impostor").length;
  const aliveCivilians = alive.length - aliveImpostors;

  if (aliveImpostors === 0) endGame("🎉 CIVILIANS WIN");
  else if (aliveImpostors >= aliveCivilians) endGame("💀 IMPOSTORS WIN");
  else {
    round++;
    startRound();
  }
}

// ---------- END ----------
function endGame(title) {
  endView.classList.remove("hidden");
  endTitle.innerText = title;
  revealText.innerText =
    "Impostors were: " +
    impostorIndexes.map(i => players[i].name).join(", ");
}

renderNameInputs();
