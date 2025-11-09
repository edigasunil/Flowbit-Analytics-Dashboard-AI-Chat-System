
export default async function handler(req,res){
  if (req.method !== 'POST') return res.status(405).end();
  const { query } = req.body || {};
  if (!query) return res.status(400).json({ success:false, error: 'Missing query' });
  try {
    const vannaResp = await fetch((process.env.VANNA_API_BASE_URL || 'http://localhost:8000') + '/generate-sql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: query })
    });
    const payload = await vannaResp.json();
    const sql = payload.sql || payload.query || '';
    const s = sql.trim().toLowerCase();
    if (!s.startsWith('select')) return res.status(400).json({ success:false, error: 'Only SELECT statements allowed from Vanna' });
    if (s.includes(';')) {
      const parts = s.split(';').filter(Boolean);
      if (parts.length > 1) return res.status(400).json({ success:false, error: 'Multiple statements not allowed' });
    }
    try {
      const { PrismaClient } = await import('@prisma/client');
      const prisma = new PrismaClient();
      const rows = await prisma.$queryRawUnsafe(sql);
      await prisma.$disconnect();
      return res.status(200).json({ success:true, data: { sql, rows } });
    } catch(e) {
      return res.status(200).json({ success:true, data: { sql, rows: payload.rows || [] } });
    }
  } catch(e) {
    return res.status(500).json({ success:false, error: e.message });
  }
}
