# Deepgram Flux Playground

A recreation of the Deepgram Flux playground featuring real-time speech recognition with turn-taking detection. This playground demonstrates Deepgram's Flux model, which is the world's first conversational speech recognition model designed specifically for voice agents.

## Features

- **Real-time Speech Recognition**: Live transcription using Deepgram's Flux model
- **Turn-Taking Detection**: Automatic detection of conversation turns with events:
  - `StartOfTurn`: User begins speaking
  - `EagerEndOfTurn`: Early signal to start LLM responses
  - `TurnResumed`: User continues after brief pause
  - `EndOfTurn`: User finished speaking
- **Configurable Settings**: Customize model, language, punctuation, and endpointing
- **Live Event Visualization**: See turn-taking events in real-time
- **WebSocket Debug View**: Monitor raw API responses
- **Modern Dark UI**: Clean, professional interface with smooth animations

## What is Deepgram Flux?

Flux is Deepgram's conversational speech recognition model that goes beyond traditional speech-to-text by understanding conversational flow. It features:

- **Model-Integrated Turn Detection**: Built-in understanding of when speakers start and stop
- **Ultra-Low Latency**: ~260ms end-of-turn detection (p50 at defaults)
- **Smart Interruption Handling**: Detects when users resume speaking after pauses
- **Voice Agent Optimization**: Perfect for building natural conversational AI

## Prerequisites

- A modern web browser (Chrome, Firefox, Safari, Edge)
- Microphone access
- [Deepgram API key](https://console.deepgram.com/) (free tier available)

## Getting Started

### Option 1: Simple File Server (Recommended)

1. Clone or download this repository

2. Start a local web server in the project directory:

   ```bash
   # Using Python 3
   python3 -m http.server 8000

   # Using Python 2
   python -m SimpleHTTPServer 8000

   # Using Node.js (if you have http-server installed)
   npx http-server -p 8000

   # Using PHP
   php -S localhost:8000
   ```

3. Open your browser and navigate to `http://localhost:8000`

### Option 2: Direct File Access

Simply open `index.html` directly in your browser. Note that some browsers may have restrictions on microphone access for local files.

### Option 3: Deploy to Web Server

Upload the files to any web server or hosting platform:
- GitHub Pages
- Netlify
- Vercel
- AWS S3
- Any static hosting service

## Usage

1. **Get Your API Key**
   - Sign up at [Deepgram Console](https://console.deepgram.com/)
   - Create a new API key
   - Copy the key

2. **Configure the Playground**
   - Paste your API key in the "API Key" field
   - Select your preferred model (default: `flux-general-en`)
   - Adjust settings like punctuation, smart formatting, and endpointing

3. **Start Recording**
   - Click the "Start Recording" button
   - Allow microphone access when prompted
   - Start speaking!

4. **Watch the Magic**
   - See real-time transcriptions appear
   - Observe turn-taking events as you speak
   - Monitor WebSocket messages in the debug panel

## Configuration Options

| Option | Description | Default |
|--------|-------------|---------|
| **Model** | Deepgram model to use | `flux-general-en` |
| **Language** | Recognition language | `en` |
| **Punctuate** | Add punctuation to transcripts | `true` |
| **Smart Formatting** | Format numbers, dates, etc. | `true` |
| **Interim Results** | Show partial transcriptions | `true` |
| **Endpointing** | Time to wait before detecting end of turn (ms) | `250` |

## Turn-Taking Events Explained

### StartOfTurn
Triggered when the user begins speaking. Signals the start of a new conversational turn.

### EagerEndOfTurn
An early signal that the user might be done speaking. This allows your application to start preparing an LLM response while still listening for more speech.

### TurnResumed
The user continued speaking after the EagerEndOfTurn was triggered. Your application should cancel any pending LLM responses.

### EndOfTurn
The user has definitively finished speaking. Safe to proceed with the full response.

## Technical Details

### Architecture

- **Frontend**: Pure HTML, CSS, and JavaScript (no frameworks required)
- **Audio Processing**: Web Audio API with ScriptProcessor
- **WebSocket**: Direct connection to Deepgram's v2 API
- **Audio Format**: Linear16 PCM, 16kHz, mono

### Browser Compatibility

- Chrome/Edge: Full support ✅
- Firefox: Full support ✅
- Safari: Full support ✅
- Mobile browsers: May have limitations with microphone access

### API Endpoint

The playground uses Deepgram's WebSocket API v2:
```
wss://api.deepgram.com/v2/listen
```

Note: Flux requires the v2 endpoint. The v1 endpoint will not work.

## Troubleshooting

### "Please enter your Deepgram API key"
Make sure you've entered a valid API key in the configuration panel.

### "Permission denied" for microphone
Your browser needs permission to access your microphone. Check browser settings and ensure you're using HTTPS (or localhost).

### No transcription appearing
- Verify your API key is correct and active
- Check that your microphone is working
- Look at the debug panel for error messages
- Ensure you have sufficient Deepgram credits

### WebSocket connection issues
- Check your internet connection
- Verify the API key has the correct permissions
- Check browser console for detailed error messages

## Project Structure

```
.
├── index.html          # Main HTML structure
├── styles.css          # Styling and layout
├── app.js             # Application logic and WebSocket handling
└── README.md          # This file
```

## Resources

- [Deepgram Documentation](https://developers.deepgram.com/)
- [Flux Quickstart Guide](https://developers.deepgram.com/docs/flux/quickstart)
- [Build a Flux-enabled Voice Agent](https://developers.deepgram.com/docs/flux/agent)
- [Deepgram Console](https://console.deepgram.com/)

## Use Cases

- **Voice Assistants**: Build natural conversation flows
- **Customer Service Bots**: Detect when customers finish speaking
- **Phone Systems**: Improve IVR experiences
- **Meeting Transcription**: Track speaker turns
- **Voice Commands**: Detect command completion

## API Pricing

Deepgram offers:
- Free tier with $200 in credits
- Pay-as-you-go pricing
- Enterprise plans

Visit [Deepgram Pricing](https://deepgram.com/pricing) for details.

## License

This project is provided as-is for demonstration and educational purposes.

## Credits

Built to demonstrate [Deepgram's Flux API](https://deepgram.com/learn/introducing-flux-conversational-speech-recognition).

## Support

- For API issues: [Deepgram Support](https://deepgram.com/contact)
- For bug reports: Open an issue in this repository
- For questions: Check the [Deepgram Discord](https://discord.gg/deepgram)

---

**Note**: This is an unofficial recreation of the Deepgram playground for demonstration purposes. For the official playground, visit [playground.deepgram.com](https://playground.deepgram.com/).
