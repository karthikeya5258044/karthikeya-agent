// panel.js — Karthikeya Agent with Ollama Backend
// Requires: ollama serve + ollama pull llama3.2 (or your preferred model)

const OLLAMA_URL = "http://localhost:11434/api/generate";
const MODEL      = "llama3.2";   // change to "phi3" or "mistral" etc if you have them

let pageChunks   = [];
let isGenerating = false;

const $          = id => document.getElementById(id);
const chat       = $("chat");
const qInput     = $("q");
const sendBtn    = $("send");
const statusDot  = $("status-dot");
const pageTitle  = $("page-title");
const loaderSection = $("loader-section");
const emptyState    = $("empty-state");

// ── Chunking ──────────────────────────────────────────────────────────────────
function chunkText(text, size = 400, overlap = 80) {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks = [];
  for (let i = 0; i < words.length; i += size - overlap) {
    chunks.push(words.slice(i, i + size).join(" "));
    if (i + size >= words.length) break;
  }
  return chunks;
}

// ── TF-IDF retrieval ──────────────────────────────────────────────────────────
function termFreq(text) {
  const freq = {};
  text.toLowerCase().split(/\W+/).filter(w => w.length > 2)
      .forEach(w => { freq[w] = (freq[w] || 0) + 1; });
  return freq;
}
function cosine(a, b) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let dot = 0, mA = 0, mB = 0;
  keys.forEach(k => {
    dot += (a[k]||0)*(b[k]||0);
    mA  += (a[k]||0)**2;
    mB  += (b[k]||0)**2;
  });
  return dot / (Math.sqrt(mA)*Math.sqrt(mB) || 1);
}
function retrieve(query, chunks, k = 5) {
  if (!chunks.length) return [];
  const qv = termFreq(query);
  return chunks
    .map((c,i) => ({ i, score: cosine(qv, termFreq(c)) }))
    .sort((a,b) => b.score - a.score)
    .slice(0, k)
    .map(({i}) => chunks[i]);
}

// ── UI helpers ────────────────────────────────────────────────────────────────
function setStatus(state) {
  statusDot.className = state || "";
}
function addMsg(role, text = "") {
  emptyState.classList.add("hidden");
  const d = document.createElement("div");
  d.className = `msg ${role}`;
  d.textContent = text;
  chat.appendChild(d);
  d.scrollIntoView({ behavior: "smooth", block: "end" });
  return d;
}
function autoResize() {
  qInput.style.height = "auto";
  qInput.style.height = Math.min(qInput.scrollHeight, 100) + "px";
}

// ── Index tab ─────────────────────────────────────────────────────────────────
async function indexTab() {
  return new Promise(resolve => {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
      if (!tab) { resolve(false); return; }
      chrome.tabs.sendMessage(tab.id, { type: "GET_PAGE_TEXT" }, (res) => {
        if (chrome.runtime.lastError || !res?.text) {
          pageTitle.textContent = "Could not read page";
          resolve(false); return;
        }
        pageChunks = chunkText(res.text);
        pageTitle.textContent = (res.title || res.url).slice(0, 60);
        resolve(true);
      });
    });
  });
}

// ── Check Ollama is running ───────────────────────────────────────────────────
async function checkOllama() {
  try {
    const r = await fetch("http://localhost:11434/api/tags");
    return r.ok;
  } catch { return false; }
}

// ── Init ─────────────────────────────────────────────────────────────────────
(async () => {
  loaderSection.classList.add("hidden");
  setStatus("loading");

  const ok = await checkOllama();
  if (!ok) {
    setStatus("error");
    addMsg("assistant",
      "❌ Ollama is not running.\n\n" +
      "Fix:\n1. Install from https://ollama.com\n" +
      "2. Run: ollama pull llama3.2\n" +
      "3. Run: ollama serve\n" +
      "4. Reload this extension panel"
    );
    return;
  }

  qInput.disabled  = false;
  sendBtn.disabled = false;
  setStatus("ready");

  const indexed = await indexTab();
  addMsg("assistant",
    indexed
      ? `✓ Ready — ${pageChunks.length} chunks indexed\nModel: ${MODEL} (Ollama)`
      : "✓ Ready. Navigate to a webpage and click ↺ to index it."
  );
})();

// ── Re-index ─────────────────────────────────────────────────────────────────
$("reindex-btn").addEventListener("click", async () => {
  const ok = await indexTab();
  addMsg("assistant", ok
    ? `Re-indexed ✓ — ${pageChunks.length} chunks ready.`
    : "Couldn't read this page."
  );
});

// ── Send ─────────────────────────────────────────────────────────────────────
async function handleSend() {
  if (isGenerating) return;
  const question = qInput.value.trim();
  if (!question) return;

  qInput.value = "";
  qInput.style.height = "auto";
  isGenerating = true;
  sendBtn.disabled = true;
  setStatus("loading");

  addMsg("user", question);
  await indexTab();

  if (!pageChunks.length) {
    addMsg("assistant", "No page indexed. Navigate to a page and click ↺.");
    isGenerating = false; sendBtn.disabled = false; setStatus("ready");
    return;
  }

  const context = retrieve(question, pageChunks).join("\n\n---\n\n");
  const prompt  =
    `You are a helpful assistant answering questions about a webpage.\n` +
    `Answer ONLY from the context below. Be concise.\n` +
    `If the answer isn't there, say "I couldn't find that on this page."\n\n` +
    `Context:\n${context}\n\nQuestion: ${question}\nAnswer:`;

  const bubble = addMsg("assistant", "");
  bubble.classList.add("streaming");
  const cursor = document.createElement("span");
  cursor.className = "cursor";
  bubble.appendChild(cursor);

  let fullText = "";

  try {
    const res = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, prompt, stream: true })
    });

    const reader = res.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const lines = decoder.decode(value).split("\n").filter(Boolean);
      for (const line of lines) {
        try {
          const json = JSON.parse(line);
          fullText += json.response || "";
          bubble.textContent = fullText;
          bubble.appendChild(cursor);
          bubble.scrollIntoView({ behavior: "smooth", block: "end" });
          if (json.done) break;
        } catch {}
      }
    }
  } catch (err) {
    fullText = "Error: " + err.message + "\nMake sure Ollama is running (ollama serve)";
  }

  bubble.textContent = fullText;
  bubble.classList.remove("streaming");
  isGenerating = false;
  sendBtn.disabled = false;
  setStatus("ready");
  qInput.focus();
}

sendBtn.addEventListener("click", handleSend);
qInput.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
});
qInput.addEventListener("input", autoResize);
