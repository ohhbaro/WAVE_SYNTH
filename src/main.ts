import "./style.css";

type WaveKind =
  | "sine"
  | "square"
  | "sawtooth"
  | "triangle"
  | "pulse"
  | "rectified"
  | "halfRect"
  | "soft"
  | "cubic"
  | "organ";

const PREVIEW_TIME_SCALE = 0.01;
const HZ_C4 = 440 * 2 ** (-9 / 12);
const PIANO_MAX_SEMITONE = 24;
const PIANO_KEY_SEMITONE: Record<string, number> = {
  KeyQ: 0,
  Digit2: 1,
  KeyW: 2,
  Digit3: 3,
  KeyE: 4,
  Digit4: 5,
  KeyR: 5,
  Digit5: 6,
  KeyT: 7,
  Digit6: 8,
  KeyY: 9,
  Digit7: 10,
  KeyU: 11,
  KeyI: 12,
  Digit9: 13,
  KeyO: 14,
  Digit0: 15,
  KeyP: 16,
  BracketLeft: 17,
  BracketRight: 18,
  Backslash: 19,
  Semicolon: 20,
  Quote: 21,
  KeyL: 22,
  KeyK: 23,
  Period: 24,
};

function semitoneFromC4ToHz(n: number): number {
  return HZ_C4 * 2 ** (n / 12);
}

const WAVE_TYPES: { id: WaveKind; label: string; code: number }[] = [
  { id: "sine", label: "SINE", code: 0 },
  { id: "square", label: "SQUARE", code: 1 },
  { id: "sawtooth", label: "SAW", code: 2 },
  { id: "triangle", label: "TRI", code: 3 },
  { id: "pulse", label: "PULSE", code: 4 },
  { id: "rectified", label: "|SIN|", code: 5 },
  { id: "halfRect", label: "HALF", code: 6 },
  { id: "soft", label: "SOFT", code: 7 },
  { id: "cubic", label: "C³", code: 8 },
  { id: "organ", label: "ORGAN", code: 9 },
];

function waveSample(w: number, type: WaveKind): number {
  const s = Math.sin(w);
  switch (type) {
    case "square":
      return s >= 0 ? 1 : -1;
    case "sawtooth": {
      const x = (w / (2 * Math.PI)) % 1;
      return 2 * x - 1;
    }
    case "triangle": {
      const x = (w / (2 * Math.PI)) % 1;
      return x < 0.5 ? 4 * x - 1 : 3 - 4 * x;
    }
    case "pulse": {
      const u = (w / (2 * Math.PI)) % 1;
      return u < 0.25 ? 1 : -1;
    }
    case "rectified":
      return 2 * Math.abs(s) - 1;
    case "halfRect":
      return 2 * Math.max(0, s) - 1;
    case "soft":
      return Math.tanh(2.2 * s);
    case "cubic":
      return s * s * s;
    case "organ":
      return (
        (s +
          0.5 * Math.sin(2 * w) +
          0.25 * Math.sin(3 * w) +
          0.125 * Math.sin(4 * w)) /
        1.875
      );
    default:
      return s;
  }
}

const app = document.querySelector<HTMLDivElement>("#app")!;

app.innerHTML = `
<div class="relative min-h-dvh bg-black text-white">
  <div class="eva-scan absolute inset-0 z-10"></div>
  <div
    class="pointer-events-none absolute inset-0 z-0 opacity-[0.07]"
    style="background-image: linear-gradient(90deg, #fff 1px, transparent 1px), linear-gradient(#fff 1px, transparent 1px); background-size: 24px 24px;"
  ></div>

  <div class="relative z-20 mx-auto flex max-w-6xl flex-col gap-0 border-x-2 border-white min-h-dvh">
    <header class="border-b-2 border-white px-4 py-3 md:px-6">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="text-[10px] font-semibold tracking-[0.35em] text-white/70">AUDIO // SYNTHESIS_SOFTWARE</p>
          <h1 class="mt-1 text-xl font-bold tracking-[0.2em] md:text-2xl">> WAVE_SYNTH</h1>
          <p class="mt-1 text-[11px] tracking-widest text-white/60">PATTERN: SOUNDWAVE · SYNC REQUIRED</p>
        </div>
        <div class="text-right font-mono text-[10px] leading-tight tracking-wider text-white/80">
          <p id="clock">--:--:--</p>
          <p id="sr-display">SR: — Hz</p>
          <p id="state-line" class="text-white">STANDBY</p>
        </div>
      </div>
    </header>

    <main class="flex flex-1 flex-col gap-0 lg:flex-row">
      <aside class="flex w-full flex-col gap-0 border-b-2 border-white lg:w-[340px] lg:border-b-0 lg:border-r-2 lg:border-white">
        <div class="border-b-2 border-white px-4 py-3">
          <p class="text-[10px] font-semibold tracking-[0.3em] text-white/60">WAVEFORM</p>
          <div id="wave-buttons" class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3"></div>
        </div>

        <div class="border-b-2 border-white px-4 py-4">
          <label class="flex items-center justify-between text-[10px] font-semibold tracking-widest">
            <span>FREQUENCY</span>
            <span id="freq-readout" class="tabular-nums text-white">440 Hz</span>
          </label>
          <input id="freq" type="range" min="20" max="4200" step="1" value="440" class="mt-2" />
          <p class="mt-1 text-[9px] text-white/45">20 — 4200 Hz · keys Q→P row = piano (2 W 3 E R 5 T 6 Y 7 U …)</p>
        </div>

        <div class="border-b-2 border-white px-4 py-4">
          <label class="flex items-center justify-between text-[10px] font-semibold tracking-widest">
            <span>AMPLITUDE</span>
            <span id="amp-readout" class="tabular-nums">25%</span>
          </label>
          <input id="amp" type="range" min="0" max="100" step="1" value="25" class="mt-2" />
        </div>

        <div class="border-b-2 border-white px-4 py-4">
          <label class="flex items-center justify-between text-[10px] font-semibold tracking-widest">
            <span>PHASE</span>
            <span id="phase-readout" class="tabular-nums">0°</span>
          </label>
          <input id="phase" type="range" min="0" max="360" step="1" value="0" class="mt-2" />
        </div>

        <div class="border-b-2 border-white px-4 py-4">
          <label class="flex items-center justify-between text-[10px] font-semibold tracking-widest">
            <span>MASTER</span>
            <span id="master-readout" class="tabular-nums">80%</span>
          </label>
          <input id="master" type="range" min="0" max="100" step="1" value="80" class="mt-2" />
        </div>

        <div class="flex flex-1 flex-col justify-end gap-3 px-4 py-5">
          <button
            id="play"
            type="button"
            class="w-full border-2 border-white bg-white py-3 text-sm font-bold tracking-[0.25em] text-black hover:bg-black hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            ENGAGE
          </button>
          <button
            id="stop"
            type="button"
            class="w-full border-2 border-white bg-black py-3 text-sm font-bold tracking-[0.25em] text-white hover:bg-white hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            CUT
          </button>
        </div>
      </aside>

      <section class="relative flex min-h-[280px] flex-1 flex-col border-white lg:min-h-0">
        <div class="flex items-center justify-between border-b-2 border-white px-4 py-2">
          <span class="text-[10px] font-semibold tracking-[0.35em] text-white/70">OSCILLOSCOPE</span>
          <span id="viz-hint" class="text-[9px] tracking-widest text-white/50">PREVIEW</span>
        </div>
        <div class="relative flex-1 bg-black">
          <canvas id="scope" class="block h-full w-full"></canvas>
          <div
            class="pointer-events-none absolute left-4 top-3 text-[9px] font-semibold tracking-widest text-white/40"
          >
            CH-01
          </div>
        </div>
      </section>
    </main>

    <footer class="border-t-2 border-white px-4 py-2 text-[9px] tracking-[0.2em] text-white/50">
      WARNING: PROLONGED EXPOSURE TO HIGH GAIN MAY DAMAGE YOUR HEARING SYSTEM · MADE BY @OHHBARO · VIEW THE SOURCE ON <a href="https://github.com/bartlomiejcwiklak/WAVE_SYNTH" target="_blank" class="text-white hover:underline">GITHUB</a>
    </footer>
  </div>
</div>
`;

const waveButtons = document.getElementById("wave-buttons")!;
for (const w of WAVE_TYPES) {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.wave = w.id;
  b.textContent = w.label;
  b.className =
    "border-2 border-white bg-black px-3 py-2 text-left text-[11px] font-semibold tracking-widest text-white hover:bg-white hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
  waveButtons.appendChild(b);
}

const freqEl = document.getElementById("freq") as HTMLInputElement;
const ampEl = document.getElementById("amp") as HTMLInputElement;
const phaseEl = document.getElementById("phase") as HTMLInputElement;
const masterEl = document.getElementById("master") as HTMLInputElement;
const freqReadout = document.getElementById("freq-readout")!;
const ampReadout = document.getElementById("amp-readout")!;
const phaseReadout = document.getElementById("phase-readout")!;
const masterReadout = document.getElementById("master-readout")!;
const playBtn = document.getElementById("play")!;
const stopBtn = document.getElementById("stop")!;
const canvas = document.getElementById("scope") as HTMLCanvasElement;
const ctx2d = canvas.getContext("2d")!;
const srDisplay = document.getElementById("sr-display")!;
const stateLine = document.getElementById("state-line")!;
const vizHint = document.getElementById("viz-hint")!;
const clockEl = document.getElementById("clock")!;

let waveType: WaveKind = "sine";

function syncWaveButtons() {
  for (const btn of waveButtons.querySelectorAll("button")) {
    const id = btn.getAttribute("data-wave") as WaveKind;
    const on = id === waveType;
    btn.classList.toggle("bg-white", on);
    btn.classList.toggle("text-black", on);
    btn.classList.toggle("bg-black", !on);
    btn.classList.toggle("text-white", !on);
  }
}

waveButtons.addEventListener("click", (e) => {
  const t = (e.target as HTMLElement).closest("button");
  if (!t?.dataset.wave) return;
  waveType = t.dataset.wave as WaveKind;
  syncWaveButtons();
  sendWorkletParams();
});

syncWaveButtons();

let audioCtx: AudioContext | null = null;
let workletNode: AudioWorkletNode | null = null;
let analyser: AnalyserNode | null = null;
let masterGain: GainNode | null = null;
let playing = false;
let workletReady = false;

const timeData = new Float32Array(2048);

function getFrequency(): number {
  return Number(freqEl.value);
}

function getAmplitude(): number {
  return Number(ampEl.value) / 100;
}

function getPhaseRad(): number {
  return (Number(phaseEl.value) * Math.PI) / 180;
}

function getMaster(): number {
  return Number(masterEl.value) / 100;
}

function waveTypeCode(): number {
  return WAVE_TYPES.find((w) => w.id === waveType)?.code ?? 0;
}

function sendWorkletParams() {
  workletNode?.port.postMessage({
    frequency: getFrequency(),
    amplitude: getAmplitude(),
    phaseOffset: getPhaseRad(),
    waveType: waveTypeCode(),
  });
}

function updateReadouts() {
  freqReadout.textContent = `${Math.round(getFrequency())} Hz`;
  ampReadout.textContent = `${ampEl.value}%`;
  phaseReadout.textContent = `${phaseEl.value}°`;
  masterReadout.textContent = `${masterEl.value}%`;
}

function typingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return el.isContentEditable;
}

async function applyPianoSemitone(semitone: number): Promise<void> {
  const n = Math.max(0, Math.min(PIANO_MAX_SEMITONE, semitone));
  const hz = semitoneFromC4ToHz(n);
  const clamped = Math.round(Math.max(20, Math.min(4200, hz)));
  freqEl.value = String(clamped);
  updateReadouts();
  sendWorkletParams();

  if (!playing) {
    try {
      await ensureWorklet();
      if (!audioCtx || !masterGain) return;
      await audioCtx.resume();
      sendWorkletParams();
      masterGain.gain.setTargetAtTime(getMaster(), audioCtx.currentTime, 0.03);
      playing = true;
      stateLine.textContent = "SIGNAL ACTIVE";
      vizHint.textContent = "LIVE";
    } catch (err) {
      console.error(err);
      stateLine.textContent = "FAULT";
    }
  } else if (audioCtx && masterGain) {
    masterGain.gain.setTargetAtTime(getMaster(), audioCtx.currentTime, 0.02);
  }
}

window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (typingTarget(e.target)) return;

  const semi = PIANO_KEY_SEMITONE[e.code];
  if (semi === undefined) return;

  e.preventDefault();
  void applyPianoSemitone(semi);
});
[freqEl, ampEl, phaseEl, masterEl].forEach((el) => {
  el.addEventListener("input", () => {
    updateReadouts();
    sendWorkletParams();
    if (playing && audioCtx && masterGain) {
      masterGain.gain.setTargetAtTime(getMaster(), audioCtx.currentTime, 0.02);
    }
  });
});

updateReadouts();

async function ensureWorklet(): Promise<void> {
  if (!audioCtx) {
    audioCtx = new AudioContext();
    srDisplay.textContent = `SR: ${Math.round(audioCtx.sampleRate)} Hz`;
  }
  if (workletReady) return;

  const base = import.meta.env.BASE_URL.endsWith("/")
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  await audioCtx.audioWorklet.addModule(`${base}worklets/wave-processor.js`);

  workletNode = new AudioWorkletNode(audioCtx, "wave-processor", {
    numberOfInputs: 0,
    numberOfOutputs: 1,
    outputChannelCount: [1],
  });

  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.35;

  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0;

  workletNode.connect(analyser);
  analyser.connect(masterGain);
  masterGain.connect(audioCtx.destination);

  sendWorkletParams();
  workletReady = true;
}

playBtn.addEventListener("click", async () => {
  try {
    await ensureWorklet();
    if (!audioCtx || !masterGain) return;
    await audioCtx.resume();
    sendWorkletParams();
    masterGain.gain.setTargetAtTime(getMaster(), audioCtx.currentTime, 0.03);
    playing = true;
    stateLine.textContent = "SIGNAL ACTIVE";
    vizHint.textContent = "LIVE";
  } catch (err) {
    console.error(err);
    stateLine.textContent = "FAULT";
  }
});

stopBtn.addEventListener("click", () => {
  playing = false;
  if (audioCtx && masterGain) {
    masterGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.05);
  }
  stateLine.textContent = "STANDBY";
  vizHint.textContent = "PREVIEW";
});

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.floor(rect.width * dpr));
  const h = Math.max(1, Math.floor(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resizeCanvas);
new ResizeObserver(resizeCanvas).observe(canvas.parentElement!);

function drawTheoreticalWave(w: number, mid: number) {
  const f = getFrequency();
  const amp = getAmplitude();
  const ph = getPhaseRad();
  const type = waveType;
  const t0 = (performance.now() / 1000) * PREVIEW_TIME_SCALE;
  const windowSec = 0.06;

  ctx2d.strokeStyle = "#ffffff";
  ctx2d.lineWidth = 2;
  ctx2d.beginPath();
  const samples = 640;
  for (let i = 0; i <= samples; i++) {
    const x = (i / samples) * w;
    const t = t0 + (i / samples) * windowSec;
    const ang = 2 * Math.PI * f * t + ph;
    const v = waveSample(ang, type) * amp;
    const y = mid - v * mid * 0.9;
    if (i === 0) ctx2d.moveTo(x, y);
    else ctx2d.lineTo(x, y);
  }
  ctx2d.stroke();
}

function drawFrame() {
  resizeCanvas();
  const w = canvas.getBoundingClientRect().width;
  const h = canvas.getBoundingClientRect().height;
  const mid = h / 2;

  ctx2d.fillStyle = "#000000";
  ctx2d.fillRect(0, 0, w, h);

  ctx2d.strokeStyle = "rgba(255,255,255,0.15)";
  ctx2d.lineWidth = 1;
  ctx2d.beginPath();
  ctx2d.moveTo(0, mid);
  ctx2d.lineTo(w, mid);
  ctx2d.stroke();

  if (playing && analyser) {
    analyser.getFloatTimeDomainData(timeData);
    ctx2d.strokeStyle = "#ffffff";
    ctx2d.lineWidth = 2;
    ctx2d.beginPath();
    const step = w / timeData.length;
    for (let i = 0; i < timeData.length; i++) {
      const x = i * step;
      const y = mid - timeData[i]! * mid * 0.88;
      if (i === 0) ctx2d.moveTo(x, y);
      else ctx2d.lineTo(x, y);
    }
    ctx2d.stroke();
  } else {
    drawTheoreticalWave(w, mid);
  }

  requestAnimationFrame(drawFrame);
}

function tickClock() {
  const d = new Date();
  clockEl.textContent = d.toLocaleTimeString("en-GB", { hour12: false });
}

tickClock();
setInterval(tickClock, 1000);

requestAnimationFrame(drawFrame);
