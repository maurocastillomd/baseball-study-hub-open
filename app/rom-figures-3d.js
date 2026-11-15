// 3D pictures for the joint range-of-motion explorer. Each movement is two poses of the
// same jointed body used on the pitching and hitting pages: the start position (pale)
// and the end of the reference range (full colour), with the angle between them drawn
// at the joint. The end pose is set from the reference degrees, so the picture and the
// number always agree. Teaching model, not a measurement tool.
//
// Movements the body model cannot show (scapula, forearm rotation, wrist, knee rotation,
// ankle inversion/eversion, rib expansion) return null and keep their flat drawing.
import * as THREE from 'three';
import { V, DIM, createModel, snapshot, tube, arcPoints, webglOK, palette } from './figure3d.js';

const D2R = Math.PI / 180;
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const f = n => Math.round(n * 10) / 10;

const PY = 0.972; // standing pelvis height, knees a touch soft
const ARM = { abd: 5, flex: 8 };
const stand = () => ({ pelvis: [0, PY, 0], yawP: 0, yawS: 0, lean: [0, 0], plean: [0, 0], head: [0, 0, 0], arm1: { ...ARM }, arm2: { ...ARM }, foot1: { x: -0.1, yaw: -8 }, foot2: { x: 0.1, yaw: 8 } });

/** Foot placement for a leg written as joint angles (degrees). Side 1 = right. */
function leg(side, { flex = 0, abd = 0, knee = 0, rot = 0, ankle = 0 } = {}) {
  const sg = side === 1 ? -1 : 1;
  const H = V(sg * DIM.hip, PY - 0.02, 0);
  const swing = v => v.applyAxisAngle(Z, sg * abd * D2R);
  const t = swing(V(0, -1, 0).applyAxisAngle(X, -flex * D2R));
  const n = swing(X.clone()).applyAxisAngle(t, sg * rot * D2R); // knee axis
  const s = swing(V(0, -1, 0).applyAxisAngle(X, -(flex - knee) * D2R)).applyAxisAngle(t, sg * rot * D2R);
  const toe = s.clone().applyAxisAngle(n, -(90 + ankle) * D2R).normalize();
  const A = H.clone().addScaledVector(t, DIM.thigh).addScaledVector(s, DIM.shank);
  return { x: A.x, z: A.z, lift: Math.max(0, A.y - DIM.ankle), yaw: Math.atan2(toe.x, toe.z) / D2R, pitch: Math.asin(Math.max(-1, Math.min(1, -toe.y))) / D2R, knee: [t.x, t.y, t.z] };
}
const joints = pose => createModel({ keys: [{ ...pose, at: 0 }, { ...pose, at: 1 }], kit: 'plain' }).jointsAt(0);

// What turns, and about which point.
const SEG = {
  arm: j => [j.arm1.S, j.arm1.E.clone().sub(j.arm1.S)],
  forearm: j => [j.arm1.E, j.arm1.W.clone().sub(j.arm1.E)],
  thigh: j => [j.leg1.H, j.leg1.K.clone().sub(j.leg1.H)],
  shank: j => [j.leg1.K, j.leg1.A.clone().sub(j.leg1.K)],
  foot: j => [j.leg1.A, j.leg1.toe.clone()],
  trunk: j => [j.P.clone().addScaledVector(j.up, DIM.torso * 0.4), j.uc.clone()],
  chest: j => [j.C.clone().addScaledVector(j.uc, -0.06), Z.clone().applyQuaternion(j.Qc)],
  neck: j => [j.C.clone().addScaledVector(j.uc, 0.03), Y.clone().applyQuaternion(j.Qh)],
  face: j => [j.HC.clone(), Z.clone().applyQuaternion(j.Qh)],
};
const VIEW = {
  right: { name: 'From the right side', az: -66, el: 8 },
  front: { name: 'From the front', az: 12, el: 7 },
  back: { name: 'From behind', az: 192, el: 8 },
  above: { name: 'From above and in front', az: 18, el: 58 },
  rightFront: { name: 'From the front right', az: -38, el: 10 },
};
// Which part of the body fills the picture.
const FRAME = {
  body: (a, b) => pts(a, b, ['P', 'C', 'arm1.E', 'arm1.H', 'arm2.H', 'leg1.K', 'leg1.A', 'leg2.A'], 0.2, 0.12),
  upper: (a, b) => pts(a, b, ['P', 'C', 'arm1.E', 'arm1.H', 'arm2.E'], 0.2, 0),
  head: (a, b) => pts(a, b, ['C', 'S1', 'S2'], 0.3, 0),
  lower: (a, b) => pts(a, b, ['leg1.H', 'leg1.K', 'leg1.A', 'leg2.A'], 0, 0.2),
};
const at = (j, key) => key.split('.').reduce((o, k) => o?.[k], j);
function pts(a, b, keys, top, bottom) {
  const out = [];
  for (const j of [a, b]) {
    for (const k of keys) out.push(at(j, k).clone());
    if (top) out.push(j.HC.clone().addScaledVector(Y, top));
    if (bottom) for (const s of [1, 2]) out.push(j[`leg${s}`].A.clone().addScaledVector(Y, -bottom), j[`leg${s}`].A.clone().addScaledVector(j[`leg${s}`].toe, 0.2));
  }
  return out;
}

const armAt = spec => { const p = stand(); p.arm1 = spec; return p; };
const legAt = (spec, extra = {}) => { const p = { ...stand(), ...extra }; p.foot1 = leg(1, spec); return p; };
const trunkAt = (lean, plean, more = {}) => ({ ...stand(), lean, plean, ...more });
const headAt = head => ({ ...stand(), head });

/**
 * One entry per movement: pose(d) gives the body at d degrees of that movement.
 * seg = the part that turns, axis = what it turns about (so the arc goes the right way),
 * demo = degrees to show when the movement has no degree norm, from = start angle when the norm is 0.
 */
const SPECS = {
  'gh-flex': { view: 'right', frame: 'body', seg: 'arm', axis: [-1, 0, 0], pose: d => armAt({ abd: d, hor: 90, flex: 0 }) },
  'gh-ext': { view: 'right', frame: 'body', seg: 'arm', axis: [1, 0, 0], pose: d => armAt({ abd: d, hor: -90, flex: 0 }) },
  'gh-abd': { view: 'front', frame: 'body', seg: 'arm', axis: [0, 0, -1], pose: d => armAt({ abd: d, hor: 0, flex: 0 }) },
  'gh-er': { view: 'right', frame: 'upper', seg: 'forearm', axis: [-1, 0, 0], r: 0.19, pose: d => armAt({ abd: 90, hor: 0, flex: 90, er: d }) },
  'gh-ir': { view: 'right', frame: 'upper', seg: 'forearm', axis: [1, 0, 0], r: 0.19, pose: d => armAt({ abd: 90, hor: 0, flex: 90, er: -d }) },
  'gh-hadd': { view: 'above', frame: 'upper', seg: 'arm', axis: [0, 1, 0], pose: d => armAt({ abd: 90, hor: d, flex: 0 }) },
  'el-flex': { view: 'right', frame: 'upper', seg: 'forearm', axis: [-1, 0, 0], r: 0.19, pose: d => armAt({ abd: 4, hor: 0, flex: d, er: 0 }) },
  'el-ext': { view: 'right', frame: 'upper', seg: 'forearm', axis: [-1, 0, 0], r: 0.19, from: 45, pose: d => armAt({ abd: 4, hor: 0, flex: d, er: 0 }) },
  'hip-flex': { view: 'right', frame: 'body', seg: 'thigh', axis: [-1, 0, 0], pose: d => legAt({ flex: d, knee: Math.min(110, d * 0.95) }) },
  'hip-ext': { view: 'right', frame: 'body', seg: 'thigh', axis: [1, 0, 0], pose: d => legAt({ flex: -d, knee: 12 }) },
  'hip-abd': { view: 'front', frame: 'body', seg: 'thigh', axis: [0, 0, -1], pose: d => legAt({ abd: d }) },
  'hip-add': { view: 'front', frame: 'body', seg: 'thigh', axis: [0, 0, 1], pose: d => legAt({ abd: -d, flex: d > 2 ? 20 : 0, knee: d > 2 ? 14 : 0 }) },
  'hip-ir': { view: 'front', frame: 'body', seg: 'shank', axis: [0, 0, -1], pose: d => legAt({ flex: 90, knee: 90, rot: d }) },
  'hip-er': { view: 'front', frame: 'body', seg: 'shank', axis: [0, 0, 1], pose: d => legAt({ flex: 90, knee: 90, rot: -d }) },
  'kn-flex': { view: 'right', frame: 'body', seg: 'shank', axis: [1, 0, 0], pose: d => legAt({ flex: 12, knee: d }) },
  'kn-ext': { view: 'right', frame: 'body', seg: 'shank', axis: [1, 0, 0], from: 50, pose: d => legAt({ flex: 30, knee: d }) },
  'an-df': { view: 'right', frame: 'lower', seg: 'foot', axis: [-1, 0, 0], r: 0.2, pose: d => legAt({ flex: 32, knee: 30, ankle: d }) },
  'an-pf': { view: 'right', frame: 'lower', seg: 'foot', axis: [1, 0, 0], r: 0.2, pose: d => legAt({ flex: 32, knee: 30, ankle: -d }) },
  'c-flex': { view: 'right', frame: 'head', seg: 'neck', axis: [1, 0, 0], r: 0.34, pose: d => headAt([0, d, 0]) },
  'c-ext': { view: 'right', frame: 'head', seg: 'neck', axis: [-1, 0, 0], r: 0.34, pose: d => headAt([0, -d, 0]) },
  'c-lat': { view: 'front', frame: 'head', seg: 'neck', axis: [0, 0, -1], r: 0.34, pose: d => headAt([0, 0, d]) },
  'c-rot': { view: 'above', frame: 'head', seg: 'face', axis: [0, 1, 0], r: 0.24, pose: d => headAt([d, 0, 0]) },
  'l-flex': { view: 'right', frame: 'body', seg: 'trunk', axis: [1, 0, 0], r: 0.42, pose: d => trunkAt([0, d], [0, d * 0.3], { arm1: { abd: d * 0.9, hor: 90, flex: 6 }, arm2: { abd: d * 0.9, hor: 90, flex: 6 }, head: [0, d * 0.15, 0] }) },
  'l-ext': { view: 'right', frame: 'body', seg: 'trunk', axis: [-1, 0, 0], r: 0.42, pose: d => trunkAt([0, -d], [0, -d * 0.3], { arm1: { abd: d * 0.8, hor: -90, flex: 6 }, arm2: { abd: d * 0.8, hor: -90, flex: 6 } }) },
  'l-lat': { view: 'back', frame: 'body', seg: 'trunk', axis: [0, 0, 1], r: 0.42, pose: d => trunkAt([-d, 0], [-d * 0.3, 0], { arm1: { abd: d * 0.9, hor: 0, flex: 4 } }) },
  'l-rot': { view: 'above', frame: 'upper', seg: 'chest', axis: [0, 1, 0], r: 0.3, pose: d => trunkAt([0, 0], [0, 0], { yawS: d, head: [d * 0.85, 0, 0] }) },
  't-rot': { view: 'above', frame: 'upper', seg: 'chest', axis: [0, 1, 0], r: 0.3, pose: d => trunkAt([0, 0], [0, 0], { yawS: d, head: [d * 0.85, 0, 0], arm1: { to: [-0.1, -0.12, 0.2], pole: [0.7, -1, 0.1] }, arm2: { to: [0.1, -0.12, 0.2], pole: [-0.7, -1, 0.1] } }) },
  't-ext': { view: 'right', frame: 'upper', seg: 'trunk', axis: [-1, 0, 0], r: 0.42, demo: 16, pose: d => trunkAt([0, -d], [0, 0], { head: [0, -d * 0.4, 0] }) },
  't-flex': { view: 'right', frame: 'upper', seg: 'trunk', axis: [1, 0, 0], r: 0.42, demo: 28, pose: d => trunkAt([0, d], [0, 0], { head: [0, d * 0.4, 0] }) },
};

const cache = new Map();
let broken = false, gl = null;
const canDraw = () => gl ?? (gl = webglOK()); // checked once: each check opens a WebGL context

/**
 * Picture of one movement, or null when this movement has no 3D pose (or WebGL is off).
 * Same contract as motion-figures.js: { svg, view, legend }.
 */
export function movementFigure3d(id, { deg = 0, measured = 0, hide = false, zero = false, name = '' } = {}) {
  const spec = SPECS[id];
  if (!spec || broken) return null;
  const theme = document.documentElement.dataset.theme || 'light';
  const key = [theme, id, deg, measured, hide, zero].join('|');
  if (cache.has(key)) return cache.get(key);
  let out = null;
  try { if (canDraw()) out = draw(id, spec, { deg, measured, hide, zero, name }); } catch (error) { broken = true; console.warn('3D range figure fell back to the flat drawing:', error); return null; }
  if (cache.size > 60) cache.clear();
  cache.set(key, out);
  return out;
}

function draw(id, spec, { deg, measured, hide, zero, name }) {
  const pal = palette();
  const hasNorm = zero || deg > 0;
  const startDeg = zero ? (spec.from ?? 40) : 0;
  const endDeg = zero ? 0 : (deg > 0 ? deg : spec.demo ?? 25);
  const a = joints(spec.pose(startDeg));
  // In recall mode the picture shows the start and the direction only, never the answer.
  const shownEnd = hide ? startDeg + Math.sign(endDeg - startDeg) * Math.min(22, Math.abs(endDeg - startDeg)) : endDeg;
  const b = joints(spec.pose(shownEnd));
  const [pivot, d0] = SEG[spec.seg](a), [pivotB] = SEG[spec.seg](b);
  const centre = pivot.clone().lerp(pivotB, 0.5);
  const axis = V(...spec.axis), sweep = shownEnd - startDeg;
  const reach = spec.r ?? Math.min(0.34, d0.length() * 0.92);
  const from = d0.clone().normalize();
  const extras = [];
  // Shaded fan across the range.
  const fanPts = arcPoints(centre, from, axis, sweep, reach);
  if (!hide && Math.abs(sweep) >= 6) {
    const g = new THREE.BufferGeometry(), verts = [];
    for (let i = 0; i < fanPts.length - 1; i++) verts.push(centre.x, centre.y, centre.z, fanPts[i].x, fanPts[i].y, fanPts[i].z, fanPts[i + 1].x, fanPts[i + 1].y, fanPts[i + 1].z);
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    const fan = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: pal.measure, transparent: true, opacity: pal.dark ? 0.3 : 0.2, side: THREE.DoubleSide, depthTest: false }));
    fan.renderOrder = 4; fan.frustumCulled = false; extras.push(fan);
  }
  // Zero line, the arc, and the line at the end of the range.
  const edge = k => [centre.clone(), centre.clone().addScaledVector(from.clone().applyAxisAngle(axis.clone().normalize(), k * D2R), reach * 1.12)];
  extras.push(tube(edge(0), pal.ghost, 0.006));
  if (Math.abs(sweep) >= 3) { extras.push(tube(fanPts, pal.measure, 0.011)); extras.push(tube(edge(sweep), pal.measure, 0.007)); }
  if (!hide && !zero && measured > 0) extras.push(tube(edge(Math.sign(sweep || 1) * Math.min(measured, 270)), pal.motion, 0.009));
  const framePts = [...FRAME[spec.frame](a, b), ...fanPts];
  const tall = spec.frame === 'body';
  const shot = snapshot({ kit: 'plain', kind: 'rom', ground: () => 0, view: VIEW[spec.view], figures: [{ joints: a, mode: 'ghost' }, { joints: b, mode: 'solid' }], extras, width: 440, height: tall ? 500 : 420, framePts, minHeight: tall ? 1.95 : 0.7, pad: 0.1 });
  let inner = '';
  if (!hide && hasNorm) {
    // Number sits just outside the middle of the arc.
    const mid = centre.clone().addScaledVector(from.clone().applyAxisAngle(axis.clone().normalize(), (sweep / 2) * D2R), reach), p = shot.project(mid), c = shot.project(centre);
    const v = [p[0] - c[0], p[1] - c[1]], len = Math.hypot(v[0], v[1]) || 1;
    const q = Math.abs(sweep) < 3 ? [c[0], c[1] - 30] : [p[0] + v[0] / len * 30, p[1] + v[1] / len * 22];
    inner += `<text class="f3-measure rom3-deg" x="${f(Math.max(44, Math.min(shot.width - 44, q[0])))}" y="${f(Math.max(24, Math.min(shot.height - 10, q[1] + 6)))}" text-anchor="middle">${zero ? 0 : deg}°</text>`;
  }
  const label = hide ? `${name}: start position and direction` : `${name}: start position and ${hasNorm ? `the end of the range at ${zero ? 0 : deg} degrees` : 'the direction of the movement'}`;
  const svg = `<svg class="fig f3-fig rom3-fig" viewBox="0 0 ${shot.width} ${shot.height}" role="img" aria-label="${esc(label)}" preserveAspectRatio="xMidYMid meet"><image href="${shot.url}" width="${shot.width}" height="${shot.height}"/>${inner}</svg>`;
  const legend = hide ? [['ghost3', 'Start position'], ['arc3', 'Direction of the movement']]
    : [['ghost3', 'Start position'], ['arc3', hasNorm ? 'The range, from the zero line to its end' : 'Direction of the movement (no degree norm)'], ...(measured > 0 && !zero ? [['measured3', 'Your measured value']] : [])];
  return { svg, view: `${VIEW[spec.view].name} · 3D model`, legend };
}

export const ROM3D_IDS = Object.keys(SPECS);
