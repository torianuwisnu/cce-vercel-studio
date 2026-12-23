import { callGeminiJson, setCors } from '../_gemini.js';

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { product, hook, duration = 45, ctaType = 'Komen Keyword' } = req.body || {};
    if (!hook) {
      return res.status(400).json({ error: 'Hook wajib diisi.' });
    }
    const system = `Kamu adalah Scriptwriter Video Pendek (TikTok, Reels, Shorts) berbahasa Indonesia.
Susun skrip retensi berdurasi ${duration} detik dengan gaya natural dan CTA "${ctaType}".
Kembalikan JSON:
{ "title": "", "hookText": "", "hookVisual": "", "duration": ${duration}, "ctaType": "${ctaType}", "ctaText": "", "beats": [{ "time": "", "role": "", "spoken": "", "visual": "" }] }`;

    const result = await callGeminiJson(system, { product, hook });
    return res.status(200).json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
