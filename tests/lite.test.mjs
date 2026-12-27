import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const lite = require("../lib/lite-core.js");

test("Lite core generates a non-empty 32x32 demo knight frame", () => {
  assert.equal(lite.VERSION, "1.0.2-lite");
  const demo = lite.generateDemoKnightFrame();
  assert.equal(demo.width, 32);
  assert.equal(demo.height, 32);
  assert.equal(demo.data.length, 32 * 32 * 4);
  let opaque = 0;
  for (let i = 3; i < demo.data.length; i += 4) {
    if (demo.data[i] > 0) opaque += 1;
  }
  assert.ok(opaque > 200, `Expected >200 opaque pixels, got ${opaque}`);
});

test("Lite normal baker enforces OpenGL (+Y) vs DirectX (-Y) slope sign", () => {
  const size = 24;
  const rgba = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = x - 11.5;
      const dy = y - 11.5;
      if (dx * dx + dy * dy <= 8 * 8) {
        const p = (y * size + x) * 4;
        rgba[p] = 170;
        rgba[p + 1] = 170;
        rgba[p + 2] = 170;
        rgba[p + 3] = 255;
      }
    }
  }
  const ogl = lite.bakeSingleNormalMap(rgba, size, size, {
    convention: "opengl",
    heightMode: "alpha",
    bevelRadius: 5,
    strength: 5,
  });
  const dx = lite.bakeSingleNormalMap(rgba, size, size, {
    convention: "directx",
    heightMode: "alpha",
    bevelRadius: 5,
    strength: 5,
  });
  const top = (5 * size + 11) * 4;
  assert.ok(ogl.normal[top + 1] > 140);
  assert.ok(dx.normal[top + 1] < 116);
});

test("Lite point-light preview responds to moving light position", () => {
  const demo = lite.generateDemoKnightFrame();
  const baked = lite.bakeSingleNormalMap(demo.data, demo.width, demo.height, { convention: "opengl" });
  const litLeft = lite.renderLitPreview(demo.data, baked.normal, demo.width, demo.height, { x: 0.05, y: 0.5 });
  const litRight = lite.renderLitPreview(demo.data, baked.normal, demo.width, demo.height, { x: 0.95, y: 0.5 });
  let diff = 0;
  for (let i = 0; i < litLeft.length; i += 4) {
    diff += Math.abs(litLeft[i] - litRight[i]);
  }
  assert.ok(diff > 1000, `Expected visible lighting shift, got diff=${diff}`);
});
