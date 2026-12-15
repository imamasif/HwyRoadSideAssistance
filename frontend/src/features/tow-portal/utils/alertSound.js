/**
 * Zero-dependency Web Audio API alert chimes for HwyHelp Real-Time Dispatch.
 *  - playNewSosAlert(): Urgent double-tone chime when a stranded motorist SOS appears nearby
 *  - playBidWonAlert(): Triumphant 3-note chime when a motorist commits & locks your bid!
 *  - playNewBidArrived(): Crisp notification chime for the motorist when a real tow bid arrives
 */

function getAudioCtx() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  return new Ctx();
}

function playSequence(notes) {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    let offset = ctx.currentTime;
    for (const { freq, duration, type = "sine", gain = 0.16, gap = 0.05 } of notes) {
      const osc = ctx.createOscillator();
      const vol = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, offset);
      vol.gain.setValueAtTime(0.001, offset);
      vol.gain.exponentialRampToValueAtTime(gain, offset + 0.02);
      vol.gain.exponentialRampToValueAtTime(0.001, offset + duration);
      osc.connect(vol);
      vol.connect(ctx.destination);
      osc.start(offset);
      osc.stop(offset + duration + 0.02);
      offset += duration + gap;
    }
    setTimeout(() => ctx.close().catch(() => {}), 1500);
  } catch (_err) {
    // Ignore autoplay restriction before user interaction
  }
}

export function playNewSosAlert() {
  playSequence([
    { freq: 880, duration: 0.16, type: "triangle", gain: 0.18 },
    { freq: 1175, duration: 0.22, type: "triangle", gain: 0.18 },
  ]);
}

export function playBidWonAlert() {
  playSequence([
    { freq: 523.25, duration: 0.14, type: "sine", gain: 0.2 },
    { freq: 659.25, duration: 0.14, type: "sine", gain: 0.2 },
    { freq: 1046.5, duration: 0.3, type: "sine", gain: 0.22 },
  ]);
}

export function playNewBidArrived() {
  playSequence([
    { freq: 660, duration: 0.12, type: "sine", gain: 0.15 },
    { freq: 880, duration: 0.18, type: "sine", gain: 0.16 },
  ]);
}
