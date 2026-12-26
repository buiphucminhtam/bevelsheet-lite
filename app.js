(function () {
  "use strict";

  const Core = window.SpriteForgeLiteCore;
  if (!Core) throw new Error("SpriteForgeLiteCore failed to load.");

  const $ = (id) => document.getElementById(id);
  const state = {
    name: "knight-demo",
    width: 0,
    height: 0,
    rgba: null,
    baked: null,
    lightX: 0.30,
    lightY: 0.24,
    dragging: false,
  };

  function showStatus(msg, isError) {
    const el = $("status-banner");
    if (!msg) {
      el.hidden = true;
      el.textContent = "";
      return;
    }
    el.hidden = false;
    el.textContent = msg;
    el.className = isError ? "status-banner is-error" : "status-banner";
  }

  function drawScaled(canvas, rgba, w, h, targetMax) {
    const scale = Math.max(1, Math.min(7, Math.floor(targetMax / Math.max(w, h))));
    canvas.width = w * scale;
    canvas.height = h * scale;
    const tmp = document.createElement("canvas");
    tmp.width = w;
    tmp.height = h;
    tmp.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(rgba), w, h), 0, 0);
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(tmp, 0, 0, canvas.width, canvas.height);
    return ctx;
  }

  function renderLit() {
    if (!state.rgba || !state.baked) return;
    const conv = $("convention").value;
    const lit = Core.renderLitPreview(state.rgba, state.baked.normal, state.width, state.height, {
      x: state.lightX,
      y: state.lightY,
      z: 0.35,
      convention: conv,
    });
    const canvas = $("canvas-lit");
    const ctx = drawScaled(canvas, lit, state.width, state.height, 224);
    const lx = Math.round(state.lightX * canvas.width);
    const ly = Math.round(state.lightY * canvas.height);
    ctx.save();
    ctx.strokeStyle = "#e5923c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(lx, ly, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx - 11, ly);
    ctx.lineTo(lx + 11, ly);
    ctx.moveTo(lx, ly - 11);
    ctx.lineTo(lx, ly + 11);
    ctx.stroke();
    ctx.restore();

    $("light-readout").textContent = `Light: x=${state.lightX.toFixed(2)}, y=${state.lightY.toFixed(2)}`;
    $("conv-readout").textContent = conv === "opengl" ? "OpenGL (+Y Up)" : "DirectX (-Y Up)";
  }

  function runBake() {
    const has = Boolean(state.rgba && state.width > 0 && state.height > 0);
    $("empty-state").hidden = has;
    $("stage-ready").hidden = !has;
    $("btn-download").disabled = !has;
    if (!has) {
      $("source-meta").textContent = "No sprite loaded.";
      return;
    }

    const opts = {
      convention: $("convention").value,
      heightMode: $("height-mode").value,
      strength: parseFloat($("strength").value) || 4.5,
      bevelRadius: parseInt($("bevel").value, 10) || 5,
      smoothPasses: parseInt($("smooth").value, 10) || 1,
    };
    $("strength-val").textContent = opts.strength.toFixed(1);
    $("bevel-val").textContent = String(opts.bevelRadius);
    $("smooth-val").textContent = String(opts.smoothPasses);

    state.baked = Core.bakeSingleNormalMap(state.rgba, state.width, state.height, opts);
    $("source-meta").textContent = `${state.name}.png (${state.width}x${state.height}px)`;
    $("dim-readout").textContent = `${state.width}x${state.height}`;
    drawScaled($("canvas-normal"), state.baked.normal, state.width, state.height, 224);
    renderLit();
  }

  function loadDemo() {
    const demo = Core.generateDemoKnightFrame();
    state.name = "knight-demo";
    state.width = demo.width;
    state.height = demo.height;
    state.rgba = demo.data;
    showStatus("");
    runBake();
  }

  function loadFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      showStatus("Please select a PNG, WebP, GIF, or BMP sprite image.", true);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => showStatus("Could not decode image file.", true);
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0);
        state.name = file.name.replace(/\.[^.]+$/, "");
        state.width = c.width;
        state.height = c.height;
        state.rgba = new Uint8ClampedArray(ctx.getImageData(0, 0, c.width, c.height).data);
        showStatus(`Loaded ${file.name} (${c.width}x${c.height}px).`, false);
        runBake();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  const dropzone = $("dropzone");
  const fileInput = $("file-input");
  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("drag-over");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("drag-over"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("drag-over");
    if (e.dataTransfer && e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]);
  });
  fileInput.addEventListener("change", () => {
    if (fileInput.files && fileInput.files[0]) {
      loadFile(fileInput.files[0]);
      fileInput.value = "";
    }
  });

  ["convention", "height-mode", "strength", "bevel", "smooth"].forEach((id) => {
    $(id).addEventListener("input", runBake);
  });

  $("btn-demo").addEventListener("click", loadDemo);
  $("btn-empty-demo").addEventListener("click", loadDemo);
  $("btn-clear").addEventListener("click", () => {
    state.rgba = null;
    state.baked = null;
    state.width = 0;
    state.height = 0;
    runBake();
  });
  $("btn-reset-light").addEventListener("click", () => {
    state.lightX = 0.30;
    state.lightY = 0.24;
    renderLit();
  });

  const litCanvas = $("canvas-lit");
  function moveLight(ev) {
    const r = litCanvas.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    state.lightX = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
    state.lightY = Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height));
    renderLit();
  }
  litCanvas.addEventListener("pointerdown", (ev) => {
    state.dragging = true;
    litCanvas.setPointerCapture(ev.pointerId);
    moveLight(ev);
  });
  litCanvas.addEventListener("pointermove", (ev) => {
    if (state.dragging) moveLight(ev);
  });
  litCanvas.addEventListener("pointerup", () => {
    state.dragging = false;
  });

  $("btn-download").addEventListener("click", () => {
    if (!state.baked) return;
    const c = document.createElement("canvas");
    c.width = state.width;
    c.height = state.height;
    c.getContext("2d").putImageData(
      new ImageData(new Uint8ClampedArray(state.baked.normal), state.width, state.height),
      0,
      0,
    );
    const a = document.createElement("a");
    a.download = `${state.name}_normal.png`;
    a.href = c.toDataURL("image/png");
    document.body.appendChild(a);
    a.click();
    a.remove();
  });

  function openStore(which) {
    const links = window.SPRITEFORGE_LINKS || {};
    const url = which === "itch" ? links.itchUrl : links.payhipUrl || links.itchUrl;
    if (url && /^https?:\/\//i.test(url)) {
      window.open(url, "_blank", "noopener,noreferrer");
    } else {
      $("upgrade-dialog").showModal();
    }
  }

  $("btn-full-top").addEventListener("click", () => openStore("payhip"));
  $("btn-full-payhip").addEventListener("click", () => openStore("payhip"));
  $("btn-full-itch").hidden = !(window.SPRITEFORGE_LINKS || {}).itchUrl;
  $("btn-full-itch").addEventListener("click", () => openStore("itch"));
  $("btn-close-dialog").addEventListener("click", () => $("upgrade-dialog").close());

  loadDemo();
})();
