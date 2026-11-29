/**
 * OriorisQR — Générateur QR Code ISO/IEC 18004 autonome (mode Byte UTF-8, versions 1..10).
 * Aucune dépendance externe. Expose window.OriorisQR.renderSvg(text, size).
 */
(function (rootScope) {
  'use strict';

  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);

  (function initGaloisField() {
    let value = 1;
    for (let i = 0; i < 255; i += 1) {
      GF_EXP[i] = value;
      GF_EXP[i + 255] = value;
      GF_LOG[value] = i;
      value <<= 1;
      if (value & 0x100) value ^= 0x11d;
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function buildRsGenerator(ecCount) {
    let poly = new Uint8Array([1]);
    for (let i = 0; i < ecCount; i += 1) {
      const next = new Uint8Array(poly.length + 1);
      const root = GF_EXP[i];
      for (let j = 0; j < poly.length; j += 1) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], root);
      }
      poly = next;
    }
    return poly;
  }

  function computeRsRemainder(data, ecCount) {
    const gen = buildRsGenerator(ecCount);
    const buffer = new Uint8Array(data.length + ecCount);
    buffer.set(data, 0);
    for (let i = 0; i < data.length; i += 1) {
      const factor = buffer[i];
      if (factor === 0) continue;
      for (let j = 0; j < gen.length; j += 1) {
        buffer[i + j] ^= gfMul(gen[j], factor);
      }
    }
    return buffer.slice(data.length);
  }

  // Table ISO/IEC 18004 : [ecPerBlock, g1Count, g1Data, g2Count, g2Data]
  // Index 1..10 par version
  const EC_TABLES = {
    M: [
      null,
      [10, 1, 16, 0, 0],   // v1: 16 data
      [16, 1, 28, 0, 0],   // v2: 28 data
      [26, 1, 44, 0, 0],   // v3: 44 data
      [18, 2, 32, 0, 0],   // v4: 64 data
      [24, 2, 43, 0, 0],   // v5: 86 data
      [16, 4, 27, 0, 0],   // v6: 108 data (106 bytes)
      [18, 4, 31, 0, 0],   // v7: 124 data
      [22, 2, 38, 2, 39],  // v8: 154 data
      [22, 3, 36, 2, 37],  // v9: 182 data
      [26, 4, 43, 1, 44]   // v10: 216 data (213 bytes)
    ],
    L: [
      null,
      [7, 1, 19, 0, 0],    // v1: 19 data
      [10, 1, 34, 0, 0],   // v2: 34 data
      [15, 1, 55, 0, 0],   // v3: 55 data
      [20, 1, 80, 0, 0],   // v4: 80 data
      [26, 1, 108, 0, 0],  // v5: 108 data
      [18, 2, 68, 0, 0],   // v6: 136 data
      [20, 2, 78, 0, 0],   // v7: 156 data
      [24, 2, 97, 0, 0],   // v8: 194 data
      [30, 2, 116, 0, 0],  // v9: 232 data
      [18, 2, 68, 2, 69]   // v10: 274 data (271 bytes)
    ]
  };

  // Format indicator bits (ISO/IEC 18004 Table 12): M=00 (0), L=01 (1)
  const EC_FORMAT_BITS = { M: 0, L: 1 };

  const ALIGNMENT_COORDS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50]
  ];

  function encodeUtf8Bytes(text) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(text);
    }
    const encoded = unescape(encodeURIComponent(text));
    const bytes = new Uint8Array(encoded.length);
    for (let i = 0; i < encoded.length; i += 1) {
      bytes[i] = encoded.charCodeAt(i);
    }
    return bytes;
  }

  function getTotalDataCodewords(spec) {
    return spec[1] * spec[2] + spec[3] * spec[4];
  }

  function selectVersionAndLevel(byteLength) {
    for (const level of ['M', 'L']) {
      for (let version = 1; version <= 10; version += 1) {
        const spec = EC_TABLES[level][version];
        const totalData = getTotalDataCodewords(spec);
        const countBits = version <= 9 ? 8 : 16;
        const headerBits = 4 + countBits;
        const maxBytes = Math.floor((totalData * 8 - headerBits) / 8);
        if (byteLength <= maxBytes) {
          return { version, level, spec, totalData, countBits };
        }
      }
    }
    throw new RangeError(`OriorisQR: texte trop long (${byteLength} octets, max 271).`);
  }

  function buildDataCodewords(bytes, version, totalData, countBits) {
    const bits = [];
    const pushBits = (val, length) => {
      for (let i = length - 1; i >= 0; i -= 1) {
        bits.push((val >>> i) & 1);
      }
    };

    // Mode Byte: 0100
    pushBits(0b0100, 4);
    pushBits(bytes.length, countBits);
    for (let i = 0; i < bytes.length; i += 1) {
      pushBits(bytes[i], 8);
    }

    const totalBits = totalData * 8;
    const terminatorLen = Math.min(4, totalBits - bits.length);
    for (let i = 0; i < terminatorLen; i += 1) {
      bits.push(0);
    }
    while (bits.length % 8 !== 0) {
      bits.push(0);
    }

    const codewords = new Uint8Array(totalData);
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let b = 0; b < 8; b += 1) {
        byte = (byte << 1) | bits[i + b];
      }
      codewords[i >> 3] = byte;
    }

    const padBytes = [0xec, 0x11];
    let padIdx = 0;
    for (let pos = bits.length >> 3; pos < totalData; pos += 1) {
      codewords[pos] = padBytes[padIdx];
      padIdx ^= 1;
    }

    return codewords;
  }

  function interleaveBlocks(dataCodewords, spec) {
    const [ecPerBlock, g1Count, g1Data, g2Count, g2Data] = spec;
    const blocks = [];
    let offset = 0;

    for (let i = 0; i < g1Count; i += 1) {
      const slice = dataCodewords.slice(offset, offset + g1Data);
      offset += g1Data;
      blocks.push({ data: slice, ec: computeRsRemainder(slice, ecPerBlock) });
    }
    for (let i = 0; i < g2Count; i += 1) {
      const slice = dataCodewords.slice(offset, offset + g2Data);
      offset += g2Data;
      blocks.push({ data: slice, ec: computeRsRemainder(slice, ecPerBlock) });
    }

    const maxDataLen = g2Count > 0 ? Math.max(g1Data, g2Data) : g1Data;
    const result = [];

    for (let col = 0; col < maxDataLen; col += 1) {
      for (let b = 0; b < blocks.length; b += 1) {
        if (col < blocks[b].data.length) {
          result.push(blocks[b].data[col]);
        }
      }
    }

    for (let col = 0; col < ecPerBlock; col += 1) {
      for (let b = 0; b < blocks.length; b += 1) {
        result.push(blocks[b].ec[col]);
      }
    }

    return new Uint8Array(result);
  }

  function createMatrix(size) {
    return Array.from({ length: size }, () => new Int8Array(size).fill(-1));
  }

  function placeFinderWithSeparator(modules, reserved, topRow, leftCol) {
    const size = modules.length;
    for (let dr = -1; dr <= 7; dr += 1) {
      const r = topRow + dr;
      if (r < 0 || r >= size) continue;
      for (let dc = -1; dc <= 7; dc += 1) {
        const c = leftCol + dc;
        if (c < 0 || c >= size) continue;
        let dark = 0;
        if (dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6) {
          const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const isCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          dark = isBorder || isCenter ? 1 : 0;
        }
        modules[r][c] = dark;
        reserved[r][c] = 1;
      }
    }
  }

  function placeAlignmentPattern(modules, reserved, centerR, centerC) {
    for (let dr = -2; dr <= 2; dr += 1) {
      for (let dc = -2; dc <= 2; dc += 1) {
        const isBorder = Math.abs(dr) === 2 || Math.abs(dc) === 2;
        const isCenter = dr === 0 && dc === 0;
        modules[centerR + dr][centerC + dc] = isBorder || isCenter ? 1 : 0;
        reserved[centerR + dr][centerC + dc] = 1;
      }
    }
  }

  function placeFunctionPatterns(modules, reserved, version) {
    const size = modules.length;

    // 3 Finder patterns + 1-module white separators
    placeFinderWithSeparator(modules, reserved, 0, 0);
    placeFinderWithSeparator(modules, reserved, 0, size - 7);
    placeFinderWithSeparator(modules, reserved, size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i += 1) {
      const bit = i % 2 === 0 ? 1 : 0;
      if (!reserved[6][i]) {
        modules[6][i] = bit;
        reserved[6][i] = 1;
      }
      if (!reserved[i][6]) {
        modules[i][6] = bit;
        reserved[i][6] = 1;
      }
    }

    // Alignment patterns
    const coords = ALIGNMENT_COORDS[version];
    for (let i = 0; i < coords.length; i += 1) {
      for (let j = 0; j < coords.length; j += 1) {
        const r = coords[i];
        const c = coords[j];
        if (reserved[r][c]) continue;
        placeAlignmentPattern(modules, reserved, r, c);
      }
    }

    // Dark module (4V + 9, 8)
    modules[size - 8][8] = 1;
    reserved[size - 8][8] = 1;

    // Reserve Format Information slots
    for (let i = 0; i < 9; i += 1) {
      if (i !== 6) {
        reserved[8][i] = 1;
        reserved[i][8] = 1;
      }
    }
    for (let i = size - 8; i < size; i += 1) {
      reserved[8][i] = 1;
    }
    for (let i = size - 7; i < size; i += 1) {
      reserved[i][8] = 1;
    }

    // Version Information (>= 7)
    if (version >= 7) {
      const vBits = computeVersionBits(version);
      for (let i = 0; i < 18; i += 1) {
        const bit = (vBits >>> i) & 1;
        const a = Math.floor(i / 3);
        const b = i % 3;
        modules[size - 11 + b][a] = bit;
        reserved[size - 11 + b][a] = 1;
        modules[a][size - 11 + b] = bit;
        reserved[a][size - 11 + b] = 1;
      }
    }
  }

  function computeBchRemainder(value, poly, dataBits, totalBits) {
    const polyDegree = totalBits - dataBits;
    let reg = value << polyDegree;
    const msbMask = 1 << totalBits;
    for (let i = totalBits - 1; i >= polyDegree; i -= 1) {
      if (reg & (1 << i)) {
        reg ^= poly << (i - polyDegree);
      }
    }
    return ((value << polyDegree) | reg) & (msbMask - 1);
  }

  function computeFormatBits(level, maskId) {
    const data5 = (EC_FORMAT_BITS[level] << 3) | maskId;
    const raw15 = computeBchRemainder(data5, 0x537, 5, 15);
    return raw15 ^ 0x5412;
  }

  function computeVersionBits(version) {
    return computeBchRemainder(version, 0x1f25, 6, 18);
  }

  function writeFormatBits(modules, level, maskId) {
    const size = modules.length;
    const fmt = computeFormatBits(level, maskId);

    for (let i = 0; i <= 5; i += 1) {
      const bit = (fmt >>> (14 - i)) & 1;
      modules[8][i] = bit;
    }
    modules[8][7] = (fmt >>> 8) & 1;
    modules[8][8] = (fmt >>> 7) & 1;
    modules[7][8] = (fmt >>> 6) & 1;
    for (let i = 0; i <= 5; i += 1) {
      modules[5 - i][8] = (fmt >>> (5 - i)) & 1;
    }

    for (let i = 0; i < 7; i += 1) {
      modules[size - 1 - i][8] = (fmt >>> (14 - i)) & 1;
    }
    for (let i = 0; i < 8; i += 1) {
      modules[8][size - 8 + i] = (fmt >>> (7 - i)) & 1;
    }
  }

  function placeDataBits(modules, reserved, finalCodewords) {
    const size = modules.length;
    const totalBits = finalCodewords.length * 8;
    let bitIndex = 0;
    let col = size - 1;
    let dir = -1;

    while (col > 0) {
      if (col === 6) col -= 1;
      for (let step = 0; step < size; step += 1) {
        const row = dir === -1 ? size - 1 - step : step;
        for (let dc = 0; dc < 2; dc += 1) {
          const c = col - dc;
          if (!reserved[row][c]) {
            let bit = 0;
            if (bitIndex < totalBits) {
              bit = (finalCodewords[bitIndex >> 3] >>> (7 - (bitIndex & 7))) & 1;
              bitIndex += 1;
            }
            modules[row][c] = bit;
          }
        }
      }
      dir = -dir;
      col -= 2;
    }
  }

  const MASK_FNS = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (_, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
  ];

  function cloneAndApplyMask(baseModules, reserved, level, maskId) {
    const size = baseModules.length;
    const fn = MASK_FNS[maskId];
    const masked = baseModules.map((row, r) => {
      const copy = new Int8Array(row);
      for (let c = 0; c < size; c += 1) {
        if (!reserved[r][c] && fn(r, c)) {
          copy[c] ^= 1;
        }
      }
      return copy;
    });
    writeFormatBits(masked, level, maskId);
    return masked;
  }

  function scorePenalty(modules) {
    const size = modules.length;
    let penalty = 0;

    // 1. 5+ modules consécutifs de même couleur (lignes & colonnes)
    for (let r = 0; r < size; r += 1) {
      let runColor = modules[r][0];
      let runLen = 1;
      for (let c = 1; c < size; c += 1) {
        if (modules[r][c] === runColor) {
          runLen += 1;
        } else {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runColor = modules[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }

    for (let c = 0; c < size; c += 1) {
      let runColor = modules[0][c];
      let runLen = 1;
      for (let r = 1; r < size; r += 1) {
        if (modules[r][c] === runColor) {
          runLen += 1;
        } else {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runColor = modules[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }

    // 2. Blocs 2x2 de même couleur
    for (let r = 0; r < size - 1; r += 1) {
      for (let c = 0; c < size - 1; c += 1) {
        const v = modules[r][c];
        if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
          penalty += 3;
        }
      }
    }

    // 3. Motifs type finder (1:1:3:1:1 + 4 blancs)
    const matchFinderRun = (getVal, limit) => {
      let count = 0;
      for (let i = 0; i <= limit - 11; i += 1) {
        const p1 =
          getVal(i) === 1 && getVal(i + 1) === 0 && getVal(i + 2) === 1 &&
          getVal(i + 3) === 1 && getVal(i + 4) === 1 && getVal(i + 5) === 0 &&
          getVal(i + 6) === 1 && getVal(i + 7) === 0 && getVal(i + 8) === 0 &&
          getVal(i + 9) === 0 && getVal(i + 10) === 0;
        const p2 =
          getVal(i) === 0 && getVal(i + 1) === 0 && getVal(i + 2) === 0 &&
          getVal(i + 3) === 0 && getVal(i + 4) === 1 && getVal(i + 5) === 0 &&
          getVal(i + 6) === 1 && getVal(i + 7) === 1 && getVal(i + 8) === 1 &&
          getVal(i + 9) === 0 && getVal(i + 10) === 1;
        if (p1 || p2) count += 1;
      }
      return count * 40;
    };

    for (let r = 0; r < size; r += 1) {
      penalty += matchFinderRun((i) => modules[r][i], size);
    }
    for (let c = 0; c < size; c += 1) {
      penalty += matchFinderRun((i) => modules[i][c], size);
    }

    // 4. Ratio modules sombres / total
    let darkCount = 0;
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (modules[r][c] === 1) darkCount += 1;
      }
    }
    const percent = (darkCount * 100) / (size * size);
    const prev5 = Math.floor(Math.abs(Math.floor(percent / 5) * 5 - 50) / 5);
    const next5 = Math.floor(Math.abs(Math.ceil(percent / 5) * 5 - 50) / 5);
    penalty += Math.min(prev5, next5) * 10;

    return penalty;
  }

  function encodeMatrix(text) {
    const inputText = String(text == null ? '' : text);
    const bytes = encodeUtf8Bytes(inputText);
    const { version, level, spec, totalData, countBits } = selectVersionAndLevel(bytes.length);
    const dataCodewords = buildDataCodewords(bytes, version, totalData, countBits);
    const finalCodewords = interleaveBlocks(dataCodewords, spec);

    const size = 4 * version + 17;
    const baseModules = createMatrix(size);
    const reserved = createMatrix(size).map((row) => row.fill(0));

    placeFunctionPatterns(baseModules, reserved, version);
    placeDataBits(baseModules, reserved, finalCodewords);

    let bestMask = 0;
    let bestScore = Infinity;
    let bestMatrix = null;

    for (let maskId = 0; maskId < 8; maskId += 1) {
      const candidate = cloneAndApplyMask(baseModules, reserved, level, maskId);
      const score = scorePenalty(candidate);
      if (score < bestScore) {
        bestScore = score;
        bestMask = maskId;
        bestMatrix = candidate;
      }
    }

    return {
      version,
      level,
      mask: bestMask,
      size,
      modules: bestMatrix
    };
  }

  function renderSvg(text, size = 148) {
    const pixelSize = Math.max(64, Number(size) || 148);
    const qr = encodeMatrix(text);
    const quietZone = 4;
    const totalModules = qr.size + quietZone * 2;
    const paths = [];

    for (let r = 0; r < qr.size; r += 1) {
      let c = 0;
      while (c < qr.size) {
        if (qr.modules[r][c] === 1) {
          const start = c;
          while (c < qr.size && qr.modules[r][c] === 1) {
            c += 1;
          }
          const runLen = c - start;
          paths.push(`M${start + quietZone},${r + quietZone}h${runLen}v1h-${runLen}z`);
        } else {
          c += 1;
        }
      }
    }

    const safeLabel = String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalModules} ${totalModules}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges" role="img" aria-label="QR code vers ${safeLabel}">`,
      `<rect width="${totalModules}" height="${totalModules}" fill="#ffffff"/>`,
      `<path fill="#0f172a" d="${paths.join('')}"/>`,
      '</svg>'
    ].join('');
  }

  const api = { renderSvg, encodeMatrix };

  if (typeof window !== 'undefined') {
    window.OriorisQR = api;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.OriorisQR = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
