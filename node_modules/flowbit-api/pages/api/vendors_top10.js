
import { readJSONData } from '../../lib/utils.mjs';
export default async function handler(req,res){
  try {
    const limit = parseInt(req.query.limit || '10');
    try {
      const { PrismaClient } = await import('@prisma/client');
      const prisma = new PrismaClient();
      const rows = await prisma.$queryRaw`SELECT v.name as vendor, SUM(i.total_amount) as spend FROM "Invoice" i JOIN "Vendor" v ON i.vendorId = v.id GROUP BY v.name ORDER BY spend DESC LIMIT ${limit};`;
      await prisma.$disconnect();
      return res.status(200).json({ success:true, data: rows });
    } catch(e) {
      const docs = readJSONData();
      const map = {};
      for (const d of docs) {
        const vendor = d?.extractedData?.llmData?.vendor?.value?.vendorName?.value || d?.extractedData?.llmData?.vendor?.value?.name?.value || 'Unknown';
        const total = d?.extractedData?.llmData?.summary?.value?.invoiceTotal?.value;
        const num = typeof total === 'number' ? total : (total ? parseFloat(String(total).replace(/[^0-9.-]/g,'')) : 0);
        map[vendor] = (map[vendor]||0) + num;
      }
      const out = Object.entries(map).map(([vendor,spend])=>({vendor,spend})).sort((a,b)=>b.spend-a.spend).slice(0,limit);
      return res.status(200).json({ success:true, data: out });
    }
  } catch(e){ res.status(500).json({ success:false, error: e.message }); }
}
