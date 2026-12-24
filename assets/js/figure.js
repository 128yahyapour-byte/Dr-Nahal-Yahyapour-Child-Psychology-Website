/*
 * Isometric line figures after the hairline approach: SVG drawings made of
 * plates that hide what sits behind them and hairline strokes on top, each
 * one answering the pointer. Nothing here has a dependency.
 *
 * The rules this file keeps:
 *  - one shared animation loop for every figure on the page; a figure at rest
 *    does no work and the loop stops until a pointer moves something again;
 *  - with prefers-reduced-motion a figure still answers the pointer, it just
 *    stops easing and settles at once;
 *  - colours come from CSS, never from here, so the stroke and plate tones
 *    follow the site theme in light and dark;
 *  - the figure is an image with a label, and its caption is decoration that
 *    screen readers skip.
 */
(() => {
  "use strict";

  const hosts = document.querySelectorAll("[data-figure]");
  if (!hosts.length) return;

  const SVG_NS = "http://www.w3.org/2000/svg";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const faDigits = (value) => new Intl.NumberFormat("fa-IR").format(value);
  const figures = [];
  let frameId = 0;
  let lastFrame = 0;

  const tick = (now) => {
    const delta = Math.min(0.05, (now - lastFrame) / 1000 || 0.016);
    lastFrame = now;
    let busy = false;
    for (const figure of figures) {
      if (figure.step(delta)) busy = true;
    }
    frameId = busy ? requestAnimationFrame(tick) : 0;
  };

  const wake = () => {
    if (frameId) return;
    lastFrame = performance.now();
    frameId = requestAnimationFrame(tick);
  };

  const outline = (points) =>
    `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`;

  const buildTerrain = (host) => {
    const svg = host.querySelector(".figure-svg");
    const readout = host.querySelector(".figure-readout");
    if (!svg) return null;

    // One pillar per label, five in a row, isometric and drawn back to front.
    const labels = (host.dataset.figureLabels || "").split(",").filter(Boolean);
    const columns = 5;
    const rows = Math.max(1, Math.ceil(Math.max(labels.length, 1) / columns));
    const unit = rows <= 2 ? 42 : 36;
    const originX = 200;
    const originY = rows <= 2 ? 240 : 232;
    const cos30 = Math.cos(Math.PI / 6);
    const sin30 = 0.5;
    const rowGap = rows <= 2 ? 1.18 : 1;
    const half = 0.31;
    const rest = 0.2;
    const lift = 1;
    const reach = rows <= 2 ? 150 : 132;
    const pick = 54;
    const strength = Math.min(1, Math.max(0, Number(host.dataset.figureIntensity) || 0.74));

    const project = (x, y, z) => [
      originX + (x - y) * cos30 * unit,
      originY + (x + y) * sin30 * unit - z * unit,
    ];

    const prism = (cx, cy, z0, z1) => {
      const corners = [
        [cx - half, cy - half],
        [cx + half, cy - half],
        [cx + half, cy + half],
        [cx - half, cy + half],
      ];
      const top = corners.map(([x, y]) => project(x, y, z1));
      const bottom = corners.map(([x, y]) => project(x, y, z0));
      return {
        top: outline([top[0], top[1], top[2], top[3]]),
        right: outline([top[1], top[2], bottom[2], bottom[1]]),
        left: outline([top[3], top[2], bottom[2], bottom[3]]),
      };
    };

    const addPath = (parent, className, data) => {
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("class", className);
      if (data) path.setAttribute("d", data);
      parent.append(path);
      return path;
    };

    // The plinth the pillars stand on.
    const plinth = document.createElementNS(SVG_NS, "g");
    const spanX = 2.62;
    const spanY = rows <= 2 ? 1.22 : ((rows - 1) / 2) * rowGap + 0.72;
    const depth = 0.16;
    addPath(plinth, "figure-base", outline([
      project(-spanX, -spanY, 0),
      project(spanX, -spanY, 0),
      project(spanX, spanY, 0),
      project(-spanX, spanY, 0),
    ]));
    addPath(plinth, "figure-base", outline([
      project(spanX, -spanY, 0),
      project(spanX, spanY, 0),
      project(spanX, spanY, -depth),
      project(spanX, -spanY, -depth),
    ]));
    addPath(plinth, "figure-base", outline([
      project(-spanX, spanY, 0),
      project(spanX, spanY, 0),
      project(spanX, spanY, -depth),
      project(-spanX, spanY, -depth),
    ]));
    svg.append(plinth);

    const pillars = [];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < columns; col += 1) {
        pillars.push({
          index: row * columns + col,
          cx: col - (columns - 1) / 2,
          cy: (row - (rows - 1) / 2) * rowGap,
          height: rest,
          target: rest,
        });
      }
    }
    pillars.sort((a, b) => a.cx + a.cy - (b.cx + b.cy));

    const faces = pillars.map((pillar) => {
      const group = document.createElementNS(SVG_NS, "g");
      const left = addPath(group, "figure-face figure-face--left");
      const right = addPath(group, "figure-face figure-face--right");
      const top = addPath(group, "figure-face figure-face--top");
      svg.append(group);
      return { pillar, left, right, top };
    });

    const render = () => {
      faces.forEach((face) => {
        const shape = prism(face.pillar.cx, face.pillar.cy, 0, face.pillar.height);
        face.left.setAttribute("d", shape.left);
        face.right.setAttribute("d", shape.right);
        face.top.setAttribute("d", shape.top);
      });
    };

    const setReadout = (index) => {
      if (!readout) return;
      const label = labels[index];
      if (index < 0 || !label) {
        readout.textContent = `${faDigits(labels.length || 10)} ابزار`;
        return;
      }
      readout.innerHTML = `ستون ${faDigits(index + 1)} · <bdi dir="ltr">${label}</bdi>`;
    };

    const toSvgPoint = (event) => {
      const matrix = svg.getScreenCTM();
      if (!matrix) return null;
      const point = svg.createSVGPoint();
      point.x = event.clientX;
      point.y = event.clientY;
      const local = point.matrixTransform(matrix.inverse());
      return { x: local.x, y: local.y };
    };

    let pointer = null;
    let hovered = -1;

    const updateTargets = () => {
      let nearest = -1;
      let nearestDistance = Infinity;
      pillars.forEach((pillar) => {
        let rise = 0;
        if (pointer) {
          const [ux, uy] = project(pillar.cx, pillar.cy, rest);
          const distance = Math.hypot(pointer.x - ux, pointer.y - uy);
          if (distance < nearestDistance) {
            nearestDistance = distance;
            nearest = pillar.index;
          }
          const falloff = Math.max(0, 1 - distance / reach);
          rise = falloff * falloff * strength;
        }
        pillar.target = rest + lift * rise;
      });
      const picked = pointer && nearestDistance <= pick ? nearest : -1;
      if (picked !== hovered) {
        hovered = picked;
        setReadout(picked);
      }
    };

    const settle = () => {
      pillars.forEach((pillar) => { pillar.height = pillar.target; });
      render();
    };

    const onPointer = (event) => {
      const point = toSvgPoint(event);
      if (!point) return;
      pointer = point;
      updateTargets();
      if (reducedMotion.matches) settle();
      else wake();
    };

    const onLeave = () => {
      pointer = null;
      updateTargets();
      if (reducedMotion.matches) settle();
      else wake();
    };

    host.addEventListener("pointermove", onPointer);
    host.addEventListener("pointerdown", onPointer);
    host.addEventListener("pointerleave", onLeave);
    host.addEventListener("pointercancel", onLeave);
    reducedMotion.addEventListener?.("change", () => {
      if (!reducedMotion.matches) return;
      pointer = null;
      updateTargets();
      settle();
    });

    render();
    setReadout(-1);

    return {
      step(delta) {
        let moving = false;
        pillars.forEach((pillar) => {
          const gap = pillar.target - pillar.height;
          if (Math.abs(gap) > 0.0015) {
            pillar.height += gap * (1 - Math.exp(-delta * 11));
            moving = true;
          } else {
            pillar.height = pillar.target;
          }
        });
        render();
        return moving;
      },
    };
  };

  hosts.forEach((host) => {
    if (host.dataset.figure !== "terrain") return;
    const figure = buildTerrain(host);
    if (figure) figures.push(figure);
  });
})();
