/* === IE11 Polyfills (Windows 7) === */
if (!NodeList.prototype.forEach) {
  NodeList.prototype.forEach = Array.prototype.forEach;
}
if (!Array.from) {
  Array.from = function(a) { return Array.prototype.slice.call(a); };
}
