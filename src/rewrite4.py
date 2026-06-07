import re

with open('utils/math.ts', 'r', encoding='utf-8') as f:
    content = f.read()

old_code = '''  const loadsFromAbove: Record<string, { P: number, x: number, y: number }[]> = {};
  const sortedLevels = Object.values(levels).sort((a, b) => b.elevation - a.elevation);
  const fallbackLevelId = sortedLevels.length > 0 ? sortedLevels[0].id : 'L1';
  const levelsToProcess = sortedLevels.length > 0 ? sortedLevels : [{ id: fallbackLevelId, name: 'Default', elevation: 3.0 }];

  levelsToProcess.forEach(currentLevel => {
    const currentBeamPointLoads: Record<string, PointLoad[]> = {};
    const currentNodeReactions: Record<string, number> = {};
    const beamEndsAt: Record<string, { beamId: string, nodeIndex: number }[]> = {};

    const levelBeams = Object.values(elements).filter(e => e.type === 'beam' && (e.levelId === currentLevel.id || (!e.levelId && currentLevel.id === fallbackLevelId)));
    
    levelBeams.forEach(e => {
      currentBeamPointLoads[e.id] = [];
      const n1 = nodes[e.nodeIds[0]];
      const n2 = nodes[e.nodeIds[1]];
      if (n1) {
        const k1 = ${Math.round(n1.x)},;
        if (!beamEndsAt[k1]) beamEndsAt[k1] = [];
        beamEndsAt[k1].push({ beamId: e.id, nodeIndex: 0 });
      }
      if (n2) {
        const k2 = ${Math.round(n2.x)},;
        if (!beamEndsAt[k2]) beamEndsAt[k2] = [];
        beamEndsAt[k2].push({ beamId: e.id, nodeIndex: 1 });
      }
      
      const manualPLs = e.properties?.pointLoads || [];
      manualPLs.forEach((mpl: any) => {
        if (mpl.P) currentBeamPointLoads[e.id].push({ P: LOAD_FACTORS.DL * Number(mpl.P), x: Number(mpl.x) });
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
        currentBeamPointLoads[supportingBeam.id].push({ P: load.P, x: distFromStart });
      } else {
        const key = ${Math.round(load.x)},;
        currentNodeReactions[key] = (currentNodeReactions[key] || 0) + load.P;
      }
    });

    let levelNodeReactions = { ...currentNodeReactions };
    const clonePointLoads = (src: Record<string, PointLoad[]>) => {
      const copy: Record<string, PointLoad[]> = {};
      for (const k in src) copy[k] = src[k].map(pl => ({...pl}));
      return copy;
    };
    
    let iterBeamPointLoads = clonePointLoads(currentBeamPointLoads);

    for (let i = 0; i < 5; i++) {
      let nextNodeReactions = { ...currentNodeReactions };
      let nextBeamPointLoads = clonePointLoads(currentBeamPointLoads);

      levelBeams.forEach(beam => {
        const n1 = nodes[beam.nodeIds[0]];
        const n2 = nodes[beam.nodeIds[1]];
        if (!n1 || !n2) return;

        const L = dist(n1, n2) / 50;
        const w_u = beamEquivalentLoads[beam.id] || 0;
        let totalLoadFromWu = w_u * L;
        let R1 = totalLoadFromWu / 2;
        let R2 = totalLoadFromWu / 2;

        const pls = iterBeamPointLoads[beam.id] || [];
        pls.forEach((pl: any) => {
          R1 += pl.P * (L - pl.x) / L;
          R2 += pl.P * pl.x / L;
        });

        if (beam.properties?.supportN1 === 'free') {
          R2 += R1;
          R1 = 0;
        } else if (beam.properties?.supportN2 === 'free') {
          R1 += R2;
          R2 = 0;
        }

        const addReact = (px: number, py: number, R: number) => {
          const key = ${Math.round(px)},;
          nextNodeReactions[key] = (nextNodeReactions[key] || 0) + R;
        };
        addReact(n1.x, n1.y, R1);
        addReact(n2.x, n2.y, R2);
      });

      Object.entries(nextNodeReactions).forEach(([coord, R]) => {
        if (R < 0.1) return;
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
            nextBeamPointLoads[supportingBeam.id].push({ P: R, x: distFromStart });
            
            if (i === 0) { // Only record direct connections once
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
             // Add torque = pl.P * eccentricity. Distribute as equivalent Tu for display.
             beamTorsionalLoads[beamId] += (pl.P * eccentricity) / L;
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
        const colSw = width * depth * colHeight * CONFIG.CONCRETE_DENSITY;
        
        const selfWeight = LOAD_FACTORS.DL * colSw;
        columnLoads[col.id] = (columnLoads[col.id] || 0) + R + selfWeight;
        
        const baseLvlId = col.baseLevelId || '';
        if (baseLvlId) {
          if (!loadsFromAbove[baseLvlId]) loadsFromAbove[baseLvlId] = [];
          loadsFromAbove[baseLvlId].push({ P: columnLoads[col.id], x: cx, y: cy });
        }
      }
    });
  });'''

new_code = '''  const loadsFromAbove: Record<string, { P_dl: number, P_ll: number, x: number, y: number }[]> = {};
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
        const k1 = ${Math.round(n1.x)},;
        if (!beamEndsAt[k1]) beamEndsAt[k1] = [];
        beamEndsAt[k1].push({ beamId: e.id, nodeIndex: 0 });
      }
      if (n2) {
        const k2 = ${Math.round(n2.x)},;
        if (!beamEndsAt[k2]) beamEndsAt[k2] = [];
        beamEndsAt[k2].push({ beamId: e.id, nodeIndex: 1 });
      }
      
      const manualPLs = e.properties?.pointLoads || [];
      manualPLs.forEach((mpl: any) => {
        if (mpl.P) currentBeamPointLoads[e.id].push({ P_dl: Number(mpl.P), P_ll: 0, x: Number(mpl.x) }); // Assuming manual point loads are DL for now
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
        const key = ${Math.round(load.x)},;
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

        const addReact = (px: number, py: number, R_dl: number, R_ll: number) => {
          const key = ${Math.round(px)},;
          const prev = nextNodeReactions[key] || { dl: 0, ll: 0 };
          nextNodeReactions[key] = { dl: prev.dl + R_dl, ll: prev.ll + R_ll };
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
            
            if (i === 0) { // Only record direct connections once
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
        const colSw = width * depth * colHeight * CONFIG.CONCRETE_DENSITY;
        
        const selfWeight_dl = colSw; // Unfactored
        const prev = columnLoads[col.id] || { dl: 0, ll: 0 };
        columnLoads[col.id] = { dl: prev.dl + R.dl + selfWeight_dl, ll: prev.ll + R.ll };
        
        const baseLvlId = col.baseLevelId || '';
        if (baseLvlId) {
          if (!loadsFromAbove[baseLvlId]) loadsFromAbove[baseLvlId] = [];
          loadsFromAbove[baseLvlId].push({ P_dl: columnLoads[col.id].dl, P_ll: columnLoads[col.id].ll, x: cx, y: cy });
        }
      }
    });
  });'''
content = content.replace(old_code, new_code)

with open('utils/math.ts', 'w', encoding='utf-8') as f:
    f.write(content)
print("Rewrite step 4 done.")
