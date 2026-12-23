# CCE Studio — Paket Siap Deploy ke Vercel (Gratis & Tanpa Kartu Kredit)

Semua **frontend (`index.html`)** dan **backend AI (`api/`)** berada dalam 1 repository sehingga tidak perlu Render/Railway dan bebas error CORS.

## Langkah Deploy (5 Menit)
1. Ekstrak file ZIP ini.
2. Buat repository baru di GitHub (misal: `cce-studio`), lalu upload **semua isi folder ini** (`index.html`, `package.json`, `vercel.json`, dan folder `api/`).
3. Buka https://vercel.com → login dengan **GitHub** (tidak minta kartu kredit).
4. Klik **Add New → Project** → pilih repository `cce-studio`.
5. Sebelum klik Deploy, buka menu **Environment Variables**, lalu tambahkan:
   - `GEMINI_API_KEY` = *(API key `AIza...` dari Google AI Studio)*
   - `GEMINI_MODEL` = `gemini-2.5-flash`
6. Klik **Deploy** → tunggu ±1 menit sampai muncul URL HTTPS resmi Anda (mis. `https://cce-studio.vercel.app`).
7. Cek backend aktif dengan membuka `https://URL-VERCEL-ANDA/api/health` — pastikan muncul `{"ok":true,"hasApiKey":true,...}`.
