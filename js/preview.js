/* === HDC Invoice — Preview & Print === */

function showPreview(callback) {
  var data = getFormData();
  data.grandTotal = data.subtotal + data.designFee - data.discount;
  data.balance = data.grandTotal - data.deposit;

  var isQuotation = (data.type === "quotation");
  var title = isQuotation ? "Quotation" : "INVOICE";
  var terms = data.terms || (isQuotation ? HDC_PROFILE.terms_quotation : HDC_PROFILE.terms_invoice);

  // Build items HTML
  var itemsHtml = "";
  for (var i = 0; i < data.items.length; i++) {
    var it = data.items[i];
    if (!it.productName && !it.description && !it.code && it.quantity === 0 && it.unitPrice === 0) continue;
    itemsHtml +=
      "<tr>" +
      "<td style='text-align:center'>" + it.item + "</td>" +
      "<td>" + esc(it.code) + "</td>" +
      "<td>" + esc(it.productName) + "</td>" +
      "<td>" + esc(it.description) + "</td>" +
      "<td style='text-align:center'>" + (it.quantity || "") + "</td>" +
      "<td style='text-align:center'>" + esc(it.unit) + "</td>" +
      "<td style='text-align:right'>" + (it.unitPrice ? "$" + formatNum(it.unitPrice) : "") + "</td>" +
      "<td style='text-align:right'>" + (it.total ? "$" + formatNum(it.total) : "") + "</td>" +
      "</tr>";
  }

  // Build terms HTML
  var termsHtml = "";
  for (var t = 0; t < terms.length; t++) {
    termsHtml += "<div>" + (t + 1) + "." + esc(terms[t]) + "</div>";
  }

  // Amounts section (order: subtotal → design fee → discount → grand total → deposit → balance)
  var amountsHtml = "";
  amountsHtml += "<tr><td colspan='6'></td><td style='text-align:right;font-weight:600'>小計:</td><td style='text-align:right'>$" + formatNum(data.subtotal) + "</td></tr>";
  if (data.designFee > 0) {
    amountsHtml += "<tr><td colspan='6'></td><td style='text-align:right;font-weight:600'>睇位/設計*:</td><td style='text-align:right'>$" + formatNum(data.designFee) + "</td></tr>";
  }
  if (data.discount > 0) {
    amountsHtml += "<tr><td colspan='6'></td><td style='text-align:right;font-weight:600'>折扣:</td><td style='text-align:right'>-$" + formatNum(data.discount) + "</td></tr>";
  }
  amountsHtml += "<tr><td colspan='6'></td><td style='text-align:right;font-weight:600;border-top:2px solid #333'>總數:</td><td style='text-align:right;font-weight:700;font-size:15px;border-top:2px solid #333'>$" + formatNum(data.grandTotal) + "</td></tr>";
  if (data.deposit > 0) {
    amountsHtml += "<tr><td colspan='6'></td><td style='text-align:right;font-weight:600'>訂金:</td><td style='text-align:right'>$" + formatNum(data.deposit) + "</td></tr>";
    amountsHtml += "<tr><td colspan='6'></td><td style='text-align:right;font-weight:600'>尾數:</td><td style='text-align:right'>$" + formatNum(data.balance) + "</td></tr>";
  }

  var html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><style>' +
    'body{font-family:"Microsoft JhengHei","PingFang TC",Arial,sans-serif;font-size:12px;margin:30px 40px;color:#333}' +
    'h1{text-align:center;font-size:22px;margin:0 0 20px;letter-spacing:3px}' +
    '.header{display:flex;justify-content:space-between;margin-bottom:15px}' +
    '.company{font-size:14px;font-weight:700;display:flex;align-items:center}' +
    '.meta-table td{padding:2px 8px;font-size:12px}' +
    '.meta-table td:first-child{font-weight:600}' +
    '.customer{margin:10px 0;font-size:12px}' +
    '.customer td{padding:2px 6px}' +
    '.customer td:first-child{font-weight:600;width:80px}' +
    '.note-bilingual{font-size:10px;color:#666;margin:8px 0}' +
    'table.items{width:100%;border-collapse:collapse;margin:10px 0}' +
    'table.items th{background:#2c3e50;color:#fff;padding:6px 4px;font-size:11px;border:1px solid #2c3e50}' +
    'table.items td{border:1px solid #ccc;padding:4px 6px;font-size:11px}' +
    '.footer-section{margin-top:15px;font-size:11px}' +
    '.terms{font-size:10px;color:#555;margin:10px 0;line-height:1.6}' +
    '.terms div{margin:1px 0}' +
    '.bank-info{font-size:11px;margin:8px 0}' +
    '.sig-section{display:flex;justify-content:space-between;margin-top:40px}' +
    '.sig-block{width:45%}' +
    '.sig-block .sig-line{border-top:1px solid #333;margin-top:50px;padding-top:5px;font-size:10px}' +
    '.bottom-bar{text-align:center;font-size:9px;color:#888;margin-top:30px;border-top:1px solid #ddd;padding-top:8px}' +
    '@page{size:A4;margin:0}' +
    '@media print{body{margin:0;padding:10mm 15mm}}' +
    '</style></head><body>' +

    '<h1>' + title + '</h1>' +

    '<div class="header">' +
    '<div class="company">' +
    (logoDataUrl ? '<img src="' + logoDataUrl + '" style="height:70px;margin-right:10px;vertical-align:middle">' : '') +
    '<span>' + esc(HDC_PROFILE.company_tc) + '</span></div>' +
    '<table class="meta-table">' +
    '<tr><td>發票單號:</td><td>' + esc(data.invoiceNo) + '</td></tr>' +
    '<tr><td>日期:</td><td>' + esc(data.invoiceDate) + '</td></tr>' +
    '</table>' +
    '</div>' +

    '<table class="customer">' +
    '<tr><td>客户:</td><td>' + esc(data.customerName) + '</td><td>聯絡方式:</td><td>' + esc(data.customerContact) + '</td></tr>' +
    '<tr><td>收貨人:</td><td>' + esc(data.recipientName) + '</td><td>收貨人電話:</td><td>' + esc(data.recipientPhone) + '</td></tr>' +
    '<tr><td>地址:</td><td colspan="3">' + esc(data.address) + '</td></tr>' +
    '</table>' +

    '<div class="note-bilingual">Please check details of this delivery against your order and sign where indicated. Thank You.<br>茲證明下列貨品及數量無誤. 謝謝.</div>' +

    '<table class="items">' +
    '<thead><tr>' +
    '<th>項目</th><th>型號</th><th>產品名稱</th><th>產品描述</th><th>數量</th><th>單位</th><th>單價</th><th>總價</th>' +
    '</tr></thead>' +
    '<tbody>' + itemsHtml + amountsHtml + '</tbody>' +
    '</table>' +

    '<div class="footer-section">' +
    '<div><strong>備註:</strong> ' + esc(data.notes) + '</div>' +
    '<div class="terms"><strong>Terms (條款):</strong><br>' + termsHtml + '</div>' +
    '<div class="bank-info">' +
    '入帳銀行戶口號碼: ' + esc(data.bankAccount) + '<br>' +
    'FPS: ' + esc(data.fpsNo) + '&nbsp;&nbsp;&nbsp;TEL: ' + esc(data.paymentTel) + '<br>' +
    '公司戶口名稱: ' + esc(data.companyAccount) +
    '</div>' +
    '</div>' +

    '<div class="sig-section">' +
    '<div class="sig-block"><div>簽名:</div><div class="sig-line">' + esc(HDC_PROFILE.company_en) + '<br>Name & Title:<br>Date:</div></div>' +
    '<div class="sig-block"><div>簽名:</div><div class="sig-line">Authorized signatory & Company chop<br>Name & Title:<br>Date:</div></div>' +
    '</div>' +

    '<div class="bottom-bar">' +
    'Website: ' + esc(HDC_PROFILE.website) + '&nbsp;&nbsp;&nbsp;Email: ' + esc(HDC_PROFILE.email) +
    '&nbsp;&nbsp;&nbsp;WhatsApp: ' + esc(HDC_PROFILE.whatsapp) + '<br>' +
    '地址: ' + esc(HDC_PROFILE.address) +
    '</div>' +

    '</body></html>';

  var modal = document.getElementById("previewModal");
  var frame = document.getElementById("previewFrame");
  modal.style.display = "block";

  frame.onload = function() {
    if (callback) callback();
  };

  // Write to iframe
  var doc = frame.contentDocument || frame.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();
}

function esc(str) {
  if (!str) return "";
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
