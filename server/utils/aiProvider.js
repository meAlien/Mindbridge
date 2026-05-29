/**
 * Centralized AI Provider — NVIDIA NIM (OpenAI-compatible API)
 *
 * Single source of truth for all AI calls in MindBridge.
 * Handles auth, request shaping, response parsing, and JSON extraction.
 */

const NIM_BASE_URL = process.env.NIM_BASE_URL || 'https://integrate.api.nvidia.com/v1';
const NIM_CHAT_MODEL = process.env.NIM_CHAT_MODEL || 'meta/llama-3.1-8b-instruct';
const NIM_TASK_MODEL = process.env.NIM_TASK_MODEL || 'meta/llama-3.1-8b-instruct';

/**
 * Low-level chat completion call.
 * @param {Object} opts
 * @param {Array<{role:string,content:string}>} opts.messages
 * @param {string} [opts.model]            - Model id (defaults to chat model)
 * @param {number} [opts.temperature=0.7]
 * @param {number} [opts.maxTokens=800]
 * @param {boolean} [opts.jsonMode=false]  - Hint model to return JSON only
 * @returns {Promise<string>} The assistant message content
 */
async function chatCompletion({
  messages,
  model = NIM_CHAT_MODEL,
  temperature = 0.7,
  maxTokens = 800,
  jsonMode = false,
  stream = false,
}) {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) {
    throw new Error('NVIDIA_API_KEY is not set. Add it to server/.env');
  }

  const body = {
    model,
    messages,
    temperature,
    max_tokens: maxTokens,
    stream,
  };

  if (jsonMode) {
    body.response_format = { type: 'json_object' };
  }

  const response = await fetch(`${NIM_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const msg =
      data?.error?.message ||
      data?.detail ||
      data?.message ||
      `NIM request failed (${response.status})`;
    const err = new Error(msg);
    err.status = response.status;
    err.body = data;
    throw err;
  }

  if (stream) {
    return response.body; // Return the readable stream
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string') {
    throw new Error('NIM returned an empty/invalid response');
  }
  return content;
}

/**
 * Robust JSON extractor — strips markdown fences and grabs the
 * first balanced {...} block. Returns `fallback` on failure.
 */
function safeParseJSON(text, fallback = null) {
  if (!text || typeof text !== 'string') return fallback;
  let cleaned = text
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  // First attempt: direct parse
  try {
    return JSON.parse(cleaned);
  } catch (_) {
    // continue
  }

  // Second attempt: find first {...} block
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch (_) {
      // fall through
    }
  }
  return fallback;
}

/**
 * Convenience wrapper that calls the model and returns parsed JSON.
 */
async function chatJSON({ messages, model = NIM_TASK_MODEL, temperature = 0.2, maxTokens = 512, fallback = null }) {
  const text = await chatCompletion({
    messages,
    model,
    temperature,
    maxTokens,
    jsonMode: true,
  });
  const parsed = safeParseJSON(text, null);
  if (parsed === null) {
    return { ok: false, raw: text, data: fallback };
  }
  return { ok: true, raw: text, data: parsed };
}

module.exports = {
  chatCompletion,
  chatJSON,
  safeParseJSON,
  NIM_CHAT_MODEL,
  NIM_TASK_MODEL,
  NIM_BASE_URL,
};
