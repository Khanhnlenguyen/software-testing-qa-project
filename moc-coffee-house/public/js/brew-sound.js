/** Tiếng rót nước và tiếng đá chạm ly, tổng hợp tại chỗ nên không cần tải tệp âm thanh nào. */
let context = null;
let enabled = false;

export const soundEnabled = () => enabled;

export function toggleSound() {
  enabled = !enabled;
  if (enabled) {
    context ??= new AudioContext();
    context.resume();
  }
  return enabled;
}

function envelope(at, peak, length) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.08, length / 4));
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(context.destination);
  return gain;
}

/** Nhiễu trắng qua bộ lọc có tần số tăng dần, giống tiếng nước dâng trong ly. */
export function playPour(delay = 0.3, length = 1.2) {
  if (!enabled) return;
  const at = context.currentTime + delay;
  const buffer = context.createBuffer(1, context.sampleRate * length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  Object.assign(filter, { type: 'bandpass' });
  filter.Q.value = 5;
  filter.frequency.setValueAtTime(420, at);
  filter.frequency.exponentialRampToValueAtTime(1500, at + length);
  source.connect(filter).connect(envelope(at, 0.22, length));
  source.start(at);
}

export function playClink(count = 3, delay = 0) {
  if (!enabled) return;
  for (let index = 0; index < count; index++) {
    const at = context.currentTime + delay + index * (0.07 + Math.random() * 0.09);
    const pitch = 2300 + Math.random() * 1700;
    for (const [ratio, level] of [
      [1, 0.05],
      [2.76, 0.022],
      [5.4, 0.009],
    ]) {
      const tone = context.createOscillator();
      tone.frequency.value = pitch * ratio;
      tone.connect(envelope(at, level, 0.16 / ratio ** 0.4));
      tone.start(at);
      tone.stop(at + 0.2);
    }
  }
}
