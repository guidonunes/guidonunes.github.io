type Plate = readonly [end: number, x: number, y: number, rotation: number, order: number, corner?: "left" | "right"];
type Row = readonly [bottom: number, plates: readonly Plate[]];

const desktopRows: readonly Row[] = [
  [.29, [[.29, -.9, -.74, -9, 1, "left"], [.68, .34, -1, 6, 3], [1, .96, -.62, 11, 6]]],
  [.67, [[.38, -1, -.08, 7, 4], [.67, -.22, -.6, -5, 0], [1, .84, .12, -8, 7, "right"]]],
  [1, [[.23, -.63, .42, -12, 5], [.68, .25, .82, 8, 8], [1, 1, .62, 5, 2]]],
];

const compactRows: readonly Row[] = [
  [.32, [[.56, -.75, -.96, -2, 1, "left"], [1, .88, -.57, 3, 3]]],
  [.65, [[1, .24, -.08, -1, 0]]],
  [1, [[.38, -.92, .48, 3, 4], [1, .82, .68, -2, 2, "right"]]],
];

export const assemblyProfiles = {
  desktop: { rows: desktopRows, travelX: 116, travelY: 112, stagger: .009, guideOpacity: .74, finishLine: .43, minimumSpan: 300 },
  compact: { rows: compactRows, travelX: 40, travelY: 58, stagger: .012, guideOpacity: .59, finishLine: .55, minimumSpan: 142 },
};

export function isCompactAssembly(compact: boolean, viewportWidth: number, viewportHeight: number) {
  return compact || (viewportWidth <= 1024 && viewportHeight <= 540);
}

const svgNS = "http://www.w3.org/2000/svg";

function shape<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) {
  const node = document.createElementNS(svgNS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  return node;
}

function plateOutline(x: number, y: number, right: number, bottom: number, corners: number[]) {
  const [tl, tr, br, bl] = corners;
  return `M${x + tl} ${y}H${right - tr}Q${right} ${y} ${right} ${y + tr}
    V${bottom - br}Q${right} ${bottom} ${right - br} ${bottom}
    H${x + bl}Q${x} ${bottom} ${x} ${bottom - bl}V${y + tl}Q${x} ${y} ${x + tl} ${y}Z`;
}

export function createAssemblyDrawing(
  panel: DOMRect, section: DOMRect, guideTop: number, viewportWidth: number, radius: number, compact: boolean,
) {
  const { width, height } = panel;
  const { rows, travelX, travelY } = compact ? assemblyProfiles.compact : assemblyProfiles.desktop;
  const marginLeft = Math.min(travelX + 20, Math.max(0, panel.left - 6));
  const marginRight = Math.min(travelX + 20, Math.max(0, viewportWidth - panel.right - 6));
  const headroom = Math.max(travelY + 26, panel.top - guideTop);
  const sceneWidth = marginLeft + width + marginRight;
  const sceneHeight = headroom + height + travelY + 26;
  const svg = shape("svg", {
    class: "toolkit-assembly", "aria-hidden": "true", focusable: "false",
    width: sceneWidth, height: sceneHeight, viewBox: `0 0 ${sceneWidth} ${sceneHeight}`,
  });
  svg.style.left = `${panel.left - section.left - marginLeft}px`;
  svg.style.top = `${panel.top - section.top - headroom}px`;
  const drawing = shape("g", { transform: `translate(${marginLeft} ${headroom})` });
  svg.append(drawing);

  const guides = shape("path", { class: "toolkit-assembly-guides", d: guidePath(width, height, headroom, compact) });
  const marks = shape("path", {
    class: "toolkit-assembly-marks",
    d: `M${width * .12} ${-headroom + 17}h${compact ? 15 : 31}m4 0h4
      M${width * .57} ${-headroom + 31}h${compact ? 11 : 24}v5
      M${width * .85} ${-headroom + 11}h${compact ? 8 : 17}`,
  });
  const shell = shape("rect", {
    class: "toolkit-assembly-shell", x: .5, y: .5, width: width - 1, height: height - 1, rx: Math.max(0, radius - .5),
  });
  const platesGroup = shape("g", { class: "toolkit-assembly-plates" });
  drawing.append(guides, marks, shell, platesGroup);

  let top = 0;
  const plates = rows.flatMap(([rowEnd, columns]) => {
    const y = top;
    const bottom = rowEnd * height;
    top = bottom;
    let left = 0;
    return columns.map(([columnEnd, offsetX, offsetY, rotation, order, corner]) => {
      const x = left;
      const right = columnEnd * width;
      left = right;
      const centerX = (x + right) / 2;
      const centerY = (y + bottom) / 2;
      const rotationInset = (bottom - y) / 2 * Math.sin(Math.abs(rotation) * Math.PI / 180);
      const dx = Math.max(-marginLeft - x + rotationInset + 1, Math.min(
        width + marginRight - right - rotationInset - 1, offsetX * travelX,
      ));
      const group = shape("g", { class: "toolkit-assembly-plate" });
      const d = plateOutline(x, y, right, bottom, [
        x === 0 && y === 0 ? radius : 0, right === width && y === 0 ? radius : 0,
        right === width && bottom === height ? radius : 0, x === 0 && bottom === height ? radius : 0,
      ]);
      group.append(
        shape("path", { class: "toolkit-assembly-face", d }),
        shape("path", { class: "toolkit-assembly-edge", d }),
      );
      if (corner) group.append(shape("path", {
        class: "toolkit-assembly-corner",
        d: corner === "left" ? `M${x + 7} ${y + 16}v-9h12` : `M${right - 9} ${bottom - 20}v11h-12`,
      }));
      platesGroup.append(group);
      return { group, centerX, centerY, dx, dy: offsetY * travelY, rotation, order };
    });
  });

  return { svg, guides, marks, shell, platesGroup, plates };
}

function guidePath(width: number, height: number, headroom: number, compact: boolean) {
  const overhang = compact ? 8 : 14;
  const top = -headroom + 12;
  const base = `M0 ${top}V${height + overhang}M${width} ${top}V${height + overhang}
    M${-overhang} 0H${width + overhang}M${-overhang} ${height}H${width + overhang}`;
  if (compact) return base;

  const seam = height * .29;
  return `${base} M${width * .29} ${top + 14}V${height + 8}M${width * .68} ${top + 25}V${height + 8}
    M${-8} ${seam}H${width + 8}M${-8} ${height * .67}H${width + 8}
    M${-overhang} ${-24}H${width * .29 + 8}m-8 -4v8
    M${width * .68 - 8} ${-24}H${width + overhang}M${width * .68} -28v8`;
}
