import { setCors } from '../_gemini.js';

function getAdminEmails() {
  return String(process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

async function verifyAdmin(req) {
  const supabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anonKey = (process.env.SUPABASE_ANON_KEY || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const adminEmails = getAdminEmails();

  if (!supabaseUrl || !anonKey) {
    return { status: 500, error: 'SUPABASE_URL atau SUPABASE_ANON_KEY belum diatur di Vercel.' };
  }
  if (!serviceKey) {
    return {
      status: 500,
      error: 'SUPABASE_SERVICE_ROLE_KEY belum diatur di Environment Variables Vercel.',
    };
  }
  if (adminEmails.length === 0) {
    return {
      status: 500,
      error: 'ADMIN_EMAILS belum diatur di Vercel (isi dengan email admin kamu, misal: nama@domain.com).',
    };
  }

  const authHeader = req.headers.authorization || req.headers.Authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return { status: 401, error: 'Sesi login tidak ditemukan. Silakan login terlebih dahulu.' };
  }

  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${token}`,
    },
  });

  if (!userRes.ok) {
    return { status: 401, error: 'Sesi login tidak valid atau sudah berakhir. Silakan login ulang.' };
  }

  const userData = await userRes.json();
  const email = String(userData?.email || '').trim().toLowerCase();
  if (!email || !adminEmails.includes(email)) {
    return {
      status: 403,
      error: `Akses ditolak. Email (${email || 'tidak diketahui'}) bukan admin yang terdaftar di ADMIN_EMAILS.`,
    };
  }

  return { ok: true, supabaseUrl, serviceKey, adminEmail: email };
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const auth = await verifyAdmin(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error });
    }

    const { supabaseUrl, serviceKey } = auth;
    const adminHeaders = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
    };

    // GET: list team accounts
    if (req.method === 'GET') {
      const listRes = await fetch(`${supabaseUrl}/auth/v1/admin/users?page=1&per_page=100`, {
        headers: adminHeaders,
      });
      const listText = await listRes.text();
      if (!listRes.ok) {
        return res.status(listRes.status).json({ error: `Gagal memuat daftar user: ${listText.slice(0, 200)}` });
      }
      const parsed = JSON.parse(listText);
      const users = (parsed?.users || []).map((u) => ({
        id: u.id,
        email: u.email,
        createdAt: u.created_at,
        lastSignInAt: u.last_sign_in_at,
        confirmed: Boolean(u.email_confirmed_at),
      }));
      return res.status(200).json({ users, adminEmail: auth.adminEmail });
    }

    // POST: invite or create user directly
    if (req.method === 'POST') {
      const { email, mode = 'create', password = '' } = req.body || {};
      const cleanEmail = String(email || '').trim().toLowerCase();

      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({ error: 'Format email anggota tim tidak valid.' });
      }

      if (mode === 'create') {
        const cleanPass = String(password || '').trim();
        if (cleanPass.length < 6) {
          return res.status(400).json({ error: 'Password awal minimal 6 karakter.' });
        }

        const createRes = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
          method: 'POST',
          headers: adminHeaders,
          body: JSON.stringify({
            email: cleanEmail,
            password: cleanPass,
            email_confirm: true,
          }),
        });
        const createText = await createRes.text();
        if (!createRes.ok) {
          let errMsg = createText.slice(0, 250);
          try {
            const j = JSON.parse(createText);
            errMsg = j?.msg || j?.message || j?.error_description || errMsg;
          } catch {}
          return res.status(createRes.status).json({ error: errMsg });
        }
        const created = JSON.parse(createText);
        return res.status(200).json({
          ok: true,
          mode: 'create',
          user: { id: created.id, email: created.email, confirmed: true },
        });
      }

      // Default invite via email
      const inviteRes = await fetch(`${supabaseUrl}/auth/v1/invite`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({ email: cleanEmail }),
      });
      const inviteText = await inviteRes.text();
      if (!inviteRes.ok) {
        let errMsg = inviteText.slice(0, 250);
        try {
          const j = JSON.parse(inviteText);
          errMsg = j?.msg || j?.message || j?.error_description || errMsg;
        } catch {}
        return res.status(inviteRes.status).json({ error: errMsg });
      }
      const invited = JSON.parse(inviteText);
      return res.status(200).json({
        ok: true,
        mode: 'invite',
        user: { id: invited.id, email: invited.email, confirmed: false },
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}