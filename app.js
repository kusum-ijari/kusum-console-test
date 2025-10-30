// Deepgram Flux Playground Application
class DeepgramFluxPlayground {
    constructor() {
        this.mediaRecorder = null;
        this.websocket = null;
        this.isRecording = false;
        this.audioContext = null;
        this.processor = null;
        this.source = null;

        // DOM elements
        this.elements = {
            apiKey: document.getElementById('apiKey'),
            model: document.getElementById('model'),
            language: document.getElementById('language'),
            punctuate: document.getElementById('punctuate'),
            smartFormat: document.getElementById('smartFormat'),
            interimResults: document.getElementById('interimResults'),
            endpointing: document.getElementById('endpointing'),
            startButton: document.getElementById('startButton'),
            stopButton: document.getElementById('stopButton'),
            statusIndicator: document.getElementById('statusIndicator'),
            statusText: document.getElementById('statusText'),
            transcriptionContainer: document.getElementById('transcriptionContainer'),
            eventsLog: document.getElementById('eventsLog'),
            debugLog: document.getElementById('debugLog')
        };

        this.initEventListeners();
        this.loadApiKey();
    }

    initEventListeners() {
        this.elements.startButton.addEventListener('click', () => this.startRecording());
        this.elements.stopButton.addEventListener('click', () => this.stopRecording());

        // Save API key to localStorage when changed
        this.elements.apiKey.addEventListener('change', () => {
            localStorage.setItem('deepgram_api_key', this.elements.apiKey.value);
        });
    }

    loadApiKey() {
        const savedKey = localStorage.getItem('deepgram_api_key');
        if (savedKey) {
            this.elements.apiKey.value = savedKey;
        }
    }

    setStatus(status, text) {
        this.elements.statusIndicator.className = `status-indicator ${status}`;
        this.elements.statusText.textContent = text;
    }

    async startRecording() {
        const apiKey = this.elements.apiKey.value.trim();

        if (!apiKey) {
            alert('Please enter your Deepgram API key');
            return;
        }

        try {
            this.setStatus('connecting', 'Requesting microphone access...');

            // Request microphone access
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    channelCount: 1,
                    sampleRate: 16000,
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });

            // Clear previous results
            this.clearResults();

            // Connect to Deepgram WebSocket
            await this.connectDeepgram(apiKey);

            // Setup audio processing
            this.setupAudioProcessing(stream);

            this.isRecording = true;
            this.elements.startButton.disabled = true;
            this.elements.stopButton.disabled = false;
            this.setStatus('recording', 'Recording and transcribing...');

            this.addDebugMessage('sent', 'Recording started');
        } catch (error) {
            console.error('Error starting recording:', error);
            this.setStatus('error', 'Error: ' + error.message);
            alert('Error: ' + error.message);
        }
    }

    async connectDeepgram(apiKey) {
        return new Promise((resolve, reject) => {
            // Build WebSocket URL with parameters
            const params = new URLSearchParams({
                model: this.elements.model.value,
                language: this.elements.language.value,
                punctuate: this.elements.punctuate.checked,
                smart_format: this.elements.smartFormat.checked,
                interim_results: this.elements.interimResults.checked,
                endpointing: this.elements.endpointing.value,
                encoding: 'linear16',
                sample_rate: 16000,
                channels: 1,
                vad_events: true,
                // Flux-specific parameters for turn-taking
                turn_detection: true
            });

            // Use Deepgram v2 API endpoint for Flux
            const wsUrl = `wss://api.deepgram.com/v2/listen?${params.toString()}`;

            this.addDebugMessage('sent', `Connecting to Deepgram:\n${wsUrl.replace(/\?.*/, '?...')}`);

            this.websocket = new WebSocket(wsUrl, ['token', apiKey]);

            this.websocket.onopen = () => {
                this.addDebugMessage('received', 'WebSocket connection established');
                this.setStatus('recording', 'Connected to Deepgram');
                resolve();
            };

            this.websocket.onmessage = (event) => {
                this.handleDeepgramMessage(event.data);
            };

            this.websocket.onerror = (error) => {
                console.error('WebSocket error:', error);
                this.addDebugMessage('received', 'WebSocket error: ' + error);
                this.setStatus('error', 'WebSocket error');
                reject(error);
            };

            this.websocket.onclose = () => {
                this.addDebugMessage('received', 'WebSocket connection closed');
                if (this.isRecording) {
                    this.stopRecording();
                }
            };
        });
    }

    setupAudioProcessing(stream) {
        // Create AudioContext for processing
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)({
            sampleRate: 16000
        });

        this.source = this.audioContext.createMediaStreamSource(stream);

        // Create ScriptProcessor for audio data
        const bufferSize = 2048;
        this.processor = this.audioContext.createScriptProcessor(bufferSize, 1, 1);

        this.processor.onaudioprocess = (e) => {
            if (!this.isRecording || !this.websocket || this.websocket.readyState !== WebSocket.OPEN) {
                return;
            }

            const inputData = e.inputBuffer.getChannelData(0);

            // Convert Float32Array to Int16Array (Linear16 PCM)
            const int16Data = new Int16Array(inputData.length);
            for (let i = 0; i < inputData.length; i++) {
                const s = Math.max(-1, Math.min(1, inputData[i]));
                int16Data[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
            }

            // Send audio data to Deepgram
            if (this.websocket.readyState === WebSocket.OPEN) {
                this.websocket.send(int16Data.buffer);
            }
        };

        this.source.connect(this.processor);
        this.processor.connect(this.audioContext.destination);
    }

    handleDeepgramMessage(data) {
        try {
            const message = JSON.parse(data);

            // Log raw message
            this.addDebugMessage('received', JSON.stringify(message, null, 2));

            // Handle different message types
            if (message.type === 'Results') {
                this.handleTranscriptionResult(message);
            } else if (message.type === 'Metadata') {
                this.addDebugMessage('received', 'Metadata: ' + JSON.stringify(message));
            } else if (message.type === 'UtteranceEnd') {
                this.handleUtteranceEnd(message);
            } else if (message.type === 'SpeechStarted') {
                this.handleSpeechStarted(message);
            }

            // Handle turn-taking events (Flux-specific)
            if (message.turn_event) {
                this.handleTurnEvent(message.turn_event, message);
            }

            // Handle VAD events
            if (message.speech_final !== undefined) {
                if (message.speech_final) {
                    this.addEvent('end-of-turn', 'EndOfTurn', 'User finished speaking');
                }
            }
        } catch (error) {
            console.error('Error parsing message:', error);
            this.addDebugMessage('received', 'Error: ' + error.message);
        }
    }

    handleTranscriptionResult(message) {
        if (!message.channel || !message.channel.alternatives || message.channel.alternatives.length === 0) {
            return;
        }

        const alternative = message.channel.alternatives[0];
        const transcript = alternative.transcript;

        if (!transcript || transcript.trim() === '') {
            return;
        }

        const isFinal = message.is_final || false;
        const confidence = alternative.confidence || 0;

        this.addTranscription(transcript, isFinal, confidence);
    }

    handleTurnEvent(eventType, message) {
        const eventMap = {
            'StartOfTurn': { class: 'start-of-turn', icon: '🟢', label: 'StartOfTurn' },
            'EagerEndOfTurn': { class: 'eager-end', icon: '🟡', label: 'EagerEndOfTurn' },
            'TurnResumed': { class: 'turn-resumed', icon: '🔵', label: 'TurnResumed' },
            'EndOfTurn': { class: 'end-of-turn', icon: '🔴', label: 'EndOfTurn' }
        };

        const event = eventMap[eventType];
        if (event) {
            this.addEvent(event.class, event.label, this.getEventDescription(eventType));
        }
    }

    getEventDescription(eventType) {
        const descriptions = {
            'StartOfTurn': 'User began speaking',
            'EagerEndOfTurn': 'Early signal - can start LLM response',
            'TurnResumed': 'User continued speaking after pause',
            'EndOfTurn': 'User finished speaking - turn complete'
        };
        return descriptions[eventType] || 'Turn event detected';
    }

    handleUtteranceEnd(message) {
        this.addEvent('end-of-turn', 'UtteranceEnd', 'End of utterance detected');
    }

    handleSpeechStarted(message) {
        this.addEvent('start-of-turn', 'SpeechStarted', 'Speech activity detected');
    }

    addTranscription(text, isFinal, confidence) {
        const container = this.elements.transcriptionContainer;

        // Remove empty state if present
        const emptyState = container.querySelector('.empty-state');
        if (emptyState) {
            emptyState.remove();
        }

        // Check if we should update the last interim result or add new
        const lastItem = container.querySelector('.transcription-item:last-child');
        if (!isFinal && lastItem && lastItem.classList.contains('interim')) {
            // Update existing interim result
            lastItem.querySelector('.transcription-text').textContent = text;
            lastItem.querySelector('.confidence').textContent = `Confidence: ${(confidence * 100).toFixed(1)}%`;
        } else {
            // Create new transcription item
            const item = document.createElement('div');
            item.className = `transcription-item ${isFinal ? 'final' : 'interim'}`;

            item.innerHTML = `
                <div class="transcription-text">${this.escapeHtml(text)}</div>
                <div class="transcription-meta">
                    <span class="status">${isFinal ? '✓ Final' : '⋯ Interim'}</span>
                    <span class="confidence">Confidence: ${(confidence * 100).toFixed(1)}%</span>
                    <span class="timestamp">${new Date().toLocaleTimeString()}</span>
                </div>
            `;

            container.appendChild(item);

            // Auto-scroll to bottom
            container.scrollTop = container.scrollHeight;
        }
    }

    addEvent(className, type, description) {
        const container = this.elements.eventsLog;

        // Remove empty state if present
        const emptyState = container.querySelector('.empty-state');
        if (emptyState) {
            emptyState.remove();
        }

        const icons = {
            'start-of-turn': '🟢',
            'eager-end': '🟡',
            'turn-resumed': '🔵',
            'end-of-turn': '🔴'
        };

        const item = document.createElement('div');
        item.className = `event-item ${className}`;

        item.innerHTML = `
            <div class="event-icon">${icons[className] || '📍'}</div>
            <div class="event-content">
                <div class="event-type">${this.escapeHtml(type)}</div>
                <div class="event-time">${description} • ${new Date().toLocaleTimeString()}</div>
            </div>
        `;

        container.appendChild(item);

        // Keep only last 50 events
        while (container.children.length > 50) {
            container.removeChild(container.firstChild);
        }

        // Auto-scroll to bottom
        container.scrollTop = container.scrollHeight;
    }

    addDebugMessage(type, message) {
        const container = this.elements.debugLog;

        // Remove empty state if present
        const emptyState = container.querySelector('.empty-state');
        if (emptyState) {
            emptyState.remove();
        }

        const item = document.createElement('div');
        item.className = `debug-message ${type}`;
        item.textContent = `[${new Date().toLocaleTimeString()}] ${type.toUpperCase()}: ${message}`;

        container.appendChild(item);

        // Keep only last 100 messages
        while (container.children.length > 100) {
            container.removeChild(container.firstChild);
        }

        // Auto-scroll to bottom
        container.scrollTop = container.scrollHeight;
    }

    clearResults() {
        this.elements.transcriptionContainer.innerHTML = '<div class="empty-state"><p>Listening for speech...</p></div>';
        this.elements.eventsLog.innerHTML = '<div class="empty-state"><p>Turn-taking events will appear here...</p></div>';
        this.elements.debugLog.innerHTML = '<div class="empty-state"><p>WebSocket messages will appear here...</p></div>';
    }

    stopRecording() {
        this.isRecording = false;

        // Close WebSocket
        if (this.websocket) {
            if (this.websocket.readyState === WebSocket.OPEN) {
                // Send close message to Deepgram
                this.websocket.send(JSON.stringify({ type: 'CloseStream' }));
            }
            this.websocket.close();
            this.websocket = null;
        }

        // Stop audio processing
        if (this.processor) {
            this.processor.disconnect();
            this.processor = null;
        }

        if (this.source) {
            this.source.disconnect();
            this.source.mediaStream.getTracks().forEach(track => track.stop());
            this.source = null;
        }

        if (this.audioContext) {
            this.audioContext.close();
            this.audioContext = null;
        }

        this.elements.startButton.disabled = false;
        this.elements.stopButton.disabled = true;
        this.setStatus('ready', 'Recording stopped');

        this.addDebugMessage('sent', 'Recording stopped');
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the playground when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.playground = new DeepgramFluxPlayground();
});

// Handle page unload
window.addEventListener('beforeunload', () => {
    if (window.playground && window.playground.isRecording) {
        window.playground.stopRecording();
    }
});
