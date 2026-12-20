import { useId, useMemo } from "react";

// Red and green encode the horizontal and vertical sampling offsets.
// The outer band bends more sharply than the center of the lens.
function lensMap() {
  const canvas = document.createElement("canvas");
  const size = 256;
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  const pixels = context.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5) / size * 2 - 1;
      const dy = (y + 0.5) / size * 2 - 1;
      const radius = Math.min(1, Math.hypot(dx, dy));
      const bend = 35 + 90 * radius ** 12;
      const offset = (y * size + x) * 4;
      pixels.data[offset] = 128 - dx * bend;
      pixels.data[offset + 1] = 128 - dy * bend;
      pixels.data[offset + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  return canvas.toDataURL();
}

export default function Telephone() {
  const id = useId();
  const map = useMemo(() => lensMap(), []);

  function moveLens(event) {
    if (event.pointerType === "touch") return;
    const frame = event.currentTarget;
    const rect = frame.getBoundingClientRect();
    const position = fraction => Math.min(87, Math.max(13, fraction * 100)) + "%";
    frame.style.setProperty("--x", position((event.clientX - rect.left) / rect.width));
    frame.style.setProperty("--y", position((event.clientY - rect.top) / rect.height));
  }

  return <figure className="telephone" onPointerMove={moveLens}>
    <img className="product-image" src="/telephone.png" alt="Yellow rotary telephone" />
    <svg width="0" height="0" aria-hidden="true">
      <defs>
        <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feImage href={map} width="100%" height="100%" preserveAspectRatio="none" result="lens" />
          <feDisplacementMap in="SourceGraphic" in2="lens" scale="33" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
    <div className="lens" aria-hidden="true">
      <div className="refraction" style={{ filter: "url(#" + id + ")" }} />
    </div>
  </figure>;
}
