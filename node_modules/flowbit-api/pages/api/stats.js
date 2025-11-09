
import { readJSONData } from '../../lib/utils.mjs';
export default async function handler(req,res){
  try {
    let totalSpend = 0, count=0, docsWithTotal=0;
    try {
      const { PrismaClient } = await import('@prisma/client');
      const prisma = new PrismaClient();
      const invoices = await prisma.invoice.findMany({ select: { totalAmount: true } });
      for (const i of invoices) {
        if (i.totalAmount !== null) { totalSpend += parseFloat(i.totalAmount); docsWithTotal++; }
        count++;
      }
      await prisma.$disconnect();
    } catch(e) {
      const docs = readJSONData();
      for (const d of docs) {
        const v = d?.extractedData?.llmData?.summary?.value?.invoiceTotal?.value;
        const num = typeof v === 'number' ? v : (v ? parseFloat(String(v).replace(/[^0-9.-]/g,'')) : NaN);
        if (!isNaN(num)) { totalSpend += num; docsWithTotal++; }
        count++;
      }
    }
    const avg = docsWithTotal ? (totalSpend/docsWithTotal) : 0;
    res.status(200).json({ success:true, data: { totalSpendYTD: totalSpend.toFixed(2), totalInvoicesProcessed: count, documentsUploaded: count, averageInvoiceValue: avg.toFixed(2) } });
  } catch(e){
    res.status(500).json({ success:false, error: e.message });
  }
}
