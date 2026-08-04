import './styles.css';

const PAIRS = Array.from({ length: 10 }, (_, i) => ({
  id: i + 1,
  images: [i * 2 + 1, i * 2 + 2],
  name: `Par neuroanatômico ${i + 1}`,
}));

const state = {
  level: Number(localStorage.getItem('neuro-level') || 6),
  sound: localStorage.getItem('neuro-sound') !== 'false',
  contrast: localStorage.getItem('neuro-contrast') === 'true',
  large: localStorage.getItem('neuro-large') === 'true',
  deck: [], open: [], matched: new Set(), moves: 0, seconds: 0, timer: null, locked: false,
};

const app = document.querySelector('#app');
app.innerHTML = `
  <header class="topbar">
    <a href="#" class="brand" aria-label="NeuroMemória, página inicial">
      <span class="brand-mark" aria-hidden="true">N</span>
      <span>NeuroMemória <b>60+</b></span>
    </a>
    <div class="quick-tools" aria-label="Acessibilidade">
      <button id="audioToggle" class="icon-button" type="button" aria-pressed="true"><span aria-hidden="true">🔊</span><span>Áudio</span></button>
      <button id="fontToggle" class="icon-button" type="button" aria-pressed="false"><span aria-hidden="true">A+</span><span>Fonte</span></button>
      <button id="contrastToggle" class="icon-button" type="button" aria-pressed="false"><span aria-hidden="true">◐</span><span>Contraste</span></button>
      <button id="helpButton" class="icon-button" type="button"><span aria-hidden="true">🤟</span><span>Libras</span></button>
    </div>
  </header>

  <main>
    <section class="hero" aria-labelledby="welcome-title">
      <div class="hero-copy">
        <p class="eyebrow">EXERCITE SUA MEMÓRIA COM CALMA</p>
        <h1 id="welcome-title">Descubra os pares do <em>cérebro humano</em></h1>
        <p>Vire duas cartas por vez. As figuras que combinam formam um par. Sem pressa: cada acerto é uma conquista.</p>
        <div class="hero-actions">
          <button id="startButton" class="primary" type="button">Começar a jogar <span aria-hidden="true">→</span></button>
          <button id="instructionsButton" class="secondary" type="button"><span aria-hidden="true">▶</span> Ouvir instruções</button>
        </div>
      </div>
      <div class="brain-stage" aria-hidden="true">
        <div class="orbit orbit-one"></div><div class="orbit orbit-two"></div>
        <div class="brain">🧠</div>
        <span class="neuron n1">✦</span><span class="neuron n2">✦</span><span class="neuron n3">✦</span>
      </div>
    </section>

    <section id="game" class="game-shell" aria-labelledby="game-title">
      <div class="game-head">
        <div>
          <p class="eyebrow">SEU TREINO DE HOJE</p>
          <h2 id="game-title">Encontre os pares</h2>
        </div>
        <div class="stats" aria-live="polite">
          <div><span>⏱</span><b id="time">00:00</b><small>tempo</small></div>
          <div><span>↻</span><b id="moves">0</b><small>jogadas</small></div>
          <div><span>★</span><b id="score">0</b><small>pontos</small></div>
        </div>
      </div>
      <div class="progress-row">
        <label for="progress">Progresso</label>
        <progress id="progress" max="3" value="0">0 de 3 pares</progress>
        <strong id="progressText">0 de 3 pares</strong>
      </div>
      <div id="board" class="board" role="grid" aria-label="Cartas do jogo da memória"></div>
      <div class="game-footer">
        <button id="restartButton" class="secondary" type="button">↻ Reiniciar rodada</button>
        <label class="level-label" for="level">Quantidade de cartas
          <select id="level"><option value="6">6 cartas</option><option value="12">12 cartas</option><option value="20">20 cartas</option></select>
        </label>
      </div>
      <p id="status" class="sr-only" aria-live="assertive"></p>
    </section>

    <section class="benefits" aria-label="Benefícios">
      <article><span>🛡️</span><div><h3>No seu ritmo</h3><p>Sem limite de tempo e sem penalidades.</p></div></article>
      <article><span>🔊</span><div><h3>Áudio explicativo</h3><p>Orientações faladas e feedback sonoro.</p></div></article>
      <article><span>🏆</span><div><h3>Conquistas</h3><p>Estrelas celebram cada par encontrado.</p></div></article>
    </section>
  </main>

  <dialog id="helpDialog" aria-labelledby="helpTitle">
    <button class="dialog-close" type="button" aria-label="Fechar">×</button>
    <p class="eyebrow">AJUDA VISUAL E LIBRAS</p>
    <h2 id="helpTitle">Como jogar</h2>
    <div class="libras-video">
      <video controls playsinline preload="metadata" poster="./icons/libras-poster.svg">
        <source src="./libras/instrucoes.mp4" type="video/mp4" />
      </video>
      <p>Para incluir tradução humana, adicione o arquivo <b>public/libras/instrucoes.mp4</b>.</p>
    </div>
    <ol><li>Toque em uma carta para ver a figura.</li><li>Toque em outra carta.</li><li>Se as figuras formarem um par, elas ficam abertas.</li></ol>
    <button id="dialogPlay" class="primary" type="button">Ouvir instruções</button>
  </dialog>

  <div id="celebration" class="celebration" aria-hidden="true"></div>
`;

const $ = (s) => document.querySelector(s);
const shuffle = (items) => [...items].sort(() => Math.random() - .5);
const speak = (text) => {
  if (!state.sound || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'pt-BR'; utterance.rate = .82; utterance.pitch = 1;
  speechSynthesis.speak(utterance);
};

function formatTime(total) {
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function setupGame() {
  clearInterval(state.timer); state.timer = null; state.seconds = 0; state.moves = 0;
  state.open = []; state.matched = new Set(); state.locked = false;
  const chosen = shuffle(PAIRS).slice(0, state.level / 2);
  state.deck = shuffle(chosen.flatMap(pair => pair.images.map(image => ({ pairId: pair.id, image, name: pair.name }))));
  renderBoard(); updateStats();
  $('#status').textContent = `Nova rodada com ${state.level} cartas.`;
}

function renderBoard() {
  const board = $('#board');
  board.style.setProperty('--columns', state.level === 6 ? 3 : state.level === 12 ? 4 : 5);
  board.innerHTML = state.deck.map((card, index) => `
    <button class="card" type="button" role="gridcell" data-index="${index}" aria-label="Carta ${index + 1}, fechada" aria-pressed="false">
      <span class="card-inner">
        <span class="card-face card-back"><span class="card-logo">N</span><small>NEURO</small></span>
        <span class="card-face card-front">
          <img src="./images/${card.image}.png" alt="${card.name}" data-fallback="${card.image}" />
          <span class="image-fallback" aria-hidden="true">🧠<b>${card.image}</b></span>
        </span>
      </span>
    </button>`).join('');
  board.querySelectorAll('img').forEach(img => img.addEventListener('error', () => img.closest('.card-front').classList.add('missing')));
  board.querySelectorAll('.card').forEach(button => button.addEventListener('click', () => flipCard(Number(button.dataset.index))));
}

function startTimer() {
  if (state.timer) return;
  state.timer = setInterval(() => { state.seconds += 1; $('#time').textContent = formatTime(state.seconds); }, 1000);
}

function flipCard(index) {
  if (state.locked || state.open.includes(index) || state.matched.has(index)) return;
  startTimer();
  const button = $(`.card[data-index="${index}"]`);
  button.classList.add('flipped'); button.setAttribute('aria-pressed', 'true');
  button.setAttribute('aria-label', `Carta ${index + 1}, ${state.deck[index].name}`);
  state.open.push(index); speak(`Carta virada. ${state.deck[index].name}.`);
  if (state.open.length < 2) return;
  state.moves += 1; updateStats(); state.locked = true;
  const [a, b] = state.open;
  if (state.deck[a].pairId === state.deck[b].pairId) {
    setTimeout(() => matchPair(a, b), 500);
  } else {
    setTimeout(() => closePair(a, b), 1200);
  }
}

function matchPair(a, b) {
  state.matched.add(a); state.matched.add(b);
  [a, b].forEach(i => $(`.card[data-index="${i}"]`).classList.add('matched'));
  state.open = []; state.locked = false; celebrate(); updateStats();
  const found = state.matched.size / 2;
  speak(`Muito bem! Você encontrou um par. ${found} de ${state.level / 2}.`);
  $('#status').textContent = `Par encontrado. ${found} de ${state.level / 2}.`;
  if (state.matched.size === state.deck.length) finishGame();
}

function closePair(a, b) {
  [a, b].forEach(i => {
    const card = $(`.card[data-index="${i}"]`); card.classList.remove('flipped');
    card.setAttribute('aria-pressed', 'false'); card.setAttribute('aria-label', `Carta ${i + 1}, fechada`);
  });
  state.open = []; state.locked = false; speak('Não foi desta vez. Tente novamente com calma.');
  $('#status').textContent = 'As cartas não formam um par e foram fechadas.';
}

function updateStats() {
  const found = state.matched.size / 2, total = state.level / 2;
  $('#moves').textContent = state.moves; $('#score').textContent = found * 100;
  $('#progress').max = total; $('#progress').value = found;
  $('#progressText').textContent = `${found} de ${total} pares`;
  $('#time').textContent = formatTime(state.seconds);
}

function celebrate() {
  const layer = $('#celebration');
  layer.innerHTML = Array.from({ length: 10 }, (_, i) => `<i style="--x:${10 + Math.random() * 80}%;--d:${Math.random() * .5}s">${i % 2 ? '★' : '✦'}</i>`).join('');
  layer.classList.add('show'); setTimeout(() => layer.classList.remove('show'), 1000);
}

function finishGame() {
  clearInterval(state.timer); state.timer = null;
  setTimeout(() => {
    speak(`Parabéns! Rodada completa em ${state.moves} jogadas.`);
    $('#status').textContent = `Rodada completa em ${state.moves} jogadas.`;
    $('#game-title').textContent = 'Parabéns! Você completou a rodada';
  }, 500);
}

function applyPreferences() {
  document.body.classList.toggle('high-contrast', state.contrast);
  document.documentElement.classList.toggle('large-type', state.large);
  $('#audioToggle').setAttribute('aria-pressed', state.sound);
  $('#fontToggle').setAttribute('aria-pressed', state.large);
  $('#contrastToggle').setAttribute('aria-pressed', state.contrast);
}

const instructions = 'Toque em uma carta para ver a figura. Depois, toque em outra carta. Se elas formarem um par, ficam abertas. Jogue no seu ritmo.';
$('#startButton').addEventListener('click', () => { $('#game').scrollIntoView({ behavior: 'smooth' }); setTimeout(() => $('.card')?.focus(), 600); });
$('#instructionsButton').addEventListener('click', () => speak(instructions));
$('#dialogPlay').addEventListener('click', () => speak(instructions));
$('#restartButton').addEventListener('click', setupGame);
$('#level').value = state.level;
$('#level').addEventListener('change', e => { state.level = Number(e.target.value); localStorage.setItem('neuro-level', state.level); setupGame(); });
$('#audioToggle').addEventListener('click', () => { state.sound = !state.sound; localStorage.setItem('neuro-sound', state.sound); applyPreferences(); if (state.sound) speak('Áudio ativado.'); });
$('#fontToggle').addEventListener('click', () => { state.large = !state.large; localStorage.setItem('neuro-large', state.large); applyPreferences(); });
$('#contrastToggle').addEventListener('click', () => { state.contrast = !state.contrast; localStorage.setItem('neuro-contrast', state.contrast); applyPreferences(); });
const dialog = $('#helpDialog');
$('#helpButton').addEventListener('click', () => dialog.showModal());
dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });

applyPreferences(); setupGame();
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js'));
