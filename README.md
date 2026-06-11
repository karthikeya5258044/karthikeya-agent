# Karthikeya Agent

A lightweight Chrome extension that lets you ask questions about any webpage using **Ollama** local LLM. No API keys needed, 100% local processing.

## Features

✨ **Local LLM Processing** - Uses Ollama (llama3.2 by default) running on your machine  
📄 **Page Indexing** - Automatically extracts and chunks webpage content  
🔍 **Smart Retrieval** - TF-IDF based similarity search to find relevant content  
⚡ **Fast & Private** - All processing happens locally, no data sent to external servers  
🎯 **Clean UI** - White, professional interface with "Karthikeya Agent" branding  
💬 **Real-time Streaming** - See LLM responses as they're generated  

## Requirements

- **Google Chrome** (Manifest V3 compatible)
- **Ollama** running locally on `http://localhost:11434`
- **A local LLM model** (e.g., llama3.2, phi3, mistral)

## Installation

### 1. Install Ollama

Download from [ollama.com](https://ollama.com) and install.

### 2. Pull a Model

```bash
ollama pull llama3.2
```

You can also use other models:
```bash
ollama pull phi3
ollama pull mistral
```

### 3. Start Ollama

```bash
ollama serve
```

Ollama will be available at `http://localhost:11434`

### 4. Load Extension in Chrome

1. Clone or download this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable **Developer mode** (top right)
4. Click **Load unpacked**
5. Select the `tab-rag-extension` folder
6. Done! The extension is now active

## Usage

1. **Navigate to any webpage**
2. **Click the Karthikeya Agent icon** in your Chrome toolbar (or use the side panel)
3. **Click ↺** to index the current page
4. **Type your question** in the input field
5. **Press Enter** or click the send button
6. **Get instant answers** from the LLM based on page content

## File Structure

```
tab-rag-extension/
├── manifest.json          # Extension configuration
├── background.js          # Service worker (opens side panel)
├── content.js            # Content script (extracts page text)
├── sidepanel/
│   ├── panel.html        # Side panel UI
│   ├── panel.css         # Styling (white theme)
│   ├── panel.js          # LLM integration & logic
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md             # This file
```

## How It Works

1. **Content Extraction** - `content.js` removes noise (scripts, ads, headers) and extracts clean text
2. **Chunking** - Text is split into overlapping chunks for better context retrieval
3. **Retrieval** - TF-IDF cosine similarity finds the 5 most relevant chunks for your question
4. **Generation** - The prompt + context is sent to Ollama's llama3.2 model
5. **Streaming** - Response streams back to the UI in real-time

## Configuration

Edit [sidepanel/panel.js](sidepanel/panel.js) to customize:

```javascript
const OLLAMA_URL = "http://localhost:11434/api/generate";
const MODEL      = "llama3.2";   // Change to phi3, mistral, etc.
```

### Chunk Settings

Adjust chunking in the `chunkText()` function:
```javascript
function chunkText(text, size = 400, overlap = 80) {
  // size: words per chunk
  // overlap: overlapping words between chunks
}
```

### Retrieval Settings

Change number of chunks retrieved in the `retrieve()` function:
```javascript
.slice(0, k)  // k = 5 by default
```

## Troubleshooting

### "Ollama is not running"
- Make sure `ollama serve` is active in terminal
- Check that Ollama is listening on `http://localhost:11434`

### "Could not read page"
- Some websites (e.g., Wikipedia) have Content Security Policy restrictions
- Try the refresh button (↺) to re-index
- Test on a simple local HTML file first

### Extension doesn't load
- Go to `chrome://extensions/`
- Check "Developer mode" is ON
- Click **Reload** button next to the extension
- Clear any error messages

### Slow responses
- Reduce `OLLAMA_CONTEXT_LENGTH` if needed
- Use a smaller model (e.g., `phi3` instead of `llama3.2`)
- Check GPU availability in Ollama logs

## Performance Tips

- **GPU Usage** - Ollama auto-detects and uses GPU if available (NVIDIA CUDA, AMD ROCm)
- **Model Size** - Larger models are slower but more capable
  - `phi3` (~2.3B) - Fast, good for quick answers
  - `llama3.2` (~3.8B) - Balanced, recommended
  - `mistral` (~7B) - Slower, more powerful

## Security & Privacy

✅ **No data leaves your machine**  
✅ **No API keys or credentials needed**  
✅ **All processing happens locally**  
✅ **No telemetry or tracking**  

## License

MIT - Feel free to modify and use!

## Author

**Karthikeya**

---

**Powered by Ollama • 100% Local**
