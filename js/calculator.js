/* === HDC Invoice — Calculator === */

function calculateSubtotal(items) {
  var sum = 0;
  for (var i = 0; i < items.length; i++) {
    sum += (items[i].quantity || 0) * (items[i].unitPrice || 0);
  }
  return sum;
}

function recalculate() {
  var subtotal = 0;

  // Calculate each row total
  document.querySelectorAll("#itemsBody tr").forEach(function(tr) {
    var qty = parseFloat(tr.querySelector('input[name="quantity"]').value) || 0;
    var price = parseFloat(tr.querySelector('input[name="unitPrice"]').value) || 0;
    var total = qty * price;
    tr.querySelector(".row-total").textContent = total > 0 ? "$" + formatNum(total) : "$0";
    subtotal += total;
  });

  var designFee = parseFloat(document.getElementById("designFee").value) || 0;
  var deposit = parseFloat(document.getElementById("deposit").value) || 0;
  var discount = parseFloat(document.getElementById("discount").value) || 0;

  var grandTotal = subtotal + designFee - discount;
  var balance = grandTotal - deposit;

  document.getElementById("subtotal").textContent = "$" + formatNum(subtotal);
  document.getElementById("grandTotal").textContent = "$" + formatNum(grandTotal);
  document.getElementById("balance").textContent = "$" + formatNum(balance);
}

function formatNum(n) {
  if (n === 0) return "0";
  return n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}
