"use strict";

export function paintWave() {
  const wave = document.querySelector("#wave");
  const ctx = wave.getContext("2d");
  ctx.clearRect(0, 0, wave.width, wave.height);
  ctx.fillStyle = getComputedStyle(wave).getPropertyValue("--ink").trim();
  for (let i = -33; i <= 33; i++) {
    const x = i / 33;
    const height = Math.round(9 * (1 - Math.abs(x)) * (.19 + .81 * Math.cos(9*x)**2));
    for (let j = -height; j <= height; j++) {
      ctx.beginPath();
      ctx.arc(300 + i*9, 90 + j*9, 3.6 - 1.6*Math.abs(x), 0, Math.PI*2);
      ctx.fill();
    }
  }
}

// Bend a synchronized copy of the icon track inside the moving glass.
// Red and green encode offsets from the lens center in the two axes.
export function mountLens() {
  const lens = document.querySelector(".lens");
  const copy = document.querySelector(".track").cloneNode(true);
  const canvas = document.createElement("canvas");
  const size = canvas.width = canvas.height = 96;
  const ctx = canvas.getContext("2d");
  const map = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + .5) / size * 2 - 1;
      const dy = (y + .5) / size * 2 - 1;
      const radius = Math.min(1, Math.hypot(dx, dy));
      const bend = 32 + 88 * radius ** 4;
      map.data.set([128 - dx*bend, 128 - dy*bend, 0, 255], 4*(y*size+x));
    }
  }
  ctx.putImageData(map, 0, 0);
  const filter = document.createElementNS("http://www.w3.org/2000/svg","svg");
  filter.setAttribute("width", "0");
  filter.setAttribute("height", "0");
  filter.style.position = "absolute";
  filter.innerHTML = `<defs><filter id="refraction" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feImage href="${canvas.toDataURL()}" preserveAspectRatio="none" result="map"/>
    <feDisplacementMap in="SourceGraphic" in2="map" scale="14" xChannelSelector="R" yChannelSelector="G"/>
  </filter></defs>`;
  const layer = document.createElement("span");
  layer.append(copy);
  lens.append(filter, layer);
  return () => lens.replaceChildren();
}
