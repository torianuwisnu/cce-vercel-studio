import { callGeminiJson, setCors } from '../_gemini.js';

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { products = [], includeComparison = true } = req.body || {};
    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ error: 'Minimal 1 produk wajib dikirim.' });
    }
    const system = `Kamu adalah Strategis Konten Video Pendek (TikTok, Reels, Shorts) berbahasa Indonesia.
Untuk setiap produk, buat 3-4 content angle spesifik (bukan generik).
Gunakan USP, mitos/keberatan pembeli, dan batas klaim aman jika produk kesehatan/OTC.
${includeComparison && products.length >= 2 ? 'Tambahkan juga 2 angle komparasi/bundling antar produk.' : ''}
Kembalikan JSON dengan format:
{ "angles": [{ "productName": "", "isComparison": false, "category": "", "title": "", "summary": "", "psychology": "", "retentionTarget": "" }] }`;

    const result = await callGeminiJson(system, { products });
    return res.status(200).json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
