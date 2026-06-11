// content.js — injected into every page
// Responds to requests from the side panel for page text

chrome.runtime.onMessage.addListener((msg, _, sendResponse) => {
  if (msg.type === "GET_PAGE_TEXT") {
    try {
      // Remove script/style/nav/footer noise
      const clone = document.body.cloneNode(true);
      clone.querySelectorAll("script, style, nav, footer, header, aside, .ads, #ads").forEach(el => el.remove());

      const text = clone.innerText
        .replace(/\n{3,}/g, "\n\n")   // collapse extra newlines
        .trim()
        .slice(0, 80000);             // cap at 80k chars (~60k tokens)

      sendResponse({
        text,
        title: document.title,
        url: location.href
      });
    } catch (e) {
      sendResponse({ text: "", title: "", url: location.href, error: e.message });
    }
  }
  return true; // keep channel open for async
});
