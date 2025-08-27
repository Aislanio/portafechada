let canvas = document.getElementById('canvas');
const ctx = canvas.getContext("2d");
canvas.width = 1300;
canvas.height = 620;

// Imgs
fundo = new Image()
female_Walk = new Image();

// Variáveis globais
let keys = {};
let Players = [];
let gameOver = false;

let startTime = null;
let endTime = null;

let loading = true

let completedMiniGames = 0;
const totalMiniGames = 5;

// Áudio
let bgMusic = new Audio("./sound/tension.mp3"); 
bgMusic.loop = true; // toca em loop
bgMusic.volume = 0.5; // volume 50%


//OBJETOS imgs
mesa = new Image()
arvore = new Image()


let cameraX = 0;
let cameraY = 0;
let worldWidth = 1280;
let worldHeight = 896;
// loader game
let gameState = "splash1"; 
let splashTimer = 0;

let logo1 = new Image();
let logo2 = new Image();

logo1.src = "./imgs/logo_empresa.png";
logo2.src = "./imgs/logo_jogo.png";


// Player
const player = {
  img: female_Walk,
  posx: 30,
  posy: 30,
  speed: 5,
  visible: true,
  width: 200,
  height: 200,
  facing:"right",

  animations: {
    idle: [],
    walk: [],
    run: [],
    attack: []
  },

  currentAnimation: "idle",
  currentFrame: 0,
  frameDelay: 100,
  lastFrameTime: 0
};// Classe Objeto



class GameObject {
  constructor(name, img, posx, posy, width, height, visible,interactable,interactionType,completed) {
    this.name = name;
    this.img = img;
    this.posx = posx;
    this.posy = posy;
    this.width = width;
    this.height = height;
    this.visible = visible;
    this.interactable = interactable;
    this.interactionType = interactionType;
    this.completed = false;
  }
}

let gameObjects =[]

window.onload = requestAnimationFrame(drawSplash);

let husband;
let porta;
let husbandTimer = 0;
async function loader() {
  female_Walk.src = './imgs/Female_walk.gif';
  Players.push(player);
  console.log('loaderrrrrrrrrrrrrrrrrrrrrrrr')
  // Carregar animações
  loadFrames("walk/frame", 7, player.animations.walk);
  loadFrames("idle/frame", 4, player.animations.idle);

  player.currentAnimation = "idle"; 
  player.currentFrame = 0; 

  fundo.src = "./imgs/fundo.png"

  gameObjects = [
    new GameObject("porta", null, 572, 30, 130, 140, false,true,"porta"),
    new GameObject("Caixa", null, 400, 300, 100, 100, true,true, "tension"),
    new GameObject("Árvore", arvore, 800, 300, 120, 180, true,true, "dialogo"),
    new GameObject("Porta", null, 1050, 200, 120, 180, true,true, "quiz"),
    new GameObject("Cartaz", null, 100, 250, 120, 120, true, true, "dodge"),
    new GameObject("Quadro de Fotos", null, 800, 740, 120, 120, true, true, "memory"),
    new GameObject("Notbook", null, 1050, 600, 120, 120, true, true, "qte"),
    new GameObject("Mesa", mesa, 580, 450, 120, 120, true, true, "silence"),


  ];

  // marido
   porta = gameObjects.find(o => o.name === "porta");

  husband = new GameObject(
    "marido",
    null,
    porta.posx + porta.width / 2 - 60, // centraliza na porta
    porta.posy, 
    120,
    180,
    false,
    false,
    "husband"
  );
   
  //IMAGENS 
  mesa.src = "./imgs/objs/mesa.png"
  arvore = "./imgs/objs/arvore.png"


  husband.active = false;
  husband.speed = 2;
  husband.mode = "idle"; // começa parado
  husband.patrolTarget = null; // ponto para patrulhar
  
  

 ////////////////////
  
}


  /////////////////////

// Entrada do teclado
document.addEventListener("keydown", (e) => {
  keys[e.key] = true;
});
document.addEventListener("keyup", (e) => {
  keys[e.key] = false;
});

// Renderizar
function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.drawImage(fundo, -cameraX, -cameraY);

  // Player
  Players.forEach(player => {
    if (player.facing === "left") {
      ctx.translate(player.posx + player.width - cameraX, player.posy - cameraY);
      ctx.scale(-1, 1);
      ctx.drawImage(player.img, 0, 0, player.width, player.height);
      ctx.setTransform(1,0,0,1,0,0); // reset transform
    } else {
      ctx.drawImage(player.img, player.posx - cameraX, player.posy - cameraY, player.width, player.height);
    }
  });

  // Objetos (debug)
ctx.save();

// efeito de borda brilhante
ctx.shadowColor = "rgba(255, 255, 150, 0.9)"; // cor da "aura" (amarelo claro)
ctx.shadowBlur = 5; // quanto mais alto, mais suave/brilhante
ctx.shadowOffsetX = 0; 
ctx.shadowOffsetY = 0;

// filtro extra (opcional, para destacar)
ctx.filter = "contrast(120%) brightness(115%)";

gameObjects.forEach(obj => {
  if (obj.visible) {
    if (obj.img) {
      ctx.drawImage(
        obj.img,
        obj.posx - cameraX,
        obj.posy - cameraY,
        obj.width,
        obj.height
      );
    } else {
      ctx.fillStyle = "rgba(200,0,0,0.9)";
      ctx.fillRect(
        obj.posx - cameraX,
        obj.posy - cameraY,
        obj.width,
        obj.height
      );
    }
  }
});

ctx.restore();



  // Hitbox do player (debug, opcional)
  const hb = getHitbox(player);
  ctx.fillStyle = "rgba(0,0,255,0.3)";
  ctx.fillRect(hb.x - cameraX, hb.y - cameraY, hb.w, hb.h);

  // MARIDO
// Atualização do marido
if (husband.active) {
  ctx.fillStyle = "brown";
  ctx.fillRect(husband.posx - cameraX, husband.posy - cameraY, husband.width, husband.height);

  if (husband.mode === "sliding") {
    husband.posy += 2;
    if (husband.posy >= porta.posy + porta.height) {
      husband.mode = "patrol";
      husband.patrolTarget = null;
      showHusbandQuote("Eu só fiz isso porque você me provocou");
    }

  } else if (husband.mode === "patrol") {
    // escolher novo ponto aleatório se não tem destino
    if (!husband.patrolTarget || Math.random() < 0.01) {
      husband.patrolTarget = {
        x: porta.posx + 100 + Math.random() * canvas.width,  // região limitada
        y: porta.posy + 200 + Math.random() * canvas.height
      };
    }

    // move em direção ao destino
    let dx = husband.patrolTarget.x - husband.posx;
    let dy = husband.patrolTarget.y - husband.posy;
    let dist = Math.hypot(dx, dy);

    if (dist > 3) {
      husband.posx += husband.speed * dx / dist;
      husband.posy += husband.speed * dy / dist;
    } else {
      husband.patrolTarget = null; // chegou → escolhe outro depois
    }

    // colisão: se bater em algo, escolhe outro alvo
    for (let obj of gameObjects) {
      if (checkCollision(husband, obj) && obj.name !== "porta") {
        husband.patrolTarget = null;
      }
    }

    // chance de perseguir a player
    if (Math.random() < 0.007) {
      husband.mode = "chasing";
      showHusbandQuote("Onde você pensa que vai?");
    }

  } else if (husband.mode === "chasing") {
    let dx = player.posx - husband.posx;
    let dy = player.posy - husband.posy;
    let dist = Math.hypot(dx, dy);

    if (dist > 1) {
      let oldX = husband.posx;
      let oldY = husband.posy;

      // movimento normal em direção ao player
      husband.posx += husband.speed * dx / dist;
      husband.posy += husband.speed * dy / dist;

      let collided = false;

      // colisão com obstáculos
      for (let obj of gameObjects) {
        if (checkCollision(husband, obj) && obj.name !== "porta") {
          collided = true;
          husband.posx = oldX;
          husband.posy = oldY;

          // se ainda não tem rota de desvio, cria uma
          if (!husband.avoidDir) {
            // tenta desviar perpendicularmente à direção atual
            let perp = Math.random() < 0.5 ? [dy, -dx] : [-dy, dx];
            let length = Math.hypot(perp[0], perp[1]);
            husband.avoidDir = { 
              x: perp[0] / length, 
              y: perp[1] / length, 
              steps: 20 + Math.floor(Math.random() * 20) // tempo de desvio
            };
          }
        }
      }

      // se tem rota de desvio → segue ela
      if (husband.avoidDir) {
        husband.posx += husband.speed * husband.avoidDir.x;
        husband.posy += husband.speed * husband.avoidDir.y;
        husband.avoidDir.steps--;

        // acabou o desvio → limpa
        if (husband.avoidDir.steps <= 0) {
          husband.avoidDir = null;
        }
      }

      // se ficou colidindo por muito tempo → desiste e patrulha de novo
      husband.stuckTimer = collided ? (husband.stuckTimer || 0) + 1 : 0;
      if (husband.stuckTimer > 60) { // ~1s preso
        husband.mode = "patrol";
        husband.patrolTarget = null;
        husband.avoidDir = null;
        husband.stuckTimer = 0;
        showHusbandQuote("Droga, ela escapou por aqui...");
      }
    }

    // pegou o player
    if (checkCollision(player, husband)) {
      husband.active = false;
      husband.visible = false;
      showHusbandQuote("Você não vai fugir de mim!");
      console.log("mini" + miniRunning)
      if (miniRunning) {
        miniRunning = false;
        showMiniGameResult(false, { interactionType: "husband" });
      } else {
        console.log("sei laaaaaaaa")
        miniRunning = false;
        showMiniGameResult(false, { interactionType: "husband_free" }); 
      }
    }
  }
} else {
  // respawn a cada 12s
  husbandTimer++;
  if (husbandTimer > 1200) {
    husband.active = true;
    husband.visible = true;
    husbandTimer = 0;
    husband.posx = porta.posx + porta.width / 2 - husband.width / 2;
    husband.posy = porta.posy;
    husband.mode = "sliding";
    showHusbandQuote("Cheguei em casa...");
  }
}

// balão do marido
drawHusbandSpeech(ctx, husband);


  // --- contador na porta ---
  if (porta) {
    ctx.font = "20px Arial";
    ctx.fillStyle = "yellow";
    ctx.textAlign = "center";

    let restantes = totalMiniGames - completedMiniGames;
    if (restantes > 0) {
      ctx.fillText(`Faltam ${restantes} minigames`, 
        porta.posx + porta.width/2 - cameraX, 
        porta.posy - 10 - cameraY
      );
    } else {
      ctx.fillText("✅ Todos completos!", 
        porta.posx + porta.width/2 - cameraX, 
        porta.posy - 10 - cameraY
      );
    }
  }





  let grad = ctx.createRadialGradient(
      canvas.width / 2, canvas.height / 2, 50,
      canvas.width / 2, canvas.height / 2, canvas.width
  );
  grad.addColorStop(0, "rgba(0,0,0,0)");    // centro sem sombra
  grad.addColorStop(1, "rgba(0,0,0,0.5)");  // bordas mais escuras

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);




  ctx.restore();
}






function drawSplash(timestamp) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  console.log(loading)
  if(loading){
    console.log('Loadingggg')
    loader()
    loading = false;
  }
  if (gameState === "splash1") {
    ctx.drawImage(logo1, canvas.width/2 - 200, canvas.height/2 - 100, 400, 200);

    if (splashTimer === 0) splashTimer = timestamp;
    if (timestamp - splashTimer > 1500) { // 2s
      gameState = "splash2";
      splashTimer = timestamp;
    }
  }

  else if (gameState === "splash2") {
    ctx.drawImage(logo2, canvas.width/2 - 200, canvas.height/2 - 100, 400, 200);

    if (splashTimer === 0) splashTimer = timestamp;
    if (timestamp - splashTimer > 1500) {
      gameState = "tutorial";
    }
  }

  else if (gameState === "tutorial") {
    ctx.fillStyle = "black";
    ctx.fillRect(0,0,canvas.width,canvas.height);

    ctx.fillStyle = "white";
    ctx.font = "28px Arial";
    ctx.fillText("🎮 Bem-vindo ao jogo!", 100, 100);
    ctx.fillText("Use as setas ou WASD para se mover.", 100, 160);
    ctx.fillText("Chegue perto de objetos para interagir.", 100, 220);
    ctx.fillText("Complete 7 minigames para conseguir a chave e escapar!", 100, 280);

    ctx.fillText("Pressione ENTER para começar!", 100, 380);
  }
  
  else if (gameState === "playing") {
    
    Update(); // entra no jogo normal
    startTime = Date.now();
    return;
  }
  
  requestAnimationFrame(drawSplash);
}

window.addEventListener("keydown", (e) => {
  if (gameState === "tutorial" && e.key === "Enter") {
    gameState = "playing";
    bgMusic.play().catch(err => console.log("Autoplay bloqueado:", err));
  }
});

let loopId;
// Loop principal
function Update(timestamp) {
   if (gameOver) {
    cancelAnimationFrame(loopId)
    return
   }
   if (!miniRunning) {
    handleMovement();
  }

  cameraX = player.posx - canvas.width / 2 + player.width / 2;
  cameraY = player.posy - canvas.height / 2 + player.height / 2;

  cameraX = Math.max(0, Math.min(cameraX, worldWidth - canvas.width));
  cameraY = Math.max(0, Math.min(cameraY, worldHeight - canvas.height));

  render();
  animation(timestamp);
  drawPortaAnimation();

  loopId = requestAnimationFrame(Update);
}

// Animação
function animation(timestamp) {
  const anim = player.animations[player.currentAnimation];
  if (!anim || anim.length === 0) return;

  if (timestamp - player.lastFrameTime > player.frameDelay) {
    player.currentFrame = (player.currentFrame + 1) % anim.length;
    player.lastFrameTime = timestamp;
  }

  player.img = anim[player.currentFrame];
}

// Carregar sprites
function loadFrames(baseName, total, targetArray) {
  for (let i = 0; i < total; i++) {
    const img = new Image();
    img.src = `./imgs/${baseName}_${i}.png`; 
    targetArray.push(img);
  }
}

// Hitbox do player (só pés)
function getHitbox(entity) {
  return {
    x: entity.posx +87,
    y: entity.posy + entity.height - 140,
    w: entity.width - 170,
    h: 90
  };
}

// Colisão
function checkCollision(a, b) {
  const hbA = getHitbox(a);
  const hbB = {x: b.posx, y: b.posy, w: b.width, h: b.height};

  return (
    hbA.x < hbB.x + hbB.w &&
    hbA.x + hbA.w > hbB.x &&
    hbA.y < hbB.y + hbB.h &&
    hbA.y + hbA.h > hbB.y
  );
}

// Movimento com colisão por eixo
function handleMovement() {
  if(miniRunning) return;
  let moving = false;
  let oldX = player.posx;
  let oldY = player.posy;

  // Movimento X
  if (keys["ArrowLeft"] || keys["a"]) {
    player.posx -= player.speed;
    player.facing = "left";
    moving = true;
  }
  if (keys["ArrowRight"] || keys["d"]) {
    player.posx += player.speed;
    player.facing = "right";
    moving = true;
  }

  for (let obj of gameObjects) {
    if (checkCollision(player, obj)) {
      player.posx = oldX;
      openInteraction(obj, obj.interactionType);
    }
  }

  // Movimento Y
  if (keys["ArrowUp"] || keys["w"]) {
    player.posy -= player.speed;
    moving = true;
  }
  if (keys["ArrowDown"] || keys["s"]) {
    player.posy += player.speed;
    moving = true;
  }

  for (let obj of gameObjects) {
    if (checkCollision(player, obj)) {
      player.posy = oldY;
    }
  }

  // Limita dentro do mapa
  player.posx = Math.max(0, Math.min(player.posx, worldWidth - player.width));
  player.posy = Math.max(0, Math.min(player.posy, worldHeight - player.height));

  // Troca animação
  if (moving) {
    if (player.currentAnimation !== "walk") {
      player.currentAnimation = "walk";
      player.currentFrame = 0;
    }
  } else {
    if (player.currentAnimation !== "idle") {
      player.currentAnimation = "idle";
      player.currentFrame = 0;
    }
  }
}
let currentMiniGame = null; // variável global

function openInteraction(obj, type) {
  let interactionBox = document.getElementById("interactionBox");

  if (!interactionBox) {
    interactionBox = document.createElement("div");
    interactionBox.id = "interactionBox";
    document.body.appendChild(interactionBox);
  }

  // Resetar conteúdo ANTES de abrir
  interactionBox.innerHTML = "";
  interactionBox.style.display = "flex";
  interactionBox.style.flexDirection = "column";
  interactionBox.style.alignItems = "center";
  interactionBox.style.justifyContent = "center";
  interactionBox.style.overflow = "auto";
  interactionBox.style.position = "absolute";
  interactionBox.style.top = "50%";
  interactionBox.style.left = "50%";
  interactionBox.style.transform = "translate(-50%, -50%)";
  interactionBox.style.width = "120vh";
  interactionBox.style.height = "80vh";
  interactionBox.style.background = "#222";
  interactionBox.style.color = "white";
  interactionBox.style.border = "3px solid white";
  interactionBox.style.padding = "10px";
  interactionBox.style.zIndex = "9999";

  currentMiniGame = obj; // guarda o objeto atual
  playSound("./sound/click.wav", 1);

  // --- botão de fechar sempre no topo ---
  let closeBtn = document.createElement("button");
  closeBtn.textContent = "Fechar";
  closeBtn.onclick = closeInteraction;
  closeBtn.style.marginBottom = "10px";
  interactionBox.appendChild(closeBtn);

  // --- já completado ---
  if (obj.completed && type !== "porta" && type !== "dialogo") {
    let title = document.createElement("h2");
    title.textContent = obj.type;
    interactionBox.appendChild(title);

    let msg = document.createElement("p");
    msg.innerHTML = "✅ Você já venceu esse minigame!";
    interactionBox.appendChild(msg);

    miniRunning = false;
    return;
  }

  // ============================
  // GAME 1 - TENSION
  // ============================
  if (type === "tension") {
    let title = document.createElement("h2");
    title.textContent = "Tensão";
    interactionBox.appendChild(title);

    let p = document.createElement("p");
    p.textContent = "Pressione ESPAÇO para controlar a barra!";
    interactionBox.appendChild(p);

    let miniCanvas = document.createElement("canvas");
    miniCanvas.width = 600;
    miniCanvas.height = 300;
    interactionBox.appendChild(miniCanvas);

    window.miniCanvas = miniCanvas;
    miniCtx = miniCanvas.getContext("2d");
    miniRunning = true;
    updateTensionMiniGame();
  }

  // ============================
  // GAME 2 - DODGE
  // ============================
  if (type === "dodge") {
    let title = document.createElement("h2");
    title.textContent = "Cartaz";
    interactionBox.appendChild(title);

    let p = document.createElement("p");
    p.textContent = "Desvie dos ataques!";
    interactionBox.appendChild(p);

    miniRunning = true;
    startDodgeMiniGame();
  }

  // ============================
  // GAME 3 - QTE
  // ============================
  if (type === "qte") {
    let title = document.createElement("h2");
    title.textContent = "QTE";
    interactionBox.appendChild(title);

    miniRunning = true;
    startQTEMiniGame();
  }

  // ============================
  // GAME 4 - MEMORY
  // ============================
  if (type === "memory") {
    let title = document.createElement("h2");
    title.textContent = "Lua de Mel";
    interactionBox.appendChild(title);

    let p = document.createElement("p");
    p.innerHTML = "Encontre os pares de falsas promessas e evite os relâmpagos!<br><strong>Você tem 60 segundos!</strong>";
    interactionBox.appendChild(p);

    miniRunning = true;
    startMemoryMiniGame();
  }

  // ============================
  // GAME 5 - SILENCE
  // ============================
  if (type === "silence") {
    let title = document.createElement("h2");
    title.textContent = "Silêncio";
    interactionBox.appendChild(title);

    miniRunning = true;
    startSilenceMiniGame();
  }

  // ============================
  // DIALOGO
  // ============================
  if (type === "dialogo") {
    let title = document.createElement("h2");
    title.textContent = obj.name;
    interactionBox.appendChild(title);

    let p = document.createElement("p");
    p.textContent = "Este é um diálogo com a árvore...";
    interactionBox.appendChild(p);
  }

  // ============================
  // PORTA FINAL
  // ============================
  if (type === "porta") {
    if (completedMiniGames < totalMiniGames) {
      let faltam = totalMiniGames - completedMiniGames;

      let title = document.createElement("h2");
      title.textContent = "Porta trancada 🔒";
      interactionBox.appendChild(title);

      let p = document.createElement("p");
      p.innerHTML = `Você precisa vencer todos os minigames!<br>Restam <b>${faltam}</b> desafios.`;
      interactionBox.appendChild(p);
    } else {
      startPortaAnimation();
    }
  }

  miniRunning = true;
}


function closeInteraction() {
  let interactionBox = document.getElementById("interactionBox");
  if (!interactionBox) return;

  // esconde a caixa
  interactionBox.style.display = "none";
  interactionBox.innerHTML = "";

  // parar minigame ativo
  miniRunning = false;

  // limpar canvas do minigame se existir
  if (window.miniCanvas) {
    let ctx = miniCanvas.getContext("2d");
    ctx.clearRect(0, 0, miniCanvas.width, miniCanvas.height);
    window.miniCanvas = null;
  }

  // cancelar animações se usar requestAnimationFrame
  if (window.miniGameFrameId) {
    cancelAnimationFrame(window.miniGameFrameId);
    window.miniGameFrameId = null;
  }

  currentMiniGame = null;
}


let miniCtx, miniRunning = false;


// --- captura clique único no espaço ---
document.addEventListener("keydown", (e) => {
  if (miniRunning && e.code === "Space" && !e.repeat) {
    // cada toque reduz bastante a tensão
    updateTensionMiniGame.tension -= 8;
  }
});

function updateTensionMiniGame() {
  if (!miniRunning) return;

  // inicia variáveis se ainda não existem
  if (typeof updateTensionMiniGame.tension === "undefined") {
    updateTensionMiniGame.tension = 50;       // começa no meio
    updateTensionMiniGame.tensionSpeed = 0.09; // bem devagar
  }

  let tension = updateTensionMiniGame.tension;
  let tensionSpeed = updateTensionMiniGame.tensionSpeed;
  
  // --- lógica da tensão ---
  tensionSpeed += 0.0009;   // acelera devagar
  tension += tensionSpeed;  // sobe automático
  tension -= 0.05;          // respiração natural, cai levemente

  // --- limites ---
  tension = Math.max(0, Math.min(100, tension));

  // --- desenhar ---
  miniCtx.clearRect(0, 0, miniCanvas.width, miniCanvas.height);

  // fundo da barra
  miniCtx.fillStyle = "gray";
  miniCtx.fillRect(50, miniCanvas.height / 2 - 25, miniCanvas.width - 100, 50);

  // barra vermelha
  miniCtx.fillStyle = "red";
  let barWidth = (miniCanvas.width - 100) * (tension / 100);
  miniCtx.fillRect(50, miniCanvas.height / 2 - 25, barWidth, 50);

  // texto
  miniCtx.fillStyle = "white";
  miniCtx.font = "20px Arial";
  miniCtx.fillText("Pressione ESPAÇO várias vezes para controlar a tensão", 60, 60);

  // --- salvar estado ---
  updateTensionMiniGame.tension = tension;
  updateTensionMiniGame.tensionSpeed = tensionSpeed;

  // --- checar fim ---
  if (tension >= 100) {
    miniRunning = false;
    showMiniGameResult(false, currentMiniGame); // perdeu
  } else if (tension <= 0) {
    miniRunning = false;
    if (!currentMiniGame.completed) {
      currentMiniGame.completed = true;
      completedMiniGames++;
    }
    showMiniGameResult(true, currentMiniGame); // venceu
  } else {
    // salvar id da animação pra poder cancelar depois
    miniGameFrameId = requestAnimationFrame(updateTensionMiniGame);
  }
}


function showMiniGameResult(success, obj) {
  let interactionBox = document.getElementById("interactionBox");
  interactionBox.innerHTML = "<h2>Resultado</h2>";
  interactionBox.style.display = "flex";

  // --- sempre cancelar o frame ativo, se houver ---
  if (window.miniGameFrameId) {
    cancelAnimationFrame(window.miniGameFrameId);
    window.miniGameFrameId = null;
  }

  // --- garantir que o minigame parou ---
  miniRunning = false;

  const type = obj && obj.interactionType ? obj.interactionType : null; 

  // --- quando o marido aparece ---
  if (type === "husband") {
    interactionBox.innerHTML += `
      <p>💥 O agressor apareceu e interrompeu você durante o minigame.</p>
      <p>Isso simboliza como o abusador quebra seus esforços de escapar, mesmo quando você tenta se fortalecer.</p>
      <button onclick="restartGame()">Tentar novamente</button>
    `;
    return;
  }

  if (type === "husband_free") {
    interactionBox.innerHTML += `
      <p>💥 O agressor apareceu de surpresa.</p>
      <p>Isso mostra como o controle pode surgir a qualquer momento, mesmo fora das tentativas de resistir.</p>
      <button onclick="closeInteraction()">Fechar</button>
    `;
    return;
  }

  if (success) {
    let restantes = totalMiniGames - completedMiniGames;
    interactionBox.innerHTML += `
      <p>🎉 Parabéns! Você conseguiu passar este desafio.</p>
      <p>O ciclo da violência ficou mais claro: depois da fase da "lua de mel", a tensão volta a crescer.</p>
      <p><b>${restantes}</b> minigames restantes para conseguir a chave!</p>
      <button onclick="closeInteraction()">Fechar</button>
    `;
  } else {
    interactionBox.innerHTML += `
      <p>💥 Você não conseguiu superar este desafio.</p>
      <p>Isso mostra como o ciclo de violência pode se repetir.</p>
      <button onclick="retryMiniGame('${obj.interactionType}')">Tentar novamente</button>
    `;
  }
}


function retryMiniGame(type) {
  console.log("Reiniciando minigame:", type);

  // --- garantir que não tem animação pendurada ---
  if (window.miniGameFrameId) {
    cancelAnimationFrame(window.miniGameFrameId);
    window.miniGameFrameId = null;
  }
  miniRunning = false;

  let interactionBox = document.getElementById("interactionBox");

  if (type === "tension") {
    interactionBox.innerHTML = "<h2>Tensão</h2><button onclick='closeInteraction()'>Fechar</button><br>";

    let miniCanvas = document.createElement("canvas");
    miniCanvas.width = 600;
    miniCanvas.height = 300;
    interactionBox.appendChild(miniCanvas);

    window.miniCanvas = miniCanvas;
    miniCtx = miniCanvas.getContext("2d");

    // reset variáveis
    updateTensionMiniGame.tension = 50;
    updateTensionMiniGame.tensionSpeed = 0.05;
    miniRunning = true;

    // iniciar novamente
    window.miniGameFrameId = requestAnimationFrame(updateTensionMiniGame);
    return;
  }

  if (type === "dodge") {
    miniRunning = true;
    startDodgeMiniGame();
    return;
  }

  if (type === "memory") {
    miniRunning = true;
    startMemoryMiniGame();
    return;
  }

  if (type === "qte") {
    miniRunning = true;
    startQTEMiniGame();
    return;
  }

  if (type === "silence") {
    miniRunning = true;
    startSilenceMiniGame();
    return;
  }
}


//marido fala
let husbandSpeech = {
  text: "",
  timer: 0
};

// Exibir fala
function showHusbandQuote(text) {
  husbandSpeech.text = text;
  husbandSpeech.timer = 180; // 3 segundos a 60fps
}

// Desenhar o balão acima do marido
function drawHusbandSpeech(ctx, husband) {
  if (husbandSpeech.timer > 0 && husbandSpeech.text) {
    let x = husband.posx + husband.width / 2;
    let y = husband.posy - 70; // altura acima da cabeça

    ctx.font = "16px Arial";
    ctx.textBaseline = "top";
    let padding = 8;
    let textWidth = ctx.measureText(husbandSpeech.text).width;
    let boxWidth = textWidth + padding * 2;
    let boxHeight = 30;

    let boxX = x - boxWidth / 2;
    let boxY = y - boxHeight;

    // fundo com borda
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(boxX, boxY, boxWidth, boxHeight);

    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxWidth, boxHeight);

    // texto
    ctx.fillStyle = "white";
    ctx.fillText(husbandSpeech.text, boxX + padding, boxY + 7);

    // "rabicho" (triângulo apontando pro marido)
    ctx.beginPath();
    ctx.moveTo(x - 10, boxY + boxHeight); // canto esquerdo do triângulo
    ctx.lineTo(x + 10, boxY + boxHeight); // canto direito
    ctx.lineTo(x, boxY + boxHeight + 12); // ponta para baixo
    ctx.closePath();
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fill();
    ctx.stroke();

    husbandSpeech.timer--;
  }
}

// =====================
// Exemplo de integração com estados
// =====================

// Quando marido entra na sala
function husbandEnter() {
  husband.mode = "entering";
  showHusbandQuote("Cheguei em casa...");
}

// Quando marido começa a patrulhar
function husbandPatrol() {
  husband.mode = "patrol";
  showHusbandQuote("Hmm, vou dar uma olhada...");
}

// Quando marido persegue player
function husbandChase() {
  husband.mode = "chasing";
  showHusbandQuote("Onde você pensa que vai?");
}

// Quando marido bate durante minigame
function husbandAttack() {
  husband.mode = "attack";
  showHusbandQuote("Você não vai fugir de mim!");
}

function restartGame() {
  console.log("🔄 Reiniciando jogo...");

  // resetar posição da jogadora
  player.posx = 200;
  player.posy = 200;

  // resetar marido
  husband.posx = 572;
  husband.posy = 30;
  husband.mode = "idle";
  husband.active = false;
  husband.visible = false;
  husbandTimer = 0;

  // resetar variáveis de jogo
  gameOver = false;
  miniRunning = false;
  currentMiniGame = null;

  // resetar progresso dos minigames
  completedMiniGames = 0;
  for (let obj of gameObjects) {
    obj.completed = false;
  }

  // cancelar qualquer animação de minigame em andamento
  if (window.miniGameFrameId) {
    cancelAnimationFrame(window.miniGameFrameId);
    window.miniGameFrameId = null;
  }

  // fechar interação
  const box = document.getElementById("interactionBox");
  if (box) {
    box.style.display = "none";
    box.innerHTML = "";
  }

  // reiniciar loop principal
  if (loopId) {
    cancelAnimationFrame(loopId);
  }
  loopId = requestAnimationFrame(Update);
}



// --- Variáveis globais ---
let dodgeWords = [];
let dodgePlayer = { x: 250, y: 260, w: 50, h: 50 };
let dodgeRunning = false;
let dodgeTimer = 0;

function startDodgeMiniGame() {
  if (!miniRunning) return;

  let interactionBox = document.getElementById("interactionBox");
  interactionBox.innerHTML = `<h2>Desvie das Palavras</h2><button onclick="closeInteraction()">Fechar</button><br>`;

  let miniCanvas = document.createElement("canvas");
  miniCanvas.width = 600;
  miniCanvas.height = 300;
  interactionBox.appendChild(miniCanvas);

  window.miniCanvas = miniCanvas;
  miniCtx = miniCanvas.getContext("2d");

  // resetar variáveis
  dodgePlayer.x = 250;
  dodgeWords = [];
  dodgeTimer = 0;
  dodgeRunning = true;

  spawnWord();
  updateDodgeMiniGame();
}

function spawnWord() {
  const insults = [
    "Burra!", "Inútil!", "Fracassada!", "Ninguém te ama!", "Louca!",
    "Você não serve pra nada!", "Nunca vai conseguir!", "Olha como você é fraca!",
    "Sem mim você não é nada!", "Ridícula!", "Não vale o esforço!", "Sempre estraga tudo!",
    "Você só dá problema!", "Ninguém liga pra você!", "É sua culpa!", "Você não tem saída!",
    "Nunca vai ser feliz!", "Patética!", "Você deveria desistir!", "Olha como você é inútil!"
  ];

  let text = insults[Math.floor(Math.random() * insults.length)];
  dodgeWords.push({
    x: Math.random() * (miniCanvas.width - 100) + 20,
    y: -20,
    text: text,
    speed: 2 + Math.random() * 2 // queda aleatória
  });
}

function updateDodgeMiniGame() {
  if (!dodgeRunning || !miniRunning) return;

  miniCtx.clearRect(0, 0, miniCanvas.width, miniCanvas.height);

  // player
  miniCtx.fillStyle = "blue";
  miniCtx.fillRect(dodgePlayer.x, dodgePlayer.y, dodgePlayer.w, dodgePlayer.h);

  // palavras
  miniCtx.fillStyle = "red";
  miniCtx.font = "18px Arial";
  for (let w of dodgeWords) {
    miniCtx.fillText(w.text, w.x, w.y);
    w.y += w.speed;

    // colisão com tamanho real do texto
    let textWidth = miniCtx.measureText(w.text).width - 2;
    let textHeight = 14;

    if (
      w.x < dodgePlayer.x + dodgePlayer.w &&
      w.x + textWidth > dodgePlayer.x &&
      w.y < dodgePlayer.y + dodgePlayer.h &&
      w.y + textHeight > dodgePlayer.y
    ) {
      endDodgeMiniGame(false);
      return;
    }
  }

  // mover player
  if (keys["ArrowLeft"] || keys["a"]) dodgePlayer.x -= 4;
  if (keys["ArrowRight"] || keys["d"]) dodgePlayer.x += 4;
  dodgePlayer.x = Math.max(0, Math.min(miniCanvas.width - dodgePlayer.w, dodgePlayer.x));

  // timer e dificuldade
  dodgeTimer++;
  if (dodgeTimer % 80 === 0) {
    spawnWord();
    if (Math.random() < 0.5) spawnWord(); // chance de cair 2 juntas
  }

  // fim de jogo (venceu se resistir tempo suficiente)
  if (dodgeTimer > 1000) {
    endDodgeMiniGame(true);
    return;
  }

  window.miniGameFrameId = requestAnimationFrame(updateDodgeMiniGame);
}

function endDodgeMiniGame(success) {
  dodgeRunning = false;
  miniRunning = false;

  if (window.miniGameFrameId) {
    cancelAnimationFrame(window.miniGameFrameId);
    window.miniGameFrameId = null;
  }

  if (success) {
    if (!currentMiniGame.completed) {
      currentMiniGame.completed = true;
      completedMiniGames++;
    }
    showMiniGameResult(true, currentMiniGame);
  } else {
    showMiniGameResult(false, { interactionType: "dodge" });
  }
}





// === TERCEIRO MINI GAME: LUA DE MEL (MEMORY GAME) ===

let memoryCards = [];
let memoryFlipped = [];
let memoryRunning = false;
let memoryMistakes = 0;
let memoryTimer = 0;
let memoryTimeLimit = 80; // tempo em segundos
let lockBoard = false; // trava clique quando 2 cartas estão abertas

function startMemoryMiniGame() {
  if (!miniRunning) return;
  let interactionBox = document.getElementById("interactionBox");
  interactionBox.innerHTML = `
    <h2>Lua de Mel</h2>
    <p>Encontre os pares de falsas promessas (💔, 🎁, 🌹, 💍, 💌, 🍫). 
    Mas cuidado com os relâmpagos (⚡)!<br><strong>Você tem ${memoryTimeLimit} segundos!</strong></p>
    <button onclick="closeInteraction()">Fechar</button>
  `;

  let miniCanvas = document.createElement("canvas");
  miniCanvas.width = 620;
  miniCanvas.height = 620;
  interactionBox.appendChild(miniCanvas);

  window.miniCanvas = miniCanvas;
  miniCtx = miniCanvas.getContext("2d");

  // baralho: 6 pares + 2 raios (14 cartas)
  const deck = [
    "🎁","🎁",
    "🌹","🌹",
    "💍","💍",
    "💌","💌",
    "🍫","🍫",
    "⚡","⚡"
  ];
  deck.sort(() => Math.random() - 0.5);

  memoryCards = [];
  memoryFlipped = [];
  memoryMistakes = 0;
  memoryTimer = memoryTimeLimit;

  let cols = 4, rows = Math.ceil(deck.length / cols);
  let margin = 15;
  let cardW = (miniCanvas.width - (cols + 1) * margin) / cols;
  let cardH = (miniCanvas.height - (rows + 1) * margin - 40) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let idx = r * cols + c;
      if (idx >= deck.length) continue; // evita cartas extras
      memoryCards.push({
        x: margin + c * (cardW + margin),
        y: margin + r * (cardH + margin) + 40,
        w: cardW,
        h: cardH,
        value: deck[idx],
        flipped: false,
        found: false
      });
    }
  }

  memoryRunning = true;
  miniCanvas.addEventListener("click", handleMemoryClick);

  // contador regressivo
  let timerInterval = setInterval(() => {
    if (!memoryRunning) {
      clearInterval(timerInterval);
      return;
    }
    memoryTimer--;
    if (memoryTimer <= 0) {
      if (!miniRunning) return;
      memoryRunning = false;
      miniCanvas.removeEventListener("click", handleMemoryClick);
      showMiniGameResult(false, { interactionType: "memory" });
    }
  }, 1000);

  updateMemoryMiniGame();
}

function handleMemoryClick(e) {
  if (!memoryRunning || lockBoard) return;
  const rect = miniCanvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;

  for (let card of memoryCards) {
    if (!card.flipped && !card.found &&
        mx > card.x && mx < card.x + card.w &&
        my > card.y && my < card.y + card.h) {

      card.flipped = true;
      memoryFlipped.push(card);

      if (card.value === "⚡") {
        memoryMistakes++;
      }

      if (memoryFlipped.length === 2) {
        lockBoard = true; // trava enquanto checa
        let [c1, c2] = memoryFlipped;

        if (c1.value === c2.value && c1.value !== "⚡") {
          // par válido
          c1.found = true;
          c2.found = true;
          memoryFlipped = [];
          lockBoard = false;
        } else {
          // erro
          setTimeout(() => {
            c1.flipped = false;
            c2.flipped = false;
            memoryFlipped = [];
            lockBoard = false;
          }, 1000);
        }
      }
    }
  }
}

function updateMemoryMiniGame() {
  if (!memoryRunning || !miniRunning) return;
  miniCtx.clearRect(0, 0, miniCanvas.width, miniCanvas.height);

  // barra de tempo
  miniCtx.fillStyle = "#222";
  miniCtx.fillRect(0, 0, miniCanvas.width, 30);
  let percent = memoryTimer / memoryTimeLimit;
  miniCtx.fillStyle = percent > 0.3 ? "limegreen" : "red";
  miniCtx.fillRect(0, 0, miniCanvas.width * percent, 30);

  miniCtx.fillStyle = "white";
  miniCtx.font = "20px Arial";
  miniCtx.fillText("Tempo: " + memoryTimer + "s", 10, 22);

  // cartas
  for (let card of memoryCards) {
    miniCtx.fillStyle = card.flipped || card.found ? "#fff" : "#666";
    miniCtx.fillRect(card.x, card.y, card.w, card.h);

    miniCtx.strokeStyle = "black";
    miniCtx.strokeRect(card.x, card.y, card.w, card.h);

    if (card.flipped || card.found) {
      miniCtx.fillStyle = "black";
      miniCtx.font = "40px Arial";
      miniCtx.textAlign = "center";
      miniCtx.textBaseline = "middle";
      miniCtx.fillText(card.value, card.x + card.w / 2, card.y + card.h / 2);
    }
  }

  // vitória
  if (memoryCards.filter(c => c.value !== "⚡").every(c => c.found)) {
    memoryRunning = false;
    miniCanvas.removeEventListener("click", handleMemoryClick);
    if (!currentMiniGame.completed) {
      currentMiniGame.completed = true;
      completedMiniGames++;
      miniRunning = false;
    }
    showMiniGameResult(true, currentMiniGame);
    miniRunning = false;
    return;
  }

  requestAnimationFrame(updateMemoryMiniGame);
}





// === MINI GAME 4: CULPABILIZAÇÃO (QTE) ===

let qteRunning = false;
let qteSequence = [];
let qteIndex = 0;
let qteTimeLeft = 0;
let qteTimerId;
let qteEnded = false;

function startQTEMiniGame() {
  if (!miniRunning) return;
  let interactionBox = document.getElementById("interactionBox");
  interactionBox.innerHTML = `
    <h2>Culpabilização</h2>
    <p>Pressione rapidamente as teclas exibidas antes que o tempo acabe!</p>
    <p><strong>Você precisa acertar toda a sequência!</strong></p>
    <div id="qteArea" style="font-size:40px; margin:20px 0; font-family:monospace;"></div>
    <div id="qteTimer" style="font-size:20px; color:red;"></div>
    <button onclick="closeInteraction()">Fechar</button>
  `;

  qteRunning = true;
  qteEnded = false;
  qteIndex = 0;
  qteSequence = generateQTESequence(5);
  qteTimeLeft = 20;

  let qteArea = document.getElementById("qteArea");
  qteArea.innerHTML = "<span style='color:yellow'>Prepare-se...</span>";

  // começa após 2s
  setTimeout(() => {
    updateQTEDisplay();
    document.addEventListener("keydown", handleQTEKey);
    qteTimerId = setInterval(updateQTETimer, 1000);
  }, 2000);
}

function generateQTESequence(length) {
  const keys = ["A", "S", "D", "W", "Q", "E"];
  let seq = [];
  for (let i = 0; i < length; i++) {
    seq.push(keys[Math.floor(Math.random() * keys.length)]);
  }
  return seq;
}

function updateQTEDisplay() {
  let qteArea = document.getElementById("qteArea");
  qteArea.innerHTML = "";

  qteSequence.forEach((k, i) => {
    if (i < qteIndex) {
      qteArea.innerHTML += `<span style="color:lime; margin:5px;">${k}</span>`;
    } else if (i === qteIndex) {
      qteArea.innerHTML += `<span style="color:orange; margin:5px;">${k}</span>`;
    } else {
      qteArea.innerHTML += `<span style="color:gray; margin:5px;">${k}</span>`;
    }
  });
}

function handleQTEKey(e) {
  if (!miniRunning || !qteRunning || qteEnded) return;

  let expected = qteSequence[qteIndex];
  let key = e.key.toUpperCase();

  // ignora teclas fora do set permitido
  if (!["A","S","D","W","Q","E"].includes(key)) return;

  if (key === expected) {
    qteIndex++;
    updateQTEDisplay();

    if (qteIndex >= qteSequence.length) {
      endQTEMiniGame(true);
    }
  } else {
    endQTEMiniGame(false);
  }
}

function updateQTETimer() {
  if (!miniRunning || !qteRunning || qteEnded) return;
  qteTimeLeft--;
  document.getElementById("qteTimer").innerText = `Tempo: ${qteTimeLeft}s`;

  if (qteTimeLeft <= 0) {
    endQTEMiniGame(false);
  }
}

function endQTEMiniGame(success) {
  if (qteEnded) return; // garante que não roda 2x
  qteEnded = true;

  qteRunning = false;
  miniRunning = false;
  clearInterval(qteTimerId);
  document.removeEventListener("keydown", handleQTEKey);

  if (success) {
    if (!currentMiniGame.completed) {
      currentMiniGame.completed = true;
      completedMiniGames++;
    }
    showMiniGameResult(true, currentMiniGame);
  } else {
    showMiniGameResult(false, { interactionType: "qte" });
  }
}






// === MINI GAME 5: SILENCIAMENTO (REFLEXO) ===
let silenceRunning = false;
let silenceReady = false;
let silenceClicked = false;
let silenceTimer = 0;
let silenceReactionWindow = 800; // tempo máximo para reagir (ms)
let silenceStartTimeout;
let silenceEnded = false;

function startSilenceMiniGame() {
  if (!miniRunning) return;
  let interactionBox = document.getElementById("interactionBox");
  interactionBox.innerHTML = `
    <h2>Silenciamento</h2>
    <p>O agressor tenta te calar.<br>
    Espere o momento certo para responder!<br>
    Se reagir cedo demais ou tarde demais, ele te controla.</p>
    <button id="silenceBtn" 
      style="width:200px; height:100px; font-size:24px; background:red; color:white; border:none; border-radius:12px;">
      Espere...
    </button>
    <br><button onclick="closeInteraction()">Fechar</button>
  `;

  let btn = document.getElementById("silenceBtn");
  silenceRunning = true;
  silenceReady = false;
  silenceClicked = false;
  silenceEnded = false;

  // tempo aleatório até liberar (2–5s)
  let waitTime = Math.floor(Math.random() * 3000) + 2000;
  silenceStartTimeout = setTimeout(() => {
    if (!silenceRunning) return;
    silenceReady = true;
    silenceTimer = performance.now();
    btn.textContent = "Responda!";
    btn.style.background = "green";
  }, waitTime);

  btn.onclick = () => {
    if (!silenceRunning || silenceClicked || silenceEnded) return;
    silenceClicked = true;

    if (!silenceReady) {
      // clicou cedo demais
      btn.style.background = "darkred";
      endSilenceMiniGame(false, "Você reagiu cedo demais, e foi silenciada...");
    } else {
      let reactionTime = performance.now() - silenceTimer;
      if (reactionTime <= silenceReactionWindow) {
        // venceu
        btn.style.background = "lime";
        endSilenceMiniGame(true, "Você respondeu no momento certo e conseguiu se fazer ouvir!");
      } else {
        // demorou demais
        btn.style.background = "gray";
        endSilenceMiniGame(false, "Você demorou demais, e o agressor te silenciou...");
      }
    }
  };
}

function endSilenceMiniGame(success, message) {
  if (silenceEnded) return; // previne múltiplos disparos
  silenceEnded = true;

  silenceRunning = false;
  clearTimeout(silenceStartTimeout);

  let interactionBox = document.getElementById("interactionBox");
  interactionBox.innerHTML = `<h3>${message}</h3>
    <button onclick="closeInteraction()">Fechar</button>`;

  if (success) {
    if (!currentMiniGame.completed) {
      currentMiniGame.completed = true;
      completedMiniGames++;
    }
    miniRunning = false;
    showMiniGameResult(true, currentMiniGame);
  } else {
    miniRunning = false;
    showMiniGameResult(false, { interactionType: "silence" });
  }
}





// ANIMAÇÃO PORTA
let portaAnimation = { active: false, frame: 0 };

function startPortaAnimation() {
  portaAnimation.active = true;
  portaAnimation.frame = 0;

  // esconder a caixa de interação
  let box = document.getElementById("interactionBox");
  if (box) box.style.display = "none";

  // pode tocar um som de porta abrindo aqui também, se quiser
  playSound("sfx/porta.mp3", 0.8);
}

function drawPortaAnimation() {
  if (!portaAnimation.active) return;

  let x = porta.posx - cameraX;
  let y = porta.posy - cameraY;

  // animação simples (círculo crescendo, substituível por sprite)
  ctx.fillStyle = "gold";
  ctx.beginPath();
  ctx.arc(x + porta.width / 2, y + porta.height / 2, 20 + portaAnimation.frame, 0, Math.PI * 2);
  ctx.fill();

  portaAnimation.frame += 0.3; // mais devagar

  if (portaAnimation.frame > 40) {
    portaAnimation.active = false;
    // mostrar vitória só no final da animação
    showVictoryScreen();
  }
}

function showVictoryScreen() {
  let box = document.getElementById("interactionBox");
  box.style.display = "flex";
  box.innerHTML = `
    <h2>🏆 Você conseguiu escapar!</h2>
    <p>Todos os minigames foram vencidos e a porta se abriu.</p>
    <button onclick="restartGame()">Jogar novamente</button>
  `;

  endTime = Date.now();
  let tempo = Math.floor((endTime - startTime) / 1000); // em segundos

  let minutos = Math.floor(tempo / 60);
  let segundos = tempo % 60;
  let tempoFormatado = `${minutos}m ${segundos}s`;

  let msg = vitoria
    ? `Você venceu! Tempo total: ${tempoFormatado}`
    : `Você perdeu! Tempo total: ${tempoFormatado}`;

  box.innerHTML += `<p>${msg}</p>`;
}

function playSound(src, volume = 1) {
  let sfx = new Audio(src);
  sfx.volume = volume;
  sfx.play();
}
