const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const googleTTS = require('google-tts-api');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ONLINE', service: 'J.A.R.V.I.S. Realtime Ultra-Fast Groq AI Backend', port: PORT });
});

// 1. GROQ LLM CHAT ENDPOINT (Sub-100ms llama-3.1-8b-instant)
app.post('/api/chat', async (req, res) => {
  try {
    const { prompt, lang = 'en-US' } = req.body;
    if (!prompt || !prompt.trim()) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const isHindi = /[\u0900-\u097F]/.test(prompt) || lang === 'hi-IN';

    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'system',
            content: `You are J.A.R.V.I.S., an ultra-intelligent sci-fi AI assistant. Reply instantly with 1 crisp sentence max. Match user language: ${isHindi ? 'Hindi' : 'English'}.`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 80,
        temperature: 0.6
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${GROQ_API_KEY}`
        },
        timeout: 5000
      }
    );

    const replyText = response.data.choices[0]?.message?.content?.trim() || 'Command received.';
    
    // Generate Ultra-Realistic Voice URL
    const ttsLang = isHindi ? 'hi' : 'en';
    let audioUrl = '';
    try {
      audioUrl = googleTTS.getAudioUrl(replyText, {
        lang: ttsLang,
        slow: false,
        host: 'https://translate.google.com'
      });
    } catch (err) {}

    res.json({ response: replyText, audioUrl });
  } catch (err) {
    console.error('Groq LLM Chat Error:', err?.response?.data || err.message);
    const fallbackMsg = 'J.A.R.V.I.S. online. Systems operational.';
    res.status(200).json({ response: fallbackMsg, audioUrl: '' });
  }
});

// 2. COMBINED END-TO-END AUDIO PIPELINE (Whisper STT -> Groq LLM -> Neural Voice TTS)
app.post('/api/process-audio', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio provided' });
    }

    const lang = req.body.lang || 'en-US';

    // Step 1: Transcribe using Groq Whisper API (whisper-large-v3-turbo)
    const form = new FormData();
    form.append('file', req.file.buffer, {
      filename: 'speech.webm',
      contentType: req.file.mimetype || 'audio/webm'
    });
    form.append('model', 'whisper-large-v3-turbo');

    const transcribeRes = await axios.post(
      'https://api.groq.com/openai/v1/audio/transcriptions',
      form,
      {
        headers: {
          ...form.getHeaders(),
          Authorization: `Bearer ${GROQ_API_KEY}`
        },
        timeout: 8000
      }
    );

    const userTranscript = transcribeRes.data.text?.trim() || '';
    if (!userTranscript) {
      return res.json({ transcript: '', aiResponse: '', audioUrl: '' });
    }

    // Step 2: Query Groq Llama-3.1-8b-instant LLM
    const isHindi = /[\u0900-\u097F]/.test(userTranscript) || lang === 'hi-IN';

    const llmRes = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'system',
            content: `You are J.A.R.V.I.S., an ultra-intelligent sci-fi AI assistant. Reply instantly with 1 crisp sentence max. Respond in ${isHindi ? 'Hindi' : 'English'}.`
          },
          {
            role: 'user',
            content: userTranscript
          }
        ],
        max_tokens: 80,
        temperature: 0.6
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${GROQ_API_KEY}`
        },
        timeout: 5000
      }
    );

    const aiResponseText = llmRes.data.choices[0]?.message?.content?.trim() || 'Command acknowledged.';

    // Step 3: Generate Ultra-Realistic Voice Audio URL
    const ttsLang = isHindi ? 'hi' : 'en';
    let audioUrl = '';
    try {
      audioUrl = googleTTS.getAudioUrl(aiResponseText, {
        lang: ttsLang,
        slow: false,
        host: 'https://translate.google.com'
      });
    } catch (err) {}

    res.json({
      transcript: userTranscript,
      aiResponse: aiResponseText,
      audioUrl
    });
  } catch (err) {
    console.error('Process Audio Pipeline Error:', err?.response?.data || err.message);
    res.status(200).json({ transcript: '', aiResponse: 'J.A.R.V.I.S. Systems operational.', audioUrl: '' });
  }
});

app.listen(PORT, () => {
  console.log(`⚡ J.A.R.V.I.S. Real-Time Groq AI Backend Server active on http://localhost:${PORT}`);
});
