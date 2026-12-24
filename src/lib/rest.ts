/** The next turn of the browser's own loop. A message comes sooner than a timer, which waits four milliseconds. */
export const turn = () =>
  new Promise<void>((done) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => { port1.close(); done(); };
    port2.postMessage(0);
  });

/** Long work a little at a time: wait for the answer between two pieces of it, and the page gets its turn whenever the last one was a while ago. */
export function rests() {
  let since = performance.now();
  return async () => {
    if (performance.now() - since < 9) return;
    await turn();
    since = performance.now();
  };
}
