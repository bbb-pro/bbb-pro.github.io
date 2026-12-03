/* ==========================================================================
   随机主题 · 交互 API
   --------------------------------------------------------------------------
   首屏定色由 <head> 内的联脚本完成（见 head.pug），本文件提供：
     window.corpTheme.shuffle()  随机换一套并记住
     window.corpTheme.unlock()   清除锁定，恢复每次加载随机
     window.corpTheme.current()  当前主题名
   页脚的「换一套主题」按钮调用它。
   ========================================================================== */
(function () {
  var THEMES = [
    'arctic-frost',
    'botanical-garden',
    'desert-rose',
    'forest-canopy',
    'golden-hour',
    'midnight-galaxy',
    'modern-minimalist',
    'ocean-depths',
    'sunset-boulevard',
    'tech-innovation'
  ];
  var STORE = 'corpTheme';
  var NAMES = {
    'arctic-frost': 'Arctic Frost 冰雪蓝',
    'botanical-garden': 'Botanical Garden 植物园',
    'desert-rose': 'Desert Rose 沙漠玫瑰',
    'forest-canopy': 'Forest Canopy 森林树冠',
    'golden-hour': 'Golden Hour 黄金时刻',
    'midnight-galaxy': 'Midnight Galaxy 午夜星河',
    'modern-minimalist': 'Modern Minimalist 现代极简',
    'ocean-depths': 'Ocean Depths 海洋深处',
    'sunset-boulevard': 'Sunset Boulevard 日落大道',
    'tech-innovation': 'Tech Innovation 科技革新'
  };

  function current() {
    return document.documentElement.getAttribute('data-corp-theme');
  }
  function apply(theme) {
    document.documentElement.setAttribute('data-corp-theme', theme);
    document.documentElement.setAttribute('data-corp-theme-name', NAMES[theme] || theme);
  }
  function pick() {
    return THEMES[Math.floor(Math.random() * THEMES.length)];
  }
  function isLocked() {
    try { return !!localStorage.getItem(STORE); } catch (e) { return false; }
  }

  window.corpTheme = {
    list: THEMES,
    names: NAMES,
    current: current,
    apply: apply,
    nameOf: function (t) { return NAMES[t] || t; },
    isLocked: isLocked,
    /** 随机换一套并记住（下次加载仍用这套） */
    shuffle: function () {
      var next = pick();
      if (next === current()) {
        next = THEMES[(THEMES.indexOf(next) + 1) % THEMES.length];
      }
      apply(next);
      try { localStorage.setItem(STORE, next); } catch (e) {}
      return next;
    },
    /** 清除锁定，恢复每次加载随机 */
    unlock: function () {
      try { localStorage.removeItem(STORE); } catch (e) {}
      var t = pick();
      apply(t);
      return t;
    }
  };

  // 给 <html> 补一个可读的主题名，供 CSS content / 调试使用
  if (current()) apply(current());
  else apply('ocean-depths');
})();
