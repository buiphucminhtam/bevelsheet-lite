/**
 * SpriteForge Lite - Core Single-Sprite 2D Normal Map Baker (v1.0.0)
 * MIT Licensed open-source Lite edition. Zero external dependencies.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.SpriteForgeLiteCore = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const VERSION = "1.0.0-lite";

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function computeDistanceField(rgba, w, h, alphaThreshold) {
    const INF = 1e6;
    const dist = new Float32Array(w * h);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const a = rgba[(y * w + x) * 4 + 3];
        if (a <= alphaThreshold) {
          dist[y * w + x] = 0;
        } else if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
          dist[y * w + x] = 1;
        } else {
          dist[y * w + x] = INF;
        }
      }
    }
    const SQRT2 = 1.41421356;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = y * w + x;
        let d = dist[i];
        if (d === 0) continue;
        if (x > 0) d = Math.min(d, dist[i - 1] + 1);
        if (y > 0) d = Math.min(d, dist[i - w] + 1);
        if (x > 0 && y > 0) d = Math.min(d, dist[i - w - 1] + SQRT2);
        if (x < w - 1 && y > 0) d = Math.min(d, dist[i - w + 1] + SQRT2);
        dist[i] = d;
      }
    }
    for (let y = h - 1; y >= 0; y -= 1) {
      for (let x = w - 1; x >= 0; x -= 1) {
        const i = y * w + x;
        let d = dist[i];
        if (d === 0) continue;
        if (x < w - 1) d = Math.min(d, dist[i + 1] + 1);
        if (y < h - 1) d = Math.min(d, dist[i + w] + 1);
        if (x < w - 1 && y < h - 1) d = Math.min(d, dist[i + w + 1] + SQRT2);
        if (x > 0 && y < h - 1) d = Math.min(d, dist[i + w - 1] + SQRT2);
        dist[i] = d;
      }
    }
    return dist;
  }

  /**
   * Bakes a 2D Normal Map for a single RGBA sprite image.
   */
  function bakeSingleNormalMap(rgba, width, height, options = {}) {
    if (!rgba || rgba.length !== width * height * 4) {
      throw new Error("RGBA length must equal width * height * 4.");
    }
    const strength = clamp(Number(options.strength ?? 4.5), 0.1, 20.0);
    const bevelRadius = clamp(Number(options.bevelRadius ?? 5), 1, 32);
    const smoothPasses = clamp(Math.floor(Number(options.smoothPasses ?? 1)), 0, 6);
    const heightMode = options.heightMode || "combined";
    const convention = options.convention === "directx" ? "directx" : "opengl";
    const alphaThreshold = 16;

    const dist = computeDistanceField(rgba, width, height, alphaThreshold);
    let hField = new Float32Array(width * height);
    const mask = new Uint8Array(width * height);

    for (let i = 0; i < width * height; i += 1) {
      const p = i * 4;
      if (rgba[p + 3] <= alphaThreshold) continue;
      mask[i] = 1;
      const luma = (0.2126 * rgba[p] + 0.7152 * rgba[p + 1] + 0.0722 * rgba[p + 2]) / 255;
      const bevel = smoothstep(0, bevelRadius, dist[i]);
      if (heightMode === "alpha") hField[i] = bevel;
      else if (heightMode === "luminance") hField[i] = luma;
      else hField[i] = bevel * 0.68 + luma * 0.32;
    }

    for (let pass = 0; pass < smoothPasses; pass += 1) {
      const next = new Float32Array(width * height);
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const i = y * width + x;
          if (!mask[i]) continue;
          let sum = 0;
          let wSum = 0;
          for (let ky = -1; ky <= 1; ky += 1) {
            const ny = y + ky;
            if (ny < 0 || ny >= height) continue;
            for (let kx = -1; kx <= 1; kx += 1) {
              const nx = x + kx;
              if (nx < 0 || nx >= width) continue;
              const weight = kx === 0 && ky === 0 ? 4 : kx === 0 || ky === 0 ? 2 : 1;
              sum += hField[ny * width + nx] * weight;
              wSum += weight;
            }
          }
          next[i] = wSum > 0 ? sum / wSum : hField[i];
        }
      }
      hField = next;
    }

    const normal = new Uint8ClampedArray(width * height * 4);
    const ySign = convention === "opengl" ? 1 : -1;
    const sampleH = (x, y) => hField[clamp(y, 0, height - 1) * width + clamp(x, 0, width - 1)];

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = y * width + x;
        const p = i * 4;
        if (!mask[i]) {
          normal[p] = 128;
          normal[p + 1] = 128;
          normal[p + 2] = 255;
          normal[p + 3] = 0;
          continue;
        }
        const tl = sampleH(x - 1, y - 1);
        const t = sampleH(x, y - 1);
        const tr = sampleH(x + 1, y - 1);
        const l = sampleH(x - 1, y);
        const r = sampleH(x + 1, y);
        const bl = sampleH(x - 1, y + 1);
        const b = sampleH(x, y + 1);
        const br = sampleH(x + 1, y + 1);

        const dHdx = (tr + 2 * r + br - (tl + 2 * l + bl)) * 0.125;
        const dHdy = (bl + 2 * b + br - (tl + 2 * t + tr)) * 0.125;
        let nx = -dHdx * strength;
        let ny = ySign * dHdy * strength;
        let nz = 1.0;
        const inv = 1 / Math.hypot(nx, ny, nz);
        nx *= inv;
        ny *= inv;
        nz *= inv;

        normal[p] = clamp(Math.round((nx * 0.5 + 0.5) * 255), 0, 255);
        normal[p + 1] = clamp(Math.round((ny * 0.5 + 0.5) * 255), 0, 255);
        normal[p + 2] = clamp(Math.round((nz * 0.5 + 0.5) * 255), 0, 255);
        normal[p + 3] = rgba[p + 3];
      }
    }

    return { width, height, convention, normal };
  }

  function renderLitPreview(albedo, normal, width, height, light = {}) {
    const out = new Uint8ClampedArray(width * height * 4);
    const lx = Number(light.x ?? 0.3);
    const ly = Number(light.y ?? 0.24);
    const lz = Number(light.z ?? 0.35);
    const ambient = 0.25;
    const gain = 1.3;
    const convention = light.convention === "directx" ? "directx" : "opengl";

    for (let y = 0; y < height; y += 1) {
      const v = (y + 0.5) / height;
      for (let x = 0; x < width; x += 1) {
        const u = (x + 0.5) / width;
        const p = (y * width + x) * 4;
        const a = albedo[p + 3];
        if (a === 0) continue;
        const nx = (normal[p] / 255) * 2 - 1;
        const rawNy = (normal[p + 1] / 255) * 2 - 1;
        const ny = convention === "opengl" ? rawNy : -rawNy;
        const nz = (normal[p + 2] / 255) * 2 - 1;

        const dx = lx - u;
        const dy = v - ly;
        const inv = 1 / Math.hypot(dx, dy, lz);
        const ndotl = Math.max(0, nx * dx * inv + ny * dy * inv + nz * lz * inv);

        const factor = ambient + ndotl * gain;
        out[p] = clamp(Math.round(albedo[p] * factor), 0, 255);
        out[p + 1] = clamp(Math.round(albedo[p + 1] * factor * 0.96), 0, 255);
        out[p + 2] = clamp(Math.round(albedo[p + 2] * factor * 0.88), 0, 255);
        out[p + 3] = a;
      }
    }
    return out;
  }

  function generateDemoKnightFrame() {
    const w = 32;
    const h = 32;
    const data = new Uint8ClampedArray(w * h * 4);
    const pal = {
      outline: [24, 28, 38, 255],
      steelDark: [74, 88, 108, 255],
      steelMid: [130, 149, 174, 255],
      steelHi: [204, 219, 236, 255],
      visor: [35, 42, 56, 255],
      plumeDark: [158, 54, 42, 255],
      plumeHi: [228, 108, 66, 255],
      goldDark: [164, 118, 42, 255],
      goldHi: [242, 198, 92, 255],
      cloak: [52, 92, 126, 255],
      cloakHi: [88, 140, 176, 255],
      boot: [78, 52, 38, 255],
      blade: [218, 228, 240, 255],
    };
    const setPx = (x, y, c) => {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const p = (y * w + x) * 4;
      data[p] = c[0];
      data[p + 1] = c[1];
      data[p + 2] = c[2];
      data[p + 3] = c[3];
    };
    const fill = (x, y, rw, rh, c) => {
      for (let yy = y; yy < y + rh; yy += 1) {
        for (let xx = x; xx < x + rw; xx += 1) setPx(xx, yy, c);
      }
    };
    fill(9, 4, 4, 3, pal.plumeDark);
    fill(10, 3, 4, 2, pal.plumeHi);
    fill(9, 13, 5, 10, pal.cloak);
    fill(10, 14, 2, 7, pal.cloakHi);
    fill(12, 6, 8, 8, pal.steelMid);
    fill(13, 5, 6, 1, pal.steelHi);
    fill(13, 6, 4, 2, pal.steelHi);
    fill(18, 8, 2, 5, pal.steelDark);
    fill(14, 9, 6, 2, pal.visor);
    fill(13, 12, 6, 1, pal.goldHi);
    fill(11, 14, 10, 9, pal.steelMid);
    fill(12, 14, 5, 3, pal.steelHi);
    fill(18, 16, 3, 6, pal.steelDark);
    fill(11, 21, 10, 2, pal.goldDark);
    fill(15, 21, 3, 2, pal.goldHi);
    fill(7, 16, 5, 7, pal.steelDark);
    fill(8, 17, 3, 5, pal.goldHi);
    fill(9, 18, 1, 3, pal.plumeHi);
    fill(21, 17, 3, 4, pal.steelMid);
    fill(23, 18, 3, 2, pal.goldHi);
    fill(24, 11, 2, 7, pal.blade);
    setPx(25, 10, pal.steelHi);
    fill(12, 23, 3, 4, pal.steelDark);
    fill(12, 26, 4, 2, pal.boot);
    fill(17, 24, 3, 4, pal.steelDark);
    fill(17, 27, 4, 2, pal.boot);

    const copy = new Uint8ClampedArray(w * h);
    for (let i = 0; i < w * h; i += 1) copy[i] = data[i * 4 + 3] > 0 ? 1 : 0;
    for (let y = 1; y < h - 1; y += 1) {
      for (let x = 1; x < w - 1; x += 1) {
        if (copy[y * w + x]) continue;
        if (copy[y * w + x - 1] || copy[y * w + x + 1] || copy[(y - 1) * w + x] || copy[(y + 1) * w + x]) {
          setPx(x, y, pal.outline);
        }
      }
    }
    return { width: w, height: h, data };
  }

  return {
    VERSION,
    bakeSingleNormalMap,
    renderLitPreview,
    generateDemoKnightFrame,
  };
});
