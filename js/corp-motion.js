/* ==========================================================================
   首页动效触发器（双向：进入视口播放，离开视口重置隐藏）
   --------------------------------------------------------------------------
   为什么需要 JS：CSS 的 transition/animation 在元素进入视口前就已经结束了，
   用户滚动到该区块时看到的只是「最终静态状态」。

   双向行为（与 diecutmaker.com 一致）：
     · 进入视口 → 加 .corp-in-view → 播放入场动画
     · 离开视口 → 移除 .corp-in-view → 平滑淡出并重置
       （往上滚回去时元素重新隐藏，再滚下来会重新浮现）

   实现要点：
     · IntersectionObserver 负责「进入」判定（不阻塞滚动）
     · scroll + rAF 负责「离开」判定 —— 元素完全离开视口才重置
     · 入场类在「首帧渲染完成后」才加（双 rAF），
       否则 transition 没有起始值，元素会直接出现而没有渐入效果
   ========================================================================== */
(function () {
  var SEL = '[data-corp-anim]';

  /* 标记 JS 可用：CSS 只在 html.js 时才隐藏待入场元素，
     万一脚本被拦截/加载失败，内容依然可见。 */
  document.documentElement.classList.add('js');

  /* 同组元素错峰：同父容器 + 同类型 视为一组，组内依次递增 90ms */
  function assignDelays(root) {
    var els = root.querySelectorAll(SEL);
    if (!els.length) return;

    var groups = {};
    var i, el, key;
    for (i = 0; i < els.length; i++) {
      el = els[i];
      var parent = el.parentNode || document.body;
      if (!parent.__corpAnimKey) {
        parent.__corpAnimKey = 'g' + Math.random().toString(36).slice(2);
      }
      key = parent.__corpAnimKey + '|' + el.getAttribute('data-corp-anim');
      if (!groups[key]) groups[key] = [];
      groups[key].push(el);
    }

    Object.keys(groups).forEach(function (k) {
      var arr = groups[k];
      var step = 0.09;
      var base = arr.length > 1 ? 0.06 : 0;
      arr.forEach(function (e, idx) {
        e.style.setProperty('--corp-d', (base + idx * step).toFixed(2) + 's');
      });
    });
  }

  function play(el) {
    el.classList.add('corp-in-view');
  }
  function hide(el) {
    el.classList.remove('corp-in-view');
  }

  /* 元素是否已完全离开视口（上下边缘都不可见即算离开）
     —— 与参考站一致：滚出窗口后元素消失，滚回来重新浮现 */
  function isOut(el) {
    var r = el.getBoundingClientRect();
    var h = window.innerHeight;
    if (r.bottom < 0) return true;   // 完全在视口上方
    if (r.top > h) return true;      // 完全在视口下方
    return false;
  }

  var io = null;
  var tracked = [];

  /* 离开判定：元素完全离开视口 → 重置 */
  function checkOut() {
    for (var i = 0; i < tracked.length; i++) {
      var el = tracked[i];
      if (!el.classList.contains('corp-in-view')) continue;
      if (isOut(el)) hide(el);
    }
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      checkOut();
      ticking = false;
    });
  }

  /* 首帧渲染完成后触发入场（双 rAF，确保浏览器已完成过一次绘制，
     否则 transition 没有起始值 → 元素会直接出现而没有渐入） */
  function playVisible() {
    var els = document.querySelectorAll(SEL);
    for (var k = 0; k < els.length; k++) {
      var el = els[k];
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92 && r.bottom > 0) play(el);
    }
  }

  function scan(root) {
    var scope = root || document;
    var els = scope.querySelectorAll(SEL);
    if (!els.length) return;

    assignDelays(scope);

    if (typeof IntersectionObserver !== 'function') {
      // 兜底：无 IO 时全部直接显示，保证内容可见
      for (var j = 0; j < els.length; j++) play(els[j]);
      return;
    }

    if (!io) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var el = en.target;
          if (en.isIntersecting) {
            play(el);
          } else if (isOut(el)) {
            hide(el);
          }
        });
      }, {
        threshold: [0, 0.12, 0.5],
        rootMargin: '0px 0px -6% 0px'
      });
    }

    var i;
    for (i = 0; i < els.length; i++) {
      var e = els[i];
      if (tracked.indexOf(e) === -1) tracked.push(e);
      io.observe(e);
    }
  }

  function init() {
    scan(document);
    window.addEventListener('scroll', onScroll, { passive: true });
    requestAnimationFrame(function () {
      requestAnimationFrame(playVisible);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  document.addEventListener('pjax:complete', function () { scan(document); });
  document.addEventListener('pjax:end', function () { scan(document); });
  window.addEventListener('load', function () { scan(document); });
})();
