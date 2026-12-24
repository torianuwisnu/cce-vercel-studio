export function extractJsonObject(rawText) {
  let cleaned = String(rawText || '').trim();
  // Remove markdown code fences if present
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  // Try direct parse first
  try {
    return JSON.parse(cleaned);
  } catch {
    // Fallback: slice from first '{' to last '}'
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error(`Respon AI bukan JSON valid: ${cleaned.slice(0, 180)}`);
  }
}

export async function callGeminiJson(systemInstruction, payload) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum diatur di Environment Variables Vercel.');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts: [{ text: JSON.stringify(payload) }] }],
      generationConfig: {
        temperature: 0.75,
        maxOutputTokens: 4096,
        responseMimeType: 'application/json',
      },
    }),
  });

  const bodyText = await res.text();
  if (!res.ok) {
    let errMsg = bodyText.slice(0, 300);
    try {
      const parsedErr = JSON.parse(bodyText);
      errMsg = parsedErr?.error?.message || errMsg;
    } catch {}
    throw new Error(`Gemini API (${res.status}): ${errMsg}`);
  }

  let data;
  try {
    data = JSON.parse(bodyText);
  } catch {
    throw new Error('Respon mentah dari Gemini API tidak bisa di-parse.');
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const textPart = parts.filter(p => !p.thought && typeof p.text === 'string').map(p => p.text).join('\n').trim();
  if (!textPart) {
    const finishReason = data?.candidates?.[0]?.finishReason || 'UNKNOWN';
    throw new Error(`Respon Gemini kosong (finishReason: ${finishReason}).`);
  }

  return extractJsonObject(textPart);
}

export function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}