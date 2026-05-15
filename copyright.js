document.addEventListener('DOMContentLoaded', function () {
  var copyrightEls = document.querySelectorAll('.footer-meta');
  var year = new Date().getFullYear();
  copyrightEls.forEach(function(el) {
    el.innerHTML = 'Copyright © ' + year + ' Web Cheddar. All rights reserved.';
  });
});
