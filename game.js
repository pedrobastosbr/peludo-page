const canvas = document.querySelector('#yard');
const context = canvas.getContext('2d');
const background = new Image();
background.src = 'assets/quintal.webp';
const openDoor = new Image();
openDoor.src = 'assets/porta-aberta.webp';
const house = new Image();
house.src = 'assets/casa.webp';
const kitchen = new Image();
kitchen.src = 'assets/cozinha.webp';
const front = new Image();
front.src = 'assets/frente.webp';
const frontDoor = new Image();
frontDoor.src = 'assets/porta-da-frente.webp';
const frontDoorLeaf = new Image();
frontDoorLeaf.src = 'assets/folha-da-porta.webp';
const dogSprites = new Image();
dogSprites.src = 'assets/pitbull.webp';
const mailboxSprite = new Image();
mailboxSprite.src = 'assets/caixa-de-correio.webp';
const goal = document.querySelector('#goal');
const locationLabel = document.querySelector('#location');
const restartButton = document.querySelector('#restart');
const doorControl = document.querySelector('#door-control');
const sausageControl = document.querySelector('#sausage-control');
const gameOverPanel = document.querySelector('#game-over');
const playAgainButton = document.querySelector('#play-again');
const unicornDialogue = document.querySelector('#unicorn-dialogue');
const unicornLine = 'Hello, Peludo! Have you seen Marina around?';
const unicornFlightDuration = 1.8;
let unicorn = null;

const controls = new Map(
  [...document.querySelectorAll('[data-key]')].map(key => [key.dataset.key, key]),
);
const held = new Set();
const startingPose = { x: 330, y: 323, z: 0, lift: 0, grounded: true, facing: 'down', step: 0 };
const peludo = { ...startingPose };
let scene = 'yard';
let frontDoorOpen = false;
let frontDoorProgress = 0;
let backDoorProgress = 0;
let currentActivity = null;
let wetSeconds = 0;
let frontVisit = null;
let caught = false;
let footDistance = 0;
let dripTime = 0;
let wasAtBackDoor = false;
let wasUnderSofa = false;
const speed = 132;
const gravity = 1050;
const jumpSpeed = 422;

// x e y ficam no chão. z é a altura das patas acima desse ponto.
const yard = { left: 42, right: 744, top: 190, bottom: 467 };
const obstacles = [
  { x: 102, y: 270, rx: 48, ry: 37 },  // Tronco
  { x: 730, y: 303, rx: 16, ry: 19 },  // Tronco da bananeira
  { x: 688, y: 332, rx: 23, ry: 14 },  // Regador
];

const porch = { x: 477, y: 191, rx: 36, ry: 15, height: 24 };
const fountain = { x: 597, y: 335, rx: 33, ry: 22, height: 61 };
const platforms = [porch, fountain];

// Cômodos, corredor e vãos, na mesma escala da arte da casa.
const kitchenFloor = [457, 311, 729, 409];
const houseFloors = [
  [343, 79, 432, 368], [357, 65, 398, 83], // Corredor e saída do quintal
  [46, 134, 318, 213], [464, 96, 716, 213], // Quarto e banheiro
  [39, 313, 317, 410], kitchenFloor,
  [316, 168, 346, 204], [429, 165, 468, 204],
  [315, 312, 346, 332], [429, 311, 460, 332],
];
const solidFurniture = [
  [48, 178, 93, 213], [94, 134, 193, 164], [247, 116, 307, 146],
  [502, 128, 547, 162], [587, 115, 700, 151], [670, 184, 708, 216],
  [45, 316, 82, 339], [90, 313, 257, 326], [261, 313, 307, 343],
  [38, 378, 76, 411], [132, 371, 221, 388],
  [468, 312, 546, 371], [554, 311, 711, 347],
  [404, 182, 429, 201],
];
const sofa = { area: [91, 327, 257, 354], height: 38, action: 'rest', under: [103, 343, 245, 354] };
const bathtub = { area: [587, 152, 699, 184], height: 25, rim: 43, action: 'bath' };
const kitchenTable = { area: [554, 348, 711, 380], height: 47 };
const sausageOnTable = { x: 635, y: 369, z: kitchenTable.height, scene: 'house' };
const sausage = { ...sausageOnTable, state: 'table' };
const houseSurfaces = [
  { area: [94, 165, 193, 213], height: 25, action: 'sleep' },
  sofa, bathtub,
  { area: [132, 389, 221, 409], height: 19 }, // Mesa da sala
  { area: [590, 381, 646, 405], height: 21 }, // Cadeira
  kitchenTable,
];
const houseExit = [358, 65, 398, 79];
const frontDoorApproach = [357, 345, 418, 368];
const frontDoorThreshold = [360, 364, 414, 368];
const frontDoorCenter = 384;
const frontGarden = [108, 213, 663, 432];
const frontSteps = [333, 177, 431, 214];
const sidewalk = [36, 430, 732, 468];
const frontWalkAreas = [frontGarden, frontSteps, sidewalk];
const frontDoorOutside = [358, 179, 410, 190];
const doorSwingDuration = 0.48;
const chaseDelay = 4;
const dogSpeed = 178;
const dogSight = 98;
const dogLoseSight = 154;
const patrolSpeed = 56;
const mailbox = { x: 485, y: 230, area: [463, 213, 507, 244], height: 46 };
const patrol = [
  { x: 647, y: 408 }, { x: 583, y: 305 }, { x: 457, y: 287 },
  { x: 323, y: 300 }, { x: 198, y: 378 }, { x: 377, y: 422 },
];
const dogSpawn = { ...patrol[0], facing: 'up', stride: 0, mode: 'patrol', waypoint: 1, alert: 0 };
const yardGate = { x: 348, y: yard.bottom };
const frontLawnExit = { x: 647, y: 431 };
let baitDog = null;

const houseForeground = [
  { depth: Infinity, path: new Path2D('M 24 216 H 319 V 230 H 24 Z M 451 217 H 746 V 230 H 451 Z M 318 43 H 336 V 150 H 318 Z M 321 217 H 338 V 271 H 321 Z M 438 43 H 456 V 150 H 438 Z M 436 221 H 451 V 274 H 436 Z M 9 416 H 338 V 429 H 9 Z M 438 416 H 762 V 429 H 438 Z') },
  { depth: 354, clearsAt: sofa.height, path: new Path2D('M 97 291 Q 92 284 103 278 Q 100 255 133 253 L 218 253 Q 249 255 247 278 Q 261 283 257 302 L 252 334 L 243 345 L 106 345 L 96 338 L 91 319 Z') },
];
const kitchenInterior = new Path2D('M 452 232 H 726 L 743 416 H 452 Z');

const hidingSpots = [
  [191, 301], [213, 266], [144, 322], [110, 351], [63, 335],
  [53, 388], [157, 411], [239, 416], [273, 351], [337, 404],
  [471, 407], [539, 382], [601, 374], [671, 385], [708, 363],
  [652, 294], [653, 246], [570, 219], [327, 206], [242, 221],
];
const hiddenKey = { x: 0, y: 0, found: false };
const hidingSpotStorage = 'peludo-ultimo-esconderijo';
let lastHidingSpot = -1;
let doorIsOpen = false;

const perch = { x: 617, y: 268 };
const windowPerch = { x: 694, y: 123 };
const bird = { ...perch, start: perch, target: perch, elapsed: 0, duration: 0 };
let wasOnFountain = false;

// Recortes da própria arte, redesenhados à frente do gato conforme sua posição.
const foreground = [
  {
    depth: 302,
    path: new Path2D('M 64 212 L 116 210 L 123 249 L 135 266 L 154 282 L 144 296 L 123 301 L 88 308 L 63 303 L 46 297 L 58 275 Z'),
  },
  {
    depth: 346, platform: fountain,
    path: new Path2D('M 560 273 Q 559 264 577 260 Q 593 255 612 260 Q 629 264 633 273 Q 635 286 612 296 L 606 299 L 605 315 L 609 328 L 618 333 L 620 343 L 614 348 L 588 348 L 575 343 L 573 335 L 583 328 L 589 319 L 588 299 Q 563 293 560 273 Z'),
  },
  {
    depth: 187, platform: porch,
    path: new Path2D('M 440 147 H 512 L 521 160 L 523 185 L 512 188 H 436 L 435 171 Z'),
  },
  {
    depth: 313,
    path: new Path2D('M 729 205 Q 714 189 679 194 L 644 203 L 651 196 Q 680 181 715 192 Q 709 178 684 175 L 670 166 L 678 161 Q 707 163 724 187 Q 725 169 744 162 L 756 158 Q 755 178 737 193 L 734 204 Q 743 186 768 174 L 768 201 L 745 212 Q 758 206 768 214 L 768 227 Q 749 222 737 226 L 734 243 L 740 282 L 744 307 L 724 311 L 716 301 L 720 256 L 718 237 Q 709 239 700 248 L 689 240 L 678 252 L 671 250 Q 671 229 692 216 L 682 213 Q 698 199 729 205 Z'),
  },
  {
    depth: 346,
    path: new Path2D('M 643 299 L 652 291 L 660 293 L 661 298 L 673 318 L 673 304 Q 676 287 692 292 Q 700 293 703 304 Q 716 300 716 312 Q 716 324 704 328 L 701 338 Q 686 350 668 339 L 655 308 L 649 306 Z'),
  },
  {
    depth: Infinity,
    path: new Path2D('M 0 422 L 10 416 L 23 423 V 442 H 34 V 438 L 41 432 L 48 438 H 59 V 435 L 67 427 L 74 434 H 83 V 427 L 92 423 L 100 430 H 116 V 426 L 124 416 L 132 424 V 436 H 142 V 426 L 151 422 L 158 428 H 179 V 424 L 184 414 L 195 412 L 202 420 V 440 H 209 V 436 L 217 434 L 222 440 H 241 V 433 L 249 431 L 255 438 H 274 V 429 L 281 420 H 297 V 440 L 307 435 H 317 V 431 L 328 430 H 344 V 433 H 355 L 368 438 L 383 450 H 396 V 424 L 405 421 H 419 V 449 H 442 V 444 L 449 441 L 456 446 H 476 V 443 L 484 440 L 492 446 H 515 L 523 440 L 532 446 H 551 V 438 L 559 432 L 569 437 V 447 H 578 L 585 441 L 593 444 H 607 L 617 438 L 624 441 V 449 H 645 L 654 442 L 662 449 H 684 V 444 L 694 441 L 703 446 H 721 V 441 L 732 437 L 740 444 H 744 V 419 L 754 415 L 768 417 V 512 H 0 Z'),
  },
];

const colors = {
  d: '#512c23',
  s: '#bf5727',
  o: '#ef8a38',
  l: '#ffae53',
  w: '#fff0c9',
  e: '#261e1d',
  p: '#e07570',
  y: '#f7ca4e',
  b: '#746044',
  c: '#a77020',
  r: '#912e36',
  h: '#ed8b75',
};

const birdBody = [
  '......eee....',
  '.....ewee....',
  '.....eweeee..',
  '....ebyyye...',
  '...ebbyyye...',
  '.eebbyyye....',
  'eebbbyye.....',
  '.eeeee.......',
  '.....b.b.....',
];

const birdWings = [
  ['ee.....', '.bee...', '..bbbe.', '...ebbe', '....ee.'],
  ['.......', '.......', '.......', '...eeeb', '..ebbeb'],
  ['.......', '.......', '.......', '....eee', '...ebbe', '...ebe.', '..ebe..'],
];

const keySprite = [
  '.ccc......',
  'cywwc.....',
  'cy..c.....',
  'cy..cccccc',
  'cyyywyyyyc',
  '.ccccc.cy.',
  '.......cc.',
];

const sausageSprite = [
  '....rrrrr....',
  '..rrhhhhrr...',
  '.rhhpprpprr..',
  'rpppr..rpprr.',
  'rrpr....rpprr',
  '.rr......rrr.',
];

const unicornColors = {
  d: '#513367', c: '#d0a9ee', w: '#fff4ff', p: '#ff70b0',
  v: '#985ee5', b: '#50c6e9', g: '#6cdfab', y: '#ffd56e',
};
const unicornBody = [
  '.........................dy',
  '........................dyy',
  '....................d..dyd.',
  '...................dwdyd...',
  '..................dwpddd...',
  '.................dvpwwwdd..',
  '.................dbpwwdwd..',
  '.................dgpwwwwwdd',
  '....dddd........dyvwwwwwpcd',
  '..ddpppvdd.....ddpvwwdccdd.',
  '.dppvvbggddddddwpvwccdd....',
  'dpvvbggydwwwwwwwwwwcd......',
  'dvvbgyyddwwwwwwwwwcd.......',
  '.dbgyyd.dwwwwwwwccdd.......',
  '..dyydd..dwwwwccdd.........',
  '...ddd...ddccddd...........',
];
const unicornFarLegs = [
  '.........dccd..dccd',
  '........dccd..dccd.',
  '......dddcd..dccd..',
  '.....dcccdd..dccd..',
  '...ddcvdd...dcd....',
  '..dvvdd....dvvd....',
  '..ddd......ddd.....',
];
const unicornNearLegs = [
  '.........dwwd....dwwd...',
  '.........dwwd....dwwdd..',
  '.........dwcd.....dwwcd.',
  '........dwcd.......dwwcd',
  '........dwcd........dvvd',
  '.......dvvd..........ddd',
  '.......ddd..............',
];
const unicornWings = [
  [
    '.ddd..........',
    'dwwwdd........',
    'dwccwwddd.....',
    '.dcbccwwwdd...',
    '..dcbccwwwwd..',
    '...dcbcwwwwcd.',
    '....ddcwwcccd.',
    '......ddccccd.',
    '........dddd..',
  ],
  [
    '..ddd.........',
    '.dwwwdddd.....',
    'dwwccwwwwddd..',
    '.ddccwwwwwccd.',
    '...dddccccccd.',
    '......dddddd..',
  ],
  [
    '.......ddddd..',
    '....dddwwcccd.',
    '..ddwwwwwcccd.',
    '.dwwccwwccdd..',
    'dwwccwccdd....',
    '.ddccddd......',
    '...dd.........',
  ],
];
const unicornWingHeights = [-6, 0, 3];
const unicornSparkleColors = ['p', 'b', 'y', 'g'];

const restingCat = [
  '..........dd...dd..',
  '...dddd...dpd.dpd..',
  '..doolld..dolddod..',
  '.dosollooddoolllod.',
  '.doloolloloollolod.',
  'doolllllloolelleod.',
  'dowlsoooloowwpwwod.',
  '.dwwwssoolowwwwod..',
  '..dddddddddddddd...',
];

const faces = {
  down: [
    '...dd.......dd...',
    '...dpd.....dpd...',
    '...dold...dlod...',
    '...doldddddold...',
    '..dolllsollllod..',
    '..dlslollolsld...',
    '.doolllllllllod.',
    '.dolewlllwelod.',
    '.dolewwpwwelod.',
    '.dollwwewwllod.',
    '..doowwwwwood..',
    '...ddddddddd...',
  ],
  up: [
    '...dd.......dd...',
    '...dld.....dld...',
    '...dosd...dsod...',
    '...doldddddold...',
    '..dolllsollllod..',
    '..dlslsslolsld...',
    '.doolllllllllod.',
    '.doollsslllood.',
    '.doolllllllood.',
    '.doollllllood..',
    '..dooooooood...',
    '...dddddddd....',
  ],
  right: [
    '.......dd....dd..',
    '......dpd...dpd..',
    '......dold.dold..',
    '......doldddold..',
    '.....doolsolllod.',
    '.....dolsollllod.',
    '....doollllewlod.',
    '....doollllewllod',
    '....doollllwwwpwd',
    '.....dolllwwwed..',
    '......dowwwwwd...',
    '.......dddddd....',
  ],
};

const stick = document.querySelector('#stick');
const thumb = document.querySelector('#thumb');
const jump = document.querySelector('#jump');
const door = document.querySelector('#door');
const doorLabel = door.querySelector('small');
const take = document.querySelector('#take');
const drop = document.querySelector('#drop');
const keyboard = new Set();
const stickKeys = new Set();
let stickPointer = null;

function setKey(key, pressed) {
  if (key === 'Space') jump.classList.toggle('active', pressed);
  if (pressed) held.add(key);
  else held.delete(key);
  controls.get(key).classList.toggle('active', pressed);
}

window.addEventListener('keydown', event => {
  const key = event.code === 'Space' || event.code === 'KeyE' ? event.code : event.key;
  if (!controls.has(key) || (key === 'Space' && event.target instanceof HTMLButtonElement)) return;
  event.preventDefault();
  if (caught || portrait.matches || event.repeat) return;
  if (key.startsWith('Arrow') && event.target instanceof HTMLButtonElement) canvas.focus({ preventScroll: true });
  keyboard.add(key);
  pressKey(key);
});

function pressKey(key) {
  if (held.has(key)) return;
  if (key === 'KeyE') {
    if (canOpenDoor()) {
      frontDoorOpen = true;
      gameAudio.play('door');
    } else {
      interactWithSausage();
    }
  }
  if (key === 'ArrowUp' && canEnterHouse()) {
    changeScene('house', { x: 382, y: 108 });
    setGoal(houseGoal);
    return;
  }
  if (key === 'Space' && peludo.grounded && !underSofa()) {
    peludo.lift = jumpSpeed;
    peludo.grounded = false;
    footDistance = 0;
    gameAudio.play('jump');
  }
  setKey(key, true);
}

function setStickKey(key, active) {
  if (active && !stickKeys.has(key)) {
    stickKeys.add(key);
    pressKey(key);
  } else if (!active && stickKeys.delete(key) && !keyboard.has(key)) {
    setKey(key, false);
  }
}

function moveStick(event) {
  if (event.pointerId !== stickPointer) return;
  const { left, top, width } = stick.getBoundingClientRect();
  const x = event.clientX - left - width / 2;
  const y = event.clientY - top - width / 2;
  const distance = Math.hypot(x, y);
  const scale = width * .27 / Math.max(distance, width * .27);
  thumb.style.transform = `translate(${x * scale}px, ${y * scale}px)`;

  // Split the circle into eight equal sectors, with a neutral area in the middle.
  const threshold = Math.max(width * .08, distance * Math.sin(Math.PI / 8));
  setStickKey('ArrowLeft', x < -threshold);
  setStickKey('ArrowRight', x > threshold);
  setStickKey('ArrowDown', y > threshold);
  setStickKey('ArrowUp', y < -threshold);
}

function resetStick() {
  stickPointer = null;
  thumb.style.transform = '';
  for (const key of stickKeys) setStickKey(key, false);
}

stick.addEventListener('pointerdown', event => {
  if (caught || event.button !== 0 || stickPointer !== null) return;
  event.preventDefault();
  stickPointer = event.pointerId;
  stick.setPointerCapture(stickPointer);
  moveStick(event);
});
stick.addEventListener('pointermove', moveStick);
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  stick.addEventListener(type, event => {
    if (event.pointerId === stickPointer) resetStick();
  });
}
document.querySelector('#touch-pad').addEventListener('contextmenu', event => event.preventDefault());

function canEnterHouse() {
  return scene === 'yard' && atBackDoor() && backDoorProgress === 1 && house.naturalWidth > 0;
}

function canOpenDoor() {
  return scene === 'house' && !frontDoorOpen && insideRect(peludo.x, peludo.y, frontDoorApproach);
}

function tapAction(button, key, available) {
  function activate() {
    if (caught || !available() || held.has(key)) return;
    pressKey(key);
    if (!keyboard.has(key) && !stickKeys.has(key)) setKey(key, false);
  }
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    activate();
  });
  button.addEventListener('click', event => {
    if (event.detail === 0) activate();
  });
}

tapAction(jump, 'Space', () => true);
tapAction(take, 'KeyE', () => sausageInteraction() === 'Pegar linguiça');
tapAction(drop, 'KeyE', () => sausageInteraction() === 'Soltar linguiça');
tapAction(door, 'KeyE', canOpenDoor);
tapAction(door, 'ArrowUp', canEnterHouse);

window.addEventListener('keyup', event => {
  const key = event.code === 'Space' || event.code === 'KeyE' ? event.code : event.key;
  if (keyboard.delete(key) && !stickKeys.has(key)) setKey(key, false);
});

function releaseKeys() {
  keyboard.clear();
  resetStick();
  for (const key of held) setKey(key, false);
}

window.addEventListener('blur', releaseKeys);
document.addEventListener('visibilitychange', releaseKeys);

function chooseHidingSpot() {
  try {
    const stored = sessionStorage.getItem(hidingSpotStorage);
    if (stored !== null) lastHidingSpot = Number(stored);
  } catch {
    // O arquivo também pode ser jogado sem armazenamento do navegador.
  }

  const choices = hidingSpots.map((_, index) => index).filter(index => index !== lastHidingSpot);
  lastHidingSpot = choices[Math.floor(Math.random() * choices.length)];
  const [x, y] = hidingSpots[lastHidingSpot];
  Object.assign(hiddenKey, { x, y, found: false });

  try {
    sessionStorage.setItem(hidingSpotStorage, String(lastHidingSpot));
  } catch {
    // Durante uma partida, a última posição também fica em memória.
  }
}

function changeScene(nextScene, pose) {
  if (nextScene !== scene) gameAudio.play('stone');
  gameAudio.stopSpeech();
  unicornDialogue.hidden = true;
  scene = nextScene;
  frontVisit = scene === 'front' ? { elapsed: 0, dog: null } : null;
  Object.assign(peludo, startingPose, pose);
  currentActivity = null;
  footDistance = 0;
  wasAtBackDoor = false;
  wasUnderSofa = false;
  releaseKeys();
  locationLabel.textContent = { house: 'Dentro da casa', yard: 'Um passeio pelo quintal', front: 'Na frente da casa' }[scene];
  canvas.setAttribute('aria-label', { house: 'Casa do Peludo', yard: 'Quintal do Peludo', front: 'Frente da casa' }[scene]);
  doorControl.hidden = scene !== 'house';
  sausageControl.hidden = true;
}

function restartGame() {
  caught = false;
  gameOverPanel.hidden = true;
  chooseHidingSpot();
  doorIsOpen = false;
  frontDoorOpen = false;
  backDoorProgress = 0;
  frontDoorProgress = 0;
  wetSeconds = 0;
  dripTime = 0;
  wasOnFountain = false;
  Object.assign(sausage, sausageOnTable, { state: 'table' });
  baitDog = null;
  unicorn = null;
  unicornDialogue.textContent = '';
  Object.assign(bird, perch, { start: perch, target: perch, elapsed: 0, duration: 0 });
  changeScene('yard');
}

function restartFromButton() {
  restartGame();
  gameAudio.play('chime');
  canvas.focus();
}

restartButton.addEventListener('click', restartFromButton);
playAgainButton.addEventListener('click', restartFromButton);

function insideRect(x, y, [left, top, right, bottom]) {
  return x >= left && x <= right && y >= top && y <= bottom;
}

function insideFootprint(x, y, { x: centerX, y: centerY, rx, ry }) {
  return ((x - centerX) / rx) ** 2 + ((y - centerY) / ry) ** 2 < 1;
}

function surfaceAt(x, y) {
  return houseSurfaces.find(surface => insideRect(x, y, surface.area));
}

function underSofa() {
  return scene === 'house' && peludo.z === 0 && insideRect(peludo.x, peludo.y, sofa.under);
}

function floorAt(x, y) {
  if (scene === 'house') {
    const surface = surfaceAt(x, y);
    return surface === sofa && peludo.z < sofa.height ? 0 : surface?.height ?? 0;
  }
  if (scene === 'front') return insideRect(x, y, mailbox.area) ? mailbox.height : 0;
  return platforms.find(platform => insideFootprint(x, y, platform))?.height ?? 0;
}

function canMoveInHouse(x, y) {
  if (!houseFloors.some(area => insideRect(x, y, area))
    || solidFurniture.some(area => insideRect(x, y, area))) return false;

  const surface = surfaceAt(x, y);
  const inBath = surfaceAt(peludo.x, peludo.y) === bathtub;
  if ((surface === bathtub) !== inBath) return peludo.z >= bathtub.rim;
  if (surface === sofa && peludo.z === 0 && insideRect(x, y, sofa.under)) return true;
  return peludo.z >= (surface?.height ?? 0);
}

function canMoveTo(x, y) {
  if (scene === 'house') return canMoveInHouse(x, y);
  if (scene === 'front') return frontWalkAreas.some(area => insideRect(x, y, area)) && floorAt(x, y) <= peludo.z;
  return x >= yard.left && x <= yard.right && y <= yard.bottom
    && (y >= yard.top || insideFootprint(x, y, porch))
    && !obstacles.some(obstacle => insideFootprint(x, y, obstacle))
    && floorAt(x, y) <= peludo.z;
}

function updateHeight(seconds) {
  const floor = floorAt(peludo.x, peludo.y);
  if (peludo.grounded && peludo.z === floor) return;

  const nextHeight = peludo.z + peludo.lift * seconds - gravity * seconds ** 2 / 2;
  peludo.lift -= gravity * seconds;
  if (peludo.lift <= 0 && nextHeight <= floor) {
    if (peludo.lift < -95 && (scene !== 'house' || surfaceAt(peludo.x, peludo.y) !== bathtub)) {
      gameAudio.play('land');
    }
    peludo.z = floor;
    peludo.lift = 0;
    peludo.grounded = true;
  } else {
    peludo.z = nextHeight;
    peludo.grounded = false;
  }
}

function move(seconds) {
  const dx = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'));
  const dy = Number(held.has('ArrowDown')) - Number(held.has('ArrowUp'));
  if (!dx && !dy) {
    peludo.step = 0;
    return;
  }

  if (dx) peludo.facing = dx < 0 ? 'left' : 'right';
  else peludo.facing = dy < 0 ? 'up' : 'down';

  const pace = scene === 'house' ? 108 : speed;
  const distance = seconds * (peludo.grounded ? pace : pace * 0.8) / Math.hypot(dx, dy);
  const previousX = peludo.x;
  const previousY = peludo.y;
  const nextX = peludo.x + dx * distance;
  const nextY = peludo.y + dy * distance;

  if (canMoveTo(nextX, peludo.y)) peludo.x = nextX;
  if (canMoveTo(peludo.x, nextY)) peludo.y = nextY;
  const travelled = Math.hypot(peludo.x - previousX, peludo.y - previousY);
  peludo.step += travelled;
  if (peludo.grounded) {
    footDistance += travelled;
    if (footDistance >= 25) {
      const onStone = peludo.z > 0 || (scene === 'front' && (peludo.y >= 430 || peludo.y <= 213));
      const stepSound = scene === 'house' ? (currentActivity === 'bath' ? 'drip' : 'wood')
        : onStone ? 'stone' : 'grass';
      gameAudio.play(stepSound);
      footDistance -= 25;
    }
  }
}

function setGoal(message) {
  if (goal.textContent !== message) goal.textContent = message;
}

const houseGoal = 'Pule para subir nos móveis. A porta de cima volta para o quintal.';
const frontGoal = 'Passeie pela frente. Pule para subir na caixa de correio.';

function sausageInteraction() {
  if (!peludo.grounded) return null;
  if (scene === 'house' && sausage.state === 'table' && surfaceAt(peludo.x, peludo.y) === kitchenTable
    && Math.hypot(peludo.x - sausage.x, peludo.y - sausage.y) < 25) return 'Pegar linguiça';
  const onLawn = scene === 'yard' || (scene === 'front' && insideRect(peludo.x, peludo.y, frontGarden));
  if (onLawn && sausage.state === 'carried' && peludo.z === 0) return 'Soltar linguiça';
  return null;
}

function interactWithSausage() {
  if (caught || !sausageInteraction()) return;
  if (sausage.state === 'table') {
    sausage.state = 'carried';
    gameAudio.play('key');
    return;
  }

  const destination = { x: peludo.x, y: peludo.y };
  const patrollingDog = frontVisit?.dog;
  const start = scene === 'yard' ? yardGate : patrollingDog ?? dogSpawn;
  const trail = scene === 'yard'
    ? routeAcrossLawn(start, destination, [yard.left, yard.top, yard.right, yard.bottom], clearYardSegment)
    : routeToFrontBait(start, destination);
  if (!trail) return;
  let departure = trail.slice().reverse();
  if (scene === 'front') {
    const lawnExit = routeAcrossLawn(destination, frontLawnExit, frontGarden, clearFrontSegment);
    if (!lawnExit) return;
    departure = [...lawnExit, { x: frontLawnExit.x, y: 449 }, { x: 804, y: 449 }];
  }
  Object.assign(sausage, { ...destination, z: 0, scene, state: 'bait' });
  baitDog = { ...dogSpawn, ...start, scene, mode: 'sniff', alert: 0, delay: patrollingDog ? 0 : 0.85, trail, departure, next: 1 };
  if (frontVisit) frontVisit.dog = null;
  gameAudio.play('grass');
}

sausageControl.addEventListener('click', () => {
  interactWithSausage();
  canvas.focus({ preventScroll: true });
});

function updateSausageControl() {
  const action = sausageInteraction();
  const enter = canEnterHouse();
  const label = enter ? 'Entrar' : 'Abrir';
  if (doorLabel.textContent !== label) doorLabel.textContent = label;
  door.disabled = caught || !(enter || canOpenDoor());
  take.disabled = caught || action !== 'Pegar linguiça';
  drop.disabled = caught || action !== 'Soltar linguiça';
  jump.disabled = caught || underSofa();
  sausageControl.hidden = !action;
  doorControl.hidden = scene !== 'house' || Boolean(action);
  if (action && sausageControl.textContent !== action) sausageControl.textContent = action;
}

function atBackDoor() {
  return peludo.grounded && peludo.z === porch.height && Math.abs(peludo.x - porch.x) < 22;
}

function updateDoors(seconds) {
  if (doorIsOpen) backDoorProgress = Math.min(1, backDoorProgress + seconds / doorSwingDuration);
  if (frontDoorOpen) frontDoorProgress = Math.min(1, frontDoorProgress + seconds / doorSwingDuration);
}

function updateActivity(seconds) {
  const surface = scene === 'house' && peludo.grounded ? surfaceAt(peludo.x, peludo.y) : undefined;
  const action = surface?.height === peludo.z ? surface.action : null;
  if (action && action !== currentActivity) {
    const [left, , right] = surface.area;
    peludo.x = Math.max(left + 20, Math.min(right - 20, peludo.x));
    releaseKeys();
    peludo.step = 0;
    gameAudio.play(action === 'bath' ? 'bath' : 'purr');
  }
  currentActivity = action;
  wetSeconds = action === 'bath' ? 5 : Math.max(0, wetSeconds - seconds);
  if (wetSeconds > 0) {
    dripTime -= seconds;
    if (dripTime <= 0) {
      gameAudio.play('drip');
      dripTime = 0.85;
    }
  }
  const hidden = underSofa();
  if (hidden && !wasUnderSofa) gameAudio.play('meow');
  wasUnderSofa = hidden;
}

function outdoorBaitGoal() {
  if (sausage.state === 'carried') {
    return sausageInteraction() ? 'Solte a linguiça no gramado.'
      : 'Vá para o gramado para soltar a linguiça.';
  }
  if (sausage.state === 'bait') {
    return sausage.scene === scene ? 'O pitbull foi atrás da linguiça!'
      : 'O pitbull está no outro gramado, atrás da linguiça.';
  }
  if (sausage.state === 'taken') {
    return baitDog ? 'O pitbull pegou a linguiça e está indo embora.'
      : 'O pitbull foi embora. A área está livre!';
  }
  return null;
}

function updateGoal() {
  if (scene === 'front') {
    if (peludo.grounded && held.has('ArrowUp') && insideRect(peludo.x, peludo.y, frontDoorOutside)) {
      changeScene('house', { x: 384, y: 350, facing: 'up' });
      setGoal(houseGoal);
    } else {
      const mode = frontVisit.dog?.mode;
      setGoal(outdoorBaitGoal() ?? (onMailbox() ? 'A salvo na caixa de correio! Espere o pitbull se afastar.'
        : mode === 'chase' ? 'O pitbull viu o Peludo! Pule na caixa ou volte para casa.'
        : mode === 'retreat' ? 'O pitbull desistiu e está indo embora.'
        : frontVisit.dog ? 'O pitbull está passeando. Mantenha distância para ele não seguir o Peludo.' : frontGoal));
    }
    return;
  }

  if (scene === 'house') {
    if (peludo.grounded && held.has('ArrowUp') && insideRect(peludo.x, peludo.y, houseExit)) {
      changeScene('yard', { x: porch.x, y: 195, z: porch.height, facing: 'down' });
      setGoal('Quintal do Peludo.');
    } else if (frontDoorProgress === 1 && peludo.grounded && held.has('ArrowDown')
      && insideRect(peludo.x, peludo.y, frontDoorThreshold) && front.naturalWidth) {
      changeScene('front', { x: frontDoorCenter, y: 224, facing: 'down' });
      setGoal(frontGoal);
    } else if (insideRect(peludo.x, peludo.y, frontDoorApproach)) {
      setGoal(frontDoorProgress === 1 ? 'A porta da frente abriu! Siga para baixo.'
        : frontDoorOpen ? 'Abrindo a porta da frente…' : 'Abra a porta da frente.');
    } else if (currentActivity === 'sleep') {
      setGoal('O Peludo tirou uma soneca. Ande para acordá-lo.');
    } else if (currentActivity === 'rest') {
      setGoal('O Peludo se deitou no sofá.');
    } else if (currentActivity === 'bath') {
      setGoal('Hora do banho! Pule para sair da banheira.');
    } else if (underSofa()) {
      setGoal('Achou o esconderijo debaixo do sofá!');
    } else if (sausage.state === 'carried') {
      setGoal('Leve a linguiça para o gramado do quintal ou da frente da casa.');
    } else if (sausage.state === 'table' && insideRect(peludo.x, peludo.y, kitchenFloor)) {
      setGoal(sausageInteraction() ? 'A linguiça pode atrair o pitbull.'
        : 'Tem uma linguiça na mesa da cozinha! Pule da cadeira para a mesa.');
    } else {
      setGoal(wetSeconds > 0 ? 'O Peludo ainda está pingando.' : houseGoal);
    }
    return;
  }

  if (!hiddenKey.found && peludo.grounded && peludo.z === 0
    && Math.hypot(peludo.x - hiddenKey.x, peludo.y - hiddenKey.y) < 19) {
    hiddenKey.found = true;
    gameAudio.play('key');
  }

  const atDoor = atBackDoor();
  if (atDoor && !doorIsOpen) {
    if (hiddenKey.found) {
      doorIsOpen = true;
      gameAudio.play('door');
    } else if (!wasAtBackDoor) gameAudio.play('locked');
  }
  wasAtBackDoor = atDoor;

  const message = outdoorBaitGoal() ?? (doorIsOpen ? (backDoorProgress === 1
    ? 'Porta aberta! Mova para cima de novo para entrar.' : 'A chave girou. Abrindo a porta…')
    : hiddenKey.found ? 'O Peludo pegou a chave! Leve-a até a porta.'
    : atDoor ? 'A porta está trancada. Procure a chave pelo quintal.'
    : 'Encontre a chave escondida no quintal.');
  setGoal(message);
}

function onMailbox() {
  return peludo.grounded && peludo.z === mailbox.height && insideRect(peludo.x, peludo.y, mailbox.area);
}

function frontRoute(dog, destination) {
  const contains = (area, actor) => insideRect(actor.x, actor.y, area);
  if (frontWalkAreas.some(area => contains(area, dog) && contains(area, destination))) return destination;

  // Os dois pontos ficam nas interseções do jardim com os degraus e a calçada.
  const useSteps = contains(frontGarden, dog) ? contains(frontSteps, destination) : contains(frontSteps, dog);
  return useSteps ? { x: frontDoorCenter, y: 213.5 } : { x: frontDoorCenter, y: 431 };
}

function passesMailbox(start, end) {
  const [left, top, right, bottom] = mailbox.area;
  let enter = 0;
  let exit = 1;
  for (const [from, to, min, max] of [
    [start.x, end.x, left, right], [start.y, end.y, top, bottom],
  ]) {
    const delta = to - from;
    if (!delta) {
      if (from < min || from > max) return false;
      continue;
    }
    const a = (min - from) / delta;
    const b = (max - from) / delta;
    enter = Math.max(enter, Math.min(a, b));
    exit = Math.min(exit, Math.max(a, b));
    if (enter > exit) return false;
  }
  return true;
}

function dogTarget(dog, destination) {
  const [left, , right, bottom] = mailbox.area;
  const target = frontRoute(dog, destination);
  if (!passesMailbox(dog, target)) return target;
  const cornerY = bottom + 10;
  const cornerX = dog.x < mailbox.x ? left - 10 : right + 10;
  if (dog.y < cornerY) return { x: cornerX, y: cornerY };
  return { x: target.x < mailbox.x ? left - 10 : right + 10, y: cornerY };
}

function clearYardSegment(from, to) {
  return ![...obstacles, ...platforms].some(({ x, y, rx, ry }) => {
    const ax = (from.x - x) / rx;
    const ay = (from.y - y) / ry;
    const dx = (to.x - from.x) / rx;
    const dy = (to.y - from.y) / ry;
    const lengthSquared = dx * dx + dy * dy;
    const progress = lengthSquared ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lengthSquared)) : 0;
    return (ax + dx * progress) ** 2 + (ay + dy * progress) ** 2 < 1;
  });
}

function routeAcrossLawn(start, destination, bounds, clearSegment) {
  if (clearSegment(start, destination)) return [start, destination];

  const step = 8;
  const offsets = [[step, 0], [-step, 0], [0, step], [0, -step]];
  const queue = [start];
  const visited = new Set([`${start.x},${start.y}`]);
  for (const point of queue) {
    if (Math.hypot(point.x - destination.x, point.y - destination.y) < 2 * step && clearSegment(point, destination)) {
      const trail = [destination];
      for (let previous = point; previous; previous = previous.parent) trail.push(previous);
      const route = [start];
      while (route[route.length - 1] !== destination) {
        const from = route[route.length - 1];
        const next = trail.find(candidate => candidate !== from && clearSegment(from, candidate));
        route.push(next);
        trail.splice(trail.indexOf(next) + 1);
      }
      return route;
    }
    for (const [dx, dy] of offsets) {
      const next = { x: point.x + dx, y: point.y + dy, parent: point };
      const key = `${next.x},${next.y}`;
      if (visited.has(key) || !insideRect(next.x, next.y, bounds) || !clearSegment(point, next)) continue;
      visited.add(key);
      queue.push(next);
    }
  }
  return null;
}

function clearFrontSegment(from, to) {
  return !passesMailbox(from, to);
}

function routeToFrontBait(start, destination) {
  if (insideRect(start.x, start.y, frontGarden)) {
    return routeAcrossLawn(start, destination, frontGarden, clearFrontSegment);
  }
  const entry = frontRoute(start, destination);
  const lawn = routeAcrossLawn(entry, destination, frontGarden, clearFrontSegment);
  return lawn ? [start, ...lawn] : null;
}

function walkDog(dog, target, pace, seconds) {
  const dx = target.x - dog.x;
  const dy = target.y - dog.y;
  const distance = Math.hypot(dx, dy);
  if (distance === 0) return;
  const stride = Math.min(distance, pace * seconds);
  const previousStep = Math.floor(dog.stride / 28);
  dog.x += dx * stride / distance;
  dog.y += dy * stride / distance;
  dog.stride += stride;
  dog.facing = Math.abs(dx) > Math.abs(dy) * 0.85
    ? (dx > 0 ? 'right' : 'left')
    : (dy > 0 ? 'down' : 'up');
  if ((dog !== baitDog || scene === dog.scene) && Math.hypot(dog.x - peludo.x, dog.y - peludo.y) < 165
    && Math.floor(dog.stride / 28) !== previousStep) gameAudio.play('dogStep');
}

function updateBaitDog(seconds) {
  const dog = baitDog;
  if (!dog || !dogSprites.naturalWidth) return;
  dog.delay -= seconds;
  if (dog.delay > 0) return;
  const pace = dog.mode === 'sniff' ? 140 : 108;
  // Percorre vários trechos curtos sem descartar o tempo restante ao dobrar.
  let remaining = seconds;
  let point = dog.trail[dog.next];
  while (point && remaining > 0) {
    const travelTime = Math.hypot(point.x - dog.x, point.y - dog.y) / pace;
    walkDog(dog, point, pace, remaining);
    if (travelTime > remaining) return;
    remaining -= travelTime;
    dog.next += 1;
    point = dog.trail[dog.next];
  }
  if (point) return;
  if (dog.mode === 'leave') {
    baitDog = null;
    const nearby = scene === dog.scene ? peludo : sausage;
    const x = Math.max(215, Math.min(553, nearby.x + (nearby.x < canvas.width / 2 ? 94 : -94)));
    const y = Math.max(170, Math.min(345, nearby.y - 55));
    unicorn = { scene: dog.scene, x, y, elapsed: 0, spoke: false };
    return;
  }
  sausage.state = 'taken';
  dog.mode = 'leave';
  dog.delay = 0.35;
  dog.trail = dog.departure;
  dog.next = 1;
  if (scene === dog.scene) gameAudio.play('chime');
}

function updateChase(seconds) {
  frontVisit.elapsed += seconds;
  if (sausage.state === 'bait' || sausage.state === 'taken'
    || frontVisit.elapsed < chaseDelay || !dogSprites.naturalWidth || !mailboxSprite.naturalWidth) return;
  frontVisit.dog ??= { ...dogSpawn };
  const dog = frontVisit.dog;
  const distanceToCat = Math.hypot(dog.x - peludo.x, dog.y - peludo.y);
  const sheltered = onMailbox();
  dog.alert = Math.max(0, dog.alert - seconds);
  if (dog.mode === 'chase' && (sheltered || distanceToCat > dogLoseSight)) {
    dog.mode = 'retreat';
    dog.waypoint = 0;
    dog.alert = 0;
    if (sheltered) gameAudio.play('refuge');
  } else if (dog.mode === 'patrol' && !sheltered && distanceToCat <= dogSight) {
    dog.mode = 'chase';
    dog.alert = 0.65;
    gameAudio.play('dog');
  }

  let destination = dog.mode === 'chase' ? peludo : patrol[dog.waypoint];
  if (destination === peludo && insideRect(peludo.x, peludo.y, mailbox.area)) {
    destination = { x: mailbox.x, y: mailbox.area[3] + 10 };
  }
  walkDog(dog, dogTarget(dog, destination), dog.mode === 'chase' ? dogSpeed : patrolSpeed, seconds);

  if (dog.mode !== 'chase') {
    if (Math.hypot(destination.x - dog.x, destination.y - dog.y) < 0.1) {
      dog.waypoint = (dog.waypoint + 1) % patrol.length;
      dog.mode = 'patrol';
    }
    return;
  }

  if (peludo.z > 27 || Math.hypot(dog.x - peludo.x, dog.y - peludo.y) > 21) return;
  caught = true;
  releaseKeys();
  gameAudio.play('meow');
  gameAudio.play('gameOver');
  setGoal('O pitbull alcançou o Peludo.');
  gameOverPanel.hidden = false;
  playAgainButton.focus({ preventScroll: true });
}

function sendBird(target, duration) {
  bird.start = { x: bird.x, y: bird.y };
  bird.target = target;
  bird.elapsed = 0;
  bird.duration = duration;
  gameAudio.play(target === perch ? 'bird' : 'wings');
}

function updateBird(seconds) {
  const aboveFountain = insideFootprint(peludo.x, peludo.y, fountain);
  const onFountain = aboveFountain && peludo.grounded && peludo.z === fountain.height;
  if (onFountain && !wasOnFountain && bird.target !== windowPerch) {
    sendBird(windowPerch, 1);
  }
  if (!aboveFountain && bird.target === windowPerch && bird.elapsed >= bird.duration) {
    sendBird(perch, 1.2);
  }
  wasOnFountain = onFountain;
  if (bird.elapsed >= bird.duration) return;

  bird.elapsed = Math.min(bird.elapsed + seconds, bird.duration);
  const progress = bird.elapsed / bird.duration;
  bird.x = bird.start.x + (bird.target.x - bird.start.x) * progress;
  bird.y = bird.start.y + (bird.target.y - bird.start.y) * progress
    - Math.sin(progress * Math.PI) * 32;
}

function pixels(color, x, y, width, height) {
  context.fillStyle = colors[color];
  context.fillRect(x, y, width, height);
}

function drawPixels(rows, left, top) {
  rows.forEach((row, y) => {
    [...row].forEach((color, x) => {
      if (color !== '.') pixels(color, left + x, top + y, 1, 1);
    });
  });
}

function updateUnicorn(seconds) {
  if (unicorn?.scene !== scene) return;
  unicorn.elapsed = Math.min(unicornFlightDuration, unicorn.elapsed + seconds);
  if (unicorn.elapsed < unicornFlightDuration || !unicornDialogue.hidden) return;

  unicornDialogue.style.left = `${unicorn.x / canvas.width * 100}%`;
  unicornDialogue.style.top = `${(unicorn.y - 37) / canvas.height * 100}%`;
  unicornDialogue.hidden = false;
  unicornDialogue.textContent = unicornLine;
  if (!unicorn.spoke) {
    unicorn.spoke = true;
    gameAudio.playUnicornVoice();
  }
}

function drawUnicorn(now) {
  if (unicorn?.scene !== scene) return;
  const remaining = 1 - unicorn.elapsed / unicornFlightDuration;
  const x = unicorn.x + (canvas.width + 72 - unicorn.x) * remaining ** 3;
  const y = unicorn.y - remaining * 45 + Math.sin(now / 190) * 6;
  const flap = [0, 1, 2, 1][Math.floor(now / 90) % 4];
  context.save();
  context.translate(Math.round(x), Math.round(y));
  context.scale(-3, 3);
  const paint = (sprite, left, top) => {
    sprite.forEach((row, dy) => [...row].forEach((color, dx) => {
      if (color === '.') return;
      context.fillStyle = unicornColors[color];
      context.fillRect(left + dx, top + dy, 1, 1);
    }));
  };
  paint(unicornFarLegs, -14, 5);
  paint(unicornBody, -14, -7);
  paint(unicornNearLegs, -14, 7);
  paint(unicornWings[flap], -10, unicornWingHeights[flap]);
  context.restore();

  for (const [i, color] of unicornSparkleColors.entries()) {
    const drift = (now / 570 + i / 4) % 1;
    context.globalAlpha = 1 - drift;
    const tailX = Math.round(x + 35 + drift * 36);
    const tailY = Math.round(y + 11 + (i - 1.5) * 8 + drift * 10);
    context.fillStyle = unicornColors[color];
    context.fillRect(tailX - 4, tailY - 1, 9, 3);
    context.fillRect(tailX - 1, tailY - 4, 3, 9);
  }
  context.globalAlpha = 1;
}

function drawDog(dog) {
  const side = dog.facing === 'left' || dog.facing === 'right';
  const alternate = !caught && Math.floor(dog.stride / 16) % 2 === 1;
  const frameX = side ? 64 : 0;
  const frameY = dog.facing === 'up' || (side && alternate) ? 56 : 0;
  context.save();
  context.translate(Math.round(dog.x), Math.round(dog.y));
  context.fillStyle = '#2e351b65';
  context.beginPath();
  context.ellipse(0, 0, side ? 22 : 13, 5, 0, 0, Math.PI * 2);
  context.fill();

  if (dog.facing === 'left' || (!side && alternate)) context.scale(-1, 1);
  context.drawImage(dogSprites, frameX, frameY, 64, 56, -32, -54, 64, 56);
  if (dog.mode === 'leave') {
    const mouthX = side ? 26 : dog.facing === 'up' ? 9 : -5;
    const mouthY = side ? -29 : dog.facing === 'up' ? -43 : -23;
    drawPixels(sausageSprite, mouthX, mouthY + Number(alternate));
  }
  context.restore();
  if (dog.alert > 0) {
    const x = Math.round(dog.x);
    const y = Math.round(dog.y - 55);
    context.fillStyle = '#722e20';
    context.fillRect(x - 4, y - 16, 8, 14);
    context.fillStyle = '#fff2a0';
    context.fillRect(x - 1, y - 14, 2, 6);
    context.fillRect(x - 1, y - 6, 2, 2);
  }
}

function drawMailbox() {
  if (!mailboxSprite.naturalWidth) return;
  context.fillStyle = '#33331a55';
  context.beginPath();
  context.ellipse(mailbox.x, mailbox.y + 1, 15, 4, 0, 0, Math.PI * 2);
  context.fill();
  context.drawImage(mailboxSprite, mailbox.x - 26, mailbox.y - 64, 52, 64);
}

function drawCat() {
  drawShadow();
  drawPeludo();
}

function drawFrontActors() {
  const aboveMailbox = peludo.z >= mailbox.height && insideRect(peludo.x, peludo.y, mailbox.area);
  const depth = aboveMailbox ? Math.max(peludo.y, mailbox.y + 1) : peludo.y;
  const actors = [{ depth, draw: drawCat }, { depth: mailbox.y, draw: drawMailbox }];
  const dog = baitDog?.scene === 'front' ? baitDog : frontVisit.dog;
  if (dog && !(dog.delay > 0 && dog.mode === 'sniff')) actors.push({ depth: dog.y, draw: () => drawDog(dog) });
  if (sausage.state === 'bait' && sausage.scene === 'front') {
    actors.push({ depth: sausage.y, draw: drawGroundSausage });
  }
  actors.sort((a, b) => a.depth - b.depth).forEach(actor => actor.draw());
}

function drawBird() {
  const flying = bird.elapsed < bird.duration;
  context.save();
  context.translate(Math.round(bird.x), Math.round(bird.y));
  context.scale(bird.target === perch && flying ? -2 : 2, 2);
  if (flying) drawPixels(birdWings[Math.floor(bird.elapsed * 18) % birdWings.length], -8, -11);
  drawPixels(flying ? birdBody.slice(0, -1) : birdBody, -8, -8);
  context.restore();
}

function drawKey(now) {
  if (hiddenKey.found) return;
  context.save();
  context.translate(hiddenKey.x, hiddenKey.y);
  drawPixels(keySprite, -5, -5);
  if (now % 1700 < 340) {
    pixels('w', 4, -8, 5, 1);
    pixels('w', 6, -10, 1, 5);
  }
  context.restore();
}

function drawGroundSausage() {
  context.save();
  context.translate(Math.round(sausage.x), Math.round(sausage.y - sausage.z));
  context.fillStyle = '#512c234d';
  context.beginPath();
  context.ellipse(0, 0, 12, 4, 0, 0, Math.PI * 2);
  context.fill();
  context.scale(2, 2);
  drawPixels(sausageSprite, -6, -6);
  context.restore();
}

function drawYardDog(dog) {
  if (dog.mode === 'sniff' && dog.delay > 0) return;
  context.save();
  for (const { depth, path } of foreground) {
    if (dog.y >= depth) continue;
    const visible = new Path2D();
    visible.rect(0, 0, canvas.width, canvas.height);
    visible.addPath(path);
    context.clip(visible, 'evenodd');
  }
  drawDog(dog);
  context.restore();
}

function drawShadow() {
  if (currentActivity === 'bath') return;
  const floor = floorAt(peludo.x, peludo.y);
  const air = Math.max(0, peludo.z - floor);
  context.fillStyle = `rgba(46, 53, 27, ${0.38 - Math.min(air, 100) * 0.0025})`;
  context.beginPath();
  context.ellipse(peludo.x, peludo.y - floor + 1, 17 - Math.min(air, 100) * 0.06, 5, 0, 0, Math.PI * 2);
  context.fill();
}

function drawPeludo() {
  const lying = (currentActivity === 'sleep' || currentActivity === 'rest')
    && ![...held].some(key => key.startsWith('Arrow'));
  const swing = peludo.grounded ? Math.round(Math.sin(peludo.step / 7)) : 0;
  const tuck = peludo.grounded ? 0 : 2;
  const side = peludo.facing === 'left' || peludo.facing === 'right';
  const face = faces[side ? 'right' : peludo.facing];

  context.save();
  context.translate(Math.round(peludo.x), Math.round(peludo.y - peludo.z));
  if (lying) {
    context.scale(2, 2);
    drawPixels(restingCat, -9, -9);
    if (sausage.state === 'carried') drawPixels(sausageSprite, 4, -2);
    context.restore();
    return;
  }
  if (underSofa()) {
    context.translate(0, sofa.under[3] - Math.round(peludo.y));
    context.scale(1, 0.38);
  }
  if (currentActivity === 'bath') context.scale(1, 0.65);

  if (peludo.facing === 'left') context.scale(-1, 1);
  context.translate(-17, -39);
  context.scale(2, 2);

  // Cauda listrada, corpo, patas e rosto, do fundo para a frente.
  const tailY = 7 + swing;
  pixels('d', -3, tailY, 4, 8);
  pixels('d', -2, tailY + 5, 8, 4);
  pixels('o', -2, tailY + 1, 2, 6);
  pixels('o', 0, tailY + 6, 6, 2);
  pixels('w', -2, tailY + 1, 2, 2);
  pixels('s', -2, tailY + 4, 2, 1);

  pixels('d', 3, 10, 11, 8);
  pixels('o', 4, 11, 9, 6);
  pixels('s', 5, 12, 2, 3);
  pixels(peludo.facing === 'up' ? 'o' : 'w', 8, 13, 4, 4);
  pixels('d', 4, 16 + swing - tuck, 4, 3);
  pixels('w', 5, 16 + swing - tuck, 2, 2);
  pixels('d', 10, 16 - swing - tuck, 4, 3);
  pixels('w', 11, 16 - swing - tuck, 2, 2);

  drawPixels(face, 0, -Math.abs(swing));
  if (hiddenKey.found && !doorIsOpen) {
    // Visto de costas, só a ponta da chave aparece ao lado do focinho.
    const left = side ? 15 : peludo.facing === 'up' ? 13 : 8;
    drawPixels(keySprite, left, (side ? 8 : 9) - Math.abs(swing));
  } else if (sausage.state === 'carried') {
    const left = side ? 12 : peludo.facing === 'up' ? 12 : 2;
    drawPixels(sausageSprite, left, (side ? 8 : 10) - Math.abs(swing));
  }
  context.restore();
}

function drawBackground() {
  const scenery = { house, yard: background, front }[scene];
  if (scenery.naturalWidth) context.drawImage(scenery, 0, 0, canvas.width, canvas.height);
  if (scene === 'house' && kitchen.naturalWidth) {
    context.save();
    context.clip(kitchenInterior);
    context.drawImage(kitchen, 452, 232, 293, 184);
    context.restore();
  }
}

function drawDoorways() {
  if (scene === 'yard' && backDoorProgress > 0 && openDoor.naturalWidth) {
    const x = 446;
    const y = 46;
    const width = 61;
    const height = 101;
    const remaining = width * Math.cos(backDoorProgress * Math.PI / 2);
    context.drawImage(openDoor, x, y, width, height);
    if (remaining > 0.5 && background.naturalWidth) {
      const scale = background.naturalWidth / canvas.width;
      context.drawImage(background, x * scale, y * scale, width * scale, height * scale,
        x + width - remaining, y, remaining, height);
    }
  }
  if (scene === 'house' && frontDoorProgress > 0 && frontDoor.naturalWidth && frontDoorLeaf.naturalWidth) {
    context.drawImage(frontDoor, 356, 388, 65, 83);

    // A folha gira em torno do eixo vertical das dobradiças, em projeção ortográfica.
    const angle = frontDoorProgress * (68 * Math.PI / 180);
    context.save();
    context.transform(Math.cos(angle), 0.43 * Math.sin(angle), 0, 1, 361, 395);
    context.fillStyle = '#264039';
    context.fillRect(53, 0, 3, 73);
    context.drawImage(frontDoorLeaf, 0, 0, 54, 73);
    context.restore();
  }
}

function drawForeground(layers) {
  for (const { depth, path, platform, clearsAt = Infinity } of layers) {
    if (peludo.y >= depth || peludo.z >= clearsAt) continue;
    if (platform && peludo.z >= platform.height && insideFootprint(peludo.x, peludo.y, platform)) continue;
    context.save();
    context.clip(path);
    drawBackground();
    context.restore();
  }
}

function drawActivity(now) {
  const feet = peludo.y - peludo.z;
  if (currentActivity === 'sleep' && ![...held].some(key => key.startsWith('Arrow'))) {
    context.fillStyle = '#54415e';
    context.font = 'bold 13px monospace';
    context.fillText('Z', peludo.x + 20, feet - 12 - (now / 90) % 11);
    context.fillText('z', peludo.x + 12, feet - 5 - (now / 130) % 8);
  }
  if (wetSeconds <= 0) return;

  for (let i = 0; i < 5; i++) {
    const cycle = (now / 480 + i / 5) % 1;
    const x = Math.round(peludo.x + (i - 2) * 10);
    const y = Math.round(feet - Math.sin(cycle * Math.PI) * 12 - i % 2 * 4);
    context.fillStyle = '#4caed2';
    context.fillRect(x, y, 3, 4);
    context.fillStyle = '#d8f6ff';
    context.fillRect(x, y - 1, 2, 2);
  }
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Modo offline indisponível', error));
}

const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
if (installed) {
  document.querySelector('#install-help').hidden = true;
  screen.orientation?.lock?.('landscape').catch(() => {});
}

const portrait = matchMedia('(orientation: portrait) and (any-pointer: coarse), (orientation: portrait) and (display-mode: standalone), (orientation: portrait) and (display-mode: fullscreen)');
portrait.addEventListener('change', releaseKeys);
window.addEventListener('orientationchange', releaseKeys);

let lastFrame;
function frame(now) {
  const seconds = Math.min((now - (lastFrame ?? now)) / 1000, 1 / 30);
  lastFrame = now;
  if (portrait.matches) {
    requestAnimationFrame(frame);
    return;
  }
  if (!caught) {
    move(seconds);
    updateHeight(seconds);
    updateActivity(seconds);
    updateDoors(seconds);
    updateBaitDog(seconds);
    updateGoal();
    updateUnicorn(seconds);
    updateSausageControl();
    if (scene === 'yard') updateBird(seconds);
    if (scene === 'front') updateChase(seconds);
    if (!caught) gameAudio.tick(seconds, scene, frontVisit?.dog?.mode === 'chase');
  }

  context.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground();
  drawDoorways();
  if (scene === 'yard') drawKey(now);
  if ((scene === 'house' && sausage.state === 'table')
    || (scene === 'yard' && sausage.state === 'bait' && sausage.scene === 'yard')) {
    drawGroundSausage();
  }
  if (scene === 'front') drawFrontActors();
  else {
    const dog = scene === 'yard' && baitDog?.scene === 'yard' ? baitDog : null;
    if (dog && dog.y < peludo.y) drawYardDog(dog);
    drawCat();
    if (dog && dog.y >= peludo.y) drawYardDog(dog);
  }
  if (scene === 'yard') {
    drawForeground(foreground);
    // O pássaro fica acima dos recortes do quintal, inclusive na hora do pouso.
    drawBird();
  }
  if (scene === 'house') drawForeground(houseForeground);
  drawActivity(now);
  drawUnicorn(now);
  requestAnimationFrame(frame);
}

restartGame();
requestAnimationFrame(frame);
