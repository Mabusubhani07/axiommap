import fs from 'node:fs';
import path from 'node:path';

export function loadServerEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line
      .slice(eqIndex + 1)
      .trim()
      .replace(/^["']|["']$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

export function getAiProviderStatus() {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    return {
      configured: true,
      provider: 'gemini',
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    };
  }
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim()) {
    return {
      configured: true,
      provider: 'openai',
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    };
  }
  return {
    configured: false,
    provider: null,
    model: null,
  };
}

export async function runRealAiAssistant({
  message,
  mode,
  contextBlock,
  history = [],
}) {
  const status = getAiProviderStatus();
  if (!status.configured) {
    return {
      configured: false,
      error:
        'No server-side AI API key is configured. Add GEMINI_API_KEY or OPENAI_API_KEY to your .env file and restart the AxiomMap server.',
    };
  }

  const systemPrompt = [
    'You are the AxiomMap Research Assistant.',
    'Help the user analyze their uploaded documents, research projects, and notes clearly and accurately.',
    'Never fabricate citations, document quotes, or facts not present in the provided context or general established knowledge. If the provided documents do not contain the answer, state that explicitly.',
    mode ? `Requested task mode: ${mode}.` : '',
    contextBlock ? `\n--- USER WORKSPACE CONTEXT ---\n${contextBlock}\n--- END CONTEXT ---` : '',
  ]
    .filter(Boolean)
    .join('\n');

  if (status.provider === 'gemini') {
    const apiKey = process.env.GEMINI_API_KEY.trim();
    const contents = [
      ...history.slice(-8).map((item) => ({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(item.content || '') }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        status.model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { temperature: 0.35, maxOutputTokens: 2048 },
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 240)}`);
    }

    const payload = await response.json();
    const reply =
      payload?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text)
        .filter(Boolean)
        .join('\n') || '';

    if (!reply) {
      throw new Error('Gemini API returned an empty response.');
    }

    return {
      configured: true,
      provider: 'gemini',
      model: status.model,
      reply,
    };
  }

  // OpenAI Chat Completions
  const apiKey = process.env.OPENAI_API_KEY.trim();
  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-8).map((item) => ({
      role: item.role === 'assistant' ? 'assistant' : 'user',
      content: String(item.content || ''),
    })),
    { role: 'user', content: message },
  ];

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: status.model,
      messages,
      temperature: 0.35,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenAI API error (${response.status}): ${errText.slice(0, 240)}`);
  }

  const payload = await response.json();
  const reply = payload?.choices?.[0]?.message?.content?.trim() || '';
  if (!reply) {
    throw new Error('OpenAI API returned an empty response.');
  }

  return {
    configured: true,
    provider: 'openai',
    model: status.model,
    reply,
  };
}
