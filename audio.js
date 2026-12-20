const gameAudio = (() => {
  const button = document.querySelector('#sound-toggle');
  const Audio = window.AudioContext || window.webkitAudioContext;
  const unicornVoiceUrl = 'assets/unicornio.mp3';
  const unicornVoiceData = location.protocol === 'file:' ? null : fetch(unicornVoiceUrl)
    .then(response => response.ok ? response.arrayBuffer() : null)
    .catch(() => null);
  let audio;
  let master;
  let noiseBuffer;
  let muted = false;
  let speechRequest;
  let speechSource;
  let speechFallback;
  let ambientTime = 1.8;

  try {
    muted = localStorage.getItem('peludo-som') === 'desligado';
  } catch {
    // O controle também funciona quando a página roda como arquivo local.
  }

  function updateButton() {
    button.textContent = Audio ? (muted ? 'Som desligado' : 'Som ligado') : 'Som indisponível';
    button.setAttribute('aria-pressed', String(!muted && Boolean(Audio)));
    button.disabled = !Audio;
  }

  function unlock() {
    if (!Audio || muted || (audio && audio.state === 'running')) return;
    try {
      if (!audio) {
        audio = new Audio();
        master = audio.createGain();
        master.gain.value = 0.48;
        master.connect(audio.destination);
        noiseBuffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
        const wave = noiseBuffer.getChannelData(0);
        for (let i = 0; i < wave.length; i++) wave[i] = Math.random() * 2 - 1;
      }
      audio.resume().catch(() => {});
    } catch {
      audio = undefined;
    }
  }

  button.addEventListener('click', () => {
    muted = !muted;
    if (muted) stopSpeech();
    if (!muted) unlock();
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.48, audio.currentTime, 0.015);
    try {
      localStorage.setItem('peludo-som', muted ? 'desligado' : 'ligado');
    } catch {
      // A escolha é mantida em memória enquanto o jogo estiver aberto.
    }
    updateButton();
    if (!muted) play('chime');
  });
  window.addEventListener('keydown', unlock, { capture: true });
  window.addEventListener('pointerdown', unlock, { capture: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && audio?.state === 'running') audio.suspend().catch(() => {});
  });

  function envelope(source, at, duration, volume) {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
    source.connect(gain);
    gain.connect(master);
  }

  function tone([start, end, duration, volume, type = 'sine', offset = 0]) {
    const at = audio.currentTime + offset;
    const oscillator = audio.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(start, at);
    oscillator.frequency.exponentialRampToValueAtTime(end, at + duration);
    envelope(oscillator, at, duration, volume);
    oscillator.start(at);
    oscillator.stop(at + duration);
  }

  function noise([frequency, duration, volume, offset = 0, type = 'lowpass']) {
    const at = audio.currentTime + offset;
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    source.buffer = noiseBuffer;
    source.connect(filter);
    envelope(filter, at, duration, volume);
    source.start(at, Math.random() * (1 - duration), duration);
  }

  // Tons e ruídos curtos gerados localmente, sem áudio externo.
  const effects = {
    grass: { noise: [[760, .055, .022], [2200, .035, .012, 0, 'bandpass']] },
    wood: { tones: [[235, 155, .045, .021, 'triangle']], noise: [[680, .055, .02]] },
    stone: { noise: [[1150, .06, .034, 0, 'bandpass']] },
    jump: { tones: [[300, 585, .15, .046, 'triangle']] },
    land: { tones: [[180, 78, .083, .044, 'triangle']], noise: [[520, .09, .043]] },
    key: { tones: [[659, 659, .16, .06], [880, 880, .24, .062, 'sine', .09], [1175, 1175, .29, .039, 'sine', .17]] },
    door: { tones: [[135, 91, .21, .038, 'triangle']], noise: [[980, .055, .038], [630, .26, .047, .06], [450, .045, .035, .3]] },
    locked: { noise: [[1650, .06, .029], [1250, .055, .023, .12]] },
    bird: { tones: [[1570, 2310, .094, .031], [2050, 1650, .12, .026, 'sine', .13]] },
    wings: { noise: [[1780, .09, .029], [1350, .1, .022, .11]], tones: [[1250, 1730, .1, .023]] },
    dog: { tones: [[166, 101, .12, .085, 'triangle'], [178, 110, .13, .066, 'triangle', .19]], noise: [[670, .11, .087], [810, .11, .067, .19]] },
    dogStep: { noise: [[520, .055, .03]] },
    refuge: { tones: [[523, 660, .16, .057], [784, 784, .27, .05, 'sine', .14]] },
    bath: { noise: [[1420, .31, .088, 0, 'bandpass']], tones: [[770, 250, .17, .043], [1150, 570, .11, .026, 'sine', .13]] },
    drip: { tones: [[1090, 570, .065, .019]] },
    purr: { tones: [[106, 88, .32, .044, 'triangle'], [100, 91, .3, .035, 'triangle', .23]] },
    meow: { tones: [[445, 675, .15, .065, 'triangle'], [675, 440, .18, .055, 'triangle', .15]] },
    chime: { tones: [[660, 660, .13, .035]] },
    gameOver: { tones: [[440, 440, .26, .057, 'triangle'], [349, 349, .25, .053, 'triangle', .22], [262, 262, .42, .064, 'triangle', .46]] },
    breeze: { noise: [[1100, .78, .024, 0, 'bandpass']], tones: [[1750, 2210, .13, .012, 'sine', .29]] },
    room: { tones: [[392, 392, .44, .013], [523, 523, .52, .012, 'sine', .25]] },
  };

  function play(name) {
    if (!audio || muted || document.hidden) return;
    const { tones = [], noise: noises = [] } = effects[name];
    tones.forEach(tone);
    noises.forEach(noise);
  }

  async function playUnicornVoice() {
    if (muted || document.hidden) return;
    stopSpeech();
    const request = Symbol();
    speechRequest = request;
    const bytes = await unicornVoiceData;
    if (speechRequest !== request) return;
    if (bytes && audio?.state === 'running') {
      const buffer = await audio.decodeAudioData(bytes.slice(0)).catch(() => null);
      if (speechRequest !== request) return;
      if (buffer) {
        const source = audio.createBufferSource();
        source.buffer = buffer;
        source.connect(master);
        source.onended = () => {
          if (speechSource === source) speechSource = null;
        };
        speechSource = source;
        source.start();
        return;
      }
    }
    // Arquivos abertos diretamente no navegador podem bloquear fetch().
    speechFallback ??= new window.Audio(unicornVoiceUrl);
    speechFallback.volume = 0.6;
    speechFallback.play().catch(() => {});
  }

  function stopSpeech() {
    speechRequest = null;
    speechSource?.stop();
    speechSource = null;
    if (speechFallback) {
      speechFallback.pause();
      speechFallback.currentTime = 0;
    }
  }

  function tick(seconds, scene, pursuing) {
    if (!audio || audio.state !== 'running' || muted || pursuing) return;
    ambientTime -= seconds;
    if (ambientTime > 0) return;
    play(scene === 'house' ? 'room' : 'breeze');
    ambientTime = 5 + Math.random() * 3;
  }

  updateButton();
  return { play, tick, playUnicornVoice, stopSpeech };
})();
