(() => {
  const $ = (id) => document.getElementById(id);
  const stage = $("stage");
  const next = $("next");
  const back = $("back");
  const celebration = $("celebration");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reduced.matches;
  let index = 0;
  let busy = false;
  let current = null;
  let effectTimer;

  const heart = `<svg class="hero-heart" viewBox="0 0 200 180" aria-hidden="true">
    <defs><linearGradient id="heart-fill" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#ffe2be"/><stop offset=".48" stop-color="#ff9bb9"/><stop offset="1" stop-color="#b44d9c"/>
    </linearGradient></defs>
    <path d="M100 166 C80 145 12 106 12 55 C12 12 68 1 100 42 C132 1 188 12 188 55 C188 106 120 145 100 166Z" fill="url(#heart-fill)"/>
    <path d="M28 53 C30 26 63 17 84 39" fill="none" stroke="#fff0dd" stroke-width="2" stroke-linecap="round" opacity=".7"/>
  </svg>`;
  const symbols = ["✧", "♡", "✦", "☾"];
  const scenes = [
    { type: "intro", label: "Una historia para ti", title: "Un año de nosotros", text: CONFIG.dedicatoria },
    ...CONFIG.recuerdos.map((memory, i) => ({
      type: "memory", label: "Recuerdo " + String(i + 1).padStart(2, "0"),
      title: memory.titulo, text: memory.texto, symbol: symbols[i % symbols.length]
    })),
    { type: "letter", label: "Desde mi corazón", title: "Mi carta para ti", text: CONFIG.carta },
    { type: "surprise", label: "Un último deseo", title: "Siempre tú", text: CONFIG.sorpresa },
    { type: "final", label: "Nuestro pimer añito mvda", title: "Te amo", text: "Esto apenas comienza mvda." }
  ];

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function render() {
    const scene = scenes[index];
    const panel = element("section", "scene");
    const card = scene.type === "memory" ? element("div", "memory-card") :
      scene.type === "letter" ? element("div", "letter-card") :
      scene.type === "final" ? element("div", "final-card") : panel;
    if (card !== panel) panel.append(card);
    if (scene.type === "intro" || scene.type === "final") {
      const art = element("div", "heart-wrap");
      art.innerHTML = heart + '<span class="orbit-star a" aria-hidden="true">✦</span><span class="orbit-star b" aria-hidden="true">✧</span>';
      card.append(art);
    } else if (scene.type === "memory" || scene.type === "surprise") {
      const symbol = element("span", "memory-symbol", scene.symbol || "✧");
      symbol.setAttribute("aria-hidden", "true");
      card.append(symbol);
    }
    const label = element("p", "kicker", scene.label);
    const title = element(scene.type === "intro" ? "h1" : "h2", "gradient-text", scene.title);
    const description = element("p", "description", scene.text);
    card.append(label, title, description);
    if (scene.type === "intro" && CONFIG.nombre.trim()) {
      label.textContent = "Para " + CONFIG.nombre.trim();
    }
    if (scene.type === "intro" && CONFIG.fechaInicio) {
      const date = new Date(CONFIG.fechaInicio + "T12:00:00");
      if (!Number.isNaN(date.getTime())) {
        card.append(element("span", "date-stamp", "Desde el " +
          new Intl.DateTimeFormat("es", { day: "numeric", month: "long", year: "numeric" }).format(date)));
      }
    }
    if (scene.type === "letter") card.append(element("p", "signature", CONFIG.firma));
    stage.replaceChildren(panel);
    current = panel;
    $("counter").textContent = String(index + 1).padStart(2, "0") + " / " + String(scenes.length).padStart(2, "0");
    $("progress").replaceChildren(...scenes.map((_, i) => {
      const bar = element("span", i < index ? "done" : i === index ? "current" : "");
      bar.setAttribute("aria-hidden", "true");
      return bar;
    }));
    $("progress").setAttribute("aria-label", "Página " + (index + 1) + " de " + scenes.length);
    back.disabled = index === 0;
    next.replaceChildren(document.createTextNode(index === scenes.length - 1 ? "Volver al inicio" : index === 0 ? "Empezar" : "Continuar"),
      element("span", "", index === scenes.length - 1 ? "↻" : "→"));
  }
  function effectsAllowed() { return !paused && !reduced.matches; }
  function clearEffects() {
    clearTimeout(effectTimer);
    celebration.replaceChildren();
  }
  function finale() {
    clearEffects();
    if (!effectsAllowed()) return;
    const center = element("div", "closing-heart", "♥");
    center.style.fontSize = "100px";
    center.style.textAlign = "center";
    celebration.append(center);
    for (let i = 0; i < 90; i++) {
      const piece = element("span", "confetti", ["♥", "✦", "✧", "·"][i % 4]);
      piece.style.color = ["#ff9ebc", "#ffd2b6", "#d99dfc"][i % 3];
      piece.style.fontSize = (10 + Math.random() * 23) + "px";
      celebration.append(piece);
      const angle = Math.random() * Math.PI * 2;
      const distance = 100 + Math.random() * Math.max(innerWidth, innerHeight) * .65;
      piece.animate([
        { transform: "translate(0,0) scale(.2)", opacity: 0 },
        { opacity: 1, offset: .15 },
        { transform: `translate(${Math.cos(angle) * distance}px,${Math.sin(angle) * distance}px) rotate(${Math.random() * 360}deg)`, opacity: 0 }
      ], { duration: 1200 + Math.random() * 800, easing: "cubic-bezier(.15,.65,.3,1)", fill: "both" });
    }
    effectTimer = setTimeout(clearEffects, 2200);
  }
  function go(target) {
    if (busy || target < 0 || target >= scenes.length || target === index) return;
    busy = true;
    clearEffects();
    const finish = () => {
      index = target;
      render();
      busy = false;
      if (index === scenes.length - 1) finale();
    };
    if (effectsAllowed()) {
      current.classList.add("exit");
      setTimeout(finish, 300);
    } else finish();
  }
  function advance() { go(index === scenes.length - 1 ? 0 : index + 1); }
  next.addEventListener("click", advance);
  back.addEventListener("click", () => go(index - 1));
  document.addEventListener("keydown", (event) => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Enter" && !event.target.closest("button, a, input, textarea")) {
      event.preventDefault(); advance();
    } else if (event.key === "ArrowRight") {
      event.preventDefault(); advance();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault(); go(index - 1);
    }
  });
  const motionButton = $("motion");
  function updateMotion() {
    document.body.classList.toggle("paused", paused);
    motionButton.setAttribute("aria-pressed", String(paused));
    motionButton.innerHTML = paused ? "▷ <span>Activar efectos</span>" : "Ⅱ <span>Pausar efectos</span>";
    motionButton.setAttribute("aria-label", paused ? "Activar efectos" : "Pausar efectos");
    if (paused) clearEffects();
  }
  motionButton.addEventListener("click", () => { paused = !paused; updateMotion(); });
  reduced.addEventListener("change", () => { paused = reduced.matches; updateMotion(); });
  updateMotion();
  render();

  const canvas = $("stars");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  let width, height, stars = [], frame;
  function resize() {
    width = innerWidth; height = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = width * ratio; canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    stars = Array.from({ length: Math.min(180, Math.floor(width * height / 6500)) }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      r: .4 + Math.random() * 1.6, phase: Math.random() * Math.PI * 2
    }));
    draw(0);
  }
  function draw(time) {
    if (frame) cancelAnimationFrame(frame);
    ctx.clearRect(0, 0, width, height);
    stars.forEach((star) => {
      const alpha = paused ? .45 : .35 + .25 * Math.sin(time / 1100 + star.phase);
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,210,225,${alpha})`;
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    });
    if (!document.hidden && !paused) frame = requestAnimationFrame(draw);
  }
  motionButton.addEventListener("click", () => draw(0));
  reduced.addEventListener("change", () => draw(0));
  addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(frame);
    if (!document.hidden) draw(0);
  });
  resize();
})();
