
import { readJSONData } from '../../lib/utils.mjs';
export default async function handler(req,res){
  try {
    const { q, status, page = 1, pageSize = 25, sortBy='issueDate', order='desc' } = req.query;
    const pg = parseInt(page), ps = parseInt(pageSize);
    try {
      const { PrismaClient } = await import('@prisma/client');
      const prisma = new PrismaClient();
      const total = await prisma.invoice.count();
      const invoices = await prisma.invoice.findMany({
        include: { vendor: true },
        orderBy: [{ issueDate: order==='asc' ? 'asc' : 'desc' }],
        skip: (pg-1)*ps,
        take: ps
      });
      await prisma.$disconnect();
      const data = invoices.map(i=>({ id:i.id, invoiceNumber: i.invoiceNumber, vendor: i.vendor?.name || null, issueDate: i.issueDate, amount: i.totalAmount, status: i.status }));
      return res.status(200).json({ success:true, meta:{ page:pg,pageSize:ps,total }, data });
    } catch(e) {
      const docs = readJSONData();
      let items = docs.map(d=>({
        id: d._id || null,
        invoiceNumber: d?.extractedData?.llmData?.invoice?.value?.invoiceId?.value || null,
        vendor: d?.extractedData?.llmData?.vendor?.value?.vendorName?.value || null,
        issueDate: d?.extractedData?.llmData?.invoice?.value?.invoiceDate?.value || null,
        amount: d?.extractedData?.llmData?.summary?.value?.invoiceTotal?.value || null,
        status: d?.extractedData?.llmData?.summary?.value?.documentType?.value || null
      }));
      if (q) items = items.filter(it => (it.invoiceNumber && it.invoiceNumber.toLowerCase().includes(q.toLowerCase())) || (it.vendor && it.vendor.toLowerCase().includes(q.toLowerCase())));
      const total = items.length;
      items = items.slice((pg-1)*ps, (pg-1)*ps + ps);
      return res.status(200).json({ success:true, meta:{ page:pg,pageSize:ps,total }, data: items });
    }
  } catch(e){ res.status(500).json({ success:false, error: e.message }); }
}
