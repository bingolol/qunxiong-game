/* Presentation semantics only. Existing click handlers retain ownership. */
(function () {
  'use strict';
  var close = document.getElementById('dClose');
  if (close && !close.__uiKeyboard) {
    close.setAttribute('role', 'button');
    close.setAttribute('tabindex', '0');
    close.setAttribute('aria-label', '关闭国家详情');
    close.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault(); close.click();
      }
    });
    close.__uiKeyboard = true;
  }
})();
