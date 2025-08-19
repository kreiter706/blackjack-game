let deckId = null;
let playerCards = [];
let dealerCards = [];
let saldo = 1000;
let apuesta = 0;
let gameOver = false;
let difficulty = "normal"; // default

// Establecer dificultad
function setDifficulty() {
  difficulty = document.getElementById("difficulty").value;

  if (difficulty === "easy") {
    saldo = 2000;
  } else if (difficulty === "normal") {
    saldo = 1000;
  } else if (difficulty === "hard") {
    saldo = 500;
  }

  document.getElementById("saldo").innerText = `Saldo: $${saldo}`;
}

// Crear o reiniciar mazo
async function crearMazo() {
  const res = await fetch("https://deckofcardsapi.com/api/deck/new/shuffle/?deck_count=6");
  const data = await res.json();
  deckId = data.deck_id;
}

// Repartir cartas iniciales
async function iniciarJuego() {
  document.getElementById("mensaje").innerText = "";
  apuesta = parseInt(document.getElementById("apuesta").value);

  if (apuesta > saldo || apuesta <= 0) {
    alert("Apuesta no válida");
    return;
  }

  gameOver = false;
  playerCards = [];
  dealerCards = [];
  document.getElementById("player-cards").innerHTML = "";
  document.getElementById("dealer-cards").innerHTML = "";

  // Repartir 2 al jugador y 2 al crupier
  const res = await fetch(`https://deckofcardsapi.com/api/deck/${deckId}/draw/?count=4`);
  const data = await res.json();

  playerCards.push(data.cards[0], data.cards[1]);
  dealerCards.push(data.cards[2], data.cards[3]);

  mostrarCartas();
}

// Pedir carta
async function pedirCarta() {
  if (gameOver) return;

  const res = await fetch(`https://deckofcardsapi.com/api/deck/${deckId}/draw/?count=1`);
  const data = await res.json();

  playerCards.push(data.cards[0]);
  mostrarCartas();

  if (calcularPuntos(playerCards) > 21) {
    terminarJuego();
  }
}

// Plantarse
function plantarse() {
  if (gameOver) return;
  gameOver = true;
  turnoCrupier();
}

// Turno del crupier (ajustado a dificultad)
async function turnoCrupier() {
  let puntosCrupier = calcularPuntos(dealerCards);

  while (true) {
    if (difficulty === "easy") {
      // El crupier puede plantarse antes (más fácil para el jugador)
      if (puntosCrupier >= 15) break;
    } else if (difficulty === "normal") {
      if (puntosCrupier >= 17) break;
    } else if (difficulty === "hard") {
      // En difícil, el crupier pide con 17 blandos (As + 6)
      if (puntosCrupier > 17) break;
      if (puntosCrupier === 17 && !tieneAsBlando(dealerCards)) break;
    }

    // Si no se planta, roba carta
    const res = await fetch(`https://deckofcardsapi.com/api/deck/${deckId}/draw/?count=1`);
    const data = await res.json();
    dealerCards.push(data.cards[0]);
    puntosCrupier = calcularPuntos(dealerCards);
  }

  mostrarCartas(true);
  terminarJuego();
}

// Verificar si el crupier tiene 17 con As blando
function tieneAsBlando(cartas) {
  let puntos = 0;
  let ases = 0;
  cartas.forEach(carta => {
    if (["KING","QUEEN","JACK"].includes(carta.value)) {
      puntos += 10;
    } else if (carta.value === "ACE") {
      puntos += 11;
      ases++;
    } else {
      puntos += parseInt(carta.value);
    }
  });
  return puntos === 17 && ases > 0;
}

// Mostrar cartas en pantalla
function mostrarCartas(mostrarDealer = false) {
  const playerDiv = document.getElementById("player-cards");
  const dealerDiv = document.getElementById("dealer-cards");
  playerDiv.innerHTML = "";
  dealerDiv.innerHTML = "";

  // Cartas jugador
  playerCards.forEach(carta => {
    const img = document.createElement("img");
    img.src = carta.image;
    playerDiv.appendChild(img);
  });

  // Cartas crupier
  dealerCards.forEach((carta, index) => {
    const img = document.createElement("img");
    if (!mostrarDealer && index === 0) {
      img.src = "https://deckofcardsapi.com/static/img/back.png"; // carta oculta
    } else {
      img.src = carta.image;
    }
    dealerDiv.appendChild(img);
  });

  document.getElementById("player-score").innerText = `Puntos: ${calcularPuntos(playerCards)}`;
  document.getElementById("dealer-score").innerText = mostrarDealer ? `Puntos: ${calcularPuntos(dealerCards)}` : "Puntos: ?";
}

// Calcular puntaje
function calcularPuntos(cartas) {
  let puntos = 0;
  let ases = 0;
  cartas.forEach(carta => {
    if (["KING","QUEEN","JACK"].includes(carta.value)) {
      puntos += 10;
    } else if (carta.value === "ACE") {
      puntos += 11;
      ases++;
    } else {
      puntos += parseInt(carta.value);
    }
  });
  while (puntos > 21 && ases > 0) {
    puntos -= 10;
    ases--;
  }
  return puntos;
}

// Terminar ronda
function terminarJuego() {
  gameOver = true;
  const puntosJugador = calcularPuntos(playerCards);
  const puntosDealer = calcularPuntos(dealerCards);

  let mensaje = "";
  if (puntosJugador > 21) {
    mensaje = "Te pasaste de 21. Pierdes 😢";
    saldo -= apuesta;
  } else if (puntosDealer > 21 || puntosJugador > puntosDealer) {
    mensaje = "¡Ganaste! 🎉";
    saldo += apuesta;
  } else if (puntosJugador < puntosDealer) {
    mensaje = "El crupier gana 😔";
    saldo -= apuesta;
  } else {
    mensaje = "Empate 😐";
  }

  document.getElementById("mensaje").innerText = mensaje;
  document.getElementById("saldo").innerText = `Saldo: $${saldo}`;
  mostrarCartas(true);
}

// Eventos
document.getElementById("btnNuevo").addEventListener("click", iniciarJuego);
document.getElementById("btnPedir").addEventListener("click", pedirCarta);
document.getElementById("btnPlantarse").addEventListener("click", plantarse);

// Cambiar dificultad
document.getElementById("difficulty").addEventListener("change", setDifficulty);

// Inicial
crearMazo();
setDifficulty();
