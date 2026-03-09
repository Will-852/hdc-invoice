/* === HDC Invoice App — Main Controller === */

var HDC_PROFILE = {
  company_en: "CHUN MING CONSTRUCTION MATERIALS LIMITED",
  company_short: "HOME DECOR CENTRE",
  company_tc: "家居(採購)中心",
  bank: "中國銀行 #012-581-2-004840-3",
  fps: "165826967",
  tel: "67080806",
  website: "http://www.hdc.com.hk",
  email: "info@hdc.com.hk",
  whatsapp: "6380-2268 / 6708-0806",
  address: "新界米埔新潭路 D.D.No.1401地段(中電站對面)",
  terms_invoice: [
    "除以上列明之項目及價錢外,有任何後加項目均須重新報價作實",
    "標準付款期：30天內 ； 逾期加收5%手續費",
    "承判商須負責是項工程勞工保險。客戶亦有責任提供安全作業環境",
    "是項工程連工包料，一切工具及輔助用品均由承判商自行負責。",
    "本公司提供專業種植技術方案，保證植物存活率及生長質量，不保證100%成功率",
    "本公司保留最終解釋權"
  ],
  terms_quotation: [
    "若有任何約定條款，請",
    "除以上列明之項目及價錢外,有任何後加項目均須重新報價作實",
    "標準付款期：30天內 ； 逾期加收5%手續費",
    "承判商須負責是項工程勞工保險。客戶亦有責任提供安全作業環境",
    "是項工程連工包料，一切工具及輔助用品均由承判商自行負責。",
    "本公司提供專業種植技術方案，保證植物存活率及生長質量，不保證100%成功率",
    "初步場地評估費用另計",
    "本公司保留最終解釋權"
  ],
  note: "此運費只限車到直缷地面，不含上樓，單一地點收費一程運費"
};

var currentTab = "invoice";
var rowCounter = 0;

/* === Init === */
document.addEventListener("DOMContentLoaded", function() {
  // Set today's date
  var today = new Date().toISOString().split("T")[0];
  document.getElementById("invoiceDate").value = today;

  // Add initial rows
  for (var i = 0; i < 5; i++) { addRow(); }

  // Tab switching
  document.querySelectorAll(".tab-btn").forEach(function(btn) {
    btn.addEventListener("click", function() {
      document.querySelectorAll(".tab-btn").forEach(function(b) { b.classList.remove("active"); });
      btn.classList.add("active");
      currentTab = btn.dataset.tab;
      populateTerms();
    });
  });

  // Terms panel toggle
  document.getElementById("toggleTerms").addEventListener("click", function() {
    document.getElementById("termsPanel").classList.toggle("open");
  });
  document.getElementById("addTermBtn").addEventListener("click", function() {
    addTermRow("");
  });
  document.getElementById("resetTermsBtn").addEventListener("click", function() {
    if (confirm("重置條款為預設值？")) populateTerms();
  });

  // Populate default terms
  populateTerms();

  // Sync notes2 to notes (backward compat)
  document.getElementById("notes2").addEventListener("input", function() {
    document.getElementById("notes").value = this.value;
  });

  // Add row button
  document.getElementById("addRowBtn").addEventListener("click", addRow);

  // CSV import button
  document.getElementById("importCsvBtn").addEventListener("click", function() {
    document.getElementById("csvFileInput").click();
  });
  document.getElementById("csvFileInput").addEventListener("change", function(e) {
    if (e.target.files.length > 0) {
      importShoplineFile(e.target.files[0]);
      e.target.value = "";
    }
  });

  // Excel import button
  document.getElementById("importExcelBtn").addEventListener("click", function() {
    document.getElementById("excelFileInput").click();
  });
  document.getElementById("excelFileInput").addEventListener("change", function(e) {
    if (e.target.files.length > 0) {
      importExcelFile(e.target.files[0]);
      e.target.value = "";
    }
  });

  // Excel export button
  document.getElementById("exportExcelBtn").addEventListener("click", exportToExcel);

  // Preview button
  document.getElementById("previewBtn").addEventListener("click", showPreview);

  // Print button
  document.getElementById("printBtn").addEventListener("click", function() {
    showPreview(function() {
      document.getElementById("previewFrame").contentWindow.print();
    });
  });

  // Print from preview
  document.getElementById("printFromPreview").addEventListener("click", function() {
    document.getElementById("previewFrame").contentWindow.print();
  });

  // Close preview
  document.getElementById("closePreview").addEventListener("click", function() {
    document.getElementById("previewModal").style.display = "none";
  });

  // Clear button
  document.getElementById("clearBtn").addEventListener("click", function() {
    if (confirm("確定清空所有資料？")) { clearForm(); }
  });

  // Customer Excel import + template download
  document.getElementById("downloadCustomerTplBtn").addEventListener("click", downloadCustomerTemplate);
  document.getElementById("importCustomerBtn").addEventListener("click", function() {
    document.getElementById("customerFileInput").click();
  });
  document.getElementById("customerFileInput").addEventListener("change", function(e) {
    if (e.target.files.length > 0) {
      importCustomersExcel(e.target.files[0]);
      e.target.value = "";
    }
  });

  // Amount fields trigger recalc
  ["designFee", "deposit", "discount"].forEach(function(id) {
    document.getElementById(id).addEventListener("input", recalculate);
  });

  // Warn before closing if form has data
  window.addEventListener("beforeunload", function(e) {
    var inv = document.getElementById("invoiceNo").value;
    var name = document.getElementById("customerName").value;
    var hasItems = false;
    document.querySelectorAll('#itemsBody input[name="productName"]').forEach(function(inp) {
      if (inp.value) hasItems = true;
    });
    if (inv || name || hasItems) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
});

/* === Add Item Row === */
function addRow(data) {
  rowCounter++;
  var tbody = document.getElementById("itemsBody");
  var tr = document.createElement("tr");
  tr.dataset.row = rowCounter;
  tr.draggable = true;

  var d = data || {};
  var escAttr = function(v) { return String(v || "").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); };
  tr.innerHTML =
    '<td><span class="drag-handle">☰</span> ' + rowCounter + '</td>' +
    '<td><input type="text" class="align-left" name="code" value="' + escAttr(d.code) + '"></td>' +
    '<td><input type="text" class="align-left" name="productName" value="' + escAttr(d.productName) + '"></td>' +
    '<td><input type="text" class="align-left" name="description" value="' + escAttr(d.description) + '"></td>' +
    '<td><input type="number" name="quantity" min="0" value="' + (d.quantity || "") + '"></td>' +
    '<td><input type="text" name="unit" value="' + escAttr(d.unit) + '"></td>' +
    '<td><input type="number" name="unitPrice" min="0" step="0.01" value="' + (d.unitPrice || "") + '"></td>' +
    '<td class="row-total">$0</td>' +
    '<td><button class="delete-row-btn" title="刪除">&times;</button></td>';

  tbody.appendChild(tr);

  // Wire events
  tr.querySelector('input[name="quantity"]').addEventListener("input", recalculate);
  tr.querySelector('input[name="unitPrice"]').addEventListener("input", recalculate);
  tr.querySelector(".delete-row-btn").addEventListener("click", function() {
    tr.remove();
    renumberRows();
    recalculate();
  });

  // Drag & drop
  tr.addEventListener("dragstart", handleDragStart);
  tr.addEventListener("dragover", handleDragOver);
  tr.addEventListener("drop", handleDrop);
  tr.addEventListener("dragend", handleDragEnd);

  // Enter on last row adds new row
  var inputs = tr.querySelectorAll("input");
  inputs[inputs.length - 1].addEventListener("keydown", function(e) {
    if (e.key === "Enter") {
      e.preventDefault();
      addRow();
      // Focus first input of new row
      var lastRow = tbody.lastElementChild;
      if (lastRow) lastRow.querySelector('input[name="code"]').focus();
    }
  });

  if (d.quantity && d.unitPrice) { recalculate(); }
  return tr;
}

/* === Renumber Rows === */
function renumberRows() {
  var rows = document.querySelectorAll("#itemsBody tr");
  rows.forEach(function(tr, i) {
    tr.querySelector("td").innerHTML = '<span class="drag-handle">☰</span> ' + (i + 1);
  });
  rowCounter = rows.length;
}

/* === Drag & Drop === */
var dragSrcRow = null;
function handleDragStart(e) {
  dragSrcRow = this;
  e.dataTransfer.effectAllowed = "move";
  this.style.opacity = "0.4";
}
function handleDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
}
function handleDrop(e) {
  e.preventDefault();
  if (dragSrcRow !== this) {
    var tbody = document.getElementById("itemsBody");
    var rows = Array.from(tbody.querySelectorAll("tr"));
    var srcIdx = rows.indexOf(dragSrcRow);
    var destIdx = rows.indexOf(this);
    if (srcIdx < destIdx) {
      tbody.insertBefore(dragSrcRow, this.nextSibling);
    } else {
      tbody.insertBefore(dragSrcRow, this);
    }
    renumberRows();
  }
}
function handleDragEnd() {
  this.style.opacity = "1";
}

/* === Get Form Data === */
function getFormData() {
  var items = [];
  document.querySelectorAll("#itemsBody tr").forEach(function(tr, idx) {
    var code = tr.querySelector('input[name="code"]').value;
    var productName = tr.querySelector('input[name="productName"]').value;
    var description = tr.querySelector('input[name="description"]').value;
    var quantity = parseFloat(tr.querySelector('input[name="quantity"]').value) || 0;
    var unit = tr.querySelector('input[name="unit"]').value;
    var unitPrice = parseFloat(tr.querySelector('input[name="unitPrice"]').value) || 0;
    items.push({
      item: idx + 1,
      code: code,
      productName: productName,
      description: description,
      quantity: quantity,
      unit: unit,
      unitPrice: unitPrice,
      total: quantity * unitPrice
    });
  });

  return {
    type: currentTab,
    invoiceNo: document.getElementById("invoiceNo").value,
    invoiceDate: document.getElementById("invoiceDate").value,
    customerName: document.getElementById("customerName").value,
    customerContact: document.getElementById("customerContact").value,
    recipientName: document.getElementById("recipientName").value,
    recipientPhone: document.getElementById("recipientPhone").value,
    address: document.getElementById("address").value,
    notes: getNotes(),
    terms: getTerms(),
    items: items,
    designFee: parseFloat(document.getElementById("designFee").value) || 0,
    deposit: parseFloat(document.getElementById("deposit").value) || 0,
    discount: parseFloat(document.getElementById("discount").value) || 0,
    bankAccount: document.getElementById("bankAccount").value,
    fpsNo: document.getElementById("fpsNo").value,
    paymentTel: document.getElementById("paymentTel").value,
    companyAccount: document.getElementById("companyAccount").value,
    subtotal: calculateSubtotal(items),
    grandTotal: 0,
    balance: 0
  };
}

/* === Clear Form === */
function clearForm() {
  document.getElementById("invoiceNo").value = "";
  document.getElementById("invoiceDate").value = new Date().toISOString().split("T")[0];
  document.getElementById("customerName").value = "";
  document.getElementById("customerContact").value = "";
  document.getElementById("recipientName").value = "";
  document.getElementById("recipientPhone").value = "";
  document.getElementById("address").value = "";
  document.getElementById("notes").value = "";
  document.getElementById("notes2").value = HDC_PROFILE.note;
  document.getElementById("designFee").value = "0";
  document.getElementById("deposit").value = "0";
  document.getElementById("discount").value = "0";
  document.getElementById("bankAccount").value = HDC_PROFILE.bank;
  document.getElementById("fpsNo").value = HDC_PROFILE.fps;
  document.getElementById("paymentTel").value = HDC_PROFILE.tel;
  document.getElementById("companyAccount").value = HDC_PROFILE.company_en;
  document.getElementById("itemsBody").innerHTML = "";
  rowCounter = 0;
  for (var i = 0; i < 5; i++) { addRow(); }
  populateTerms();
  recalculate();
}

/* === Fill Form from Data === */
function fillFormFromData(data) {
  document.getElementById("invoiceNo").value = data.invoiceNo || "";
  document.getElementById("invoiceDate").value = data.invoiceDate || "";
  document.getElementById("customerName").value = data.customerName || "";
  document.getElementById("customerContact").value = data.customerContact || "";
  document.getElementById("recipientName").value = data.recipientName || "";
  document.getElementById("recipientPhone").value = data.recipientPhone || "";
  document.getElementById("address").value = data.address || "";
  document.getElementById("notes2").value = data.notes || HDC_PROFILE.note;
  document.getElementById("designFee").value = data.designFee || 0;
  document.getElementById("deposit").value = data.deposit || 0;
  document.getElementById("discount").value = data.discount || 0;
  if (data.bankAccount) document.getElementById("bankAccount").value = data.bankAccount;
  if (data.fpsNo) document.getElementById("fpsNo").value = data.fpsNo;
  if (data.paymentTel) document.getElementById("paymentTel").value = data.paymentTel;
  if (data.companyAccount) document.getElementById("companyAccount").value = data.companyAccount;

  // Clear and rebuild rows
  document.getElementById("itemsBody").innerHTML = "";
  rowCounter = 0;
  if (data.items && data.items.length > 0) {
    data.items.forEach(function(item) { addRow(item); });
  } else {
    for (var i = 0; i < 5; i++) { addRow(); }
  }
  recalculate();
  if (data.terms) {
    populateTerms(data.terms);
  }
}

/* === Terms Management === */
function populateTerms(customTerms) {
  var list = document.getElementById("termsList");
  list.innerHTML = "";
  var terms = customTerms || (currentTab === "quotation" ? HDC_PROFILE.terms_quotation : HDC_PROFILE.terms_invoice);
  for (var i = 0; i < terms.length; i++) {
    addTermRow(terms[i]);
  }
}

function addTermRow(text) {
  var list = document.getElementById("termsList");
  var count = list.querySelectorAll(".term-row").length + 1;
  var div = document.createElement("div");
  div.className = "term-row";
  div.innerHTML =
    '<span class="term-num">' + count + '.</span>' +
    '<input type="text" class="term-input" value="' + (text || "").replace(/"/g, '&quot;') + '">' +
    '<button class="delete-term-btn" title="刪除">&times;</button>';
  list.appendChild(div);

  div.querySelector(".delete-term-btn").addEventListener("click", function() {
    div.remove();
    renumberTerms();
  });
}

function renumberTerms() {
  var rows = document.querySelectorAll("#termsList .term-row");
  rows.forEach(function(row, i) {
    row.querySelector(".term-num").textContent = (i + 1) + ".";
  });
}

function getTerms() {
  var terms = [];
  document.querySelectorAll("#termsList .term-input").forEach(function(input) {
    var val = input.value.trim();
    if (val) terms.push(val);
  });
  return terms;
}

function getNotes() {
  return document.getElementById("notes2").value || HDC_PROFILE.note;
}
