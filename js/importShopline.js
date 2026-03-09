/* === HDC Invoice — Shopline XLSX/CSV Import === */

/*
  Shopline BulkUpdateForm format:
  Row 1: English headers (67 columns)
  Row 2: Chinese headers
  Row 3+: Data

  Finds columns by header text (not hardcoded index).
  This survives Shopline format changes.
*/

function findShoplineColumns(row1, row2) {
  var col = { PRODUCT_NAME_TC: -1, SKU: -1, REGULAR_PRICE: -1, VARIANT_TC: -1, VARIANT_PRICE: -1 };

  for (var i = 0; i < row1.length; i++) {
    var en = String(row1[i] || "").toLowerCase().trim();
    var tc = String(row2[i] || "").trim();

    if (tc.indexOf("商品名稱") !== -1 && tc.indexOf("繁中") !== -1) col.PRODUCT_NAME_TC = i;
    else if (tc === "商品貨號" || en === "sku") col.SKU = i;
    else if (tc === "商品原價" || en === "regular price") col.REGULAR_PRICE = i;
    else if (tc.indexOf("款式") !== -1 && tc.indexOf("繁中") !== -1) col.VARIANT_TC = i;
    else if (tc === "款式價格" || en === "variant price") col.VARIANT_PRICE = i;
  }

  return col;
}

function importShoplineFile(file) {
  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var data = new Uint8Array(e.target.result);
      var workbook = XLSX.read(data, { type: "array" });
      var sheetName = workbook.SheetNames[0];
      var sheet = workbook.Sheets[sheetName];
      var rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });

      if (rows.length < 3) {
        alert("檔案格式有問題：少於 3 行（需要 2 行 header + 至少 1 行數據）");
        return;
      }

      // Detect if this is Shopline format by checking header keywords
      var header1 = String(rows[0][0] || "").toLowerCase();
      var header2 = String(rows[1][0] || "");
      if (header1.indexOf("product id") === -1 && header2.indexOf("商品編號") === -1) {
        alert("呢個唔係 Shopline 匯出格式。\n請確認檔案係從 Shopline 後台「批量更新」匯出嘅 XLSX。");
        return;
      }

      // Find columns by header text
      var COL = findShoplineColumns(rows[0], rows[1]);
      if (COL.PRODUCT_NAME_TC === -1) {
        alert("搵唔到「商品名稱(繁中)」欄位。Shopline 格式可能已更改。");
        return;
      }

      var items = [];
      var lastProductName = "";

      for (var i = 2; i < rows.length; i++) {
        var row = rows[i];

        var productName = String(row[COL.PRODUCT_NAME_TC] || "").trim();
        if (productName) {
          lastProductName = productName;
        } else {
          productName = lastProductName;
        }

        var variantName = COL.VARIANT_TC !== -1 ? String(row[COL.VARIANT_TC] || "").trim() : "";
        var sku = COL.SKU !== -1 ? String(row[COL.SKU] || "").trim() : "";

        var price = 0;
        if (COL.VARIANT_PRICE !== -1) price = parseFloat(row[COL.VARIANT_PRICE]) || 0;
        if (price === 0 && COL.REGULAR_PRICE !== -1) price = parseFloat(row[COL.REGULAR_PRICE]) || 0;

        var description = variantName;

        if (!productName && !variantName && price === 0) continue;

        items.push({
          code: sku,
          productName: productName,
          description: description,
          quantity: 1,
          unit: "",
          unitPrice: price
        });
      }

      if (items.length === 0) {
        alert("未搵到任何產品數據。");
        return;
      }

      var existingRows = document.querySelectorAll("#itemsBody tr");
      var hasData = false;
      existingRows.forEach(function(tr) {
        if (tr.querySelector('input[name="productName"]').value) hasData = true;
      });

      if (hasData) {
        var choice = confirm("表格已有資料。\n\n按「確定」= 加喺後面\n按「取消」= 清空再匯入");
        if (!choice) {
          document.getElementById("itemsBody").innerHTML = "";
          rowCounter = 0;
        }
      } else {
        document.getElementById("itemsBody").innerHTML = "";
        rowCounter = 0;
      }

      items.forEach(function(item) { addRow(item); });
      recalculate();

      alert("成功匯入 " + items.length + " 個產品項目。");

    } catch (err) {
      alert("匯入失敗：" + err.message);
    }
  };
  reader.readAsArrayBuffer(file);
}
