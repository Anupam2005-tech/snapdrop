import { actors, chats, layers, type Layer, type Point } from './script';

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (n: number) => 1 - Math.pow(1 - clamp(n), 3);
const DRAG = new Set(['Frame', 'Rectangle', 'Ellipse']);
const TICK = 1000 / 60;

function smoothPath(from: Point, to: Point, time: number, phase: number): Point {
  const p = ease(time);
  const bend = Math.sin(phase * 2.34) * 13;
  const curve = 3 * p * (1 - p);
  return [
    from[0] + (to[0] - from[0]) * p + curve * bend,
    from[1] + (to[1] - from[1]) * p + curve * (p - .7) * 20,
  ];
}

function handlePoint(layer: Layer, progress: number): Point {
  const [x, y, width, height] = layer.box;
  if (DRAG.has(layer.tool)) return [x + width * progress, y + height * progress];
  if (layer.tool === 'Pen') return [x + width * progress, y + (1 - progress * progress) * height];
  return [x + (layer.tool === 'Text' ? progress * width * .68 : width * .5), y + height * .6];
}

export function playStage(root: HTMLElement) {
  const area = root.querySelector<HTMLElement>('[data-workspace]')!;
  const items = Array.from(root.querySelectorAll<HTMLElement>('[data-layer]'));
  const rows = Array.from(root.querySelectorAll<HTMLElement>('[data-row]'));
  const actorNodes = Array.from(root.querySelectorAll<HTMLElement>('[data-actor]'));
  const keys = Array.from(root.querySelectorAll<HTMLElement>('[data-tool]'));
  const fields = Array.from(root.querySelectorAll<HTMLElement>('[data-prop]'));
  const selection = root.querySelector<HTMLElement>('[data-selection]')!;
  const hint = root.querySelector<HTMLElement>('[data-size]')!;
  const visitor = root.querySelector<HTMLElement>('[data-visitor]')!;
  const reaction = root.querySelector<HTMLElement>('[data-reaction]')!;
  const bubble = actorNodes.map(node => node.querySelector<HTMLElement>('[data-chat]')!);
  const typed = items.map(node => node.querySelector<HTMLElement>('[data-typed]'));
  const actorSteps = actors.map(actor => layers.filter(layer => layer.actor === actor.id).reverse());
  const animated = Array.from({ length: layers.length }, () => true);
  let focusLayer: string | undefined;
  let focusSettled = false;
  actorNodes.forEach(node => { node.style.left = '0'; node.style.top = '0'; });
  const spring = actors.map(actor => ({ x: actor.home[0], y: actor.home[1], vx: 0, vy: 0 }));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width: 767px)');
  const handlers = new AbortController();
  let width = area.clientWidth, height = area.clientHeight;
  let visible = false, manuallyPaused = false, raf = 0, prior = 0, elapsed = 0;
  let pointer: Point | undefined, reactionAt = -10000, reactionTimer: ReturnType<typeof setTimeout>;

  function render(ms: number, still: boolean, dt: number) {
    const time = ms / 1000;
    let current: Layer | undefined;
    let currentBox: number[] = [];
    const staticFrame = still || time >= 18;
    for (const [i, layer] of layers.entries()) {
      const progress = clamp((time - layer.t) / (layer.duration ?? .55));
      const shown = (still || time >= layer.t) && (layer.kind !== 'guides' || (time >= layer.t && time < 16.5));
      const grow = !staticFrame && progress < 1 && DRAG.has(layer.tool);
      const box = [...layer.box];
      if (grow) { box[2] *= ease(progress); box[3] *= ease(progress); }
      const fade = clamp((time - 20 - (layers.length - i) * .016) * 4);
      const changed = shown === rows[i].hidden || animated[i] || fade > 0;
      if (changed || (shown && progress < 1)) {
        items[i].style.opacity = shown ? String(1 - fade) : '0';
        items[i].style.scale = String(1 - fade * .06);
        items[i].style.width = box[2] + '%';
        items[i].style.height = box[3] + '%';
        if (layer.tool === 'Pen') items[i].style.setProperty('--progress', String(still ? 1 : progress));
        rows[i].hidden = !shown;
      }
      animated[i] = shown && progress < 1;
      if (shown) { current = layer; currentBox = box; }
      if (typed[i] && layer.text) {
        const length = staticFrame ? layer.text.length : Math.floor(layer.text.length * clamp(progress + Math.sin(progress * 46) * .025));
        const copy = layer.text.slice(0, length);
        if (typed[i]!.textContent !== copy) typed[i]!.textContent = copy;
        items[i].toggleAttribute('data-typing', shown && progress < 1 && layer.tool === 'Text');
      }
    }
    selection.hidden = !current || staticFrame || time > 16.5;
    if (current) {
      for (const [i, key] of ['left', 'top', 'width', 'height'].entries()) selection.style.setProperty(key, currentBox[i] + '%');
      const [x, y, w, h] = currentBox.map((value, i) => Math.round(value * (i % 2 === 0 ? 14.4 : 9)));
      hint.textContent = w + ' × ' + h;
      const values = [String(x), String(y), String(w), String(h), DRAG.has(current.tool) ? '16' : '0', current.fill || '#FFFFFF'];
      for (const [i, node] of fields.entries()) if (node.textContent !== values[i]) node.textContent = values[i];
    }
    if (focusLayer !== current?.id || focusSettled !== staticFrame) {
      keys.forEach(node => node.toggleAttribute('data-active', node.dataset.tool === (staticFrame ? 'Move' : current?.tool ?? 'Move')));
      rows.forEach(node => node.toggleAttribute('data-active', !staticFrame && node.dataset.row === current?.id));
      focusLayer = current?.id;
      focusSettled = staticFrame;
    }

    const mobile = phone.matches;
    let labelsLeft = 6;
    for (const [i, actor] of actors.entries()) {
      const node = actorNodes[i];
      const isMobileActor = [0, 1, 4, 6, 10, 11, 15, 18].includes(i);
      node.hidden = mobile && !isMobileActor;
      if (node.hidden) continue;
      let target = actor.home;
      let pressed = false;
      const step = actorSteps[i].find(layer => time >= layer.t - .7 && time < layer.t + (layer.duration ?? .55) + .65);
      if (!still && step) {
        const p = ease((time - step.t) / (step.duration ?? .55));
        const end = handlePoint(step, p);
        target = smoothPath(actor.home, end, (time - step.t + .7) / .7, i + step.t);
        pressed = time >= step.t && p < .98;
      } else if (!still && time > 16.4 && !mobile) {
        target = smoothPath(actor.home, [50 + Math.cos(i * 2.4) * (20 + i % 4 * 6), 53 + Math.sin(i * 2.4) * (19 + i % 5 * 5)], (time - 16.4) / 1.3, i);
      }
      if (!still && pointer && Math.hypot(target[0] - pointer[0], target[1] - pointer[1]) < 20) {
        target = [target[0] + Math.sin(time * 12 + i) * 1.2, target[1] - .8];
      }
      const motion = spring[i];
      for (const [axis, velocity, n] of [['x', 'vx', 0], ['y', 'vy', 1]] as const) {
        motion[velocity] += ((target[n] - motion[axis]) * 170 - motion[velocity] * 26) * dt;
        motion[axis] = still ? target[n] : motion[axis] + motion[velocity] * dt;
      }
      const x = Math.min(width - (mobile ? 45 : 48), motion.x * width / 100) + (still ? 0 : Math.sin(time * 2 + i) * .6);
      const y = motion.y * height / 100 + (still ? 0 : Math.cos(time * 2 + i) * .6);
      const belowTag = motion.y + 100 * 34 / Math.max(1, height);
      const safeTag = labelsLeft > 0 && (belowTag < 28 || motion.y > 68 || motion.x > 57);
      node.toggleAttribute('data-name-visible', safeTag);
      if (safeTag) labelsLeft--;
      node.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      node.style.setProperty('--tilt', Math.max(-6, Math.min(6, motion.vx * .12)) + 'deg');
      node.style.opacity = still ? '1' : String(clamp((time - i * .06) * 3));
      node.toggleAttribute('data-pressed', pressed);
      const message = still ? undefined : chats.find(chat => chat.actor === i && time >= chat.t && time - chat.t < 2.1);
      const response = !still && pointer && ms - reactionAt < 2000 && i === (mobile ? 6 : 18) ? '👀' : '';
      const next = response || message?.text || '';
      if (bubble[i].textContent !== next) bubble[i].textContent = next;
    }
  }

  function frame(now: number) {
    const delta = prior ? Math.min(32, now - prior) : TICK;
    prior = now;
    elapsed += delta * (phone.matches ? 1.25 : 1);
    if (elapsed >= 20900) elapsed = 0;
    render(elapsed, false, Math.min(.025, delta / 1000));
    raf = requestAnimationFrame(frame);
  }

  function update() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    prior = 0;
    root.toggleAttribute('data-inactive', !visible || document.hidden);
    if (reduce.matches) render(18900, true, 0);
    else if (visible && !document.hidden && !manuallyPaused) raf = requestAnimationFrame(frame);
  }

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }, { rootMargin: '0px', threshold: .06 });
  intersection.observe(root);
  const resize = new ResizeObserver(() => {
    width = area.clientWidth;
    height = area.clientHeight;
    if (!raf) render(elapsed || 18900, !elapsed || reduce.matches, 0);
  });
  resize.observe(area);
  const options = { signal: handlers.signal };
  document.addEventListener('visibilitychange', update, options);
  reduce.addEventListener('change', update, options);
  const onPointer = (event: PointerEvent) => {
    const rect = area.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    pointer = [100 * x / width, 100 * y / height];
    visitor.hidden = false;
    visitor.style.transform = `translate3d(${x}px,${y}px,0)`;
  };
  area.addEventListener('pointermove', onPointer, options);
  area.addEventListener('pointerleave', () => { visitor.hidden = true; pointer = undefined; }, options);
  area.addEventListener('pointerdown', event => {
    const rect = area.getBoundingClientRect();
    reaction.style.left = (event.clientX - rect.left) + 'px';
    reaction.style.top = (event.clientY - rect.top) + 'px';
    reaction.hidden = false;
    reactionAt = elapsed;
    clearTimeout(reactionTimer);
    reactionTimer = setTimeout(() => { reaction.hidden = true; }, 1800);
  }, options);

  function replay() {
    manuallyPaused = false;
    elapsed = 0;
    spring.forEach((item, i) => { item.x = actors[i].home[0]; item.y = actors[i].home[1]; item.vx = item.vy = 0; });
    update();
  }
  render(18900, true, 0);
  return {
    replay,
    pause(paused: boolean) { manuallyPaused = paused; update(); },
    stop() {
      cancelAnimationFrame(raf);
      clearTimeout(reactionTimer);
      intersection.disconnect();
      resize.disconnect();
      handlers.abort();
    },
  };
}
