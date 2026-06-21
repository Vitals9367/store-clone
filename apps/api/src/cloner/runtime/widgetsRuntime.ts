/**
 * Generic, dependency-free widget controllers for the cloned page.
 *
 * Original Shopify/theme JS won't survive rehosting (cart AJAX, window.Shopify,
 * Section Rendering API), so interaction patterns are re-implemented generically
 * over the captured DOM. Exported as a string for inlining in a <script> (preview)
 * or {% javascript %} (Liquid).
 */
export const WIDGETS_RUNTIME = String.raw`
(function () {
  function mountCarousel(root) {
    var track = root;
    var best = 0;
    root.querySelectorAll('*').forEach(function (el) {
      var n = el.children.length;
      if (n > best) { best = n; track = el; }
    });
    if (best < 2) return;

    // Carousel libs (Flickity/Slick) bake position:absolute + transforms via JS
    // that won't run here, collapsing the gallery. Strip it so slides flow.
    root.querySelectorAll('.flickity-viewport, .slick-list, .slick-track, .flickity-slider').forEach(function (el) {
      el.style.height = 'auto';
      el.style.transform = 'none';
      el.style.position = 'static';
      el.style.overflow = 'visible';
      el.style.width = 'auto';
    });
    track.style.transform = 'none';
    track.style.position = 'static';
    track.style.height = 'auto';
    track.style.display = 'flex';
    track.style.overflowX = 'auto';
    track.style.scrollSnapType = 'x mandatory';
    track.style.scrollBehavior = 'smooth';
    Array.prototype.forEach.call(track.children, function (slide) {
      slide.style.position = 'static';
      slide.style.left = 'auto';
      slide.style.transform = 'none';
      slide.style.flex = '0 0 ' + (slide.style.width || 'auto');
      slide.style.scrollSnapAlign = 'start';
    });
    function nav(dir) {
      track.scrollBy({ left: dir * track.clientWidth, behavior: 'smooth' });
    }
    var prev = document.createElement('button');
    var next = document.createElement('button');
    prev.textContent = '‹'; next.textContent = '›';
    [prev, next].forEach(function (b) {
      b.style.cssText = 'position:absolute;top:50%;transform:translateY(-50%);z-index:5;width:40px;height:40px;border-radius:50%;border:none;background:rgba(255,255,255,0.9);box-shadow:0 1px 4px rgba(0,0,0,0.2);cursor:pointer;font-size:20px;';
    });
    prev.style.left = '8px'; next.style.right = '8px';
    prev.onclick = function () { nav(-1); };
    next.onclick = function () { nav(1); };
    if (getComputedStyle(root).position === 'static') root.style.position = 'relative';
    root.appendChild(prev); root.appendChild(next);
  }

  function mountAccordion(root) {
    if (root.tagName.toLowerCase() === 'details') return;
    var ctrlId = root.getAttribute('aria-controls');
    var panel = ctrlId && document.getElementById(ctrlId);
    root.addEventListener('click', function () {
      var open = root.getAttribute('aria-expanded') === 'true';
      root.setAttribute('aria-expanded', String(!open));
      if (panel) panel.hidden = open;
    });
  }

  function mountSticky(root) {
    var sentinel = document.createElement('div');
    root.parentNode.insertBefore(sentinel, root);
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          root.style.position = '';
        } else {
          root.style.position = 'fixed';
          root.style.bottom = '0'; root.style.left = '0'; root.style.right = '0';
          root.style.zIndex = '999';
        }
      });
    });
    io.observe(sentinel);
  }

  function mountMarquee(root) {
    var inner = root.firstElementChild || root;
    inner.style.display = 'inline-flex';
    inner.style.whiteSpace = 'nowrap';
    inner.style.animation = 'cloneMarquee 20s linear infinite';
    var clone = inner.cloneNode(true);
    root.appendChild(clone);
    if (!document.getElementById('clone-marquee-kf')) {
      var s = document.createElement('style');
      s.id = 'clone-marquee-kf';
      s.textContent = '@keyframes cloneMarquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}';
      document.head.appendChild(s);
    }
  }

  var MOUNT = { carousel: mountCarousel, accordion: mountAccordion, sticky: mountSticky, marquee: mountMarquee };
  document.querySelectorAll('[data-widget]').forEach(function (el) {
    var fn = MOUNT[el.getAttribute('data-widget')];
    if (fn) { try { fn(el); } catch (e) {} }
  });

  // Announcement bars cycle items via theme JS (toggling [hidden]). Without it,
  // all items stack and overflow — show only the first.
  document.querySelectorAll('.announcement-bar__list, .announcement-bar--multiple, [class*="announcement-bar--multi"]').forEach(function (list) {
    var items = list.querySelectorAll('.announcement-bar__item, announcement-bar-item');
    items.forEach(function (it, i) { if (i > 0) it.style.display = 'none'; });
  });

  // Videos: hide empty ones (no source + no poster = black box), else force-play muted.
  document.querySelectorAll('video').forEach(function (v) {
    var hasSource = v.querySelector('source') || v.getAttribute('src');
    if (!hasSource && !v.getAttribute('poster')) { v.style.display = 'none'; return; }
    v.muted = true; v.playsInline = true; v.loop = true; v.setAttribute('muted', '');
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  });
})();
`;
