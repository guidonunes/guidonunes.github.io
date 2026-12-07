import { Fragment, type CSSProperties } from "react";

type Route = { path: string; to: number };
const trunk = [{ path: "M300 0V24", to: 1 }];
const branches = [
  { path: "M300 0V24", to: 3 },
  { path: "M300 0V12H100V24", to: 2 },
  { path: "M300 0V12H500V24", to: 4 },
];

export function diagramNodes(diagram: (string[] | string[][])[]): string[][] {
  return [diagram[0], diagram[1], ...(diagram[2] as string[][])] as string[][];
}

function DiagramConnectors({ id, routes, level, firstSlot, row, hoverPulses, pulseTo, onPulseEnd }: {
  id: string;
  routes: Route[];
  level: "trunk" | "branches";
  firstSlot: number;
  row?: number;
  hoverPulses: boolean;
  pulseTo?: number;
  onPulseEnd?: () => void;
}) {
  const ids = routes.map((_, index) => `diagram-${id}-${level}-${index}`);
  const pulseRoute = ids[routes.findIndex(({ to }) => to === pulseTo)];

  return (
    <svg className={`diagram-${level}`} style={{ gridRow: row }} viewBox="0 0 600 24" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        {routes.map(({ path }, index) => <path key={path} id={ids[index]} d={path} pathLength="100" />)}
      </defs>
      {ids.map((route, index) => <use key={route} className="diagram-connector" href={`#${route}`} data-to={routes[index].to} />)}
      {pulseRoute && <use className="diagram-selection-pulse" href={`#${pulseRoute}`} onAnimationEnd={onPulseEnd} />}
      {hoverPulses && (
        <g className="diagram-hover-pulses">
          {ids.map((route, index) => (
            <g key={route} className="diagram-hover-pulse" style={{ "--diagram-pulse-slot": firstSlot + index } as CSSProperties}>
              <use className="diagram-hover-trail" href={`#${route}`} />
              <use className="diagram-hover-trail-core" href={`#${route}`} />
              <use className="diagram-hover-head" href={`#${route}`} />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

export function ArchitectureBlueprint({ id, nodes, linear = false, hoverPulses = true, onSelectionPulseEnd }: {
  id: string;
  nodes: string[][];
  linear?: boolean;
  hoverPulses?: boolean;
  onSelectionPulseEnd?: () => void;
}) {
  return (
    <div className="explorer-diagram-flow" data-topology={linear ? "linear" : undefined}>
      {!linear && (
        <>
          <DiagramConnectors id={id} level="trunk" routes={trunk} firstSlot={0} hoverPulses={hoverPulses}
            pulseTo={onSelectionPulseEnd ? 1 : undefined} />
          <DiagramConnectors id={id} level="branches" routes={branches} firstSlot={1} hoverPulses={hoverPulses}
            pulseTo={onSelectionPulseEnd ? 2 : undefined} onPulseEnd={onSelectionPulseEnd} />
        </>
      )}
      {nodes.map(([title, detail], index) => (
        <Fragment key={index}>
          <div
            className={`diagram-node diagram-node-${index}`}
            data-inlet={index > 0 || undefined}
            data-outlet={(linear ? index < nodes.length - 1 : index < 2) || undefined}
            style={linear ? { gridRow: index * 2 + 1 } : undefined}
          >
            <strong>{title}</strong><span>{detail}</span>
          </div>
          {linear && index < nodes.length - 1 && (
            <DiagramConnectors id={`${id}-${index}`} level="trunk" routes={trunk} firstSlot={index} row={index * 2 + 2} hoverPulses={hoverPulses} />
          )}
        </Fragment>
      ))}
    </div>
  );
}
