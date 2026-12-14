// Adapted from David Haz's React Bits Lanyard (MIT + Commons Clause).
// https://github.com/DavidHDev/react-bits/blob/c58b18c20c0ef0e22a22b01fec3ae2ff59f5d5e3/src/ts-default/Components/Lanyard/Lanyard.tsx
// See LICENSE.md in this directory.
import * as THREE from "three";
import { CARD, CARD_BEVEL as BEVEL, CARD_FACE_Z, CARD_THICKNESS as THICKNESS, LANYARD_FOV, STIFFNESS_PER_JOINT, lanyardFraming } from "./framing";

interface PathLike {
  moveTo(x: number, y: number): unknown;
  lineTo(x: number, y: number): unknown;
  bezierCurveTo(c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number): unknown;
}

interface Body {
  position: THREE.Vector3;
  previous: THREE.Vector3;
  velocity: THREE.Vector3;
  quaternion: THREE.Quaternion;
  previousQuaternion: THREE.Quaternion;
  angular: THREE.Vector3;
  mass: number;
  inverseInertia: THREE.Vector3;
  hang: THREE.Vector3;
}

interface Grab {
  local: THREE.Vector3;
  originalRotation: THREE.Quaternion;
  rotation: THREE.Quaternion;
  reach: number;
  from: THREE.Vector3;
  target: THREE.Vector3;
}

interface Simulation {
  nodes: THREE.Vector3[];
  previous: THREE.Vector3[];
  velocities: THREE.Vector3[];
  lengths: Float64Array;
  impulses: Float64Array;
  rest: number;
  anchor: THREE.Vector3;
  body: Body;
  grab: Grab | null;
  turn: number;
  twist: number;
  twistRaw: number;
  calm: number;
}


const JOINTS = 4;
const NODE_WEIGHT = 1 / 0.05;
const MAX_STEP = 1 / 960;
const ITERATIONS = 2;
const SAMPLES = 44;
const STRAP_WIDTH = 0.36;
const RING_RADIUS = 0.095;
const RING_TUBE = 0.0135;
const EYELET_RADIUS = 0.036;
const CLAMP_BODY = 0.15;
const BAND_COLUMNS = [0, 0.07, 0.93, 1];
const BAND_BEND = [-0.95, -0.28, 0.28, 0.95];
const FLIP_SPIN = 9;

const ringY = CARD.height / 2 - 0.032;
const card = {
  ...CARD,
  ringY,
  hangY: ringY + RING_RADIUS,
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// React Bits gravity, elasticity (0.48), and damping (0.78), with idle breeze disabled.
const gravity = 40;
const elasticity = 0.48;
const damping = 0.78;
const physics = {
  gravity,
  hold: gravity * mix(2.2, 5.5, elasticity),
  stiffness: gravity * STIFFNESS_PER_JOINT * JOINTS,
  spring: gravity * mix(0.1, 0.4, elasticity) * JOINTS,
  bandDamping: gravity * mix(0.3, 0.08, elasticity) * JOINTS,
  linearDrag: 0.25 * Math.pow(16, damping),
  angularDrag: 0.5 * Math.pow(12, damping),
  air: 0.15,
  broadside: 0.5,
  spinAir: 0.03,
  nodeDrag: 2,
  nodeAir: 0.2,
  twist: 30,
  twistDamping: 3,
  grip: 40,
  gripDamping: 6
};

const seeded = (start: number) => {
  let state = start >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const traceRoundedRect = (path: PathLike, x: number, y: number, width: number, height: number, radius: number) => {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const k = r * 0.4477;
  path.moveTo(x + r, y);
  path.lineTo(x + width - r, y);
  path.bezierCurveTo(x + width - k, y, x + width, y + k, x + width, y + r);
  path.lineTo(x + width, y + height - r);
  path.bezierCurveTo(x + width, y + height - k, x + width - k, y + height, x + width - r, y + height);
  path.lineTo(x + r, y + height);
  path.bezierCurveTo(x + k, y + height, x, y + height - k, x, y + height - r);
  path.lineTo(x, y + r);
  path.bezierCurveTo(x, y + k, x + k, y, x + r, y);
};

const buildCardGeometry = () => {
  const { width, height, radius } = card;
  const outline = new THREE.Shape();
  traceRoundedRect(
    outline,
    -width / 2 + BEVEL,
    -height / 2 + BEVEL,
    width - BEVEL * 2,
    height - BEVEL * 2,
    Math.max(radius - BEVEL, 0.005)
  );
  const body = new THREE.ExtrudeGeometry(outline, {
    depth: THICKNESS,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 3,
    curveSegments: 10
  });
  body.translate(0, 0, -THICKNESS / 2);
  const face = new THREE.ShapeGeometry(outline, 10);
  const position = face.getAttribute('position');
  const uv = face.getAttribute('uv');
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, (position.getX(i) + width / 2) / width, (position.getY(i) + height / 2) / height);
  }
  uv.needsUpdate = true;
  return { body, face };
};

const buildClampGeometry = (width: number) => {
  const shape = new THREE.Shape();
  const w = width * 1.16;
  traceRoundedRect(shape, -w / 2 + 0.014, -CLAMP_BODY / 2 + 0.014, w - 0.028, CLAMP_BODY - 0.028, 0.024);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 10
  });
  geometry.translate(0, 0, -0.01);
  return geometry;
};

const buildBandGeometry = (count: number) => {
  const columns = BAND_COLUMNS.length;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * columns * 3), 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * columns * 3), 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * columns * 2), 2));
  const index: number[] = [];
  for (let i = 0; i < count - 1; i++) {
    for (let c = 0; c < columns - 1; c++) {
      const a = i * columns + c;
      index.push(a, a + columns, a + 1, a + 1, a + columns, a + columns + 1);
    }
  }
  geometry.setIndex(index);
  return geometry;
};

// The original studio panels are baked into six columns (+X, -X, +Y, -Y, +Z, -Z).
// Each column stores the six prefiltered roughness levels from top to bottom.
const studioTexture = (image: HTMLImageElement) => {
  const faceSize = 128;
  const levels = 6;
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
  const radiance = Uint16Array.from({ length: 256 }, (_, index) =>
    THREE.DataUtils.toHalfFloat(Math.expm1(index / 255 * Math.log1p(8)))
  );
  const opaque = THREE.DataUtils.toHalfFloat(1);
  const faces = Array.from({ length: 6 }, (_, face) => {
    let row = 0;
    const mipmaps = Array.from({ length: levels }, (_, level) => {
      const size = faceSize >> level;
      const data = new Uint16Array(size * size * 4);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const value = radiance[pixels[((row + y) * image.width + face * faceSize + x) * 4]];
          const pixel = (y * size + x) * 4;
          data[pixel] = data[pixel + 1] = data[pixel + 2] = value;
          data[pixel + 3] = opaque;
        }
      }
      row += size;
      return { data, width: size, height: size };
    });
    return { width: faceSize, height: faceSize, mipmaps };
  });

  const texture = new THREE.CompressedCubeTexture(faces, undefined, THREE.HalfFloatType);
  texture.colorSpace = THREE.LinearSRGBColorSpace;
  texture.isPMREMTexture = true;
  texture.needsUpdate = true;
  return texture;
};

const makeCanvasTexture = (canvas: HTMLCanvasElement, anisotropy: number) => {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
};

const buildGrainTexture = () => {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const random = seeded(7);
  const field = Float32Array.from({ length: size * size }, () => random());
  const height = (x: number, y: number) => {
    let sum = 0;
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) sum += field[((y + j + size) % size) * size + ((x + i + size) % size)];
    }
    return (sum / 9) * 1.6;
  };
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = height((x - 1 + size) % size, y) - height((x + 1) % size, y);
      const ny = height(x, (y - 1 + size) % size) - height(x, (y + 1) % size);
      const length = Math.hypot(nx, ny, 1);
      const i = (y * size + x) * 4;
      image.data[i] = ((nx / length) * 0.5 + 0.5) * 255;
      image.data[i + 1] = ((ny / length) * 0.5 + 0.5) * 255;
      image.data[i + 2] = ((1 / length) * 0.5 + 0.5) * 255;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 7);
  return texture;
};

const buildWeaveTexture = () => {
  const size = 128;
  const threads = 8;
  const random = seeded(19);
  const fiber = Float32Array.from({ length: size * size }, () => random());
  const profile = (f: number) => Math.sqrt(Math.max(0, 1 - 4 * f * f));
  const height = (x: number, y: number) => {
    const px = ((x % size) + size) % size;
    const py = ((y % size) + size) % size;
    const u = (px / size) * threads;
    const v = (py / size) * threads;
    const cu = Math.floor(u);
    const cv = Math.floor(v);
    const fu = u - cu - 0.5;
    const fv = v - cv - 0.5;
    const lift = (cu + cv) % 2 === 0;
    const warp = profile(fu) * (0.55 + 0.45 * Math.cos(fv * Math.PI * (lift ? 1 : 0.6)));
    const weft = profile(fv) * (0.55 + 0.45 * Math.cos(fu * Math.PI * (lift ? 0.6 : 1)));
    return (lift ? Math.max(warp, weft * 0.7) : Math.max(weft, warp * 0.7)) + fiber[py * size + px] * 0.08;
  };
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (height(x - 1, y) - height(x + 1, y)) * 1.6;
      const ny = (height(x, y - 1) - height(x, y + 1)) * 1.6;
      const length = Math.hypot(nx, ny, 1);
      const i = (y * size + x) * 4;
      data[i] = ((nx / length) * 0.5 + 0.5) * 255;
      data[i + 1] = ((ny / length) * 0.5 + 0.5) * 255;
      data[i + 2] = ((1 / length) * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
};

const stitchTexture = (anisotropy: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1b1919';
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = '#201d1d';
  for (let y = 0; y < 256; y += 4) ctx.fillRect(0, y, 128, 1);
  ctx.fillStyle = '#92522f';
  for (let y = 0; y < 256; y += 16) {
    ctx.fillRect(9, y, 2, 9);
    ctx.fillRect(117, y, 2, 9);
  }
  const texture = makeCanvasTexture(canvas, anisotropy);
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
};

const backTexture = (logo: HTMLImageElement, anisotropy: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.round(canvas.width * card.height / card.width);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = 'high';
  const logoWidth = canvas.width * 0.425;
  const logoHeight = logoWidth * logo.naturalHeight / logo.naturalWidth;
  ctx.drawImage(logo, (canvas.width - logoWidth) / 2, (canvas.height - logoHeight) / 2, logoWidth, logoHeight);
  return makeCanvasTexture(canvas, anisotropy);
};

const createSimulation = (): Simulation => {
  const vectors = () => Array.from({ length: JOINTS + 1 }, () => new THREE.Vector3());
  return {
    nodes: vectors(),
    previous: vectors(),
    velocities: vectors(),
    lengths: new Float64Array(JOINTS),
    impulses: new Float64Array(JOINTS),
    rest: 1,
    anchor: new THREE.Vector3(),
    body: {
      position: new THREE.Vector3(),
      previous: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      quaternion: new THREE.Quaternion(),
      previousQuaternion: new THREE.Quaternion(),
      angular: new THREE.Vector3(),
      mass: 1,
      inverseInertia: new THREE.Vector3(1, 1, 1),
      hang: new THREE.Vector3()
    },
    grab: null,
    turn: 0,
    twist: 0,
    twistRaw: 0,
    calm: 0
  };
};

const scratch = {
  a: new THREE.Vector3(),
  b: new THREE.Vector3(),
  c: new THREE.Vector3(),
  d: new THREE.Vector3(),
  e: new THREE.Vector3(),
  f: new THREE.Vector3(),
  g: new THREE.Vector3(),
  pin: new THREE.Vector3(),
  q: new THREE.Quaternion(),
  r: new THREE.Quaternion()
};

const applyInverseInertia = (body: Body, vector: THREE.Vector3, out: THREE.Vector3) => {
  scratch.r.copy(body.quaternion).invert();
  out.copy(vector).applyQuaternion(scratch.r);
  out.set(out.x * body.inverseInertia.x, out.y * body.inverseInertia.y, out.z * body.inverseInertia.z);
  return out.applyQuaternion(body.quaternion);
};

const rotateBody = (q: THREE.Quaternion, w: THREE.Vector3) => {
  const { x: qx, y: qy, z: qz, w: qw } = q;
  q.x += 0.5 * (w.x * qw + w.y * qz - w.z * qy);
  q.y += 0.5 * (w.y * qw + w.z * qx - w.x * qz);
  q.z += 0.5 * (w.z * qw + w.x * qy - w.y * qx);
  q.w += 0.5 * (-w.x * qx - w.y * qy - w.z * qz);
  q.normalize();
};

const bodyWeight = (body: Body, r: THREE.Vector3, normal: THREE.Vector3) => {
  const rn = scratch.c.crossVectors(r, normal);
  return 1 / body.mass + rn.dot(applyInverseInertia(body, rn, scratch.d));
};

const pushBody = (body: Body, r: THREE.Vector3, impulse: THREE.Vector3) => {
  body.position.addScaledVector(impulse, 1 / body.mass);
  rotateBody(body.quaternion, applyInverseInertia(body, scratch.e.crossVectors(r, impulse), scratch.f));
};

const solveSegment = (sim: Simulation, i: number, h: number) => {
  const { nodes, body } = sim;
  const a = nodes[i];
  const wa = i === 0 ? 0 : NODE_WEIGHT;
  const last = i === JOINTS - 1;
  const r = scratch.g;
  let b = nodes[i + 1];
  if (last) {
    r.copy(body.hang).applyQuaternion(body.quaternion);
    b = scratch.b.copy(body.position).add(r);
  }
  const delta = scratch.a.subVectors(b, a);
  const length = delta.length();
  const stretch = length - sim.rest;
  if (stretch <= 0 || length < 1e-9) return;
  const normal = delta.divideScalar(length);
  const wb = last ? bodyWeight(body, r, normal) : NODE_WEIGHT;
  const rate = (length - sim.lengths[i]) / h;
  const tension =
    physics.hold * Math.tanh((physics.stiffness * stretch) / physics.hold) +
    physics.spring * stretch +
    physics.bandDamping * Math.max(0, rate);
  const room = tension * h * h - sim.impulses[i];
  if (room <= 0) return;
  const lambda = Math.min(stretch / (wa + wb), room);
  sim.impulses[i] += lambda;
  if (wa) a.addScaledVector(normal, lambda * wa);
  if (last) pushBody(body, r, normal.multiplyScalar(-lambda));
  else b.addScaledVector(normal, -lambda * wb);
};

const solvePin = (body: Body, grab: Grab, target: THREE.Vector3) => {
  const r = scratch.g.copy(grab.local).applyQuaternion(body.quaternion);
  const delta = scratch.a.copy(target).sub(body.position).sub(r);
  const distance = delta.length();
  if (distance < 1e-9) return;
  const normal = delta.divideScalar(distance);
  const lambda = distance / bodyWeight(body, r, normal);
  pushBody(body, r, normal.multiplyScalar(lambda));
};

const placeHanging = (sim: Simulation) => {
  const { nodes, previous, velocities, body, anchor } = sim;
  nodes[0].copy(anchor);
  // Start with the band under the card's weight so the first frame can stay still.
  const segmentLength = sim.rest + gravity / physics.stiffness;
  for (let i = 1; i <= JOINTS; i++) {
    nodes[i].copy(nodes[i - 1]);
    nodes[i].y -= segmentLength;
  }
  body.quaternion.identity();
  const offset = scratch.a.copy(body.hang).applyQuaternion(body.quaternion);
  body.position.copy(nodes[JOINTS]).sub(offset);
  body.previous.copy(body.position);
  body.previousQuaternion.copy(body.quaternion);
  body.velocity.set(0, 0, 0);
  body.angular.set(0, 0, 0);
  for (let i = 0; i <= JOINTS; i++) {
    previous[i].copy(nodes[i]);
    velocities[i].set(0, 0, 0);
  }
  sim.lengths.fill(segmentLength);
  sim.turn = 0;
  sim.twist = 0;
  sim.twistRaw = 0;
  sim.calm = 0;
};

const configureSimulation = (sim: Simulation, length: number) => {
  sim.rest = length / JOINTS;
  const { width, height } = card;
  const body = sim.body;
  const t = THICKNESS + BEVEL * 2;
  body.mass = 1;
  body.inverseInertia.set(
    12 / (height * height + t * t),
    12 / (width * width + t * t),
    12 / (width * width + height * height)
  );
  body.hang.set(0, card.hangY, 0);
};

const stepSimulation = (sim: Simulation, dt: number) => {
  const steps = Math.max(1, Math.ceil(dt / MAX_STEP - 1e-6));
  const h = dt / steps;
  const { nodes, previous, velocities, body } = sim;
  const grab = sim.grab;
  const pin = scratch.pin;
  const nodeDrag = Math.exp(-physics.nodeDrag * h);
  const linearDrag = Math.exp(-physics.linearDrag * h);
  const angularDrag = Math.exp(-physics.angularDrag * h);

  for (let s = 0; s < steps; s++) {
    for (let i = 1; i < JOINTS; i++) {
      const v = velocities[i];
      v.y -= physics.gravity * h;
      previous[i].copy(nodes[i]);
      nodes[i].addScaledVector(v, h);
    }

    body.previous.copy(body.position);
    body.previousQuaternion.copy(body.quaternion);
    const q = body.quaternion;
    if (grab) {
      const turn = scratch.q.copy(grab.rotation).multiply(scratch.r.copy(q).invert());
      if (turn.w < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w);
      const torque = scratch.a.set(turn.x, turn.y, turn.z).multiplyScalar(2 * physics.grip);
      torque.addScaledVector(body.angular, -physics.gripDamping);
      body.angular.addScaledVector(applyInverseInertia(body, torque, scratch.b), h);
    }
    const up = scratch.a.set(0, 1, 0).applyQuaternion(q);
    const front = scratch.b.set(-up.x * up.z, -up.y * up.z, 1 - up.z * up.z);
    if (front.lengthSq() > 1e-3) {
      const facing = scratch.d.set(0, 0, 1).applyQuaternion(q);
      const raw = Math.atan2(scratch.e.crossVectors(front, facing).dot(up), front.dot(facing));
      let turned = raw - sim.twistRaw;
      if (turned > Math.PI) turned -= Math.PI * 2;
      else if (turned < -Math.PI) turned += Math.PI * 2;
      sim.twist += turned;
      sim.twistRaw = raw;
    }
    if (!grab) {
      const spin = body.angular.dot(up);
      body.angular.addScaledVector(up, (physics.twist * (sim.turn - sim.twist) - physics.twistDamping * spin) * h);
    }
    body.velocity.y -= physics.gravity * h;
    body.position.addScaledVector(body.velocity, h);
    rotateBody(body.quaternion, scratch.f.copy(body.angular).multiplyScalar(h));

    sim.impulses.fill(0);
    if (grab) pin.lerpVectors(grab.from, grab.target, (s + 1) / steps);
    for (let iteration = 0; iteration < ITERATIONS; iteration++) {
      for (let i = 0; i < JOINTS; i++) solveSegment(sim, i, h);
      if (grab) solvePin(body, grab, pin);
    }

    for (let i = 1; i < JOINTS; i++) {
      const v = velocities[i].subVectors(nodes[i], previous[i]).divideScalar(h).multiplyScalar(nodeDrag);
      v.multiplyScalar(1 / (1 + physics.nodeAir * v.length() * h));
    }
    body.velocity.subVectors(body.position, body.previous).divideScalar(h);
    const dq = scratch.q.copy(body.previousQuaternion).invert().premultiply(body.quaternion);
    body.angular.set(dq.x, dq.y, dq.z).multiplyScalar((2 / h) * (dq.w < 0 ? -1 : 1));

    const normal = scratch.a.set(0, 0, 1).applyQuaternion(body.quaternion);
    const across = body.velocity.dot(normal);
    const along = scratch.b.copy(body.velocity).addScaledVector(normal, -across);
    along.multiplyScalar(1 / (1 + physics.air * along.length() * h));
    body.velocity
      .copy(along)
      .addScaledVector(normal, across / (1 + physics.broadside * Math.abs(across) * h))
      .multiplyScalar(linearDrag);
    body.angular.multiplyScalar(angularDrag / (1 + physics.spinAir * body.angular.length() * h));
    if (body.velocity.lengthSq() > 3600) body.velocity.setLength(60);
    if (body.angular.lengthSq() > 1600) body.angular.setLength(40);

    nodes[JOINTS].copy(body.hang).applyQuaternion(body.quaternion).add(body.position);
    for (let i = 0; i < JOINTS; i++) sim.lengths[i] = nodes[i].distanceTo(nodes[i + 1]);
  }

  if (grab) grab.from.copy(grab.target);

  let energy = body.velocity.lengthSq() + body.angular.lengthSq() * 0.3;
  for (let i = 1; i < JOINTS; i++) energy += velocities[i].lengthSq() * 0.05;
  sim.calm = energy < 2e-4 ? sim.calm + dt : 0;
};

export function mountLanyard(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  portrait: HTMLImageElement,
  logo: HTMLImageElement,
  studio: HTMLImageElement,
  onFailure: () => void,
) {
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;

  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const scene = new THREE.Scene();
  const environment = studioTexture(studio);
  scene.environment = environment;
  const camera = new THREE.PerspectiveCamera(LANYARD_FOV, 1, 0.1, 40);
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
  keyLight.position.set(-2.5, 4, 6);
  const fillLight = new THREE.DirectionalLight(0xffffff, 0.35);
  fillLight.position.set(3, -1, 4);
  scene.add(keyLight, fillLight);

  const photo = new THREE.Texture(portrait);
  photo.colorSpace = THREE.SRGBColorSpace;
  photo.anisotropy = anisotropy;
  photo.needsUpdate = true;
  const reverse = backTexture(logo, anisotropy);
  const strap = stitchTexture(anisotropy);
  const grain = buildGrainTexture();
  const weave = buildWeaveTexture();
  weave.repeat.set(2, 4);

  const matte = {
    roughness: 0.85,
    normalMap: grain,
    normalScale: new THREE.Vector2(0.045, 0.045),
  };
  const frontMaterial = new THREE.MeshStandardMaterial({ ...matte, map: photo });
  const backMaterial = new THREE.MeshStandardMaterial({ ...matte, map: reverse });
  const edgeMaterial = new THREE.MeshStandardMaterial({ color: 0x15151a, roughness: 0.66 });
  const metalMaterial = new THREE.MeshStandardMaterial({ color: 0x69676d, metalness: 0.88, roughness: 0.38 });
  const bandMaterial = new THREE.MeshPhysicalMaterial({
    map: strap,
    normalMap: weave,
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughness: 0.88,
    sheen: 0.24,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0.32, 0.32, 0.34),
    side: THREE.DoubleSide,
  });

  const geometry = buildCardGeometry();
  const cardGroup = new THREE.Group();
  const bodyMesh = new THREE.Mesh(geometry.body, edgeMaterial);
  const frontMesh = new THREE.Mesh(geometry.face, frontMaterial);
  const backMesh = new THREE.Mesh(geometry.face, backMaterial);
  frontMesh.position.z = CARD_FACE_Z;
  backMesh.position.z = -frontMesh.position.z;
  backMesh.rotation.y = Math.PI;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(RING_RADIUS, RING_TUBE, 10, 32), metalMaterial);
  ring.rotation.y = Math.PI / 2 - 0.7;
  ring.position.set(0, card.ringY, 0);
  cardGroup.add(bodyMesh, frontMesh, backMesh, ring);
  scene.add(cardGroup);

  const strapScale = STRAP_WIDTH * 0.59;
  const bandGeometry = buildBandGeometry(SAMPLES);
  const band = new THREE.Mesh(bandGeometry, bandMaterial);
  band.frustumCulled = false;
  scene.add(band);

  const clampGroup = new THREE.Group();
  const clampMesh = new THREE.Mesh(buildClampGeometry(strapScale), metalMaterial);
  clampMesh.position.y = EYELET_RADIUS + CLAMP_BODY / 2 - 0.004;
  const eyelet = new THREE.Mesh(new THREE.TorusGeometry(EYELET_RADIUS, 0.0105, 8, 24), metalMaterial);
  clampGroup.add(clampMesh, eyelet);
  scene.add(clampGroup);

  const sim = createSimulation();
  const points = Array.from({ length: SAMPLES }, () => new THREE.Vector3());
  const sides = Array.from({ length: SAMPLES }, () => new THREE.Vector3());
  const bends = BAND_BEND.map((angle): [number, number] => [Math.cos(angle), Math.sin(angle)]);
  const controls: THREE.Vector3[] = [];
  const mouth = new THREE.Vector3();
  const tuck = new THREE.Vector3();
  const curve = new THREE.CatmullRomCurve3(controls, false, 'centripetal');
  curve.arcLengthDivisions = 80;
  const work = {
    tangent: new THREE.Vector3(),
    toCamera: new THREE.Vector3(),
    basis: new THREE.Matrix4(),
    up: new THREE.Vector3(),
    across: new THREE.Vector3(),
    facing: new THREE.Vector3(),
    end: new THREE.Vector3()
  };

  const updateBand = () => {
    const hang = sim.nodes[JOINTS];
    const reach = EYELET_RADIUS + CLAMP_BODY + 0.05;
    let guide = JOINTS - 1;
    while (guide > 0 && sim.nodes[guide].distanceTo(hang) < reach * 1.1) guide--;
    const axis = work.up.subVectors(sim.nodes[guide], hang);
    if (axis.lengthSq() < 1e-8) axis.set(0, 1, 0).applyQuaternion(sim.body.quaternion);
    axis.normalize();
    mouth.copy(hang).addScaledVector(axis, reach);
    tuck.copy(hang).addScaledVector(axis, EYELET_RADIUS + CLAMP_BODY * 0.35);
    controls.length = 0;
    for (let i = 0; i <= guide; i++) controls.push(sim.nodes[i]);
    controls.push(mouth, tuck);
    curve.updateArcLengths();
    for (let i = 0; i < SAMPLES; i++) curve.getPointAt(i / (SAMPLES - 1), points[i]);
    const length = curve.getLength();
    const held = 1 - mouth.distanceTo(tuck) / Math.max(length, 0.001);
    const position = bandGeometry.getAttribute('position');
    const normal = bandGeometry.getAttribute('normal');
    const uv = bandGeometry.getAttribute('uv');
    const columns = BAND_COLUMNS.length;
    const restLength = sim.rest * JOINTS;
    const repeats = restLength / (strapScale * 2);
    const width = strapScale / Math.pow(Math.max(1, length / Math.max(restLength, 0.001)), 0.35);
    const { tangent, toCamera, across, facing } = work;
    for (let i = 0; i < SAMPLES; i++) {
      tangent.subVectors(points[Math.min(SAMPLES - 1, i + 1)], points[Math.max(0, i - 1)]);
      if (tangent.lengthSq() < 1e-12) tangent.set(0, -1, 0);
      tangent.normalize();
      toCamera.subVectors(camera.position, points[i]).normalize();
      const side = sides[i].crossVectors(toCamera, tangent);
      if (side.lengthSq() < 1e-10) side.copy(i > 0 ? sides[i - 1] : scratch.a.set(1, 0, 0));
      side.normalize();
      if (i > 0 && side.dot(sides[i - 1]) < 0) side.negate();
      const angle = -sim.twist * Math.pow(Math.min(1, i / (SAMPLES - 1) / held), 1.3);
      facing.crossVectors(tangent, side);
      across.copy(side).multiplyScalar(Math.cos(angle)).addScaledVector(facing, Math.sin(angle));
      facing.crossVectors(tangent, across);
      const p = points[i];
      const v = (1 - i / (SAMPLES - 1)) * repeats;
      for (let c = 0; c < columns; c++) {
        const k = i * columns + c;
        const offset = (BAND_COLUMNS[c] - 0.5) * width;
        const [bendCos, bendSin] = bends[c];
        position.setXYZ(k, p.x + across.x * offset, p.y + across.y * offset, p.z + across.z * offset);
        normal.setXYZ(
          k,
          facing.x * bendCos + across.x * bendSin,
          facing.y * bendCos + across.y * bendSin,
          facing.z * bendCos + across.z * bendSin
        );
        uv.setXY(k, BAND_COLUMNS[c], v);
      }
    }
    work.end.copy(across);
    position.needsUpdate = true;
    normal.needsUpdate = true;
    uv.needsUpdate = true;

    across.copy(work.end).addScaledVector(axis, -work.end.dot(axis)).normalize();
    facing.crossVectors(across, axis).normalize();
    work.basis.makeBasis(across, axis, facing);
    clampGroup.quaternion.setFromRotationMatrix(work.basis);
    clampGroup.position.copy(hang);
  };

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const grabStart = new THREE.Vector2();
  const flipAxis = new THREE.Vector3(0, 1, 0);
  const dragTwist = new THREE.Quaternion();
  const cardMeshes = [bodyMesh, frontMesh, backMesh];
  const listeners = new AbortController();
  const { signal } = listeners;
  let press: { id: number; x: number; y: number; time: number; hit: THREE.Intersection } | null = null;
  let dragged = false;
  let active = false;
  let resting = true;
  let needsResize = true;
  let raf = 0;
  let last = 0;
  let width = 0;
  let height = 0;
  let pixelRatio = 0;

  function resize() {
    needsResize = false;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    // Supersample standard displays and cap the pixel cost of larger canvases.
    const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2, Math.sqrt(800_000 / (w * h)));
    if (w === width && h === height && dpr === pixelRatio) return;
    const firstSize = width === 0;
    width = w;
    height = h;
    pixelRatio = dpr;
    renderer.setDrawingBufferSize(w, h, dpr);

    // Leave room in the gutter and below the print for the natural swing.
    const { viewHeight, cameraZ, cardTop } = lanyardFraming(w, h);
    camera.aspect = w / h;
    camera.position.z = cameraZ;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const anchorY = viewHeight / 2 + 0.16;
    const hangTop = cardTop + card.hangY - card.height / 2;
    const delta = hangTop - (sim.anchor.y - sim.rest * JOINTS);
    sim.anchor.set(0, anchorY, 0);
    configureSimulation(sim, anchorY - hangTop);

    if (firstSize) {
      placeHanging(sim);
      return;
    }
    // Keep the current side and momentum when the column is resized.
    sim.body.position.y += delta;
    for (let i = 1; i <= JOINTS; i++) sim.nodes[i].y += delta;
    sim.nodes[0].copy(sim.anchor);
    for (let i = 0; i < JOINTS; i++) sim.lengths[i] = sim.nodes[i].distanceTo(sim.nodes[i + 1]);
  }

  function drawFrame() {
    cardGroup.position.copy(sim.body.position);
    cardGroup.quaternion.copy(sim.body.quaternion);
    updateBand();
    renderer.render(scene, camera);
    return renderer.info.render.calls > 0 && !renderer.getContext().isContextLost();
  }

  function prepareFirstFrame() {
    if (needsResize) resize();
    if (!width || !height || !drawFrame()) return false;

    // A submitted draw can still leave the portrait texture black. Sample the
    // upper half of the card before letting the canvas replace the poster.
    const sample = new THREE.Vector3(0, 0, CARD_FACE_Z);
    const project = () => sample.applyMatrix4(cardGroup.matrixWorld).project(camera);
    const center = project();
    const x = Math.floor((center.x + 1) * context.drawingBufferWidth / 2);
    const y = Math.floor((center.y + 1) * context.drawingBufferHeight / 2);
    sample.set(0, card.height * 0.4, CARD_FACE_Z);
    const top = Math.floor((project().y + 1) * context.drawingBufferHeight / 2);
    const length = top - y;
    if (length < 1) return false;

    const pixels = new Uint8Array(length * 4);
    context.readPixels(x, y, 1, length, context.RGBA, context.UNSIGNED_BYTE, pixels);
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] > 0 && pixels[i] + pixels[i + 1] + pixels[i + 2] > 225) return true;
    }
    return false;
  }

  function tick(now: number) {
    raf = 0;
    if (!active || document.hidden) return;
    if (last && now - last < 14) {
      start();
      return;
    }

    if (needsResize) resize();
    if (!width || !height) return;
    if (!resting) {
      const dt = last ? clamp((now - last) / 1000, 1 / 240, 1 / 30) : 1 / 60;
      stepSimulation(sim, dt);
      const body = sim.body;
      if (!Number.isFinite(body.position.x + body.position.y + body.position.z + body.quaternion.w)) {
        cancelPointer();
        placeHanging(sim);
      }
      resting = sim.calm > 1.2 && !sim.grab;
    }
    last = now;
    try {
      if (!drawFrame()) {
        onFailure();
        return;
      }
    } catch {
      onFailure();
      return;
    }
    if (!resting) start();
  }

  function start() {
    if (!raf && active && !document.hidden) raf = requestAnimationFrame(tick);
  }

  function wake() {
    if (resting) last = 0;
    resting = false;
    sim.calm = 0;
    start();
  }

  function toPointer({ clientX, clientY }: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((clientX - rect.left) / rect.width * 2 - 1, 1 - (clientY - rect.top) / rect.height * 2);
    raycaster.setFromCamera(pointer, camera);
  }

  function pickCard(event: PointerEvent) {
    toPointer(event);
    cardGroup.updateMatrixWorld();
    return raycaster.intersectObjects(cardMeshes, false)[0];
  }

  function flip(point?: THREE.Vector3) {
    const body = sim.body;
    const up = scratch.a.copy(flipAxis).applyQuaternion(body.quaternion);
    let direction = sim.turn > 0 ? -1 : 1;
    if (sim.turn === 0 && point) {
      const away = scratch.c.subVectors(point, camera.position).normalize();
      direction = scratch.b.subVectors(point, body.position).cross(away).dot(up) < 0 ? -1 : 1;
    }
    sim.turn = sim.turn === 0 ? Math.PI * direction : 0;
    body.angular.addScaledVector(up, FLIP_SPIN * direction);
    canvas.setAttribute('aria-pressed', String(sim.turn !== 0));
    wake();
  }

  function cancelPointer() {
    const id = press?.id;
    press = null;
    sim.grab = null;
    dragged = false;
    canvas.style.cursor = '';
    if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }

  function beginGrab(event: PointerEvent) {
    if (!press) return;
    const { point, distance } = press.hit;
    sim.grab = {
      local: point.clone().sub(sim.body.position).applyQuaternion(sim.body.quaternion.clone().invert()),
      originalRotation: sim.body.quaternion.clone(),
      rotation: sim.body.quaternion.clone(),
      reach: distance,
      from: point.clone(),
      target: point.clone(),
    };
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
    wake();
  }

  canvas.addEventListener('pointerdown', event => {
    if (!active || !event.isPrimary || event.button !== 0 || press) return;
    const hit = pickCard(event);
    if (!hit) return;
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now(), hit };
    grabStart.copy(pointer);
    if (event.pointerType !== 'touch') beginGrab(event);
  }, { signal });

  canvas.addEventListener('pointermove', event => {
    if (!active || !event.isPrimary) return;
    if (!press) {
      if (event.pointerType !== 'touch') canvas.style.cursor = pickCard(event) ? 'grab' : '';
      return;
    }
    if (press.id !== event.pointerId) return;
    const dx = event.clientX - press.x;
    const dy = event.clientY - press.y;
    if (Math.hypot(dx, dy) > 7) dragged = true;
    if (!sim.grab && dragged) {
      if (Math.abs(dy) >= Math.abs(dx)) {
        cancelPointer();
        return;
      }
      beginGrab(event);
    }
    if (!sim.grab) return;

    toPointer(event);
    const x = clamp(pointer.x - grabStart.x, -0.30, 0.30);
    pointer.set(grabStart.x + x, grabStart.y + clamp(pointer.y - grabStart.y, -0.18, 0.27));
    raycaster.setFromCamera(pointer, camera);
    raycaster.ray.at(sim.grab.reach, sim.grab.target);
    dragTwist.setFromAxisAngle(flipAxis, x * 1.8);
    sim.grab.rotation.copy(sim.grab.originalRotation).premultiply(dragTwist);
    wake();
  }, { signal });

  function release(event: PointerEvent) {
    if (press?.id !== event.pointerId) return;
    const point = !dragged && event.type === 'pointerup' && performance.now() - press.time < 450
      ? press.hit.point
      : undefined;
    cancelPointer();
    if (point) flip(point);
  }

  canvas.addEventListener('pointerup', release, { signal });
  canvas.addEventListener('pointercancel', release, { signal });
  canvas.addEventListener('lostpointercapture', release, { signal });
  canvas.addEventListener('pointerleave', () => {
    if (!sim.grab) canvas.style.cursor = '';
  }, { signal });
  canvas.addEventListener('keydown', event => {
    if (!active || event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    if (!press) flip();
  }, { signal });
  window.addEventListener('blur', cancelPointer, { signal });

  function requestResize() {
    needsResize = true;
    start();
  }

  const observer = new ResizeObserver(requestResize);
  observer.observe(canvas);
  window.addEventListener('resize', requestResize, { signal });

  const setActive = (next: boolean) => {
    if (active === next) return;
    active = next;
    last = 0;
    if (active) {
      start();
    } else {
      cancelAnimationFrame(raf);
      raf = 0;
      cancelPointer();
    }
  };

  return {
    prepareFirstFrame,
    setActive,
    dispose() {
      setActive(false);
      listeners.abort();
      observer.disconnect();
      canvas.setAttribute('aria-pressed', 'false');
      [geometry.body, geometry.face, ring.geometry, clampMesh.geometry, eyelet.geometry, bandGeometry].forEach(item => item.dispose());
      [frontMaterial, backMaterial, edgeMaterial, metalMaterial, bandMaterial].forEach(material => material.dispose());
      [photo, reverse, strap, grain, weave].forEach(texture => texture.dispose());
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
