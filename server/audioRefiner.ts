export interface AudioAnalysisReport {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  sampleCount: number;
  dcOffset: number;
  peakBefore: number;
  rmsBefore: number;
  clippedSamples: number;
  spikesFixed: number;
  peakAfter: number;
  rmsAfter: number;
}

interface ParsedWav {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  audioFormat: number;
  dataOffset: number;
  dataSize: number;
}

function parseWavHeader(buffer: Buffer): ParsedWav | null {
  if (buffer.length < 44) return null;
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WAVE') {
    return null;
  }

  let offset = 12;
  let audioFormat = 1;
  let channels = 1;
  let sampleRate = 24000;
  let bitsPerSample = 16;
  let fmtFound = false;
  let dataOffset = -1;
  let dataSize = 0;

  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.toString('ascii', offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const bodyStart = offset + 8;

    if (chunkId === 'fmt ' && chunkSize >= 16 && bodyStart + 16 <= buffer.length) {
      audioFormat = buffer.readUInt16LE(bodyStart);
      channels = buffer.readUInt16LE(bodyStart + 2);
      sampleRate = buffer.readUInt32LE(bodyStart + 4);
      bitsPerSample = buffer.readUInt16LE(bodyStart + 14);
      fmtFound = true;
    } else if (chunkId === 'data') {
      dataOffset = bodyStart;
      dataSize = Math.min(chunkSize, buffer.length - bodyStart);
      break;
    }

    // RIFF chunks are word-aligned (padded to even byte boundary)
    const step = chunkSize + (chunkSize % 2);
    offset = bodyStart + step;
  }

  if (!fmtFound || dataOffset < 0 || dataSize <= 0) {
    return null;
  }

  return {
    sampleRate,
    channels,
    bitsPerSample,
    audioFormat,
    dataOffset,
    dataSize,
  };
}

function buildStandardWav(
  samples: Float32Array,
  sampleRate: number,
  channels: number,
): Buffer {
  const bytesPerSample = 2;
  const dataSize = samples.length * bytesPerSample;
  const out = Buffer.allocUnsafe(44 + dataSize);

  out.write('RIFF', 0, 'ascii');
  out.writeUInt32LE(36 + dataSize, 4);
  out.write('WAVE', 8, 'ascii');
  out.write('fmt ', 12, 'ascii');
  out.writeUInt32LE(16, 16); // PCM fmt chunk size
  out.writeUInt16LE(1, 20); // PCM format
  out.writeUInt16LE(channels, 22);
  out.writeUInt32LE(sampleRate, 24);
  out.writeUInt32LE(sampleRate * channels * bytesPerSample, 28);
  out.writeUInt16LE(channels * bytesPerSample, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36, 'ascii');
  out.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-32767, Math.min(32767, Math.round(samples[i])));
    out.writeInt16LE(clamped, 44 + i * 2);
  }

  return out;
}

export function wrapPcm16ToWav(
  pcmBuffer: Buffer,
  sampleRate = 24000,
  channels = 1,
): Buffer {
  const byteLength = pcmBuffer.length - (pcmBuffer.length % 2);
  const bytesPerSample = 2;
  const header = Buffer.allocUnsafe(44);

  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + byteLength, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * channels * bytesPerSample, 28);
  header.writeUInt16LE(channels * bytesPerSample, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(byteLength, 40);

  return Buffer.concat([header, pcmBuffer.subarray(0, byteLength)]);
}

/**
 * Analyzes raw PCM WAV audio from Gemini TTS and runs a studio refinement chain:
 * 1. DC offset removal
 * 2. Impulse de-clicking / de-crackling (smooths single/double-sample pops)
 * 3. Gentle high-frequency anti-harshness smoothing (cuts vocoder buzz/hiss)
 * 4. Soft-knee dynamic leveling & peak limiting (stabilizes loudness without clipping)
 * 5. Clean fade-in / fade-out envelope (eliminates start/end pops)
 */
export function analyzeAndRefineWav(wavBuffer: Buffer): {
  buffer: Buffer;
  report: AudioAnalysisReport | null;
} {
  const parsed = parseWavHeader(wavBuffer);
  if (
    !parsed ||
    parsed.audioFormat !== 1 ||
    parsed.bitsPerSample !== 16 ||
    parsed.channels < 1 ||
    parsed.channels > 2
  ) {
    return { buffer: wavBuffer, report: null };
  }

  const totalSamples = Math.floor(parsed.dataSize / 2);
  if (totalSamples < 64) {
    return { buffer: wavBuffer, report: null };
  }

  const raw = new Float32Array(totalSamples);
  let sum = 0;
  let peakBefore = 0;
  let sumSqBefore = 0;
  let clippedSamples = 0;

  for (let i = 0; i < totalSamples; i++) {
    const val = wavBuffer.readInt16LE(parsed.dataOffset + i * 2);
    raw[i] = val;
    sum += val;
    const abs = Math.abs(val);
    if (abs > peakBefore) peakBefore = abs;
    if (abs >= 32700) clippedSamples++;
    sumSqBefore += val * val;
  }

  const dcOffset = sum / totalSamples;
  const rmsBefore = Math.sqrt(sumSqBefore / totalSamples);

  // 1. Remove DC offset & gently attenuate a tiny 50Hz-style drift via slow 1-pole tracker
  const work = new Float32Array(totalSamples);
  let dcTracker = dcOffset;
  const dcAlpha = 0.996;
  for (let i = 0; i < totalSamples; i++) {
    const centered = raw[i] - dcOffset;
    dcTracker = dcAlpha * dcTracker + (1 - dcAlpha) * centered;
    work[i] = centered - dcTracker * 0.25;
  }

  // 2. Impulse De-Crackling (per channel)
  let spikesFixed = 0;
  const stride = parsed.channels;
  const localEnvFloor = Math.max(450, rmsBefore * 0.35);

  for (let ch = 0; ch < stride; ch++) {
    for (let i = ch + stride * 2; i < totalSamples - stride * 2; i += stride) {
      const prev2 = work[i - stride * 2];
      const prev1 = work[i - stride];
      const curr = work[i];
      const next1 = work[i + stride];
      const next2 = work[i + stride * 2];

      const neighborAvg = (prev1 + next1) * 0.5;
      const neighborSpread = Math.abs(prev1 - next1) + Math.abs(prev2 - next2) * 0.5;
      const spikeDelta = Math.abs(curr - neighborAvg);

      // Detect isolated sharp discontinuity (crackle/pop) relative to local slope
      if (spikeDelta > Math.max(localEnvFloor, neighborSpread * 2.6)) {
        work[i] = neighborAvg;
        spikesFixed++;
      }
    }
  }

  // 3. Gentle high-frequency anti-harshness smoothing (zero-phase forward+backward blend)
  // Cutoff preserves crisp consonants (up to ~8.5kHz at 24kHz) while removing metallic vocoder hiss
  const smoothCoeff = parsed.sampleRate >= 22000 ? 0.2 : 0.14;
  const smoothed = new Float32Array(totalSamples);

  for (let ch = 0; ch < stride; ch++) {
    let state = work[ch];
    for (let i = ch; i < totalSamples; i += stride) {
      state = state + (1 - smoothCoeff) * (work[i] - state);
      smoothed[i] = state;
    }
    state = smoothed[totalSamples - stride + ch];
    for (let i = totalSamples - stride + ch; i >= ch; i -= stride) {
      state = state + (1 - smoothCoeff) * (smoothed[i] - state);
      // Blend 85% smoothed + 15% detail to retain natural air without raspiness
      smoothed[i] = state * 0.85 + work[i] * 0.15;
    }
  }

  // 4. Soft dynamic leveling (RMS stability) + soft-knee peak limiter
  let sumSqMid = 0;
  let peakMid = 0;
  for (let i = 0; i < totalSamples; i++) {
    const v = smoothed[i];
    sumSqMid += v * v;
    const abs = Math.abs(v);
    if (abs > peakMid) peakMid = abs;
  }

  const rmsMid = Math.sqrt(sumSqMid / totalSamples);
  const targetRms = 4600; // Steady conversational studio loudness (~ -17 dBFS)
  let makeupGain = rmsMid > 120 ? targetRms / rmsMid : 1;
  makeupGain = Math.max(0.65, Math.min(2.6, makeupGain));

  // Prevent makeup gain from pushing peaks excessively hard before soft-limiting
  if (peakMid * makeupGain > 36000) {
    makeupGain = 36000 / peakMid;
  }

  const ceiling = 27500; // -1.5 dBFS headroom so it never clips
  const kneeStart = 21500;

  // 5. Smooth fade-in (15ms) and fade-out (25ms)
  const fadeInSamples = Math.min(Math.floor(parsed.sampleRate * 0.015), Math.floor(totalSamples / (stride * 6)));
  const fadeOutSamples = Math.min(Math.floor(parsed.sampleRate * 0.025), Math.floor(totalSamples / (stride * 4)));

  let peakAfter = 0;
  let sumSqAfter = 0;

  for (let i = 0; i < totalSamples; i++) {
    let v = smoothed[i] * makeupGain;

    // Soft-knee saturation above kneeStart
    const abs = Math.abs(v);
    if (abs > kneeStart) {
      const excess = abs - kneeStart;
      const range = ceiling - kneeStart;
      const compressed = kneeStart + range * Math.tanh(excess / (range * 1.4));
      v = v < 0 ? -compressed : compressed;
    }

    const frameIndex = Math.floor(i / stride);
    const totalFrames = Math.floor(totalSamples / stride);
    if (frameIndex < fadeInSamples && fadeInSamples > 0) {
      const t = frameIndex / fadeInSamples;
      v *= t * t; // smooth quadratic ramp-in
    } else if (frameIndex > totalFrames - fadeOutSamples && fadeOutSamples > 0) {
      const t = Math.max(0, (totalFrames - frameIndex) / fadeOutSamples);
      v *= t * t; // smooth quadratic fade-out
    }

    smoothed[i] = v;
    const finalAbs = Math.abs(v);
    if (finalAbs > peakAfter) peakAfter = finalAbs;
    sumSqAfter += v * v;
  }

  const rmsAfter = Math.sqrt(sumSqAfter / totalSamples);
  const refinedBuffer = buildStandardWav(smoothed, parsed.sampleRate, parsed.channels);

  return {
    buffer: refinedBuffer,
    report: {
      sampleRate: parsed.sampleRate,
      channels: parsed.channels,
      bitsPerSample: parsed.bitsPerSample,
      sampleCount: totalSamples,
      dcOffset: Number(dcOffset.toFixed(2)),
      peakBefore: Math.round(peakBefore),
      rmsBefore: Math.round(rmsBefore),
      clippedSamples,
      spikesFixed,
      peakAfter: Math.round(peakAfter),
      rmsAfter: Math.round(rmsAfter),
    },
  };
}
