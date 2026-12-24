/* ==========================================================================
   首页动效触发器
   --------------------------------------------------------------------------
   为什么需要 JS：CSS 的 animation 在元素进入视口前就已经播完了，
   用户滚动到该区块时看到的只是「动画结束后的静态终态」。
   这里用 IntersectionObserver：元素进入视口时才加上 .corp-in-view 触发动画。

   · 首屏（Hero）元素立即触发，不等滚动
   · 视口内已可见的其它区块（首屏下方一点点）在首帧也触发
   · 同一元素只触发一次
   · pjax 换页后重新绑定
   ========================================================================== */
(function () {
  var SEL = '[data-corp-anim]';

  function inViewport(el, ratio) {
    try {
      var r = el.getBoundingClientRect();
      return r.top < window.innerHeight * (ratio || 0.92) && r.bottom > 0;
    } catch (e) {
      return true;
    }
  }

  function play(el) {
    el.classList.add('corp-in-view');
  }

  function scan(root) {
    var scope = root || document;
    var els = scope.querySelectorAll(SEL);
    if (!els.length) return;

    // 已在视口内的 → 立即播（含首屏）
    var i;
    for (i = 0; i < els.length; i++) {
      if (inViewport(els[i], 0.95)) play(els[i]);
    }

    if (typeof IntersectionObserver !== 'function') {
      // 兜底：无 IO 时全部直接显示，保证内容可见
      for (i = 0; i < els.length; i++) play(els[i]);
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          play(en.target);
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    for (i = 0; i < els.length; i++) {
      if (!els[i].classList.contains('corp-in-view')) io.observe(els[i]);
    }
  }

  function init() {
    scan(document);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // pjax 换页后重新扫描
  document.addEventListener('pjax:complete', function () { scan(document); });
  document.addEventListener('pjax:end', function () { scan(document); });
  // 主题的 pjax 可能在 body 替换后触发，用 rAF 再兜一次
  window.addEventListener('load', function () { scan(document); });
})();
