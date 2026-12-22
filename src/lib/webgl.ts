/** Can this browser draw? The context is given back at once: there are only a few. */
export function webgl() {
  const probe = document.createElement("canvas").getContext("webgl2");
  probe?.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(probe);
}
