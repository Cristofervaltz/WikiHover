/**
 * WikiHover: Background Service Worker (MV3)
 * kachaem kartinki bez cors i csp govna
 */

// proverka chto url ukazyyvaet na wiki a ne na levyi sait
function isAllowedImageUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:'
      && (parsed.hostname.endsWith('.wikipedia.org')
       || parsed.hostname.endsWith('.wikimedia.org'));
  } catch {
    return false;
  }
}

// slushaem zaprosy ot content scripta
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'FETCH_IMAGE' && request.url) {
    // ne kachaem esli url ne s wiki — chtob ne stat otkrytym cors proksi
    if (!isAllowedImageUrl(request.url)) {
      sendResponse({ success: false, error: 'Blocked: ne-wiki URL' });
      return true;
    }
    fetchImageAsBase64(request.url)
      .then(dataUrl => sendResponse({ success: true, dataUrl }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true; // derzhim kanal chtoby async otvet ne otvalilsya
  }
});

// kachaem picchu i perevodim v base64 chankami shtoby ne vislo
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
  
  // chankami po 8kb chtob ne perezagruzit stack i pamyat
  let binary = '';
  const chunkSize = 8192;
  const len = bytes.byteLength;
  for (let i = 0; i < len; i += chunkSize) {
    const chunk = bytes.subarray(i, Math.min(i + chunkSize, len));
    binary += String.fromCharCode.apply(null, chunk);
  }
  
  const base64 = btoa(binary);
  const mimeType = blob.type || 'image/jpeg';
  return `data:${mimeType};base64,${base64}`;
}
