/* === HDC Invoice — Export to Excel === */

function exportToExcel() {
  var data = getFormData();
  data.grandTotal = data.subtotal + data.designFee - data.discount;
  data.balance = data.grandTotal - data.deposit;

  var isQuotation = (data.type === "quotation");
  var title = isQuotation ? "Quotation" : "INVOICE";
  var terms = data.terms || (isQuotation ? HDC_PROFILE.terms_quotation : HDC_PROFILE.terms_invoice);

  var ws_data = [];

  // Row 1: Title
  ws_data.push(["", "", "", "", "", "", "", title]);

  // Row 2-4: empty
  ws_data.push([]);
  ws_data.push([]);

  // Row 5: Company + Invoice No
  ws_data.push([HDC_PROFILE.company_tc, "", "", "", "", "", "", "發票單號:", data.invoiceNo]);

  // Row 6: empty
  ws_data.push([]);

  // Row 7: Date
  ws_data.push(["", "", "", "", "", "", "", "日期:", data.invoiceDate]);

  // Row 8: empty
  ws_data.push([]);

  // Row 9: Customer
  ws_data.push(["客户:", data.customerName, "", "", "", "聯絡方式:", data.customerContact]);

  // Row 10: Recipient
  ws_data.push(["收貨人:", data.recipientName, "", "", "", "收貨人電話:", data.recipientPhone]);

  // Row 11: Address
  ws_data.push(["地址:", data.address]);

  // Row 12: empty
  ws_data.push([]);

  // Row 13-14: Bilingual note
  ws_data.push(["Please check details of this delivery against your order and sign where indicated. Thank You."]);
  ws_data.push(["茲證明下列貨品及數量無誤. 謝謝."]);

  // Row 15: empty
  ws_data.push([]);

  // Row 16: Table header (English)
  ws_data.push(["Item", "Item No./ Code", "Product Name", "Description", "", "Quantity", "Unit", "Unit Price", "", "Total Price"]);

  // Row 17: Table header (Chinese)
  ws_data.push(["項目", "型號", "產品名稱", "產品描述", "", "數量", "單位", "單價", "", "總價"]);

  // Row 18+: Items
  for (var i = 0; i < data.items.length; i++) {
    var it = data.items[i];
    if (!it.productName && !it.description && !it.code && it.quantity === 0 && it.unitPrice === 0) continue;
    ws_data.push([
      it.item,
      it.code,
      it.productName,
      it.description,
      "",
      it.quantity || "",
      it.unit,
      it.unitPrice || "",
      "",
      it.total || ""
    ]);
  }

  // Empty row
  ws_data.push([]);

  // Amounts (order: subtotal → design fee → discount → grand total → deposit → balance)
  ws_data.push(["備註: " + (data.notes || HDC_PROFILE.note), "", "", "", "", "", "", "小計:", "", data.subtotal]);

  if (data.designFee > 0) {
    ws_data.push(["", "", "", "", "", "", "", "睇位/設計*:", "", data.designFee]);
  }

  if (data.discount > 0) {
    ws_data.push(["", "", "", "", "", "", "", "折扣:", "", -data.discount]);
  }

  ws_data.push([
    "入帳銀行戶口號碼: " + data.bankAccount,
    "", "", "", "", "", "", "總數:", "", data.grandTotal
  ]);

  if (data.deposit > 0) {
    ws_data.push([
      "FPS: " + data.fpsNo + "      TEL: " + data.paymentTel,
      "", "", "", "", "", "", "訂金:", "", data.deposit
    ]);
    ws_data.push([
      "公司戶口名稱: " + data.companyAccount,
      "", "", "", "", "", "", "尾數:", "", data.balance
    ]);
  } else {
    ws_data.push(["FPS: " + data.fpsNo + "      TEL: " + data.paymentTel]);
    ws_data.push(["公司戶口名稱: " + data.companyAccount]);
  }

  // Empty rows
  ws_data.push([]);

  // Terms
  ws_data.push(["Terms (條款):"]);
  for (var t = 0; t < terms.length; t++) {
    ws_data.push([(t + 1) + "." + terms[t]]);
  }

  // Empty rows
  ws_data.push([]);
  ws_data.push([]);

  // Signatures
  ws_data.push(["簽名:", "", "", "", "", "簽名:"]);
  ws_data.push(["", HDC_PROFILE.company_en, "", "", "", "", "Authorized signatory & Company chop"]);
  ws_data.push(["", "Name & Title:", "", "", "", "", "Name & Title:"]);
  ws_data.push(["", "Date:", "", "", "", "", "Date:"]);

  // Empty rows
  ws_data.push([]);
  ws_data.push([]);

  // Footer
  ws_data.push(["Website: " + HDC_PROFILE.website + "     Email: " + HDC_PROFILE.email + "     WhatsApp: " + HDC_PROFILE.whatsapp]);
  ws_data.push(["地址: " + HDC_PROFILE.address]);

  // Create workbook
  var wb = XLSX.utils.book_new();
  var ws = XLSX.utils.aoa_to_sheet(ws_data);

  // Set column widths
  ws["!cols"] = [
    { wch: 6 },   // A: Item
    { wch: 16 },  // B: Code
    { wch: 22 },  // C: Product Name
    { wch: 22 },  // D: Description
    { wch: 2 },   // E: spacer
    { wch: 8 },   // F: Quantity
    { wch: 8 },   // G: Unit
    { wch: 12 },  // H: Unit Price
    { wch: 2 },   // I: spacer
    { wch: 14 }   // J: Total Price
  ];

  XLSX.utils.book_append_sheet(wb, ws, title);

  // === Sheet 2: Data (for re-import) ===
  var dataSheet = [];
  dataSheet.push(["HDC_INVOICE_DATA", "v1"]);
  dataSheet.push(["type", data.type]);
  dataSheet.push(["invoiceNo", data.invoiceNo]);
  dataSheet.push(["invoiceDate", data.invoiceDate]);
  dataSheet.push(["customerName", data.customerName]);
  dataSheet.push(["customerContact", data.customerContact]);
  dataSheet.push(["recipientName", data.recipientName]);
  dataSheet.push(["recipientPhone", data.recipientPhone]);
  dataSheet.push(["address", data.address]);
  dataSheet.push(["notes", data.notes]);
  dataSheet.push(["designFee", data.designFee]);
  dataSheet.push(["deposit", data.deposit]);
  dataSheet.push(["discount", data.discount]);
  dataSheet.push(["bankAccount", data.bankAccount]);
  dataSheet.push(["fpsNo", data.fpsNo]);
  dataSheet.push(["paymentTel", data.paymentTel]);
  dataSheet.push(["companyAccount", data.companyAccount]);
  dataSheet.push([]);
  dataSheet.push([]);
  dataSheet.push(["TERMS"]);
  var exportTerms = data.terms || [];
  for (var ti = 0; ti < exportTerms.length; ti++) {
    dataSheet.push(["", exportTerms[ti]]);
  }
  dataSheet.push([]);
  dataSheet.push(["ITEMS", "code", "productName", "description", "quantity", "unit", "unitPrice"]);
  for (var j = 0; j < data.items.length; j++) {
    var item = data.items[j];
    if (!item.productName && !item.description && !item.code && item.quantity === 0 && item.unitPrice === 0) continue;
    dataSheet.push(["", item.code, item.productName, item.description, item.quantity, item.unit, item.unitPrice]);
  }

  var ws2 = XLSX.utils.aoa_to_sheet(dataSheet);
  XLSX.utils.book_append_sheet(wb, ws2, "DATA");

  // Generate filename
  var filename = (data.invoiceNo || title + "_" + data.invoiceDate || "invoice") + ".xlsx";
  filename = filename.replace(/[\/\\?%*:|"<>]/g, "_");

  XLSX.writeFile(wb, filename);

  // Record to customer history (if customerDB loaded and customer exists)
  if (typeof recordInvoiceToCustomer === "function" && data.customerName) {
    var recorded = recordInvoiceToCustomer({
      invoiceNo: data.invoiceNo,
      invoiceDate: data.invoiceDate,
      type: data.type,
      grandTotal: data.grandTotal
    });
    if (recorded) {
      alert("已記錄到客戶歷史。記得匯出客戶名單保存！");
    }
  }
}
