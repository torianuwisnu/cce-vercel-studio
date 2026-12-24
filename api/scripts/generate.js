import { callGeminiJson, setCors } from '../_gemini.js';

function getBeatWindowHint(duration) {
  const d = Number(duration) || 45;
  if (d <= 30) return '3–10 dtk (Validasi Masalah), 10–21 dtk (Solusi / Insight), 21–26 dtk (Penegasan)';
  if (d >= 60) return '3–16 dtk (Validasi Masalah), 16–36 dtk (Solusi / Insight), 36–50 dtk (Penegasan & Tips Pakai), 50–54 dtk (Rangkuman)';
  return '3–14 dtk (Validasi Masalah), 14–29 dtk (Solusi / Insight), 29–39 dtk (Penegasan)';
}

function stripDuplicateEdgeBeats(beats) {
  if (!Array.isArray(beats)) return [];
  const filtered = beats.filter((b) => {
    const role = String(b?.role || '').trim();
    return !/^(hook|opening|pembuka|cta|call[\s-]*to[\s-]*action)\b/i.test(role);
  });
  return filtered.length > 0 ? filtered : beats;
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { product, hook, duration = 45, ctaType = 'Komen Keyword' } = req.body || {};
    if (!hook) {
      return res.status(400).json({ error: 'Hook wajib diisi.' });
    }

    const dur = Number(duration) || 45;
    const windowHint = getBeatWindowHint(dur);

    const system = `Kamu adalah Scriptwriter Video Pendek (TikTok, Instagram Reels, YouTube Shorts) berbahasa Indonesia yang tajam, natural, dan patuh aturan moderasi platform.

Susun skrip retensi berdurasi ${dur} detik dengan tipe CTA "${ctaType}".

ATURAN STRUKTUR (WAJIB, TANPA DUPLIKASI):
- Field "hookText" dan "hookVisual" adalah satu-satunya bagian pembuka [0–3 dtk].
- Field "ctaText" adalah satu-satunya bagian penutup (CTA) dengan gaya "${ctaType}".
- Array "beats" HANYA berisi bagian ISI/TENGAH setelah hook dan sebelum CTA: ${windowHint}.
- DILARANG memasukkan beat bernama "Hook", "Pembuka", atau "CTA" ke dalam array "beats".

ATURAN GAYA & KEPATUHAN KLAIM (WAJIB):
- Gunakan gaya bahasa lisan yang natural, mengalir, dan konsisten dalam satu pilihan kata ganti dari awal sampai akhir (misal konsisten aku/kamu atau gue/lo).
- Gunakan kapitalisasi normal (jangan menulis huruf besar acak di tengah kalimat seperti "Nyaman" atau "Praktis").
- Untuk produk kesehatan, obat bebas (OTC), suplemen, atau skincare: WAJIB pakai klaim aman & suportif seperti "bantu meredakan", "bantu mengurangi", "bantu menjaga kenyamanan", atau "gunakan sesuai aturan pakai di kemasan". DILARANG memakai klaim absolut seperti "bebas total", "sembuh permanen", "100% ampuh", "mengatasi tuntas", atau "dijamin hilang".
- Pada bagian judul ("title"), hindari janji absolut (contoh lebih aman: "Solusi Praktis Bantu Redakan Gatal...").
- Setiap visual/B-roll harus konkret dan mudah dieksekusi syuting dengan HP.
- Jangan mengarang angka statistik, harga, atau klaim medis yang tidak ada di data produk.

Kembalikan JSON valid saja:
{
  "title": "",
  "hookText": "",
  "hookVisual": "",
  "duration": ${dur},
  "ctaType": "${ctaType}",
  "ctaText": "",
  "beats": [
    { "time": "", "role": "", "spoken": "", "visual": "" }
  ]
}`;

    const result = await callGeminiJson(system, { product, hook });
    const cleanedBeats = stripDuplicateEdgeBeats(result?.beats);

    return res.status(200).json({
      ...result,
      duration: Number(result?.duration) || dur,
      ctaType: result?.ctaType || ctaType,
      beats: cleanedBeats,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}