import type { Node, Element, Point, Level } from '../store/useAppStore';
import { CONFIG } from '../config';

export const dist = (p1: Point, p2: Point) => Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));

export const isPointOnSegment = (p: Point, p1: Point, p2: Point) => {
  const d1 = dist(p, p1);
  const d2 = dist(p, p2);
  const len = dist(p1, p2);
  return Math.abs(d1 + d2 - len) < 1; // 1 pixel tolerance
};

export const calculateTributaryLines = (points: Point[], supportedEdges: boolean[] = [true, true, true, true], distType: string = '2-way'): Point[][] => {
  if (points.length !== 4) return [];

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  points.forEach(p => {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  });

  const width = maxX - minX;
  const height = maxY - minY;
  const minDim = Math.min(width, height);
  const offset = minDim / 2;
  const lines: Point[][] = [];

  const topSupported = supportedEdges[0];
  const rightSupported = supportedEdges[1];
  const bottomSupported = supportedEdges[2];
  const leftSupported = supportedEdges[3];
  const supportCount = supportedEdges.filter(Boolean).length;

  if (distType === '1-way' || supportCount < 4) {
    let spanDir = 'x';
    if (rightSupported && leftSupported && !topSupported && !bottomSupported) {
       spanDir = 'x';
    } else if (topSupported && bottomSupported && !leftSupported && !rightSupported) {
       spanDir = 'y';
    } else {
       if (width < height) spanDir = 'x'; else spanDir = 'y';
    }
    
    if (spanDir === 'y') {
      lines.push([{ x: minX, y: minY + height / 2 }, { x: maxX, y: minY + height / 2 }]);
    } else {
      lines.push([{ x: minX + width / 2, y: minY }, { x: minX + width / 2, y: maxY }]);
    }
  } else if (supportCount === 4) {
    if (width >= height) {
      const ridgeLeft = { x: minX + offset, y: minY + offset };
      const ridgeRight = { x: maxX - offset, y: minY + offset };
      lines.push([{ x: minX, y: minY }, ridgeLeft]);
      lines.push([{ x: minX, y: maxY }, ridgeLeft]);
      lines.push([{ x: maxX, y: minY }, ridgeRight]);
      lines.push([{ x: maxX, y: maxY }, ridgeRight]);
      if (width > height) lines.push([ridgeLeft, ridgeRight]);
    } else {
      const ridgeTop = { x: minX + offset, y: minY + offset };
      const ridgeBottom = { x: minX + offset, y: maxY - offset };
      lines.push([{ x: minX, y: minY }, ridgeTop]);
      lines.push([{ x: maxX, y: minY }, ridgeTop]);
      lines.push([{ x: minX, y: maxY }, ridgeBottom]);
      lines.push([{ x: maxX, y: maxY }, ridgeBottom]);
      if (height > width) lines.push([ridgeTop, ridgeBottom]);
    }
  } else if (supportCount === 2 && topSupported === bottomSupported) {
    lines.push([{ x: minX, y: minY + height / 2 }, { x: maxX, y: minY + height / 2 }]);
  } else if (supportCount === 2 && leftSupported === rightSupported) {
    lines.push([{ x: minX + width / 2, y: minY }, { x: minX + width / 2, y: maxY }]);
  } else if (supportCount === 2) {
    let freeCorner: Point = { x: minX, y: minY };
    let supportedCorner: Point = { x: maxX, y: maxY };
    if (!topSupported && !leftSupported) { freeCorner = { x: minX, y: minY }; supportedCorner = { x: maxX, y: maxY }; }
    else if (!topSupported && !rightSupported) { freeCorner = { x: maxX, y: minY }; supportedCorner = { x: minX, y: maxY }; }
    else if (!bottomSupported && !leftSupported) { freeCorner = { x: minX, y: maxY }; supportedCorner = { x: maxX, y: minY }; }
    else if (!bottomSupported && !rightSupported) { freeCorner = { x: maxX, y: maxY }; supportedCorner = { x: minX, y: minY }; }
    lines.push([freeCorner, supportedCorner]);
  } else if (supportCount === 3) {
    // One free edge
    if (!leftSupported) {
      const ridgeX = Math.max(minX, maxX - height / 2);
      const ridgePt = { x: ridgeX, y: minY + height / 2 };
      lines.push([{ x: maxX, y: minY }, ridgePt]);
      lines.push([{ x: maxX, y: maxY }, ridgePt]);
      lines.push([{ x: minX, y: minY + height / 2 }, ridgePt]);
    } else if (!rightSupported) {
      const ridgeX = Math.min(maxX, minX + height / 2);
      const ridgePt = { x: ridgeX, y: minY + height / 2 };
      lines.push([{ x: minX, y: minY }, ridgePt]);
      lines.push([{ x: minX, y: maxY }, ridgePt]);
      lines.push([{ x: maxX, y: minY + height / 2 }, ridgePt]);
    } else if (!topSupported) {
      const ridgeY = Math.max(minY, maxY - width / 2);
      const ridgePt = { x: minX + width / 2, y: ridgeY };
      lines.push([{ x: minX, y: maxY }, ridgePt]);
      lines.push([{ x: maxX, y: maxY }, ridgePt]);
      lines.push([{ x: minX + width / 2, y: minY }, ridgePt]);
    } else if (!bottomSupported) {
      const ridgeY = Math.min(maxY, minY + width / 2);
      const ridgePt = { x: minX + width / 2, y: ridgeY };
      lines.push([{ x: minX, y: minY }, ridgePt]);
      lines.push([{ x: maxX, y: minY }, ridgePt]);
      lines.push([{ x: minX + width / 2, y: maxY }, ridgePt]);
    }
  }
  return lines;
};

export interface PointLoad {
  P_dl: number;
  P_ll: number;
  x: number; // distance from start node n1 in meters
}

export interface SlabTakedownData {
  distribution: '1-way' | '2-way';
  Mx_pos: number;
  Mx_neg: number;
  My_pos: number;
  My_neg: number;
  Mxy?: number;
  w_u: number;
  w_dl: number;
  w_ll: number;
  Lx: number;
  Ly: number;
}

export interface TakedownResult {
  columnLoads: Record<string, { dl: number, ll: number }>;
  beamEquivalentLoads: Record<string, { dl: number, ll: number }>;
  beamTorsionalLoads: Record<string, { dl: number, ll: number }>;
  beamPointLoads: Record<string, PointLoad[]>;
  slabSupportedEdges: Record<string, boolean[]>;
  slabData: Record<string, SlabTakedownData>;
  beamConnections: { mainBeamId: string, subBeamId: string, subBeamNodeIndex: number, x: number }[];
}
export const getLoadFactors = (designCode: 'ACI 318-19' | 'EIT/SDM') => {
  if (designCode === 'EIT/SDM') {
    return { DL: 1.4, LL: 1.7 };
  }
  return { DL: 1.2, LL: 1.6 }; // ACI 318-19
};

export const calculateLoadTakedown = (
  nodes: Record<string, Node>, 
  elements: Record<string, Element>, 
  levels: Record<string, Level> = {},
  designCode: 'ACI 318-19' | 'EIT/SDM' = 'ACI 318-19',
  ignoreSelfWeight: boolean = false
): TakedownResult => {
  designCode; // Unused variable silence
  const beamEquivalentLoads: Record<string, { dl: number, ll: number }> = {};
  const beamTorsionalLoads: Record<string, { dl: number, ll: number }> = {};
  const slabSupportedEdges: Record<string, boolean[]> = {};
  const beamPointLoads: Record<string, PointLoad[]> = {};
  const columnLoads: Record<string, { dl: number, ll: number }> = {};
  const slabData: Record<string, SlabTakedownData> = {};
  const beamConnections: { mainBeamId: string, subBeamId: string, subBeamNodeIndex: number, x: number }[] = [];

  // LOAD_FACTORS removed

  // 1. Initialize Beam Equivalent Loads from Self-Weight
  Object.values(elements).forEach(beam => {
    if (beam.type === 'beam') {
      const dl = beam.properties?.dl || 0;
      const ll = beam.properties?.ll || 0;
      const width = beam.properties?.width || 0.20;
      const depth = beam.properties?.depth || 0.40;
      const sw = ignoreSelfWeight ? 0 : width * depth * CONFIG.CONCRETE_DENSITY; // Concrete self-weight kg/m
      beamEquivalentLoads[beam.id] = { dl: dl + sw, ll };
      beamTorsionalLoads[beam.id] = { dl: 0, ll: 0 };
    }
  });

  // Helper to check if edge is supported by ANY beam
  const isEdgeSupported = (p1: Point, p2: Point) => {
    return Object.values(elements).some(b => {
      if (b.type !== 'beam') return false;
      const bn1 = nodes[b.nodeIds[0]];
      const bn2 = nodes[b.nodeIds[1]];
      if (!bn1 || !bn2) return false;
      return isPointOnSegment(p1, bn1, bn2) && isPointOnSegment(p2, bn1, bn2);
    });
  };

  // 2. Transfer Slab Loads to Beams
  Object.values(elements).forEach(slab => {
    if (slab.type === 'slab') {
      const slabNodes = slab.nodeIds.map(id => nodes[id]).filter(Boolean);
      if (slabNodes.length !== 4) return;
      
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      slabNodes.forEach(p => {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      });

      const tl = { x: minX, y: minY };
      const tr = { x: maxX, y: minY };
      const br = { x: maxX, y: maxY };
      const bl = { x: minX, y: maxY };

      const supportedEdges = [
        isEdgeSupported(tl, tr), // Top
        isEdgeSupported(tr, br), // Right
        isEdgeSupported(br, bl), // Bottom
        isEdgeSupported(bl, tl)  // Left
      ];
      slabSupportedEdges[slab.id] = supportedEdges;

      const width = (maxX - minX) / 50;
      const height = (maxY - minY) / 50;
      const dl = slab.properties?.dl || 0;
      const ll = slab.properties?.ll || 0;
      const thickness = slab.properties?.thickness || 0.15;
      const sw = ignoreSelfWeight ? 0 : thickness * CONFIG.CONCRETE_DENSITY; // Concrete self-weight kg/m2
      const w_dl = dl + sw;
      const w_ll = ll;
      const totalForce_dl = w_dl * width * height;
      const totalForce_ll = w_ll * width * height;
      const supportCount = supportedEdges.filter(Boolean).length;

      const addLoadToEdge = (p1: Point, p2: Point, loadPercent: number) => {
        if (loadPercent <= 0) return;
        const force_dl = totalForce_dl * loadPercent;
        const force_ll = totalForce_ll * loadPercent;
        Object.values(elements).forEach(beam => {
          if (beam.type !== 'beam') return;
          const bn1 = nodes[beam.nodeIds[0]];
          const bn2 = nodes[beam.nodeIds[1]];
          if (bn1 && bn2 && isPointOnSegment(p1, bn1, bn2) && isPointOnSegment(p2, bn1, bn2)) {
            const length = dist(bn1, bn2) / 50;
            const w_line_dl = force_dl / length;
            const w_line_ll = force_ll / length;
            beamEquivalentLoads[beam.id].dl += w_line_dl;
            beamEquivalentLoads[beam.id].ll += w_line_ll;
            
            // Torsion from eccentricity (baseOffset)
            const eccentricity = Math.abs(beam.properties?.baseOffset || 0);
            if (eccentricity > 0) {
              beamTorsionalLoads[beam.id].dl += w_line_dl * eccentricity;
              beamTorsionalLoads[beam.id].ll += w_line_ll * eccentricity;
            }
          }
        });
      };

      let distType = slab.properties?.distribution || 'auto';
      const ratio = Math.max(width, height) / Math.min(width, height);
      if (distType === 'auto') {
        distType = ratio > 2.0 ? '1-way' : '2-way';
      }

      if (distType === '1-way' || supportCount < 4) {
        // 1-Way Slab Logic
        // 1-Way Slab Logic
        
        let spanDir = 'x'; // Default span direction
        let L_span = width;

        if (supportedEdges[1] && supportedEdges[3] && !supportedEdges[0] && !supportedEdges[2]) {
           spanDir = 'x';
           L_span = width;
           addLoadToEdge(bl, tl, 0.5);
           addLoadToEdge(tr, br, 0.5);
        } else if (supportedEdges[0] && supportedEdges[2] && !supportedEdges[1] && !supportedEdges[3]) {
           spanDir = 'y';
           L_span = height;
           addLoadToEdge(tl, tr, 0.5);
           addLoadToEdge(br, bl, 0.5);
        } else {
           if (width < height) {
             spanDir = 'x';
             L_span = width;
             if (supportedEdges[1] && supportedEdges[3]) {
               addLoadToEdge(bl, tl, 0.5);
               addLoadToEdge(tr, br, 0.5);
             } else {
               const fraction = supportCount > 0 ? 1.0 / supportCount : 0;
               if (supportedEdges[0]) addLoadToEdge(tl, tr, fraction);
               if (supportedEdges[1]) addLoadToEdge(tr, br, fraction);
               if (supportedEdges[2]) addLoadToEdge(br, bl, fraction);
               if (supportedEdges[3]) addLoadToEdge(bl, tl, fraction);
             }
           } else {
             spanDir = 'y';
             L_span = height;
             if (supportedEdges[0] && supportedEdges[2]) {
               addLoadToEdge(tl, tr, 0.5);
               addLoadToEdge(br, bl, 0.5);
             } else {
               const fraction = supportCount > 0 ? 1.0 / supportCount : 0;
               if (supportedEdges[0]) addLoadToEdge(tl, tr, fraction);
               if (supportedEdges[1]) addLoadToEdge(tr, br, fraction);
               if (supportedEdges[2]) addLoadToEdge(br, bl, fraction);
               if (supportedEdges[3]) addLoadToEdge(bl, tl, fraction);
             }
           }
        }

        let Mx_pos_dl = 0, Mx_neg_dl = 0, My_pos_dl = 0, My_neg_dl = 0;
        let Mx_pos_ll = 0, Mx_neg_ll = 0, My_pos_ll = 0, My_neg_ll = 0;
        
        if (spanDir === 'x') {
          Mx_pos_dl = (w_dl * L_span * L_span) / 8;
          Mx_neg_dl = (w_dl * L_span * L_span) / 10;
          Mx_pos_ll = (w_ll * L_span * L_span) / 8;
          Mx_neg_ll = (w_ll * L_span * L_span) / 10;
        } else {
          My_pos_dl = (w_dl * L_span * L_span) / 8;
          My_neg_dl = (w_dl * L_span * L_span) / 10;
          My_pos_ll = (w_ll * L_span * L_span) / 8;
          My_neg_ll = (w_ll * L_span * L_span) / 10;
        }

        slabData[slab.id] = {
          distribution: '1-way',
          Mx_pos: Mx_pos_dl * 1.2 + Mx_pos_ll * 1.6,
          Mx_neg: Mx_neg_dl * 1.2 + Mx_neg_ll * 1.6,
          My_pos: My_pos_dl * 1.2 + My_pos_ll * 1.6,
          My_neg: My_neg_dl * 1.2 + My_neg_ll * 1.6,
          w_u: w_dl * 1.2 + w_ll * 1.6,
          w_dl, w_ll,
          Lx: width, Ly: height
        };

      } else {
        // 2-Way Slab Logic
        const L_short = Math.min(width, height);
        const L_long = Math.max(width, height);
        
        // Forces are distributed above. Here we just compute moments.
        // Wait, the distribution uses totalForce_dl and totalForce_ll which we already passed to addLoadToEdge.
        const forceTriangle_dl = w_dl * (0.25 * L_short * L_short);
        const forceTrapezoid_dl = w_dl * ((0.5 * (L_long + (L_long - L_short))) * (L_short / 2));
        
        // We use the dl force to find the ratio since it's the same geometry
        const loadTopBottom = width >= height ? forceTrapezoid_dl / totalForce_dl : forceTriangle_dl / totalForce_dl;
        const loadLeftRight = width >= height ? forceTriangle_dl / totalForce_dl : forceTrapezoid_dl / totalForce_dl;
        
        addLoadToEdge(tl, tr, loadTopBottom);
        addLoadToEdge(tr, br, loadLeftRight);
        addLoadToEdge(br, bl, loadTopBottom);
        addLoadToEdge(bl, tl, loadLeftRight);

        const alpha = L_long / L_short;
        const alpha4 = Math.pow(alpha, 4);
        const r_s = alpha4 / (1 + alpha4);
        const r_l = 1 / (1 + alpha4);

        let Mx_pos_dl = 0, My_pos_dl = 0;
        let Mx_pos_ll = 0, My_pos_ll = 0;
        if (width < height) {
           Mx_pos_dl = (w_dl * r_s * width * width) / 8;
           My_pos_dl = (w_dl * r_l * height * height) / 8;
           Mx_pos_ll = (w_ll * r_s * width * width) / 8;
           My_pos_ll = (w_ll * r_l * height * height) / 8;
        } else {
           My_pos_dl = (w_dl * r_s * height * height) / 8;
           Mx_pos_dl = (w_dl * r_l * width * width) / 8;
           My_pos_ll = (w_ll * r_s * height * height) / 8;
           Mx_pos_ll = (w_ll * r_l * width * width) / 8;
        }

        slabData[slab.id] = {
          distribution: '2-way',
          Mx_pos: Mx_pos_dl * 1.2 + Mx_pos_ll * 1.6,
          Mx_neg: Mx_pos_dl * 1.2 * 1.2 + Mx_pos_ll * 1.6 * 1.2,
          My_pos: My_pos_dl * 1.2 + My_pos_ll * 1.6,
          My_neg: My_pos_dl * 1.2 * 1.2 + My_pos_ll * 1.6 * 1.2,
          Mxy: (Mx_pos_dl * 1.2 + Mx_pos_ll * 1.6) * 0.3,
          w_u: w_dl * 1.2 + w_ll * 1.6,
          w_dl, w_ll,
          Lx: width, Ly: height
        };
      }
    }
  });

  const loadsFromAbove: Record<string, { P_dl: number, P_ll: number, x: number, y: number }[]> = {};
  const sortedLevels = Object.values(levels).sort((a, b) => b.elevation - a.elevation);
  const fallbackLevelId = sortedLevels.length > 0 ? sortedLevels[0].id : 'L1';
  const levelsToProcess = sortedLevels.length > 0 ? sortedLevels : [{ id: fallbackLevelId, name: 'Default', elevation: 3.0 }];

  levelsToProcess.forEach(currentLevel => {
    const currentBeamPointLoads: Record<string, PointLoad[]> = {};
    const currentNodeReactions: Record<string, { dl: number, ll: number }> = {};
    const beamEndsAt: Record<string, { beamId: string, nodeIndex: number }[]> = {};

    const levelBeams = Object.values(elements).filter(e => e.type === 'beam' && (e.levelId === currentLevel.id || (!e.levelId && currentLevel.id === fallbackLevelId)));
    
    levelBeams.forEach(e => {
      currentBeamPointLoads[e.id] = [];
      const n1 = nodes[e.nodeIds[0]];
      const n2 = nodes[e.nodeIds[1]];
      if (n1) {
        const k1 = `${Math.round(n1.x)},${Math.round(n1.y)}`;
        if (!beamEndsAt[k1]) beamEndsAt[k1] = [];
        beamEndsAt[k1].push({ beamId: e.id, nodeIndex: 0 });
      }
      if (n2) {
        const k2 = `${Math.round(n2.x)},${Math.round(n2.y)}`;
        if (!beamEndsAt[k2]) beamEndsAt[k2] = [];
        beamEndsAt[k2].push({ beamId: e.id, nodeIndex: 1 });
      }
      
      const manualPLs = e.properties?.pointLoads || [];
      manualPLs.forEach((mpl: any) => {
        if (mpl.P) currentBeamPointLoads[e.id].push({ P_dl: Number(mpl.P), P_ll: 0, x: Number(mpl.x) });
      });
    });

    const incomingLoads = loadsFromAbove[currentLevel.id] || [];
    incomingLoads.forEach(load => {
      const supportingBeam = levelBeams.find(b => {
        const bn1 = nodes[b.nodeIds[0]];
        const bn2 = nodes[b.nodeIds[1]];
        if (!bn1 || !bn2) return false;
        if (Math.abs(bn1.x - load.x) < 1 && Math.abs(bn1.y - load.y) < 1) return false;
        if (Math.abs(bn2.x - load.x) < 1 && Math.abs(bn2.y - load.y) < 1) return false;
        return isPointOnSegment({ x: load.x, y: load.y }, bn1, bn2);
      });

      if (supportingBeam) {
        const bn1 = nodes[supportingBeam.nodeIds[0]];
        const distFromStart = dist(bn1, { x: load.x, y: load.y }) / 50;
        currentBeamPointLoads[supportingBeam.id].push({ P_dl: load.P_dl, P_ll: load.P_ll, x: distFromStart });
      } else {
        const key = `${Math.round(load.x)},${Math.round(load.y)}`;
        const prev = currentNodeReactions[key] || { dl: 0, ll: 0 };
        currentNodeReactions[key] = { dl: prev.dl + load.P_dl, ll: prev.ll + load.P_ll };
      }
    });

    let levelNodeReactions = { ...currentNodeReactions };
    const clonePointLoads = (src: Record<string, PointLoad[]>) => {
      const copy: Record<string, PointLoad[]> = {};
      for (const k in src) copy[k] = src[k].map(pl => ({...pl}));
      return copy;
    };
    clonePointLoads; // Use to avoid unused variable warning temporarily
    
    let iterBeamPointLoads = clonePointLoads(currentBeamPointLoads);

    for (let i = 0; i < 5; i++) {
      let nextNodeReactions: Record<string, { dl: number, ll: number }> = {};
      Object.keys(currentNodeReactions).forEach(k => {
        nextNodeReactions[k] = { dl: currentNodeReactions[k].dl, ll: currentNodeReactions[k].ll };
      });
      let nextBeamPointLoads = clonePointLoads(currentBeamPointLoads);

      levelBeams.forEach(beam => {
        const n1 = nodes[beam.nodeIds[0]];
        const n2 = nodes[beam.nodeIds[1]];
        if (!n1 || !n2) return;

        const L = dist(n1, n2) / 50;
        const w_dl = beamEquivalentLoads[beam.id]?.dl || 0;
        const w_ll = beamEquivalentLoads[beam.id]?.ll || 0;
        
        let R1_dl = (w_dl * L) / 2;
        let R2_dl = (w_dl * L) / 2;
        let R1_ll = (w_ll * L) / 2;
        let R2_ll = (w_ll * L) / 2;

        const pls = iterBeamPointLoads[beam.id] || [];
        pls.forEach((pl: any) => {
          R1_dl += pl.P_dl * (L - pl.x) / L;
          R2_dl += pl.P_dl * pl.x / L;
          R1_ll += pl.P_ll * (L - pl.x) / L;
          R2_ll += pl.P_ll * pl.x / L;
        });

        if (beam.properties?.supportN1 === 'free') {
          R2_dl += R1_dl; R1_dl = 0;
          R2_ll += R1_ll; R1_ll = 0;
        } else if (beam.properties?.supportN2 === 'free') {
          R1_dl += R2_dl; R2_dl = 0;
          R1_ll += R2_ll; R2_ll = 0;
        }

        const addReact = (px: number, py: number, r_dl: number, r_ll: number) => {
          const key = `${Math.round(px)},${Math.round(py)}`;
          const prev = nextNodeReactions[key] || { dl: 0, ll: 0 };
          nextNodeReactions[key] = { dl: prev.dl + r_dl, ll: prev.ll + r_ll };
        };
        addReact(n1.x, n1.y, R1_dl, R1_ll);
        addReact(n2.x, n2.y, R2_dl, R2_ll);
      });

      Object.entries(nextNodeReactions).forEach(([coord, R]) => {
        if (Math.abs(R.dl) + Math.abs(R.ll) < 0.1) return;
        const [cx, cy] = coord.split(',').map(Number);
        const pt = { x: cx, y: cy };

        const isColumn = Object.values(elements).some(c => {
          if (c.type !== 'column') return false;
          const isSupportingThisLevel = c.topLevelId === currentLevel.id || (!c.topLevelId && currentLevel.id === fallbackLevelId);
          if (!isSupportingThisLevel) return false;
          const cn = nodes[c.nodeIds[0]];
          return cn && Math.abs(cn.x - cx) < 1 && Math.abs(cn.y - cy) < 1;
        });

        if (!isColumn) {
          const supportingBeam = levelBeams.find(b => {
            const bn1 = nodes[b.nodeIds[0]];
            const bn2 = nodes[b.nodeIds[1]];
            if (!bn1 || !bn2) return false;
            if (Math.abs(bn1.x - cx) < 1 && Math.abs(bn1.y - cy) < 1) return false;
            if (Math.abs(bn2.x - cx) < 1 && Math.abs(bn2.y - cy) < 1) return false;
            return isPointOnSegment(pt, bn1, bn2);
          });

          if (supportingBeam) {
            const bn1 = nodes[supportingBeam.nodeIds[0]];
            const distFromStart = dist(bn1, pt) / 50;
            nextBeamPointLoads[supportingBeam.id].push({ P_dl: R.dl, P_ll: R.ll, x: distFromStart });
            
            if (i === 0) {
              const sources = beamEndsAt[coord] || [];
              sources.forEach(src => {
                if (src.beamId !== supportingBeam.id) {
                  beamConnections.push({
                    mainBeamId: supportingBeam.id,
                    subBeamId: src.beamId,
                    subBeamNodeIndex: src.nodeIndex,
                    x: distFromStart
                  });
                }
              });
            }
          }
        }
      });
      
      levelNodeReactions = nextNodeReactions;
      iterBeamPointLoads = nextBeamPointLoads;
    }
    
    Object.assign(beamPointLoads, iterBeamPointLoads);

    Object.entries(iterBeamPointLoads).forEach(([beamId, pls]) => {
      const beam = elements[beamId];
      if (!beam) return;
      const eccentricity = Math.abs(beam.properties?.baseOffset || 0);
      if (eccentricity > 0) {
        const bn1 = nodes[beam.nodeIds[0]];
        const bn2 = nodes[beam.nodeIds[1]];
        if (bn1 && bn2) {
          const L = dist(bn1, bn2) / 50;
          pls.forEach(pl => {
             beamTorsionalLoads[beamId].dl += (pl.P_dl * eccentricity) / L;
             beamTorsionalLoads[beamId].ll += (pl.P_ll * eccentricity) / L;
          });
        }
      }
    });

    Object.entries(levelNodeReactions).forEach(([coord, R]) => {
      const [cx, cy] = coord.split(',').map(Number);
      const col = Object.values(elements).find(c => {
        if (c.type !== 'column') return false;
        const isSupportingThisLevel = c.topLevelId === currentLevel.id || (!c.topLevelId && currentLevel.id === fallbackLevelId);
        if (!isSupportingThisLevel) return false;
        const cn = nodes[c.nodeIds[0]];
        return cn && Math.abs(cn.x - cx) < 1 && Math.abs(cn.y - cy) < 1;
      });

      if (col) {
        const topElev = levels[col.topLevelId || '']?.elevation ?? currentLevel.elevation;
        const baseElev = levels[col.baseLevelId || '']?.elevation ?? 0;
        const colHeight = Math.max(0.1, topElev - baseElev + (col.topOffset || 0) - (col.baseOffset || 0));
        
        const width = col.properties?.width || 0.20;
        const depth = col.properties?.depth || 0.20;
        const colSw = ignoreSelfWeight ? 0 : width * depth * colHeight * CONFIG.CONCRETE_DENSITY;
        
        const selfWeight_dl = colSw;
        const prev = columnLoads[col.id] || { dl: 0, ll: 0 };
        columnLoads[col.id] = { dl: prev.dl + R.dl + selfWeight_dl, ll: prev.ll + R.ll };
        
        const baseLvlId = col.baseLevelId || '';
        if (baseLvlId) {
          if (!loadsFromAbove[baseLvlId]) loadsFromAbove[baseLvlId] = [];
          loadsFromAbove[baseLvlId].push({ P_dl: columnLoads[col.id].dl, P_ll: columnLoads[col.id].ll, x: cx, y: cy });
        }
      }
    });
  });

  return { columnLoads, beamEquivalentLoads, beamTorsionalLoads, beamPointLoads, slabSupportedEdges, slabData, beamConnections };
};

export const calculateBeamDiagrams = (
  n1: Point,
  n2: Point,
  w_dl: number,
  w_ll: number,
  pointLoads: { P_dl: number, P_ll: number, x: number }[],
  scale: number,
  M_A_dl: number,
  M_B_dl: number,
  M_A_ll: number,
  M_B_ll: number,
  beamEl?: any,
  designCode: 'ACI 318-19' | 'EIT/SDM' = 'ACI 318-19',
  ll_patterns?: { Ma: number, Mb: number, loaded: boolean }[],
  T_u: number = 0
) => {
  scale; designCode; // Unused variable silence
  const dx = n2.x - n1.x;
  const dy = n2.y - n1.y;
  const lengthPx = Math.sqrt(dx * dx + dy * dy);
  const lengthM = lengthPx / 50;
  
  if (lengthM === 0 || (w_dl === 0 && w_ll === 0 && pointLoads.length === 0)) {
    return { sfdPoints: [], bmdPoints: [], maxShear: 0, maxMoment: 0, As_bot: 0, As_top: 0, Av_s: 0, s_max: 0, maxDeflection: 0, defPoints: [] };
  }

  const fcPrime = beamEl?.properties?.fcPrime || 240;
  const fy = beamEl?.properties?.fy || 4000;
  const fyStirrup = beamEl?.properties?.fyStirrup || 2400;

  const getLoadFactors = () => {
    if (designCode === 'EIT/SDM') return [{ dl: 1.4, ll: 1.7 }];
    return [{ dl: 1.4, ll: 0 }, { dl: 1.2, ll: 1.6 }];
  };
  const combinations = getLoadFactors();
  const serviceComb = { dl: 1.0, ll: 1.0 };

  const computeCase = (w: number, pls: { P: number, x: number }[], MA: number, MB: number) => {
    let R1 = (w * lengthM) / 2;
    pls.forEach(pl => { R1 += pl.P * (lengthM - pl.x) / lengthM; });
    R1 -= (MA - MB) / lengthM;

    const getShear = (x: number) => {
      let V = R1 - w * x;
      pls.forEach(pl => { if (x > pl.x + 0.001) V -= pl.P; });
      return V;
    };

    const getMoment = (x: number) => {
      let M = MA + R1 * x - (w * x * x) / 2;
      pls.forEach(pl => { if (x > pl.x) M -= pl.P * (x - pl.x); });
      return M;
    };
    return { getShear, getMoment };
  };

  const dlCase = computeCase(w_dl, pointLoads.map(pl => ({ P: pl.P_dl, x: pl.x })), M_A_dl, M_B_dl);
  const llCases: { getShear: (x: number) => number, getMoment: (x: number) => number }[] = [];

  if (ll_patterns && ll_patterns.length > 0) {
    ll_patterns.forEach(pattern => {
      const span_w_ll = pattern.loaded ? w_ll : 0;
      const pls = pointLoads.map(pl => ({ P: pattern.loaded ? pl.P_ll : 0, x: pl.x }));
      llCases.push(computeCase(span_w_ll, pls, pattern.Ma, pattern.Mb));
    });
  } else {
    const pls = pointLoads.map(pl => ({ P: pl.P_ll, x: pl.x }));
    llCases.push(computeCase(w_ll, pls, M_A_ll, M_B_ll));
  }

  const serviceW = w_dl * serviceComb.dl + w_ll * serviceComb.ll;
  const servicePls = pointLoads.map(pl => ({ P: pl.P_dl * serviceComb.dl + pl.P_ll * serviceComb.ll, x: pl.x }));
  const serviceMA = M_A_dl * serviceComb.dl + M_A_ll * serviceComb.ll;
  const serviceMB = M_B_dl * serviceComb.dl + M_B_ll * serviceComb.ll;
  const serviceCase = computeCase(serviceW, servicePls, serviceMA, serviceMB);

  let maxShear = 0;
  let maxMoment = 0;
  let maxPosMoment = 0;
  let maxNegMoment = 0;
  const numSegments = 50;

  let xPointsM = [];
  for (let i = 0; i <= numSegments; i++) xPointsM.push((i / numSegments) * lengthM);
  pointLoads.forEach(pl => {
    xPointsM.push(pl.x - 0.001);
    xPointsM.push(pl.x);
    xPointsM.push(pl.x + 0.001);
  });
  xPointsM.sort((a, b) => a - b);
  xPointsM = xPointsM.filter((val, i, arr) => i === 0 || Math.abs(val - arr[i - 1]) > 0.0001);

  const envV_max: number[] = [];
  const envV_min: number[] = [];
  const envM_max: number[] = [];
  const envM_min: number[] = [];

  xPointsM.forEach(xM => {
    let vmax = -Infinity, vmin = Infinity;
    let mmax = -Infinity, mmin = Infinity;
    
    combinations.forEach(comb => {
      let v_dl = dlCase.getShear(xM) * comb.dl;
      let m_dl = dlCase.getMoment(xM) * comb.dl;
      
      let v_pos = 0, v_neg = 0, m_pos = 0, m_neg = 0;
      llCases.forEach(c => {
        const v = c.getShear(xM) * comb.ll;
        const m = c.getMoment(xM) * comb.ll;
        if (v > 0) v_pos += v; else v_neg += v;
        if (m > 0) m_pos += m; else m_neg += m;
      });
      
      if (v_dl + v_pos > vmax) vmax = v_dl + v_pos;
      if (v_dl + v_neg < vmin) vmin = v_dl + v_neg;
      if (m_dl + m_pos > mmax) mmax = m_dl + m_pos;
      if (m_dl + m_neg < mmin) mmin = m_dl + m_neg;
    });

    envV_max.push(Math.max(0, vmax));
    envV_min.push(Math.min(0, vmin));
    envM_max.push(Math.max(0, mmax));
    envM_min.push(Math.min(0, mmin));

    maxShear = Math.max(maxShear, Math.abs(vmax), Math.abs(vmin));
    maxMoment = Math.max(maxMoment, Math.abs(mmax), Math.abs(mmin));
    if (mmax > 0) maxPosMoment = Math.max(maxPosMoment, mmax);
    if (mmin < 0) maxNegMoment = Math.max(maxNegMoment, Math.abs(mmin));
  });

  if (maxShear < 1) maxShear = 1;
  if (maxMoment < 1) maxMoment = 1;

  const sfdDrawScale = Math.min(40 / maxShear, 20);
  const bmdDrawScale = Math.min(40 / maxMoment, 20);
  const angle = Math.atan2(dy, dx);
  
  const toGlobal = (localX: number, localY: number) => {
    const cosA = Math.cos(angle), sinA = Math.sin(angle);
    return { x: n1.x + localX * cosA - localY * sinA, y: n1.y + localX * sinA + localY * cosA };
  };

  const sfdPoints: number[] = [];
  xPointsM.forEach((xM, i) => {
    const localX = (xM / lengthM) * lengthPx;
    const pt = toGlobal(localX, (envV_max[i] * sfdDrawScale) / scale);
    sfdPoints.push(pt.x, pt.y);
  });
  for (let i = xPointsM.length - 1; i >= 0; i--) {
    const xM = xPointsM[i];
    const localX = (xM / lengthM) * lengthPx;
    const pt = toGlobal(localX, (envV_min[i] * sfdDrawScale) / scale);
    sfdPoints.push(pt.x, pt.y);
  }

  const bmdPoints: number[] = [];
  xPointsM.forEach((xM, i) => {
    const localX = (xM / lengthM) * lengthPx;
    const pt = toGlobal(localX, (envM_max[i] * bmdDrawScale) / scale);
    bmdPoints.push(pt.x, pt.y);
  });
  for (let i = xPointsM.length - 1; i >= 0; i--) {
    const xM = xPointsM[i];
    const localX = (xM / lengthM) * lengthPx;
    const pt = toGlobal(localX, (envM_min[i] * bmdDrawScale) / scale);
    bmdPoints.push(pt.x, pt.y);
  }

  // Deflection based on Service Load
  const deflections: number[] = new Array(101).fill(0);
  let maxDeflection = 0;
  const defPoints: number[] = [];
  let As_top = 0;
  let As_bot = 0;
  let Av_s = 0;
  let s_max = 0;
  let details: any = null;
  let utilizationRatio = 0;
  let userRebarCheck: any = null;

  if (beamEl) {
    const E = 2.5e9;
    const b = beamEl.properties?.width || 0.2;
    const h = beamEl.properties?.depth || 0.4;
    const I_g = (b * Math.pow(h, 3)) / 12;
    
    const f_c = fcPrime * 10000;
    const f_y = fy * 10000;
    const cover = 0.035;
    const d = h - cover;
    
    const calculateAs = (Mu: number) => {
      if (Mu <= 0) return { As: 0, As_prime: 0, c: 0, a: 0, rho: 0, epsilon_t: 0, phi: 0.9, beta1: 0.85, UR: 0 };
      const phi = 0.9;
      const Rn = Mu / (phi * b * d * d);
      if (Rn > 0.85 * f_c / 2) return { As: 0, As_prime: 0, c: 0, a: 0, rho: 0, epsilon_t: 0, phi: 0.9, beta1: 0.85, UR: 2.0 };
      const ratio = 1 - Math.sqrt(Math.max(0, 1 - (2 * Rn) / (0.85 * f_c)));
      let rho = (0.85 * f_c / f_y) * ratio;
      const rho_min = Math.max(14 * 10000 / f_y, 0.8 * Math.sqrt(f_c/10000) * 10000 / f_y);
      if (rho < rho_min) rho = rho_min;
      let As = rho * b * d;
      
      let a = (As * f_y) / (0.85 * f_c * b);
      const beta1 = f_c / 10000 <= 280 ? 0.85 : Math.max(0.65, 0.85 - 0.05 * ((f_c / 10000 - 280) / 70));
      let c = a / beta1;
      let epsilon_t = ((d - c) / c) * 0.003;
      
      let actual_phi = 0.9;
      let As_prime = 0;
      
      const c_max_limit = d * (0.003 / (0.003 + 0.005));
      const a_max_limit = beta1 * c_max_limit;
      const As_max_limit = (0.85 * f_c * b * a_max_limit) / f_y;
      const Mu_c = 0.9 * As_max_limit * f_y * (d - a_max_limit / 2);
      
      if (epsilon_t < 0.005) {
        // Require compression steel to keep section tension-controlled (epsilon_t = 0.005)
        const c_max = c_max_limit;
        const a_max = a_max_limit;
        const As_max = As_max_limit;
        const phi_max = 0.9;
        
        if (Mu > Mu_c) {
           const Mu_rem = Mu - Mu_c;
           const d_prime = 0.04;
           const fs_prime = Math.min(f_y, ((c_max - d_prime) / c_max) * 0.003 * 2.0e10) - 0.85 * f_c;
           As_prime = Mu_rem / (phi_max * fs_prime * (d - d_prime));
           As = As_max + As_prime;
           a = a_max;
           c = c_max;
           rho = As / (b * d);
           epsilon_t = 0.005;
           actual_phi = 0.9;
        } else {
           actual_phi = 0.65 + (epsilon_t - 0.002) * (250 / 3);
           actual_phi = Math.max(0.65, Math.min(0.9, actual_phi));
        }
      }
      const UR = Mu / Mu_c;
      return { As, As_prime, c, a, rho, epsilon_t, phi: actual_phi, beta1, UR };
    };

    // ─── MULTI-LAYER USER REBAR HELPERS ────────────────────────────────────────

    /** Area of one bar in m² from diameter in mm */
    const barArea = (db: number) => Math.PI * (db / 1000) ** 2 / 4;

    /**
     * Given an array of rebar layers (outermost first), compute:
     * - total As in m²
     * - weighted centroid distance from the tension/compression face (m)
     * 
     * Geometry: cover (to stirrup face) + db_stirrup/2 + spacing between layers = db_outermost/2
     * Layer spacing (gap between centroids) = db_outer/2 + gap (25mm min) + db_inner/2
     * We simplify: each additional layer adds 25mm clear + db_inner.
     */
    const computeLayerResult = (
      layers: { count: number; size: number; type: string }[],
      coverCm: number,
      stirrupDbMm: number
    ) => {
      if (!layers || layers.length === 0) return { As: 0, d_eff: 0, hasRebar: false, layers: [] };
      
      const cover = coverCm / 100; // to m
      const dbStirrup = stirrupDbMm / 1000; // to m
      const clearGap = 0.025; // 25mm clear between layers

      let totalAs = 0;
      let sumAs_dist = 0; // Σ(As_i × dist_i from tension face)

      const layerResults: { count: number; size: number; type: string; As: number; dist: number }[] = [];
      let distFromFace = cover + dbStirrup; // centroid of layer 1

      for (let i = 0; i < layers.length; i++) {
        const l = layers[i];
        const db = (l.size || 0) / 1000;
        const layerAs = (l.count || 0) * barArea(l.size || 0);
        const centroidDist = distFromFace + db / 2;
        totalAs += layerAs;
        sumAs_dist += layerAs * centroidDist;
        layerResults.push({ ...l, As: layerAs, dist: centroidDist });
        // next layer: add this bar radius, clear gap, next bar radius
        distFromFace = centroidDist + db / 2 + clearGap;
      }

      const d_bar_centroid = totalAs > 0 ? sumAs_dist / totalAs : cover + dbStirrup + 0.01;
      return { As: totalAs, d_eff: d_bar_centroid, hasRebar: totalAs > 0, layers: layerResults };
    };

    /** Capacity (φMn in kg·m) from As and effective depth d_eff */
    const capacityFromAs = (As_m2: number, d_eff: number) => {
      if (As_m2 <= 0 || d_eff <= 0) return { phiMn: 0, a: 0, c: 0, epsilon_t: 0, phi: 0.9 };
      const beta1 = f_c / 10000 <= 280 ? 0.85 : Math.max(0.65, 0.85 - 0.05 * ((f_c / 10000 - 280) / 70));
      const a = (As_m2 * f_y) / (0.85 * f_c * b);
      const c = a / beta1;
      const epsilon_t = ((d_eff - c) / c) * 0.003;
      const phi = epsilon_t >= 0.005 ? 0.9 : Math.max(0.65, 0.65 + (epsilon_t - 0.002) * (250 / 3));
      const phiMn = phi * As_m2 * f_y * (d_eff - a / 2); // kg·m (units consistent with f_y in ksc and dimensions in m)
      return { phiMn, a, c, epsilon_t, phi };
    };

    // ─── USER-DEFINED REBAR CHECK ──────────────────────────────────────────────
    const rebarTopLayers: any[] = beamEl.properties?.rebarTopLayers || [];
    const rebarBotLayers: any[] = beamEl.properties?.rebarBotLayers || [];
    const coverCm = beamEl.properties?.coverCm ?? 3.5;
    const stirrupDbMm = beamEl.properties?.stirrupSize || 9;
    const sEndCm = beamEl.properties?.stirrupSpacingEndCm || 0;
    const sMidCm = beamEl.properties?.stirrupSpacingMidCm || 0;

    const hasUserRebar = rebarTopLayers.some(l => l.count > 0 && l.size > 0) ||
                         rebarBotLayers.some(l => l.count > 0 && l.size > 0);

    if (hasUserRebar) {
      const topResult = computeLayerResult(rebarTopLayers, coverCm, stirrupDbMm);
      const botResult = computeLayerResult(rebarBotLayers, coverCm, stirrupDbMm);

      // d_eff measured from extreme tension face to centroid of tension steel
      const d_top = h - topResult.d_eff; // for negative moment: tension at top
      const d_bot = h - botResult.d_eff; // for positive moment: tension at bottom

      const topCap = capacityFromAs(topResult.As, d_top);
      const botCap = capacityFromAs(botResult.As, d_bot);

      // ACI standard cut-off distances
      const cutoffExtraTop = lengthM / 3;   // L/3 from support face
      const cutoffExtraBot = lengthM / 4;   // L/4 from mid-span each end

      // Stirrup zone check per ACI 318-19 (dense zone = 2d from support face)
      let stirrupCheck: any = null;
      if (stirrupDbMm > 0 && sEndCm > 0) {
        const d_eff = Math.max(d_top, d_bot);
        const Av_bar_m2 = 2 * barArea(stirrupDbMm); // two legs
        const sEnd_m = sEndCm / 100;
        const Av_s_end = Av_bar_m2 / sEnd_m * 10000; // cm²/cm
        const phi_v = 0.75;
        const Vs_end = Av_s_end * (fyStirrup) * (d * 100); // kg
        const sMaxCode_cm = Math.min(d * 100 / 2, 60);
        const sMaxDense_cm = Math.min(d * 100 / 4, 30); // when Vs > threshold
        stirrupCheck = {
          db: stirrupDbMm,
          sEndCm,
          sMidCm: sMidCm || null,
          zoneEndM: 2 * d_eff,
          Av_s_end_cm2: Av_s_end,
          phi_Vs_end: phi_v * Vs_end,
          sMaxCode_cm,
          sMaxDense_cm,
          sEndOK: sEndCm <= sMaxCode_cm,
          sMidOK: sMidCm > 0 ? sMidCm <= sMaxCode_cm : true,
        };
      }

      userRebarCheck = {
        top: {
          layers: topResult.layers,
          As_cm2: topResult.As * 10000,
          d_eff_cm: d_top * 100,
          phiMn: topCap.phiMn,
          Mu: maxNegMoment,
          UR: maxNegMoment > 0 ? maxNegMoment / Math.max(topCap.phiMn, 0.001) : 0,
          ok: topCap.phiMn >= maxNegMoment,
          cutoffExtraM: cutoffExtraTop,
        },
        bot: {
          layers: botResult.layers,
          As_cm2: botResult.As * 10000,
          d_eff_cm: d_bot * 100,
          phiMn: botCap.phiMn,
          Mu: maxPosMoment,
          UR: maxPosMoment > 0 ? maxPosMoment / Math.max(botCap.phiMn, 0.001) : 0,
          ok: botCap.phiMn >= maxPosMoment,
          cutoffExtraM: cutoffExtraBot,
        },
        stirrup: stirrupCheck,
      };
    }

    const botParams = calculateAs(maxPosMoment);
    const topParams = calculateAs(maxNegMoment);
    As_bot = botParams.As * 10000;
    As_top = topParams.As * 10000;
    
    // If top reinforcement needs compression steel, it is added to As_bot.
    // If bottom reinforcement needs compression steel, it is added to As_top.
    As_bot += topParams.As_prime * 10000;
    As_top += botParams.As_prime * 10000;

    const phi_v = 0.75;
    const Vu = maxShear;
    const lambda_s = Math.min(1.0, Math.sqrt(2 / (1 + (d * 1000) / 254)));
    const Vc = 0.53 * lambda_s * Math.sqrt(f_c / 10000) * (b * 100) * (d * 100);
    const Vs_req = (Vu / phi_v) - Vc;
    const f_yt = fyStirrup * 10000;
    
    if (Vs_req > 0) {
      Av_s = Vs_req / (f_yt / 10000 * d * 100);
      s_max = Math.min((d * 100) / 2, 60);
      
      const Vs_threshold = 1.06 * Math.sqrt(f_c / 10000) * (b * 100) * (d * 100);
      if (Vs_req > Vs_threshold) {
        s_max = Math.min((d * 100) / 4, 30);
      }
      
      const Vs_max = 2.12 * Math.sqrt(f_c / 10000) * (b * 100) * (d * 100);
      if (Vs_req > Vs_max) {
        Av_s = -1;
      }
    } else {
      Av_s = 0;
      s_max = Math.min((d * 100) / 2, 60);
    }

    // Torsion
    let At_s = 0;
    let Al = 0;
    let Acp = 0, pcp = 0, Aoh = 0, Ao = 0;
    if (T_u > 0) {
      Acp = b * h;
      pcp = 2 * (b + h);
      const Tth = 0.26 * Math.sqrt(f_c / 10000) * 10000 * (Acp * Acp) / pcp;
      if (T_u > phi_v * Tth) {
        const cover = 0.04;
        const x1 = b - 2 * cover;
        const y1 = h - 2 * cover;
        Aoh = x1 * y1;
        Ao = 0.85 * Aoh;
        const ph = 2 * (x1 + y1);
        At_s = T_u / (2 * phi_v * Ao * (f_yt / 10000));
        Al = (At_s / 100) * (ph * 100) * (fyStirrup / fy); // Al in cm^2
        Av_s += 2 * (At_s / 100); // 2 legs of torsion stirrups
        As_bot += Al / 2; // Add to longitudinal
        As_top += Al / 2;
        
        // ACI Maximum Shear + Torsion Limit Check
        const shear_stress = Vu / ((b * 100) * (d * 100)); // kg/cm2
        const torsion_stress = (T_u * 100) * (ph * 100) / (1.7 * Math.pow(Aoh * 10000, 2)); // kg/cm2
        const max_stress_limit = phi_v * (Vc / ((b * 100) * (d * 100)) + 2.12 * Math.sqrt(f_c / 10000));
        if (Math.sqrt(shear_stress * shear_stress + torsion_stress * torsion_stress) > max_stress_limit) {
          Av_s = -1; // Flag section failure
        }
      }
    }

    // Cracked Deflection (Service)
    const M_max_service = Math.max(
      ...xPointsM.map(xM => Math.abs(serviceCase.getMoment(xM)))
    );

    const f_r = 2.0 * Math.sqrt(f_c / 10000) * 10000;
    const y_t = h / 2;
    const M_cr = (f_r * I_g) / y_t;
    const As = (As_bot > 0 ? As_bot : (As_top > 0 ? As_top : 0.0001)) / 10000;
    const Es = 2.0e10;
    const n = Es / E;
    const rho = As / (b * d);
    const k = Math.sqrt(2 * rho * n + Math.pow(rho * n, 2)) - rho * n;
    const I_cr = (b * Math.pow(k * d, 3)) / 3 + n * As * Math.pow(d - k * d, 2);

    let I_e = I_g;
    if (M_max_service > M_cr) {
      const ratio = M_cr / M_max_service;
      I_e = Math.pow(ratio, 3) * I_g + (1 - Math.pow(ratio, 3)) * I_cr;
      if (I_e > I_g) I_e = I_g;
    }

    const EI = E * I_e;

    // Use conjugate beam method for accurate deflection
    let totalArea = 0;
    let centroidSum = 0;
    const M_vals: number[] = [];
    for (let i = 0; i <= numSegments; i++) {
      const xM = (i / numSegments) * lengthM;
      M_vals.push(serviceCase.getMoment(xM));
    }

    for (let i = 0; i < numSegments; i++) {
      const x1 = (i / numSegments) * lengthM;
      const m1 = M_vals[i];
      const m2 = M_vals[i+1];
      const area = ((m1 + m2) / 2) * (lengthM / numSegments);
      const c = x1 + (lengthM / numSegments) / 2;
      totalArea += area;
      centroidSum += area * c;
    }
    const R1_conj = totalArea - centroidSum / lengthM;
    
    let shearConj = R1_conj;
    let M_conj = 0;
    deflections[0] = 0;
    
    for (let i = 1; i <= 100; i++) {
      const xM = (i / 100) * lengthM;
      const x1 = ((i - 1) / 100) * lengthM;
      const dx = lengthM / 100;
      
      const m1 = serviceCase.getMoment(x1);
      const m2 = serviceCase.getMoment(xM);
      const area = ((m1 + m2) / 2) * dx;
      
      const shearConj_prev = shearConj;
      shearConj -= area;
      
      M_conj += ((shearConj_prev + shearConj) / 2) * dx;
      
      deflections[i] = (M_conj / EI) * 1000; // mm
      if (Math.abs(deflections[i]) > Math.abs(maxDeflection)) {
        maxDeflection = deflections[i];
      }
    }

    const startDef = toGlobal(0, 0);
    defPoints.push(startDef.x, startDef.y);
    for (let i = 0; i <= 100; i++) {
      const localX = (i / 100) * lengthPx;
      const pt = toGlobal(localX, deflections[i] * 5); // display scale
      defPoints.push(pt.x, pt.y);
    }
    
    details = {
      botParams,
      topParams,
      shear: { Vu, Vc, Vs_req, phi_v, Av_s, s_max, At_s: At_s * 100, Al, lambda_s, Acp, pcp, Aoh, Ao },
      deflection: { I_g, I_cr, M_cr, I_e, maxDeflection },
      d: d * 100
    };
    
    const UR_flex = Math.max(botParams.UR || 0, topParams.UR || 0);
    const Vs_max = 2.12 * Math.sqrt(f_c / 10000) * (b * 100) * (d * 100);
    const UR_shear = Vu / (phi_v * (Vc + Vs_max));
    const UR_deflect = Math.abs(maxDeflection) / ((lengthM * 1000) / 240);
    utilizationRatio = Math.max(UR_flex, UR_shear, UR_deflect);
  }

  return { 
    sfdPoints, bmdPoints, maxShear, maxMoment, maxPosMoment, maxNegMoment, 
    As_top, As_bot, Av_s, s_max, maxDeflection, defPoints,
    details, utilizationRatio, userRebarCheck
  };
};


export const calculateContinuousMoments = (
  nodes: Record<string, any>,
  elements: Record<string, any>,
  takedown: any,
  selectedIds: string[],
  levels: Record<string, any> = {}
) => {
  const selectedBeams = selectedIds.map(id => elements[id]).filter(e => e?.type === 'beam');
  if (selectedBeams.length < 2) return { beamMoments: {}, columnMoments: {} };

  const joints: Record<string, string[]> = {};
  const isRigidCol: Record<string, boolean> = {};

  selectedBeams.forEach(b => {
    b.nodeIds.forEach((nid: string) => {
      if (!joints[nid]) joints[nid] = [];
      joints[nid].push(b.id);
    });
  });

  Object.keys(joints).forEach(nid => {
    const jointNode = nodes[nid];
    if (!jointNode) return;
    Object.values(elements).forEach((c: any) => {
      if (c.type === 'column' && (c.properties?.supportType || 'rigid') === 'rigid') {
        const cn = nodes[c.nodeIds[0]];
        if (cn && Math.abs(cn.x - jointNode.x) < 1 && Math.abs(cn.y - jointNode.y) < 1) {
          joints[nid].push(c.id);
          isRigidCol[c.id] = true;
        }
      }
    });
  });

  const memberK: Record<string, number> = {};
  selectedBeams.forEach(b => {
    const n1 = nodes[b.nodeIds[0]];
    const n2 = nodes[b.nodeIds[1]];
    const dx = n2.x - n1.x; const dy = n2.y - n1.y;
    const L = Math.sqrt(dx*dx + dy*dy) / 50;
    const w_b = b.properties?.width || 0.20;
    const d_b = b.properties?.depth || 0.40;
    const I = (w_b * d_b * d_b * d_b) / 12;
    let K = I / L;
    const sup1 = b.properties?.supportN1 || 'continuous';
    const sup2 = b.properties?.supportN2 || 'continuous';
    if (sup1 === 'free' || sup2 === 'free') K = 0;
    else if (sup1 === 'pinned' && sup2 === 'pinned') K = 0;
    else if (sup1 === 'pinned') K *= 0.75;
    else if (sup2 === 'pinned') K *= 0.75;
    memberK[b.id] = K;
  });

  Object.keys(isRigidCol).forEach(cid => {
    const c = elements[cid];
    const topElev = levels[c.topLevelId || '']?.elevation ?? 3.0;
    const baseElev = levels[c.baseLevelId || '']?.elevation ?? 0;
    const L = Math.max(0.1, topElev - baseElev + (c.topOffset || 0) - (c.baseOffset || 0));
    const w_c = c.properties?.width || 0.20;
    const d_c = c.properties?.depth || 0.20;
    const I = (w_c * d_c * d_c * d_c) / 12;
    memberK[cid] = I / L;
  });

  const solveForCase = (loadType: 'dl' | 'll', loadedBeamId: string | null = null) => {
    const memberFEM: Record<string, { a: number, b: number }> = {};
    const memberM: Record<string, { a: number, b: number }> = {};

    selectedBeams.forEach(b => {
      const n1 = nodes[b.nodeIds[0]];
      const n2 = nodes[b.nodeIds[1]];
      const dx = n2.x - n1.x; const dy = n2.y - n1.y;
      const L = Math.sqrt(dx*dx + dy*dy) / 50;
      
      const w = takedown.beamEquivalentLoads[b.id]?.[loadType] || 0;
      let femA = 0;
      let femB = 0;

      if (loadedBeamId === null || loadedBeamId === b.id) {
        femA = (w * L * L) / 12;
        femB = -(w * L * L) / 12;

        const pls = takedown.beamPointLoads[b.id] || [];
        pls.forEach((pl: any) => {
          const p_val = loadType === 'dl' ? pl.P_dl : pl.P_ll;
          const a = pl.x;
          const b_dist = L - a;
          femA += (p_val * a * b_dist * b_dist) / (L * L);
          femB -= (p_val * a * a * b_dist) / (L * L);
        });

        const sup1 = b.properties?.supportN1 || 'continuous';
        const sup2 = b.properties?.supportN2 || 'continuous';

        if (sup1 === 'free') {
          femA = 0;
          femB = -(w * L * L) / 2;
          pls.forEach((pl: any) => { const p_val = loadType === 'dl' ? pl.P_dl : pl.P_ll; femB -= p_val * (L - pl.x); });
        } else if (sup2 === 'free') {
          femA = (w * L * L) / 2;
          femB = 0;
          pls.forEach((pl: any) => { const p_val = loadType === 'dl' ? pl.P_dl : pl.P_ll; femA += p_val * pl.x; });
        } else if (sup1 === 'pinned' && sup2 === 'pinned') {
          femA = 0; femB = 0;
        } else if (sup1 === 'pinned') {
          femB = femB - femA / 2; femA = 0;
        } else if (sup2 === 'pinned') {
          femA = femA - femB / 2; femB = 0;
        }
      }

      memberFEM[b.id] = { a: femA, b: femB };
      memberM[b.id] = { a: femA, b: femB };
    });

    Object.keys(isRigidCol).forEach(cid => { memberM[cid] = { a: 0, b: 0 }; });

    for (let iter = 0; iter < 50; iter++) {
      Object.entries(joints).forEach(([nid, memberIds]) => {
        if (memberIds.length === 0) return;
        let unbalanced = 0;
        memberIds.forEach(id => {
          const el = elements[id];
          if (el.nodeIds[0] === nid) unbalanced += memberM[id].a;
          if (el.nodeIds[1] === nid) unbalanced += memberM[id].b;
        });

        const totalK = memberIds.reduce((sum, id) => sum + memberK[id], 0);
        if (totalK === 0) return;
        
        memberIds.forEach(id => {
          const el = elements[id];
          const DF = memberK[id] / totalK;
          const distMoment = -unbalanced * DF;
          
          let sup1 = 'continuous';
          let sup2 = 'continuous';
          if (el.type === 'beam') {
            sup1 = el.properties?.supportN1 || 'continuous';
            sup2 = el.properties?.supportN2 || 'continuous';
          } else if (el.type === 'column') {
            sup1 = el.properties?.supportTop || 'fixed';
            sup2 = el.properties?.supportBase || 'fixed';
          }

          if (el.nodeIds[0] === nid && sup1 !== 'pinned' && sup1 !== 'free') {
            memberM[id].a += distMoment;
            if (sup2 !== 'pinned' && sup2 !== 'free') memberM[id].b += distMoment * 0.5;
          } else if (el.nodeIds[1] === nid && sup2 !== 'pinned' && sup2 !== 'free') {
            memberM[id].b += distMoment;
            if (sup1 !== 'pinned' && sup1 !== 'free') memberM[id].a += distMoment * 0.5;
          }
        });
      });
    }

    Object.entries(joints).forEach(([nid, memberIds]) => {
      if (memberIds.length === 1) {
        const id = memberIds[0];
        const el = elements[id];
        if (el.nodeIds[0] === nid && el.properties?.supportN1 !== 'fixed' && el.properties?.supportN2 !== 'free') memberM[id].a = 0;
        if (el.nodeIds[1] === nid && el.properties?.supportN2 !== 'fixed' && el.properties?.supportN1 !== 'free') memberM[id].b = 0;
      }
    });

    return memberM;
  };

  const M_dl = solveForCase('dl');
  const M_ll_all = solveForCase('ll'); // Fallback logic
  const M_ll_patterns = selectedBeams.map(b => ({ loadedBeamId: b.id, moments: solveForCase('ll', b.id) }));

  const result: Record<string, any> = {};
  const columnMoments: Record<string, any> = {};

  const distF = (p1: any, p2: any) => Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));

  selectedBeams.forEach(b => {
    const L = distF(nodes[b.nodeIds[0]], nodes[b.nodeIds[1]]) / 50;
    
    let Tmax_dl = 0;
    let Tmax_ll = 0;
    const uniformTorsion_dl = takedown.beamTorsionalLoads?.[b.id]?.dl || 0;
    const uniformTorsion_ll = takedown.beamTorsionalLoads?.[b.id]?.ll || 0;
    Tmax_dl += (uniformTorsion_dl * L) / 2;
    Tmax_ll += (uniformTorsion_ll * L) / 2;

    if (takedown.beamConnections) {
      takedown.beamConnections.forEach((conn: any) => {
        if (conn.mainBeamId === b.id) {
          const subBeam = elements[conn.subBeamId];
          if (!subBeam) return;
          const subMoment_dl = conn.subBeamNodeIndex === 0 ? M_dl[conn.subBeamId].a : M_dl[conn.subBeamId].b;
          const subMoment_ll = conn.subBeamNodeIndex === 0 ? M_ll_all[conn.subBeamId].a : M_ll_all[conn.subBeamId].b;
          
          const getAngle = (beam: any) => {
            const n1 = nodes[beam.nodeIds[0]];
            const n2 = nodes[beam.nodeIds[1]];
            return Math.atan2(n2.y - n1.y, n2.x - n1.x);
          };
          const angle1 = getAngle(b);
          const angle2 = getAngle(subBeam);
          const diff = Math.abs(angle1 - angle2);
          
          Tmax_dl += Math.abs(subMoment_dl * Math.sin(diff));
          Tmax_ll += Math.abs(subMoment_ll * Math.sin(diff));
        }
      });
    }

    const patterns = M_ll_patterns.map(p => ({
      Ma: -p.moments[b.id].a,
      Mb: p.moments[b.id].b,
      loaded: p.loadedBeamId === b.id
    }));

    result[b.id] = {
      dl: { Ma: -M_dl[b.id].a, Mb: M_dl[b.id].b, Tmax: Tmax_dl },
      ll: { Ma: -M_ll_all[b.id].a, Mb: M_ll_all[b.id].b, Tmax: Tmax_ll },
      ll_patterns: patterns
    };
  });

  Object.keys(isRigidCol).forEach(cid => {
    const col = elements[cid];
    const nid = col.nodeIds[0];
    const colNode = nodes[nid];
    let Mx_dl = 0, My_dl = 0;
    let Mx_ll = 0, My_ll = 0;
    
    const connectedBeams = selectedBeams.filter(b => b.nodeIds.includes(nid));
    connectedBeams.forEach(b => {
      const isStart = b.nodeIds[0] === nid;
      const otherNode = nodes[isStart ? b.nodeIds[1] : b.nodeIds[0]];
      if (!colNode || !otherNode) return;
      
      const dx = otherNode.x - colNode.x;
      const dy = otherNode.y - colNode.y;
      const angle = Math.atan2(dy, dx);
      
      const M_end_dl = isStart ? M_dl[b.id].a : M_dl[b.id].b;
      const M_end_ll = isStart ? M_ll_all[b.id].a : M_ll_all[b.id].b;
      
      Mx_dl += M_end_dl * Math.sin(angle);
      My_dl += M_end_dl * Math.cos(angle);
      Mx_ll += M_end_ll * Math.sin(angle);
      My_ll += M_end_ll * Math.cos(angle);
    });

    columnMoments[cid] = { dl: { Mx: Mx_dl, My: My_dl }, ll: { Mx: Mx_ll, My: My_ll } };
  });

  return { beamMoments: result, columnMoments };
};

// ─── TASK 4: COLUMN P-M INTERACTION DIAGRAM ────────────────────────────────
/**
 * Compute ~20 points of the φP-φM interaction diagram for a tied rectangular column.
 * All inputs in SI-consistent units: b, h (m), fcPrime (ksc), fy (ksc), coverCm (cm).
 * Returns array of { P: kg, M: kg·m } in factored (φ) space.
 */
export const calculateColumnPM = (
  b: number, h: number,
  fcPrime: number, fy: number,
  totalBars: number, barSizeMm: number,
  coverCm: number
): { P: number; M: number }[] => {
  const phi_c = 0.65; // tied column
  const Es = 2040000; // ksc
  const eps_u = 0.003;
  const beta1 = fcPrime <= 280 ? 0.85 : Math.max(0.65, 0.85 - 0.05 * ((fcPrime - 280) / 70));
  // const Ag = b * h; // m²
  const db = barSizeMm / 1000; // m
  // const Abar = Math.PI * db * db / 4; // m² per bar
  // const As_total = totalBars * Abar;
  // const cover_m = coverCm / 100 + 0.009; // cover to bar centroid approx (+9mm half stirrup)
  // const d_prime = cover_m; // dist from compression face to compression steel
  // const d = h - d_prime; // dist to tension steel

  // Distribute bars: half on tension side, half on compression side
  const n_comp = Math.max(2, Math.round(totalBars / 2));
  const n_tens = totalBars - n_comp;
  // const As_comp = n_comp * Abar;
  // const As_tens = n_tens * Abar;

  const pts: { P: number; M: number }[] = [];

  // Pure compression (c = ∞, strain plateau)
  // const P0 = 0.85 * fcPrime * (Ag - As_total) + fy * As_total; // ksc × m² = kg? No — ksc×m²×10000 = kg? Actually ksc = kg/cm². So need consistent units.
  // Work in ksc and cm for this function then convert:
  const b_cm = b * 100, h_cm = h * 100;
  const Ag_cm2 = b_cm * h_cm;
  const Abar_cm2 = Math.PI * (barSizeMm / 2) ** 2 / 10000; // cm²
  const As_total_cm2 = totalBars * Abar_cm2;
  const d_prime_cm = coverCm + 0.9; // cm  
  const d_cm = h_cm - d_prime_cm;
  const As_comp_cm2 = n_comp * Abar_cm2;
  const As_tens_cm2 = n_tens * Abar_cm2;

  // Pure axial capacity
  const phiPmax = phi_c * 0.8 * (0.85 * fcPrime * (Ag_cm2 - As_total_cm2) + fy * As_total_cm2);
  pts.push({ P: phiPmax, M: 0 });

  // Sweep neutral axis c from h_cm (full compression) down to near 0 (pure tension)
  const steps = 20;
  for (let i = 1; i <= steps; i++) {
    const c = h_cm * (1 - (i / steps) * 0.95); // c decreasing
    const a = Math.min(beta1 * c, h_cm);
    const eps_comp = eps_u * (c - d_prime_cm) / c;
    const eps_tens = eps_u * (d_cm - c) / c;
    const fs_comp = Math.max(-fy, Math.min(fy, Es * eps_comp));
    const fs_tens = Math.max(-fy, Math.min(fy, Es * eps_tens));
    const Cc = 0.85 * fcPrime * a * b_cm; // kg
    const Cs = As_comp_cm2 * (fs_comp - 0.85 * fcPrime); // net compression steel
    const Ts = As_tens_cm2 * fs_tens;
    const P = phi_c * (Cc + Cs - Ts);
    const M = phi_c * (Cc * (h_cm / 2 - a / 2) + Cs * (h_cm / 2 - d_prime_cm) + Math.abs(Ts) * (d_cm - h_cm / 2));
    pts.push({ P: Math.max(P, -phi_c * fy * As_total_cm2), M: Math.max(M, 0) });
  }

  // Pure tension
  const phiPt = -phi_c * fy * As_total_cm2;
  pts.push({ P: phiPt, M: 0 });

  return pts;
};

// ─── TASK 8: FOOTING DESIGN ────────────────────────────────────────────────
export const calculateFooting = (params: {
  Pu: number;  // factored axial load, kg
  Mu: number;  // factored moment, kg-m
  fcPrime: number; // ksc
  fy: number;  // ksc
  qa: number;  // allowable soil bearing, kg/m²
  colB: number; colH: number; // column dimensions, m
  coverCm: number; // cm
  rebarSizeMm?: number; rebarSpacingCm?: number; // user rebar
}) => {
  const { Pu, fcPrime, fy, qa, colB, colH, coverCm, rebarSizeMm, rebarSpacingCm } = params;
  const Pservice = Pu / 1.3; // approximate service load
  const A_req = Pservice / qa; // m²
  const B = Math.ceil(Math.sqrt(A_req) * 20) / 20; // round up to 5cm
  const L = B; // square footing

  const t = Math.max(0.35, coverCm / 100 + 0.10 + 0.025); // rough initial thickness
  const d = t - coverCm / 100 - 0.008; // effective depth (m)

  // Net upward pressure
  const q_net = Pu / (B * L); // kg/m²

  // Critical section for bending (face of column)
  const cantilever = (B - colB) / 2; // m
  const Mu_foot = q_net * B * cantilever * cantilever / 2; // kg-m per 1m width × B

  // Required As (per full width B)
  const phi_f = 0.9;
  // const beta1 = fcPrime <= 280 ? 0.85 : Math.max(0.65, 0.85 - 0.05 * ((fcPrime - 280) / 70));
  const Rn = Mu_foot * 10000 / (phi_f * B * 100 * (d * 100) ** 2); // ksc
  const rho_req = (0.85 * fcPrime / fy) * (1 - Math.sqrt(1 - 2 * Rn / (0.85 * fcPrime)));
  const As_req_cm2 = Math.max(rho_req, 0.0018) * B * 100 * d * 100; // cm²

  // User rebar check
  let As_prov_cm2 = 0;
  let phiMn_prov = 0;
  if (rebarSizeMm && rebarSpacingCm) {
    const Abar_cm2 = Math.PI * (rebarSizeMm / 2) ** 2 / 10000;
    const n_bars = Math.floor((B * 100) / rebarSpacingCm) + 1;
    As_prov_cm2 = n_bars * Abar_cm2;
    const a_cm = As_prov_cm2 * fy / (0.85 * fcPrime * B * 100);
    phiMn_prov = phi_f * As_prov_cm2 * fy * (d * 100 - a_cm / 2) / 100; // kg-m
  }

  // Punching shear (two-way)
  const bo = 2 * ((colB + d) + (colH + d)) * 100; // cm
  const Vc_punch = 1.06 * Math.sqrt(fcPrime) * bo * d * 100; // kg
  const Vu_punch = Pu - q_net * (colB + d) * (colH + d); // kg

  // Wide-beam shear (one-way at d from column face)
  const Vc_wide = 0.53 * Math.sqrt(fcPrime) * B * 100 * d * 100; // kg
  const Vu_wide = q_net * B * Math.max(0, cantilever - d); // kg

  return {
    B, L, t,
    As_req_cm2, As_prov_cm2, phiMn_prov, Mu_foot,
    q_net, cantilever,
    punch: { Vu: Vu_punch, phiVc: 0.75 * Vc_punch, ok: Vu_punch <= 0.75 * Vc_punch },
    wideBeam: { Vu: Vu_wide, phiVc: 0.75 * Vc_wide, ok: Vu_wide <= 0.75 * Vc_wide },
    rebarOK: As_prov_cm2 >= As_req_cm2,
  };
};
