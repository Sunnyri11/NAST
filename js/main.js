(function () {
  'use strict';

  /* ------------------------------------------------------------------
   * Configuración: ruta del build de Unity WebGL.
   * La carpeta "nast" vive junto a este index.html (repositorio de GitHub).
   * ------------------------------------------------------------------ */
  var GAME_URL = 'nast/index.html';
  // Trailer: coloca nast.mp4 junto a este index.html (raíz del repositorio).
  var TRAILER_URL = 'nast.mp4';

  /* ---------- Revelado al hacer scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Visor de cámaras ---------- */
  var CAMS = [
    { id: 1, place: 'Escenario principal', who: 'Frac, Tuba y Chispa',
      desc: 'Posición inicial del trío estelar: plataforma elevada con suelo ajedrezado, telones púrpura rasgados y estrellas colgantes, bajo un foco cálido.' },
    { id: 2, place: 'Platea y butacas', who: 'Frac, Chispa y Tuba',
      desc: 'Hileras de butacas de terciopelo rojo deterioradas frente al escenario. Conecta el movimiento hacia ambos lados del teatro y sirve de nodo intermedio para los saltos de Tuba.' },
    { id: 3, place: 'Telón rojo (backstage)', who: 'Rufián',
      desc: 'Guarida de Rufián: cortina teatral roja desgastada donde alterna entre sus etapas de acecho antes de su carrera hacia el pasillo izquierdo. Vigilar esta cámara retrasa su avance.' },
    { id: 4, place: 'Pasillo izquierdo', who: 'Frac y Rufián',
      desc: 'Acceso oeste a la oficina: corredor de ladrillo con franjas circenses por donde avanza Frac y donde se ve la carrera de Rufián hacia la puerta izquierda. Ilumínalo con la luz del pasillo.' },
    { id: 5, place: 'Pasillo derecho', who: 'Chispa',
      desc: 'Corredor simétrico iluminado por apliques ámbar. Es la ruta directa de Chispa hasta la ventana y la puerta derecha del vigilante.' },
    { id: 6, place: 'Percha / Sala de marionetas', who: 'Madame Plumas',
      desc: 'Sala trasera iluminada por un haz cenital donde Plumas reposa sobre su percha, junto al carrillón mecánico que debes recargar sin descanso.' },
    { id: 7, place: 'Camerinos', who: 'Frac y Tuba',
      desc: 'Área de vestuario y tocadores, con espejos de bombillas tenues y percheros con trajes circenses antiguos. Forma parte de la ruta de Frac y de los saltos de Tuba.' },
    { id: 8, place: 'Pasillo central', who: 'Tuba',
      desc: 'Punto crítico de defensa: corredor frontal que desemboca directamente en la oficina. Si Tuba llega aquí, avanza por el medio hacia la oficina: alúmbralo con la lámpara o te atacará.' }
  ];

  var camButtons = document.getElementById('camButtons');
  var camImg = document.getElementById('camImg');
  var camLabel = document.getElementById('camLabel');
  var camPlace = document.getElementById('camPlace');
  var camWho = document.getElementById('camWho');
  var camDesc = document.getElementById('camDesc');

  function selectCam(i, focus) {
    var c = CAMS[i];
    var btns = camButtons.children;
    for (var k = 0; k < btns.length; k++) {
      btns[k].setAttribute('aria-selected', k === i ? 'true' : 'false');
      btns[k].tabIndex = k === i ? 0 : -1;
    }
    if (focus) btns[i].focus();
    camImg.classList.add('swap');
    setTimeout(function () {
      camImg.src = 'img/cams/cam' + c.id + '.jpg';
      camImg.alt = 'CAM ' + c.id + ', ' + c.place;
      camImg.onload = function () { camImg.classList.remove('swap'); };
      setTimeout(function () { camImg.classList.remove('swap'); }, 400);
    }, 120);
    camLabel.textContent = 'CAM ' + c.id;
    camPlace.textContent = c.place;
    camWho.textContent = c.who;
    camDesc.textContent = c.desc;
  }

  CAMS.forEach(function (c, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.innerHTML = 'CAM ' + c.id + '<small></small>';
    b.querySelector('small').textContent = c.place;
    b.addEventListener('click', function () { selectCam(i); });
    b.addEventListener('keydown', function (e) {
      var n = i;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % CAMS.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + CAMS.length) % CAMS.length;
      else return;
      e.preventDefault();
      selectCam(n, true);
    });
    camButtons.appendChild(b);
  });
  selectCam(0);

  /* ---------- Jugar: selector de modo + reproductor ---------- */
  var modeDialog = document.getElementById('modeDialog');
  var player = document.getElementById('player');
  var frame = document.getElementById('gameFrame');
  var msg = document.getElementById('playerMsg');
  var btnToggle = document.getElementById('btnToggle');
  var btnClose = document.getElementById('btnClose');
  var mode = 'mini';
  var loaded = false;
  var lastTrigger = null;

  function openDialog(trigger) {
    lastTrigger = trigger || null;
    if (typeof modeDialog.showModal === 'function') modeDialog.showModal();
    else modeDialog.setAttribute('open', '');
  }
  function closeDialog() {
    if (modeDialog.open) modeDialog.close();
  }

  document.querySelectorAll('[data-play]').forEach(function (b) {
    b.addEventListener('click', function () { openDialog(b); });
  });

  // Clic fuera de la tarjeta cierra el diálogo
  modeDialog.addEventListener('click', function (e) {
    if (e.target === modeDialog) closeDialog();
  });

  modeDialog.querySelectorAll('[data-mode]').forEach(function (b) {
    b.addEventListener('click', function () {
      var m = b.getAttribute('data-mode');
      closeDialog();
      openPlayer(m);   // debe ejecutarse dentro del gesto del usuario (pantalla completa)
    });
  });

  function setMode(m) {
    mode = m;
    var full = m === 'full';
    player.classList.toggle('full', full);
    if (full) {
      var req = player.requestFullscreen || player.webkitRequestFullscreen;
      if (req && !isFullscreen()) {
        try {
          var p = req.call(player);
          if (p && p.catch) p.catch(function () { /* queda en modo "cubrir ventana" */ });
        } catch (e) { /* idem */ }
      }
    } else if (isFullscreen()) {
      exitFullscreen();
    }
    btnToggle.setAttribute('aria-label', full ? 'Mini pantalla' : 'Pantalla completa');
    btnToggle.title = full ? 'Mini pantalla' : 'Pantalla completa';
  }

  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }
  function exitFullscreen() {
    var ex = document.exitFullscreen || document.webkitExitFullscreen;
    if (ex) { try { var p = ex.call(document); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  }

  // Si el usuario sale de pantalla completa (Esc del navegador), vuelve a mini pantalla
  function onFsChange() {
    if (!player.hidden && mode === 'full' && !isFullscreen()) setMode('mini');
  }
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);

  function showMsg(html, spinner) {
    msg.innerHTML = (spinner ? '<div class="spinner" aria-hidden="true"></div>' : '') + html;
    msg.classList.remove('hide');
  }

  function loadGame() {
    if (loaded) return;
    loaded = true;
    showMsg('<p>Cargando el teatro…</p>', true);

    function start() {
      frame.onload = function () {
        if (frame.getAttribute('src') === 'about:blank') return;
        msg.classList.add('hide');
        try { frame.focus(); } catch (e) {}
      };
      frame.src = GAME_URL;
    }

    // En file:// no se puede comprobar con fetch: se intenta cargar directamente.
    if (location.protocol === 'file:' || !window.fetch) { start(); return; }

    fetch(GAME_URL, { method: 'HEAD', cache: 'no-store' }).then(function (r) {
      if (r.ok) start(); else throw new Error(r.status);
    }).catch(function () {
      loaded = false;
      showMsg('<h3>El juego aún no está disponible</h3><p>Vuelve pronto: el teatro todavía no abre sus puertas.</p><p class="small">Para quien publica: sube el build WebGL de Unity a la carpeta <code>nast</code> (con su <code>index.html</code>, <code>Build</code> y <code>TemplateData</code>).</p>', false);
    });
  }

  function openPlayer(m) {
    player.hidden = false;
    document.body.classList.add('lock');
    setMode(m);
    loadGame();
    btnClose.focus({ preventScroll: true });
  }

  function closePlayer() {
    if (isFullscreen()) exitFullscreen();
    player.hidden = true;
    player.classList.remove('full');
    document.body.classList.remove('lock');
    mode = 'mini';
    // Descarga el juego para detener su audio y su ciclo de render
    loaded = false;
    frame.removeAttribute('src');
    frame.src = 'about:blank';
    if (lastTrigger) { try { lastTrigger.focus({ preventScroll: true }); } catch (e) {} }
  }

  btnToggle.addEventListener('click', function () { setMode(mode === 'mini' ? 'full' : 'mini'); });
  btnClose.addEventListener('click', closePlayer);

  // Esc en la página (cuando el foco no está dentro del juego) cierra la mini pantalla
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !player.hidden && mode === 'mini') closePlayer();
  });

  /* ---------- Trailer ---------- */
  var trailerDialog = document.getElementById('trailerDialog');
  var trailerVideo = document.getElementById('trailerVideo');
  var trailerMsg = document.getElementById('trailerMsg');
  var trailerTrigger = null;

  function openTrailer(trigger) {
    trailerTrigger = trigger || null;
    trailerMsg.classList.add('hide');
    trailerVideo.hidden = false;
    trailerVideo.src = TRAILER_URL;
    if (typeof trailerDialog.showModal === 'function') trailerDialog.showModal();
    else trailerDialog.setAttribute('open', '');
    var p = trailerVideo.play();
    if (p && p.catch) p.catch(function () { /* el usuario puede pulsar play */ });
  }
  function resetTrailer() {
    trailerVideo.pause();
    trailerVideo.removeAttribute('src');
    trailerVideo.load();               // libera la descarga
    if (trailerTrigger) { try { trailerTrigger.focus({ preventScroll: true }); } catch (e) {} }
  }
  trailerVideo.addEventListener('error', function () {
    if (!trailerVideo.getAttribute('src')) return;
    trailerVideo.hidden = true;
    trailerMsg.innerHTML = '<h3>El trailer aún no está disponible</h3><p>Vuelve pronto.</p><p class="small">Para quien publica: sube <code>' + TRAILER_URL + '</code> a la raíz del repositorio, junto a <code>index.html</code>.</p>';
    trailerMsg.classList.remove('hide');
  });
  trailerDialog.addEventListener('close', resetTrailer);
  trailerDialog.addEventListener('click', function (e) {
    if (e.target === trailerDialog) trailerDialog.close();
  });
  document.querySelectorAll('[data-trailer]').forEach(function (b) {
    b.addEventListener('click', function () { openTrailer(b); });
  });
})();
