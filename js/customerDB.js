/* === HDC Invoice — Customer Database === */
/* ES5 only. Shared by index.html and customers.html. */
/* Depends on SheetJS (lib/xlsx.full.min.js) for Excel import/export. */

var HDC_CUSTOMERS = [];
var HDC_CUSTOMERS_DIRTY = false;

/* === CRUD === */

function customerCreate(data) {
  var customer = {
    id: "cust_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
    customerName: (data.customerName || "").trim(),
    customerContact: (data.customerContact || "").trim(),
    recipientName: (data.recipientName || "").trim(),
    recipientPhone: (data.recipientPhone || "").trim(),
    address: (data.address || "").trim(),
    notes: (data.notes || "").trim(),
    history: data.history || []
  };
  if (!customer.customerName) {
    alert("客戶名稱不能為空。");
    return null;
  }
  HDC_CUSTOMERS.push(customer);
  HDC_CUSTOMERS_DIRTY = true;
  return customer;
}

function customerUpdate(id, data) {
  var cust = customerFindById(id);
  if (!cust) return null;
  if (data.customerName !== undefined) cust.customerName = (data.customerName || "").trim();
  if (data.customerContact !== undefined) cust.customerContact = (data.customerContact || "").trim();
  if (data.recipientName !== undefined) cust.recipientName = (data.recipientName || "").trim();
  if (data.recipientPhone !== undefined) cust.recipientPhone = (data.recipientPhone || "").trim();
  if (data.address !== undefined) cust.address = (data.address || "").trim();
  if (data.notes !== undefined) cust.notes = (data.notes || "").trim();
  if (!cust.customerName) {
    alert("客戶名稱不能為空。");
    return null;
  }
  HDC_CUSTOMERS_DIRTY = true;
  return cust;
}

function customerDelete(id) {
  for (var i = 0; i < HDC_CUSTOMERS.length; i++) {
    if (HDC_CUSTOMERS[i].id === id) {
      HDC_CUSTOMERS.splice(i, 1);
      HDC_CUSTOMERS_DIRTY = true;
      return true;
    }
  }
  return false;
}

function customerFindById(id) {
  for (var i = 0; i < HDC_CUSTOMERS.length; i++) {
    if (HDC_CUSTOMERS[i].id === id) return HDC_CUSTOMERS[i];
  }
  return null;
}

function customerSearch(query) {
  if (!query) return HDC_CUSTOMERS.slice();
  var q = query.toLowerCase();
  var results = [];
  for (var i = 0; i < HDC_CUSTOMERS.length; i++) {
    var c = HDC_CUSTOMERS[i];
    if (
      (c.customerName && c.customerName.toLowerCase().indexOf(q) !== -1) ||
      (c.customerContact && c.customerContact.toLowerCase().indexOf(q) !== -1) ||
      (c.recipientName && c.recipientName.toLowerCase().indexOf(q) !== -1) ||
      (c.address && c.address.toLowerCase().indexOf(q) !== -1)
    ) {
      results.push(c);
    }
  }
  return results;
}

/* === Export Customers to Excel === */

function exportCustomersExcel() {
  var today = new Date().toISOString().split("T")[0];

  // Sheet 1: 客戶名單
  var custData = [];
  custData.push(["客戶名稱", "聯絡方式", "收貨人", "收貨人電話", "地址", "備註"]);
  for (var i = 0; i < HDC_CUSTOMERS.length; i++) {
    var c = HDC_CUSTOMERS[i];
    custData.push([
      c.customerName || "",
      c.customerContact || "",
      c.recipientName || "",
      c.recipientPhone || "",
      c.address || "",
      c.notes || ""
    ]);
  }

  var wb = XLSX.utils.book_new();
  var ws1 = XLSX.utils.aoa_to_sheet(custData);
  ws1["!cols"] = [
    { wch: 24 },  // 客戶名稱
    { wch: 16 },  // 聯絡方式
    { wch: 14 },  // 收貨人
    { wch: 16 },  // 收貨人電話
    { wch: 30 },  // 地址
    { wch: 16 }   // 備註
  ];
  XLSX.utils.book_append_sheet(wb, ws1, "客戶名單");

  // Sheet 2: 歷史記錄
  var histData = [];
  histData.push(["客戶名稱", "Invoice 編號", "日期", "類型", "總額"]);
  for (var j = 0; j < HDC_CUSTOMERS.length; j++) {
    var cust = HDC_CUSTOMERS[j];
    if (cust.history && cust.history.length > 0) {
      for (var h = 0; h < cust.history.length; h++) {
        var rec = cust.history[h];
        histData.push([
          cust.customerName,
          rec.invoiceNo || "",
          rec.date || "",
          rec.type || "",
          rec.grandTotal || 0
        ]);
      }
    }
  }
  var ws2 = XLSX.utils.aoa_to_sheet(histData);
  ws2["!cols"] = [
    { wch: 24 },  // 客戶名稱
    { wch: 22 },  // Invoice 編號
    { wch: 14 },  // 日期
    { wch: 10 },  // 類型
    { wch: 12 }   // 總額
  ];
  XLSX.utils.book_append_sheet(wb, ws2, "歷史記錄");

  var filename = "HDC_客戶名單_" + today + ".xlsx";
  XLSX.writeFile(wb, filename);
  HDC_CUSTOMERS_DIRTY = false;
}

/* === Import Customers from Excel === */

function importCustomersExcel(file, callback) {
  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var data = new Uint8Array(e.target.result);
      var workbook = XLSX.read(data, { type: "array" });

      // Find the customer sheet
      var sheetName = null;
      for (var s = 0; s < workbook.SheetNames.length; s++) {
        if (workbook.SheetNames[s].indexOf("客戶") !== -1) {
          sheetName = workbook.SheetNames[s];
          break;
        }
      }
      if (!sheetName) sheetName = workbook.SheetNames[0];

      var sheet = workbook.Sheets[sheetName];
      var rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });

      if (rows.length < 2) {
        alert("Excel 入面搵唔到客戶資料。\n請確認第一行係標題列（客戶名稱、聯絡方式...）");
        return;
      }

      // Detect column mapping from header row
      var header = rows[0];
      var colMap = { name: -1, contact: -1, recipient: -1, phone: -1, address: -1, notes: -1 };
      for (var ci = 0; ci < header.length; ci++) {
        var h = String(header[ci]).trim();
        if (h.indexOf("客戶") !== -1 && h.indexOf("名") !== -1) colMap.name = ci;
        else if (h.indexOf("聯絡") !== -1 || h.indexOf("WhatsApp") !== -1) colMap.contact = ci;
        else if (h.indexOf("收貨人電話") !== -1 || (h.indexOf("收貨") !== -1 && h.indexOf("電話") !== -1)) colMap.phone = ci;
        else if (h.indexOf("收貨人") !== -1 || h.indexOf("收貨") !== -1) colMap.recipient = ci;
        else if (h.indexOf("地址") !== -1) colMap.address = ci;
        else if (h.indexOf("備註") !== -1) colMap.notes = ci;
      }

      // Fallback: assume standard column order if header not detected
      if (colMap.name === -1) {
        colMap = { name: 0, contact: 1, recipient: 2, phone: 3, address: 4, notes: 5 };
      }

      var added = 0;
      var updated = 0;
      for (var r = 1; r < rows.length; r++) {
        var row = rows[r];
        var name = String(row[colMap.name] || "").trim();
        if (!name) continue;

        // Check if customer already exists (match by name)
        var existing = null;
        var nameLC = name.toLowerCase();
        for (var ei = 0; ei < HDC_CUSTOMERS.length; ei++) {
          if (HDC_CUSTOMERS[ei].customerName.toLowerCase().trim() === nameLC) {
            existing = HDC_CUSTOMERS[ei];
            break;
          }
        }

        if (existing) {
          // Update fields if the incoming value is non-empty
          var contact = colMap.contact >= 0 ? String(row[colMap.contact] || "").trim() : "";
          var recip = colMap.recipient >= 0 ? String(row[colMap.recipient] || "").trim() : "";
          var phone = colMap.phone >= 0 ? String(row[colMap.phone] || "").trim() : "";
          var addr = colMap.address >= 0 ? String(row[colMap.address] || "").trim() : "";
          var note = colMap.notes >= 0 ? String(row[colMap.notes] || "").trim() : "";
          if (contact) existing.customerContact = contact;
          if (recip) existing.recipientName = recip;
          if (phone) existing.recipientPhone = phone;
          if (addr) existing.address = addr;
          if (note) existing.notes = note;
          updated++;
        } else {
          HDC_CUSTOMERS.push({
            id: "cust_" + Date.now() + "_" + Math.floor(Math.random() * 1000) + "_" + r,
            customerName: name,
            customerContact: colMap.contact >= 0 ? String(row[colMap.contact] || "").trim() : "",
            recipientName: colMap.recipient >= 0 ? String(row[colMap.recipient] || "").trim() : "",
            recipientPhone: colMap.phone >= 0 ? String(row[colMap.phone] || "").trim() : "",
            address: colMap.address >= 0 ? String(row[colMap.address] || "").trim() : "",
            notes: colMap.notes >= 0 ? String(row[colMap.notes] || "").trim() : "",
            history: []
          });
          added++;
        }
      }

      // Also import history if the sheet exists
      for (var si = 0; si < workbook.SheetNames.length; si++) {
        if (workbook.SheetNames[si].indexOf("歷史") !== -1) {
          var histSheet = workbook.Sheets[workbook.SheetNames[si]];
          var histRows = XLSX.utils.sheet_to_json(histSheet, { header: 1, defval: "" });
          for (var hr = 1; hr < histRows.length; hr++) {
            var hrow = histRows[hr];
            var custName = String(hrow[0] || "").trim();
            if (!custName) continue;
            var target = null;
            for (var ti = 0; ti < HDC_CUSTOMERS.length; ti++) {
              if (HDC_CUSTOMERS[ti].customerName === custName) {
                target = HDC_CUSTOMERS[ti];
                break;
              }
            }
            if (!target) continue;
            if (!target.history) target.history = [];
            var invNo = String(hrow[1] || "");
            // Deduplicate
            var exists = false;
            for (var di = 0; di < target.history.length; di++) {
              if (target.history[di].invoiceNo === invNo) { exists = true; break; }
            }
            if (!exists) {
              target.history.push({
                invoiceNo: invNo,
                date: String(hrow[2] || ""),
                type: String(hrow[3] || ""),
                grandTotal: parseFloat(hrow[4]) || 0
              });
            }
          }
          break;
        }
      }

      HDC_CUSTOMERS_DIRTY = true;
      alert("匯入完成！新增 " + added + " 個客戶，更新 " + updated + " 個客戶。");
      if (callback) callback();
    } catch (err) {
      alert("匯入失敗：" + err.message);
    }
  };
  reader.readAsArrayBuffer(file);
}

/* === Download Customer Template Excel === */

function downloadCustomerTemplate() {
  var tplData = [];
  tplData.push(["客戶名稱", "聯絡方式", "收貨人", "收貨人電話", "地址", "備註"]);
  tplData.push(["ABC Design Limited", "9123-4567", "陳大文", "9876-5432", "觀塘工業大廈 12 樓", "VIP 客戶"]);
  tplData.push(["王先生", "6234-5678", "王先生", "6234-5678", "沙田第一城 3座 15樓 A室", ""]);
  tplData.push(["Happy Garden 管理處", "2345-6789", "李小姐", "9111-2222", "元朗 Happy Garden 第5期會所", "每月定期訂花"]);

  var wb = XLSX.utils.book_new();
  var ws = XLSX.utils.aoa_to_sheet(tplData);
  ws["!cols"] = [
    { wch: 24 },
    { wch: 16 },
    { wch: 14 },
    { wch: 16 },
    { wch: 30 },
    { wch: 16 }
  ];
  XLSX.utils.book_append_sheet(wb, ws, "客戶名單");
  XLSX.writeFile(wb, "HDC_客戶名單範例.xlsx");
}

/* === Invoice History Recording === */

function recordInvoiceToCustomer(data) {
  if (!data.customerName) return false;
  var nameLC = data.customerName.toLowerCase().trim();

  var matched = null;
  for (var i = 0; i < HDC_CUSTOMERS.length; i++) {
    if (HDC_CUSTOMERS[i].customerName.toLowerCase().trim() === nameLC) {
      matched = HDC_CUSTOMERS[i];
      break;
    }
  }

  if (!matched) return false;
  if (!matched.history) matched.history = [];

  // Deduplicate by invoiceNo
  var invoiceNo = data.invoiceNo || "";
  if (invoiceNo) {
    for (var h = 0; h < matched.history.length; h++) {
      if (matched.history[h].invoiceNo === invoiceNo) {
        matched.history[h].date = data.invoiceDate || new Date().toISOString().split("T")[0];
        matched.history[h].type = data.type || "invoice";
        matched.history[h].grandTotal = data.grandTotal || 0;
        HDC_CUSTOMERS_DIRTY = true;
        return true;
      }
    }
  }

  matched.history.push({
    invoiceNo: invoiceNo,
    date: data.invoiceDate || new Date().toISOString().split("T")[0],
    type: data.type || "invoice",
    grandTotal: data.grandTotal || 0
  });
  HDC_CUSTOMERS_DIRTY = true;
  return true;
}
