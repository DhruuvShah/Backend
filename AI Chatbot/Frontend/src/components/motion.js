const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
export function reveal(element) {
  if (reducedMotion.matches) return;
  element.animate([
    { opacity: 0, transform: "translateY(7px)" },
    { opacity: 1, transform: "translateY(0)" }
  ], { duration: 260, easing: "cubic-bezier(.2,.75,.25,1)" });
}
