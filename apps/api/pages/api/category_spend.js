
import { readJSONData } from '../../lib/utils.mjs';
export default async function handler(req,res){
  try {
    try {
      const { PrismaClient } = await import('@prisma/client');
      const prisma = new PrismaClient();
      const rows = await prisma.$queryRaw`SELECT category, SUM(amount) as spend FROM "LineItem" GROUP BY category ORDER BY spend DESC;`;
      await prisma.$disconnect();
      return res.status(200).json({ success:true, data: rows });
    } catch(e) {
      const docs = readJSONData();
      const map = {};
      for (const d of docs) {
        const items = d?.extractedData?.llmData?.lineItems?.value?.items?.value || [];
        for (const it of items) {
          const cat = it?.Sachkonto?.value || it?.category?.value || 'Uncategorized';
          const amt = it?.totalPrice?.value || it?.amount?.value || 0;
          const num = typeof amt === 'number' ? amt : (amt ? parseFloat(String(amt).replace(/[^0-9.-]/g,'')) : 0);
          map[cat] = (map[cat]||0) + num;
        }
      }
      const out = Object.entries(map).map(([category,spend])=>({category,spend})).sort((a,b)=>b.spend-a.spend);
      return res.status(200).json({ success:true, data: out });
    }
  } catch(e){ res.status(500).json({ success:false, error: e.message }); }
}
