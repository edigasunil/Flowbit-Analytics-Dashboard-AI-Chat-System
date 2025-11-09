
import { readJSONData } from '../../lib/utils.mjs';
export default async function handler(req,res){
  try {
    const start = req.query.startDate ? new Date(req.query.startDate) : null;
    const end = req.query.endDate ? new Date(req.query.endDate) : null;
    try {
      const { PrismaClient } = await import('@prisma/client');
      const prisma = new PrismaClient();
      const rows = await prisma.$queryRaw`SELECT COALESCE(due_date, issue_date)::date as date, SUM(total_amount) as expected_outflow FROM "Invoice" WHERE COALESCE(due_date, issue_date) IS NOT NULL GROUP BY date ORDER BY date;`;
      await prisma.$disconnect();
      return res.status(200).json({ success:true, data: rows });
    } catch(e) {
      const docs = readJSONData();
      const map = {};
      for (const d of docs) {
        const due = d?.extractedData?.llmData?.invoice?.value?.dueDate?.value || d?.extractedData?.llmData?.invoice?.value?.payment_due_date?.value;
        const amt = d?.extractedData?.llmData?.summary?.value?.invoiceTotal?.value;
        if (!due) continue;
        const date = new Date(due).toISOString().slice(0,10);
        map[date] = (map[date]||0) + (typeof amt === 'number' ? amt : (amt ? parseFloat(String(amt).replace(/[^0-9.-]/g,'')) : 0));
      }
      const out = Object.entries(map).map(([date,expected_outflow])=>({date,expected_outflow})).sort((a,b)=>a.date.localeCompare(b.date));
      return res.status(200).json({ success:true, data: out });
    }
  } catch(e){ res.status(500).json({ success:false, error: e.message }); }
}
