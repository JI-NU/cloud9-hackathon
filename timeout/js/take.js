// The page a phone opens after the code on the front page was scanned. Everything it shows is in the address itself:
// nothing was uploaded, there is no server, and nobody but the owner of the phone has the picture.
(function () {
  'use strict';
  function el(id) { return document.getElementById(id); }
  function show() {
    var d = window.PRESS.page(window.location.hash.slice(1)), cv, c, name; el('paper').hidden = el('save').hidden = !d; el('share').hidden = true;
    if (!d) { el('head').textContent = 'THE DOG ATE THIS PAGE.'; el('tip').textContent = 'The address is not complete. Scan the code once more, or make some news of your own.'; el('play').textContent = 'BE THE COACH'; return; }
    cv = document.createElement('canvas'); cv.width = 2080; cv.height = 1560; c = cv.getContext('2d'); c.scale(2, 2); window.ART.paper(c, d, 2);
    name = 'daily-whistle-coach-' + d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.jpg'; el('head').textContent = 'YOU MADE THE NEWS!'; el('tip').textContent = 'Press and hold the page to keep it.'; el('play').textContent = 'COACH AGAIN';
    el('paper').alt = 'Front page of The Daily Whistle, ' + d.date + ': ' + d.head + ' Coach ' + d.name + ', ' + d.score + ' points, ' + d.home + ' of ' + d.total + ' made it home.'; el('paper').src = el('save').href = cv.toDataURL('image/jpeg', .9); el('save').download = name;
    if (window.navigator.canShare && window.File) cv.toBlob(function (b) {   // only where a picture can be handed on to another app
      var f = b && new File([b], name, { type: 'image/jpeg' }); if (!f || !window.navigator.canShare({ files: [f] })) return;
      el('share').hidden = false; el('share').onclick = function () { window.navigator.share({ files: [f], title: d.head }).catch(function () { /* changed their mind */ }); };
    }, 'image/jpeg', .9);
  }
  window.addEventListener('hashchange', show); show();
})();
