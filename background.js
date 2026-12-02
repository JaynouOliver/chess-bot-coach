let creating;

async function ensureEngine() {
  if (await chrome.offscreen.hasDocument()) return;
  creating ??= chrome.offscreen
    .createDocument({
      url: 'engine.html',
      reasons: ['WORKERS'],
      justification: 'Runs the Stockfish WebAssembly engine in worker threads.',
    })
    .finally(() => {
      creating = undefined;
    });
  await creating;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.target !== 'background') return undefined;
  ensureEngine()
    .then(() => chrome.runtime.sendMessage({ ...message, target: 'engine' }))
    .then(sendResponse, (error) => sendResponse({ error: String(error) }));
  return true;
});
