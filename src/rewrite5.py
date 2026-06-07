import re

with open('utils/math.ts', 'r', encoding='utf-8') as f:
    content = f.read()

# Define the start and end of calculateContinuousMoments
start_idx = content.find("export const calculateContinuousMoments = (")
end_idx = content.find("export const calculateBeamDiagrams = (")

if start_idx == -1 or end_idx == -1:
    print("Could not find functions")
    exit(1)

new_code = '''export const calculateContinuousMoments = (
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

  const solveForCase = (loadType: 'dl' | 'll') => {
    const memberFEM: Record<string, { a: number, b: number }> = {};
    const memberM: Record<string, { a: number, b: number }> = {};

    selectedBeams.forEach(b => {
      const n1 = nodes[b.nodeIds[0]];
      const n2 = nodes[b.nodeIds[1]];
      const dx = n2.x - n1.x; const dy = n2.y - n1.y;
      const L = Math.sqrt(dx*dx + dy*dy) / 50;
      
      const w = takedown.beamEquivalentLoads[b.id]?.[loadType] || 0;
      let femA = (w * L * L) / 12;
      let femB = -(w * L * L) / 12;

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
  const M_ll = solveForCase('ll');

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
          const subMoment_ll = conn.subBeamNodeIndex === 0 ? M_ll[conn.subBeamId].a : M_ll[conn.subBeamId].b;
          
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

    result[b.id] = {
      dl: { Ma: -M_dl[b.id].a, Mb: M_dl[b.id].b, Tmax: Tmax_dl },
      ll: { Ma: -M_ll[b.id].a, Mb: M_ll[b.id].b, Tmax: Tmax_ll }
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
      const M_end_ll = isStart ? M_ll[b.id].a : M_ll[b.id].b;
      
      Mx_dl += M_end_dl * Math.sin(angle);
      My_dl += M_end_dl * Math.cos(angle);
      Mx_ll += M_end_ll * Math.sin(angle);
      My_ll += M_end_ll * Math.cos(angle);
    });

    columnMoments[cid] = { dl: { Mx: Mx_dl, My: My_dl }, ll: { Mx: Mx_ll, My: My_ll } };
  });

  return { beamMoments: result, columnMoments };
};
'''

content = content[:start_idx] + new_code + content[end_idx:]

with open('utils/math.ts', 'w', encoding='utf-8') as f:
    f.write(content)
print("Rewrite step 5 done.")
