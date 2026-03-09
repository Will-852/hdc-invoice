/* === HDC Invoice — Import from Excel === */

/*
  Reads the "DATA" sheet from previously exported Excel files.
  This sheet contains structured key-value pairs for easy parsing.
  Falls back to reading the INVOICE/Quotation sheet if DATA sheet missing.
*/

function importExcelFile(file) {
  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var data = new Uint8Array(e.target.result);
      var workbook = XLSX.read(data, { type: "array" });

      // Try DATA sheet first (our structured format)
      if (workbook.SheetNames.indexOf("DATA") !== -1) {
        importFromDataSheet(workbook);
        return;
      }

      // Fallback: try parsing INVOICE or Quotation sheet
      var sheetName = workbook.SheetNames[0];
      importFromInvoiceSheet(workbook, sheetName);

    } catch (err) {
      alert("匯入失敗：" + err.message);
    }
  };
  reader.readAsArrayBuffer(file);
}

function importFromDataSheet(workbook) {
  var sheet = workbook.Sheets["DATA"];
  var rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });

  // Verify format
  if (!rows[0] || String(rows[0][0]) !== "HDC_INVOICE_DATA") {
    alert("呢個唔係 HDC Invoice 格式嘅 Excel。");
    return;
  }

  // Parse key-value pairs
  var kvMap = {};
  var items = [];
  var terms = [];
  var section = "kv"; // "kv" | "terms" | "items"

  for (var i = 1; i < rows.length; i++) {
    var row = rows[i];
    var key = String(row[0] || "").trim();

    if (key === "TERMS") { section = "terms"; continue; }
    if (key === "ITEMS") { section = "items"; continue; }

    if (section === "items") {
      var code = String(row[1] || "");
      var productName = String(row[2] || "");
      var description = String(row[3] || "");
      var quantity = parseFloat(row[4]) || 0;
      var unit = String(row[5] || "");
      var unitPrice = parseFloat(row[6]) || 0;

      if (productName || description || code || quantity > 0 || unitPrice > 0) {
        items.push({
          code: code,
          productName: productName,
          description: description,
          quantity: quantity,
          unit: unit,
          unitPrice: unitPrice
        });
      }
    } else if (section === "terms") {
      var termText = String(row[1] || "").trim();
      if (termText) terms.push(termText);
    } else if (key) {
      kvMap[key] = row[1];
    }
  }

  // Set tab
  if (kvMap.type === "quotation") {
    document.querySelector('[data-tab="quotation"]').click();
  } else {
    document.querySelector('[data-tab="invoice"]').click();
  }

  // Fill form
  fillFormFromData({
    invoiceNo: kvMap.invoiceNo || "",
    invoiceDate: kvMap.invoiceDate || "",
    customerName: kvMap.customerName || "",
    customerContact: kvMap.customerContact || "",
    recipientName: kvMap.recipientName || "",
    recipientPhone: kvMap.recipientPhone || "",
    address: kvMap.address || "",
    notes: kvMap.notes || "",
    designFee: parseFloat(kvMap.designFee) || 0,
    deposit: parseFloat(kvMap.deposit) || 0,
    discount: parseFloat(kvMap.discount) || 0,
    bankAccount: kvMap.bankAccount || "",
    fpsNo: kvMap.fpsNo || "",
    paymentTel: kvMap.paymentTel || "",
    companyAccount: kvMap.companyAccount || "",
    items: items,
    terms: terms.length > 0 ? terms : null
  });

  alert("成功匯入 Invoice: " + (kvMap.invoiceNo || "(無編號)") + "\n項目數: " + items.length);
}

function importFromInvoiceSheet(workbook, sheetName) {
  var sheet = workbook.Sheets[sheetName];
  var rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });

  // Try to parse HDC invoice format
  // Row 4 (idx 3): company + invoice no
  // Row 6 (idx 5): date
  // Row 8 (idx 7): customer
  // Row 9 (idx 8): recipient
  // Row 10 (idx 9): address
  // Row 16 (idx 15): header
  // Row 17+ (idx 16+): items

  var formData = {
    invoiceNo: "",
    invoiceDate: "",
    customerName: "",
    customerContact: "",
    recipientName: "",
    recipientPhone: "",
    address: "",
    notes: "",
    designFee: 0,
    deposit: 0,
    discount: 0,
    items: []
  };

  // Scan for known patterns
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    var cell0 = String(row[0] || "");
    var cell7 = String(row[7] || "");

    // Invoice number
    if (cell7.indexOf("發票單號") !== -1 && row[8]) {
      formData.invoiceNo = String(row[8]);
    }

    // Date
    if (cell7.indexOf("日期") !== -1 && row[8]) {
      var dateVal = row[8];
      if (dateVal instanceof Date) {
        formData.invoiceDate = dateVal.toISOString().split("T")[0];
      } else {
        formData.invoiceDate = String(dateVal);
      }
    }

    // Customer
    if (cell0.indexOf("客户") !== -1 && row[1]) {
      formData.customerName = String(row[1]);
      if (row[6]) formData.customerContact = String(row[6]);
    }

    // Recipient
    if (cell0.indexOf("收貨人") !== -1 && row[1]) {
      formData.recipientName = String(row[1]);
      if (row[6]) formData.recipientPhone = String(row[6]);
    }

    // Address
    if (cell0.indexOf("地址") !== -1 && row[1] && cell0.indexOf("新界") === -1) {
      formData.address = String(row[1]);
    }

    // Item rows: first cell is a number
    var itemNum = parseInt(cell0);
    if (itemNum > 0 && itemNum < 100) {
      var unitPrice = parseFloat(row[7]) || 0;
      var quantity = parseFloat(row[5]) || 0;
      formData.items.push({
        code: String(row[1] || ""),
        productName: String(row[2] || ""),
        description: String(row[3] || ""),
        quantity: quantity,
        unit: String(row[6] || ""),
        unitPrice: unitPrice
      });
    }

    // Amounts
    if (cell7.indexOf("設計") !== -1 && row[9]) formData.designFee = parseFloat(row[9]) || 0;
    if (cell7.indexOf("訂金") !== -1 && row[9]) formData.deposit = parseFloat(row[9]) || 0;
    if (cell7.indexOf("折扣") !== -1 && row[9]) formData.discount = Math.abs(parseFloat(row[9])) || 0;

    // Notes
    if (cell0.indexOf("備註") !== -1) {
      formData.notes = cell0.replace("備註:", "").replace("備註: ", "").trim();
    }
  }

  // Detect type from sheet name or title
  if (sheetName.toLowerCase().indexOf("quotation") !== -1 || String(rows[0][7] || "").indexOf("Quotation") !== -1) {
    document.querySelector('[data-tab="quotation"]').click();
  }

  if (formData.items.length === 0) {
    alert("未能從呢個 Excel 檔案讀取到項目數據。\n請確認格式同 HDC Invoice Template 一致。");
    return;
  }

  fillFormFromData(formData);
  alert("成功匯入: " + (formData.invoiceNo || "(無編號)") + "\n項目數: " + formData.items.length);
}
