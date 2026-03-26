(function () {
  var nav = document.getElementById('morphNav');
  var heroWrapper = document.getElementById('heroWrapper');
  var heroBg = document.getElementById('heroBg');
  var heroText = document.getElementById('heroText');
  var lonelyWrapper = document.getElementById('lonelyWrapper');
  var lonely = document.getElementById('lonely');
  var lonelyTextEl = document.getElementById('lonelyText');
  var avatars = lonely.querySelectorAll('.avatar');
  var scenesTrack = document.getElementById('scenesTrack');
  var sceneTexts = scenesTrack.querySelectorAll('[data-text]');

  var LONELY_TEXT = "You\u2019re surrounded by people. So why does it still feel so lonely?";
  var vh = window.innerHeight;
  var vw = window.innerWidth;

  // Cache layout values to avoid repeated reflows
  var heroWrapperHeight = heroWrapper.offsetHeight;
  var lonelyWrapperHeight = lonelyWrapper.offsetHeight;
  var heroWrapperTop = heroWrapper.offsetTop;
  var lonelyWrapperTop = lonelyWrapper.offsetTop;

  // Cache data-text values so we don't read attributes every frame
  var sceneFullTexts = [];
  for (var s = 0; s < sceneTexts.length; s++) {
    sceneFullTexts[s] = sceneTexts[s].getAttribute('data-text');
  }

  // Track previous values to skip redundant DOM writes
  var prevHeroT = -1;
  var prevLonelyChars = -1;
  var prevAvatarStates = [];
  var prevSlideT = -1;
  var prevSceneChars = [];
  var prevHFraction = -1;

  function recalcLayout() {
    vh = window.innerHeight;
    vw = window.innerWidth;
    heroWrapperHeight = heroWrapper.offsetHeight;
    lonelyWrapperHeight = lonelyWrapper.offsetHeight;
    heroWrapperTop = heroWrapper.offsetTop;
    lonelyWrapperTop = lonelyWrapper.offsetTop;
    prevHeroT = -1; // force full update after resize
  }

  window.addEventListener('resize', recalcLayout);

  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOut(t) { return 1 - (1 - t) * (1 - t) * (1 - t); }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function rangeT(t, start, end) {
    return clamp01((t - start) / (end - start));
  }

  // ── Hero ──
  function updateHero(scrollY) {
    var scrolled = scrollY - heroWrapperTop;
    var range = heroWrapperHeight - vh;
    var t = clamp01(scrolled / range);

    // Skip if nothing changed (round to avoid sub-pixel thrashing)
    if (Math.abs(t - prevHeroT) < 0.001) return prevHeroT;
    prevHeroT = t;

    var e = easeOut(t);

    heroText.style.opacity = Math.max(0, 1 - e * 2.5);
    heroText.style.transform = 'translate3d(0,' + (-e * 150) + 'px,0)';
    heroBg.style.filter = 'blur(' + (e * 20) + 'px)';
    heroBg.style.transform = 'scale(' + (1 + e * 0.05) + ')';

    return t;
  }

  // ── Morph Nav ──
  function updateNav(heroT) {
    var isMobile = vw <= 480;
    var isTablet = vw <= 768;

    var topPos = isMobile ? 20 : isTablet ? 24 : 41;
    var bottomPos = vh - (isMobile ? 60 : 80) - (isMobile ? 50 : 71);
    var topWidth = isTablet ? vw - 48 : Math.min(1300, vw - 140);
    var bottomWidth = isMobile ? Math.min(320, vw - 32) : isTablet ? Math.min(420, vw - 48) : 498;

    var topFontSize = isMobile ? 24 : isTablet ? 28 : 35.78;
    var bottomFontSize = isMobile ? 20 : isTablet ? 24 : 29.3;
    var topIconSize = isMobile ? 20 : isTablet ? 22 : 27;
    var bottomIconSize = isMobile ? 16 : isTablet ? 18 : 22;
    var bottomPadding = isMobile ? 12 : isTablet ? 16 : 20;

    nav.style.setProperty('--nav-top', lerp(topPos, bottomPos, heroT) + 'px');
    nav.style.setProperty('--nav-width', lerp(topWidth, bottomWidth, heroT) + 'px');
    nav.style.setProperty('--nav-padding', lerp(0, bottomPadding, heroT) + 'px');
    nav.style.setProperty('--nav-bg', 'rgba(255, 255, 255, ' + lerp(0, 0.1, heroT) + ')');
    nav.style.setProperty('--nav-radius', lerp(0, 20, heroT) + 'px');
    nav.style.setProperty('--nav-email-opacity', heroT);
    nav.style.setProperty('--nav-font-size', lerp(topFontSize, bottomFontSize, heroT) + 'px');
    nav.style.setProperty('--nav-icon-size', lerp(topIconSize, bottomIconSize, heroT) + 'px');
    nav.style.setProperty('--nav-logo-gap', lerp(isMobile ? 6 : 11, isMobile ? 5 : 9, heroT) + 'px');
    nav.style.setProperty('--nav-btn-radius', lerp(12, 0, heroT) + 'px');
  }

  /*
   * ── Lonely + Scenes ──
   * Scroll budget (1200vh wrapper, 1100vh of scroll distance):
   *   0.00–0.14  lonely text reveal
   *   0.14–0.22  avatar reveal
   *   0.22–0.26  hold / breathe
   *   0.26–0.30  lonely slides up, revealing scenes
   *
   *   Scene panels (0.30–1.00, split evenly per panel):
   *   Each panel gets ~0.233 of scroll:
   *     first 45% of panel: text reveals
   *     next 15%: hold (text fully visible)
   *     last 40%: scroll to next panel (smooth horizontal slide)
   */
  var panelCount = scenesTrack.children.length; // 3

  function updateLonelyAndScenes(scrollY) {
    var scrolled = scrollY - lonelyWrapperTop;
    var totalScroll = lonelyWrapperHeight - vh;
    var t = clamp01(scrolled / totalScroll);

    // ── Lonely text reveal: 0% → 14% ──
    var textT = rangeT(t, 0, 0.14);
    var charsToShow = Math.round(textT * LONELY_TEXT.length);
    if (charsToShow !== prevLonelyChars) {
      lonelyTextEl.textContent = LONELY_TEXT.slice(0, charsToShow);
      prevLonelyChars = charsToShow;
    }

    // ── Avatar reveal: 14% → 22% ──
    for (var i = 0; i < avatars.length; i++) {
      var threshold = lerp(0.14, 0.22, i / avatars.length);
      var visible = t >= threshold;
      if (prevAvatarStates[i] !== visible) {
        if (visible) {
          avatars[i].classList.add('visible');
        } else {
          avatars[i].classList.remove('visible');
        }
        prevAvatarStates[i] = visible;
      }
    }

    // ── Lonely slide up: 26% → 30% ──
    var slideT = rangeT(t, 0.26, 0.30);
    if (Math.abs(slideT - prevSlideT) > 0.001) {
      lonely.style.transform = 'translate3d(0,' + (-slideT * 100) + '%,0)';
      prevSlideT = slideT;
    }

    // ── Scene panels: 0.30 → 1.00 ──
    var scenesStart = 0.30;
    var scenesEnd = 1.0;
    var scenesRange = scenesEnd - scenesStart;
    var panelSize = scenesRange / panelCount;

    for (var j = 0; j < sceneTexts.length; j++) {
      var pStart = scenesStart + j * panelSize;
      var textRevealEnd = pStart + panelSize * 0.45;
      var sceneTextT = rangeT(t, pStart, textRevealEnd);
      var chars = Math.round(sceneTextT * sceneFullTexts[j].length);
      if (prevSceneChars[j] !== chars) {
        sceneTexts[j].textContent = sceneFullTexts[j].slice(0, chars);
        prevSceneChars[j] = chars;
      }
    }

    // Horizontal scroll
    var hscrollProgress = 0;
    for (var k = 0; k < panelCount - 1; k++) {
      var pStart2 = scenesStart + k * panelSize;
      var transStart = pStart2 + panelSize * 0.60;
      var transEnd = pStart2 + panelSize;
      var segT = rangeT(t, transStart, transEnd);
      hscrollProgress += easeOut(segT);
    }

    var maxTranslate = (panelCount - 1) * vw;
    var hFraction = clamp01(hscrollProgress / (panelCount - 1));
    if (Math.abs(hFraction - prevHFraction) > 0.0005) {
      scenesTrack.style.transform = 'translate3d(' + (-hFraction * maxTranslate) + 'px,0,0)';
      prevHFraction = hFraction;
    }
  }

  // ── Main scroll handler ──
  var ticking = false;
  function onScroll() {
    if (!ticking) {
      requestAnimationFrame(function () {
        var scrollY = window.pageYOffset;
        var heroT = updateHero(scrollY);
        updateNav(heroT);
        updateLonelyAndScenes(scrollY);
        ticking = false;
      });
      ticking = true;
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  // ── Loader ──
  var loader = document.getElementById('loader');
  var loaderNumber = document.getElementById('loaderNumber');
  var loaderBar = document.getElementById('loaderBar');

  var images = document.querySelectorAll('img');
  var totalImages = images.length;
  var loadedCount = 0;
  var displayedProgress = 0;
  var realProgress = 0;
  var loaderDone = false;
  var loaderStart = Date.now();
  var minDuration = 2200; // minimum 2.2s so loader feels intentional
  var lastTick = 0;

  function onImageLoaded() {
    loadedCount++;
    realProgress = Math.round((loadedCount / totalImages) * 100);
  }

  // Count already-loaded images and listen for the rest
  for (var idx = 0; idx < images.length; idx++) {
    if (images[idx].complete) {
      loadedCount++;
    } else {
      images[idx].addEventListener('load', onImageLoaded);
      images[idx].addEventListener('error', onImageLoaded);
    }
  }
  realProgress = Math.round((loadedCount / totalImages) * 100);

  function animateCounter(timestamp) {
    if (loaderDone) return;

    // Throttle to ~30fps for a deliberate counting feel
    if (timestamp - lastTick < 33) {
      requestAnimationFrame(animateCounter);
      return;
    }
    lastTick = timestamp;

    // Time-based minimum progress so it doesn't sit at 100 waiting
    var elapsed = Date.now() - loaderStart;
    var timeProgress = Math.round(Math.min((elapsed / minDuration) * 100, 100));

    // Target is the lower of real load progress and time progress
    // so counter doesn't race ahead or finish before min duration
    var target = Math.min(realProgress, timeProgress);
    // But if images are done, let time progress drive to 100
    if (realProgress >= 100) target = timeProgress;

    if (displayedProgress < target) {
      displayedProgress = Math.min(displayedProgress + 1, target);
    }

    loaderNumber.textContent = displayedProgress;
    loaderBar.style.width = displayedProgress + '%';

    if (displayedProgress >= 100) {
      loaderDone = true;
      setTimeout(function () {
        loader.classList.add('done');
        document.body.classList.remove('loading');
        recalcLayout();
        loader.addEventListener('transitionend', function () {
          loader.remove();
        });
      }, 400);
      return;
    }

    requestAnimationFrame(animateCounter);
  }

  requestAnimationFrame(animateCounter);
})();
