/* Soulvved Support: "Copy address" puts the support email on the clipboard and says so. */
(function () {
  var b = document.getElementById('copy'); if (!b) return;
  var t = b.textContent;
  b.addEventListener('click', function () {
    var done = function (ok) { b.textContent = ok ? 'Copied' : b.dataset.mail; b.classList.add('ok'); setTimeout(function () { b.textContent = t; b.classList.remove('ok'); }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(b.dataset.mail).then(function () { done(true); }, function () { done(false); });
    else done(false);
  });
})();
