import { useLayoutEffect, useRef, useState } from "react";

// Encode the inward normal of a rounded rectangle in red and green.
// Only the rim bends the scenery. Text and controls stay on a separate layer.
function displacement(w, h, r) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const pixels = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx =
        Math.max(0, Math.abs(x - w / 2) - w / 2 + r) * Math.sign(x - w / 2);
      const dy =
        Math.max(0, Math.abs(y - h / 2) - h / 2 + r) * Math.sign(y - h / 2);
      const distance = Math.hypot(dx, dy);
      const strength =
        (125 * Math.max(0, 1 - (r - distance) / 16) ** 2) / (distance || 1);
      const i = (y * w + x) * 4;
      pixels.data[i] = 128 - dx * strength;
      pixels.data[i + 1] = 128 - dy * strength;
      pixels.data[i + 3] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
  return canvas.toDataURL();
}

export default function Lens() {
  const ref = useRef();
  const [lens, setLens] = useState();
  useLayoutEffect(() => {
    const el = ref.current;
    const update = () => {
      const box = el.getBoundingClientRect();
      const w = el.clientWidth,
        h = el.clientHeight;
      setLens({
        id: "rim-" + w + "-" + h,
        map: displacement(w, h, parseFloat(getComputedStyle(el).borderRadius)),
        size: document.documentElement.clientWidth + "px " + innerHeight + "px",
        position: -box.left + "px " + -box.top + "px",
      });
    };
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);
  return (
    <div className="lens" ref={ref} aria-hidden="true">
      {lens && (
        <>
          <svg width="0" height="0">
            <defs>
              <filter
                id={lens.id}
                x="0"
                y="0"
                width="100%"
                height="100%"
                colorInterpolationFilters="sRGB"
              >
                <feImage
                  href={lens.map}
                  width="100%"
                  height="100%"
                  preserveAspectRatio="none"
                  result="map"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="map"
                  scale="40"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            </defs>
          </svg>
          <div
            style={{
              backgroundSize: lens.size,
              backgroundPosition: lens.position,
              filter: "url(#" + lens.id + ")",
            }}
          />
        </>
      )}
    </div>
  );
}
