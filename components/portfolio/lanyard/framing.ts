export const CARD_THICKNESS = 0.018;
export const CARD_BEVEL = 0.007;
export const CARD_FACE_Z = CARD_THICKNESS / 2 + CARD_BEVEL + 0.0006;
export const LANYARD_FOV = 24;
export const STIFFNESS_PER_JOINT = 10;

export const CARD = {
  width: 1.6,
  height: 1.6 * 1469 / 1071,
  radius: 0.049,
};

const fitWidth = 0.67;
const fitHeight = 0.74;
const top = 0.33;
const frontDepth = 2 * Math.tan(LANYARD_FOV * Math.PI / 360) * CARD_FACE_Z;
const frontScale = 1 / (1 - frontDepth * fitHeight / CARD.height);

// Match the front-facing card to within one CSS pixel at the portrait's display sizes.
// Container units let the static portrait take that position before hydration.
export const posterFraming = {
  "--lanyard-poster-width": `min(${100 * fitHeight * CARD.width / CARD.height * frontScale}cqh, ${100 * fitWidth * frontScale}cqw)`,
  "--lanyard-poster-top": `${100 * (0.5 - top * frontScale)}cqh`,
  "--lanyard-poster-stretch": 1 / (STIFFNESS_PER_JOINT * CARD.width),
  "--lanyard-poster-radius": CARD.radius / CARD.width,
};

export function lanyardFraming(width: number, height: number) {
  const viewHeight = Math.max(CARD.height / fitHeight, CARD.width / (fitWidth * (width / height)));
  const cameraZ = viewHeight / (2 * Math.tan(LANYARD_FOV * Math.PI / 360));
  return { viewHeight, cameraZ, cardTop: viewHeight * top };
}
