import { callGeminiJson, setCors } from '../_gemini.js';

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { product, angle, patterns = [] } = req.body || {};
    if (!product || !angle) {
      return res.status(400).json({ error: 'Data product dan angle wajib diisi.' });
    }
    const system = `Kamu adalah Copywriter Hook Video Pendek berbahasa Indonesia yang natural seperti ngobrol, BUKAN bahasa iklan kaku.
Buat 2 variasi hook untuk setiap pola yang diminta.
Aturan:
- Maksimal 18 kata per hook, langsung menusuk masalah atau rasa penasaran.
- Hindari kalimat klise seperti "Tahukah kamu?" atau "Halo guys!".
- Patuhi batas klaim aman untuk produk kesehatan/OTC.
Kembalikan JSON:
{ "hooks": [{ "patternName": "", "text": "", "visual": "", "score": 85, "reason": "" }] }`;

    const result = await callGeminiJson(system, { product, angle, patterns });
    return res.status(200).json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
