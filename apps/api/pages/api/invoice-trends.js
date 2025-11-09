
import { readJSONData } from '../../lib/utils.mjs';
export default async function handler(req,res){
  try {
    try {
      const { PrismaClient } = await import('@prisma/client');
      const prisma = new PrismaClient();
      const rows = await prisma.$queryRaw`SELECT to_char(date_trunc('month', COALESCE(issue_date, created_at)),'YYYY-MM') AS month, COUNT(*) AS invoice_count, COALESCE(SUM(total_amount),0) AS spend FROM "Invoice" GROUP BY month ORDER BY month;`;
      await prisma.$disconnect();
      return res.status(200).json({ success:true, data: rows });
    } catch(e) {
      const docs = readJSONData();
      const map = {};
      for (const d of docs) {
        const issue = d?.extractedData?.llmData?.invoice?.value?.invoiceDate?.value || d?.extractedData?.llmData?.invoice?.value?.issueDate?.value;
        const total = d?.extractedData?.llmData?.summary?.value?.invoiceTotal?.value;
        if (!issue) continue;
        const month = new Date(issue).toISOString().slice(0,7);
        if (!map[month]) map[month] = { month, invoice_count:0, spend:0 };
        map[month].invoice_count += 1;
        const num = typeof total === 'number' ? total : (total ? parseFloat(String(total).replace(/[^0-9.-]/g,'')) : 0);
        map[month].spend += num;
      }
      const out = Object.values(map).sort((a,b)=> a.month.localeCompare(b.month));
      return res.status(200).json({ success:true, data: out });
    }
  } catch(e){
    res.status(500).json({ success:false, error: e.message });
  }
}
