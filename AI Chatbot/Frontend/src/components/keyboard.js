export function submitOnEnter(e) {
  if (e.key !== "Enter" || e.shiftKey || e.nativeEvent?.isComposing || e.isComposing || e.keyCode === 229) return;
  e.preventDefault();
  if (!e.repeat) e.currentTarget.form.requestSubmit();
}
