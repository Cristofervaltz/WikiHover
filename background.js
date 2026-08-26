/**
 * WikiHover: Background Service Worker (MV3)
 * kachaem kartinki bez cors i csp govna
 */

// slushaem zaprosy ot content scripta
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'FETCH_IMAGE' && request.url) {
    fetchImageAsBase64(request.url)
      .then(dataUrl => sendResponse({ success: true, dataUrl }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true; // derzhim kanal chtoby async otvet ne otvalilsya
  }
});

// kachaem picchu i perevodim v base64
async function fetchImageAsBase64(url) {
  const response = await fetch(url, {
    headers: {
      'Api-User-Agent': 'WikiHoverCards/2.0 (Knowledge Copilot; https://github.com/Cristofervaltz/WikiHover)'
    }
  });

  // poch ne rabotaet esli status ne 200
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const blob = await response.blob();
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  
  const base64 = btoa(binary);
  const mimeType = blob.type || 'image/jpeg';
  return `data:${mimeType};base64,${base64}`;
}
