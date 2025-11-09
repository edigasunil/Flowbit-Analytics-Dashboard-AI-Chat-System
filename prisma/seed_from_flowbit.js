
/*
prisma/seed_from_flowbit.js
*/
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function safeGet(obj, pathArr) {
  return pathArr.reduce((acc, k) => (acc && acc[k] !== undefined) ? acc[k] : null, obj);
}

function toFloat(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return v;
  const s = String(v).replace(/[^0-9.\-]/g, '');
  const f = parseFloat(s);
  return isNaN(f) ? null : f;
}

async function main() {
  const raw = fs.readFileSync(path.join(__dirname, '..', 'data', 'Analytics_Test_Data.json'), 'utf-8');
  const docs = JSON.parse(raw);
  console.log('Found documents:', docs.length);
  for (const doc of docs) {
    try {
      const llm = safeGet(doc, ['extractedData','llmData']) || {};
      const invoiceObj = safeGet(llm, ['invoice','value']) || {};
      const vendorObj = safeGet(llm, ['vendor','value']) || {};
      const customerObj = safeGet(llm, ['customer','value']) || {};
      const summaryObj = safeGet(llm, ['summary','value']) || {};
      const lineItemsObj = safeGet(llm, ['lineItems','value','items','value']) || [];

      const externalId = doc._id || null;
      const invoiceNumber = safeGet(invoiceObj, ['invoiceId','value']) || null;
      const issueDateRaw = safeGet(invoiceObj, ['invoiceDate','value']) || null;
      const issueDate = issueDateRaw ? new Date(issueDateRaw) : null;
      const vendorName = safeGet(vendorObj, ['vendorName','value']) || null;
      const vendorTax = safeGet(vendorObj, ['vendorTaxId','value']) || null;
      const customerName = safeGet(customerObj, ['customerName','value']) || null;
      const totalAmountRaw = safeGet(summaryObj, ['invoiceTotal','value']);
      const totalAmount = toFloat(totalAmountRaw);

      // upsert vendor
      const vendor = await prisma.vendor.upsert({
        where: { name: vendorName || 'Unknown Vendor' },
        update: { taxId: vendorTax || undefined },
        create: { name: vendorName || 'Unknown Vendor', taxId: vendorTax || undefined }
      });

      let customer = null;
      if (customerName) {
        customer = await prisma.customer.upsert({
          where: { name: customerName },
          update: {},
          create: { name: customerName }
        });
      }

      // create invoice
      const invoice = await prisma.invoice.create({
        data: {
          externalId: externalId,
          invoiceNumber: invoiceNumber,
          vendorId: vendor.id,
          customerId: customer ? customer.id : null,
          issueDate: issueDate,
          totalAmount: totalAmount,
          status: safeGet(summaryObj, ['documentType']) || null
        }
      });

      // line items ingestion
      if (Array.isArray(lineItemsObj)) {
        for (const li of lineItemsObj) {
          const desc = safeGet(li, ['description','value']) || safeGet(li, ['description','path']) || null;
          const qty = toFloat(safeGet(li, ['quantity','value']));
          const unit = toFloat(safeGet(li, ['unitPrice','value']));
          const amt = toFloat(safeGet(li, ['totalPrice','value'])) || toFloat(safeGet(li, ['amount','value']));
          await prisma.lineItem.create({
            data: {
              invoiceId: invoice.id,
              description: desc,
              quantity: qty,
              unitPrice: unit,
              amount: amt,
              category: safeGet(li, ['Sachkonto','value']) || null
            }
          });
        }
      }

      console.log('Inserted invoice:', invoiceNumber, 'vendor:', vendorName);
    } catch (e) {
      console.error('Failed to ingest doc', doc._id, e.message);
    }
  }

  console.log('Seeding complete.');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
