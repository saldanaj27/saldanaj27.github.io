// Draws a screen's real page onto its display texture: boxes, borders, text,
// photos and icons, each where the browser put it. A layout change in
// Desk.astro shows up on the small screens with nothing to redraw by hand.
//
// The panel must be laid out (not display: none) when this is called.
// CSS gradients, shadows and pseudo-elements are left out.

type Ctx = CanvasRenderingContext2D;

const clear = (color: string) => color === 'transparent' || /,\s*0\)$/.test(color);

export function mirror(ctx: Ctx, w: number, h: number, panel: HTMLElement) {
  const frame = panel.getBoundingClientRect();
  if (!frame.width || !frame.height) return;
  ctx.save();
  ctx.scale(w / frame.width, h / frame.height);
  ctx.translate(-frame.left, -frame.top);
  draw(ctx, panel, true);
  ctx.restore();
}

function draw(ctx: Ctx, el: Element, isPanel = false) {
  const style = getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return;
  const box = el.getBoundingClientRect();
  const radius = parseFloat(style.borderTopLeftRadius) || 0;

  // The panel's own background is its wallpaper, painted by the caller.
  if (!isPanel && !clear(style.backgroundColor)) {
    ctx.fillStyle = style.backgroundColor;
    ctx.beginPath();
    ctx.roundRect(box.left, box.top, box.width, box.height, Math.min(radius, box.width / 2, box.height / 2));
    ctx.fill();
  }
  const side = (width: string, color: string, x: number, y: number, bw: number, bh: number) => {
    if (!parseFloat(width) || clear(color)) return;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, bw, bh);
  };
  const { left, top, width, height } = box;
  side(style.borderTopWidth, style.borderTopColor, left, top, width, parseFloat(style.borderTopWidth));
  side(style.borderBottomWidth, style.borderBottomColor, left, box.bottom - parseFloat(style.borderBottomWidth), width, parseFloat(style.borderBottomWidth));
  side(style.borderLeftWidth, style.borderLeftColor, left, top, parseFloat(style.borderLeftWidth), height);
  side(style.borderRightWidth, style.borderRightColor, box.right - parseFloat(style.borderRightWidth), top, parseFloat(style.borderRightWidth), height);

  if (el instanceof SVGSVGElement) return drawIcon(ctx, el, box);
  if (el instanceof HTMLImageElement) return drawImage(ctx, el, box);

  ctx.save();
  // Turned things, such as the arrow on an open folder, turn about their middle.
  const turn = style.transform.match(/^matrix\(([^,]+), ([^,]+)/);
  const angle = turn ? Math.atan2(Number(turn[2]), Number(turn[1])) : 0;
  if (angle) {
    ctx.translate(left + width / 2, top + height / 2);
    ctx.rotate(angle);
    ctx.translate(-left - width / 2, -top - height / 2);
  }
  if (style.overflow !== 'visible') {
    ctx.beginPath();
    ctx.roundRect(left, top, width, height, Math.min(radius, width / 2, height / 2));
    ctx.clip();
  }
  // Windows stack by z-index; everything else is in document order.
  const children = [...el.childNodes].map((node) => ({
    node,
    z: node instanceof Element ? Number(getComputedStyle(node).zIndex) || 0 : 0,
  }));
  children.sort((a, b) => a.z - b.z);
  // A closed <details> still reports where its hidden text would be.
  const shut = el instanceof HTMLDetailsElement && !el.open;
  for (const { node } of children) {
    if (shut && node.nodeName !== 'SUMMARY') continue;
    if (node instanceof Element) draw(ctx, node);
    else if (node instanceof Text) drawText(ctx, node, style);
  }
  ctx.restore();
}

/** Word by word, so lines break exactly where the browser broke them. */
function drawText(ctx: Ctx, node: Text, style: CSSStyleDeclaration) {
  const range = document.createRange();
  ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  ctx.fillStyle = style.color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
  for (const match of node.data.matchAll(/\S+/g)) {
    range.setStart(node, match.index);
    range.setEnd(node, match.index + match[0].length);
    const box = range.getClientRects()[0];
    if (!box?.width) continue;
    const word = style.textTransform === 'uppercase' ? match[0].toUpperCase() : match[0];
    ctx.fillText(word, box.left + box.width / 2, box.top + box.height / 2);
  }
}

/** Inline SVG icons: their shapes, in the colors the page gives them. */
function drawIcon(ctx: Ctx, svg: SVGSVGElement, box: DOMRect) {
  const view = svg.viewBox.baseVal;
  if (!view?.width || !box.width) return;
  ctx.save();
  ctx.translate(box.left, box.top);
  ctx.scale(box.width / view.width, box.height / view.height);
  for (const shape of svg.querySelectorAll<SVGGraphicsElement>('path, rect, circle')) {
    const path = new Path2D();
    const num = (name: string) => Number(shape.getAttribute(name)) || 0;
    if (shape.tagName === 'path') path.addPath(new Path2D(shape.getAttribute('d') ?? ''));
    else if (shape.tagName === 'rect') path.roundRect(num('x'), num('y'), num('width'), num('height'), num('rx'));
    else path.arc(num('cx'), num('cy'), num('r'), 0, Math.PI * 2);
    const style = getComputedStyle(shape);
    ctx.save();
    const own = shape.transform.baseVal.consolidate()?.matrix;
    if (own) ctx.transform(own.a, own.b, own.c, own.d, own.e, own.f);
    if (style.fill !== 'none') {
      ctx.fillStyle = style.fill;
      ctx.fill(path);
    }
    if (style.stroke !== 'none') {
      ctx.strokeStyle = style.stroke;
      ctx.lineWidth = parseFloat(style.strokeWidth) || 1;
      ctx.stroke(path);
    }
    ctx.restore();
  }
  ctx.restore();
}

/** A photo, cropped to cover its box as `object-fit: cover` does. */
function drawImage(ctx: Ctx, img: HTMLImageElement, box: DOMRect) {
  if (!img.complete || !img.naturalWidth || !box.width || !box.height) return;
  const scale = Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight);
  const sw = box.width / scale;
  const sh = box.height / scale;
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, box.left, box.top, box.width, box.height);
}
