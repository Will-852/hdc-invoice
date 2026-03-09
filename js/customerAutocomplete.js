/* === HDC Invoice — Customer Autocomplete === */
/* ES5 only. Depends on customerDB.js. */

(function() {
  var dropdown = null;
  var inputEl = null;
  var selectedIndex = -1;

  function init() {
    inputEl = document.getElementById("customerName");
    if (!inputEl) return;

    // Create dropdown
    dropdown = document.createElement("div");
    dropdown.id = "customerDropdown";
    dropdown.className = "customer-dropdown";
    dropdown.style.display = "none";

    // Insert dropdown after input (inside the same field-row)
    var wrapper = inputEl.parentNode;
    wrapper.style.position = "relative";
    wrapper.appendChild(dropdown);

    // Input events
    inputEl.addEventListener("input", onInput);
    inputEl.addEventListener("keydown", onKeydown);
    inputEl.addEventListener("focus", function() {
      if (inputEl.value.length > 0) onInput();
    });

    // Close dropdown on outside click
    document.addEventListener("click", function(e) {
      if (e.target !== inputEl && e.target !== dropdown && !dropdown.contains(e.target)) {
        hideDropdown();
      }
    });
  }

  function onInput() {
    var query = inputEl.value.trim();
    if (query.length === 0 || typeof HDC_CUSTOMERS === "undefined" || HDC_CUSTOMERS.length === 0) {
      hideDropdown();
      return;
    }

    var results = customerSearch(query);
    if (results.length === 0) {
      hideDropdown();
      return;
    }

    // Limit to 8 results
    if (results.length > 8) results = results.slice(0, 8);

    selectedIndex = -1;
    dropdown.innerHTML = "";

    for (var i = 0; i < results.length; i++) {
      var item = document.createElement("div");
      item.className = "customer-dropdown-item";
      var esc = function(v) { return String(v || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); };
      item.innerHTML =
        '<strong>' + esc(results[i].customerName) + '</strong>' +
        '<span class="customer-dropdown-sub">' +
          esc(results[i].customerContact || "") +
          (results[i].address ? " · " + esc(results[i].address) : "") +
        '</span>';

      // Click handler — IIFE to capture index
      (function(cust) {
        item.addEventListener("click", function() {
          selectCustomer(cust);
        });
      })(results[i]);

      dropdown.appendChild(item);
    }

    dropdown.style.display = "block";
  }

  function onKeydown(e) {
    if (dropdown.style.display === "none") return;
    var items = dropdown.querySelectorAll(".customer-dropdown-item");
    if (items.length === 0) return;

    if (e.key === "ArrowDown" || e.keyCode === 40) {
      e.preventDefault();
      selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
      highlightItem(items);
    } else if (e.key === "ArrowUp" || e.keyCode === 38) {
      e.preventDefault();
      selectedIndex = Math.max(selectedIndex - 1, 0);
      highlightItem(items);
    } else if (e.key === "Enter" || e.keyCode === 13) {
      if (selectedIndex >= 0 && selectedIndex < items.length) {
        e.preventDefault();
        items[selectedIndex].click();
      }
    } else if (e.key === "Escape" || e.keyCode === 27) {
      hideDropdown();
    }
  }

  function highlightItem(items) {
    for (var i = 0; i < items.length; i++) {
      items[i].classList.remove("customer-dropdown-active");
    }
    if (selectedIndex >= 0 && selectedIndex < items.length) {
      items[selectedIndex].classList.add("customer-dropdown-active");
      // Scroll into view if needed
      items[selectedIndex].scrollIntoView({ block: "nearest" });
    }
  }

  function selectCustomer(cust) {
    document.getElementById("customerName").value = cust.customerName || "";
    document.getElementById("customerContact").value = cust.customerContact || "";
    document.getElementById("recipientName").value = cust.recipientName || "";
    document.getElementById("recipientPhone").value = cust.recipientPhone || "";
    document.getElementById("address").value = cust.address || "";
    hideDropdown();
    // Move focus to next useful field (invoiceNo or first item row)
    var invoiceNo = document.getElementById("invoiceNo");
    if (invoiceNo && !invoiceNo.value) {
      invoiceNo.focus();
    }
  }

  function hideDropdown() {
    if (dropdown) {
      dropdown.style.display = "none";
      selectedIndex = -1;
    }
  }

  // Init on DOMContentLoaded
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
