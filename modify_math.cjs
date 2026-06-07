const fs = require('fs');

let content = fs.readFileSync('src/utils/math.ts', 'utf8');

// Find the function to replace
const startIndex = content.indexOf('export const calculateContinuousMoments = (');
if (startIndex === -1) {
  console.error("Function not found");
  process.exit(1);
}
// Find the end of the function. We know it ends with "  return result;\n};\n"
const endIndex = content.indexOf('  return result;\n};\n', startIndex) + '  return result;\n};\n'.length;

const newFunction = `export const calculateContinuousMoments = (
  nodes: Record<string, any>,
  elements: Record<string, any>,
  takedown: any,
  selectedIds: string[],
  levels: Record<string, any> = {}
): { beamMoments: Record<string, { Ma: number, Mb: number }>; columnMoments: Record<string, number> } => {
  const result: Record<string, { Ma: number, Mb: number }> = {};
  const columnMoments: Record<string, number> = {};
  const selectedBeams = selectedIds.map(id => elements[id]).filter(e => e?.type === 'beam');
  if (selectedBeams.length < 2) return { beamMoments: result, columnMoments };

  const joints: Record<string, string[]> = {};
  const isRigidCol: Record<string, boolean> = {};

  selectedBeams.forEach(b => {
    b.nodeIds.forEach((nid: string) => {
      if (!joints[nid]) joints[nid] = [];
      joints[nid].push(b.id);
    });
  });

  // Attach rigid columns to joints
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

  const memberFEM: Record<string, { a: number, b: number }> = {};
  const memberM: Record<string, { a: number, b: number }> = {};
  const memberK: Record<string, number> = {};

  selectedBeams.forEach(b => {
    const n1 = nodes[b.nodeIds[0]];
    const n2 = nodes[b.nodeIds[1]];
    const dx = n2.x - n1.x; const dy = n2.y - n1.y;
    const L = Math.sqrt(dx*dx + dy*dy) / 50;
    
    const w_b = b.properties?.width || 0.20;
    const d_b = b.properties?.depth || 0.40;
    const I = (w_b * d_b * d_b * d_b) / 12;
    memberK[b.id] = I / L;
    
    const w = takedown.beamEquivalentLoads[b.id] || 0;
    let femA = (w * L * L) / 12;
    let femB = -(w * L * L) / 12;

    const pls = takedown.beamPointLoads[b.id] || [];
    pls.forEach((pl: any) => {
      const a = pl.x;
      const b_dist = L - a;
      femA += (pl.P * a * b_dist * b_dist) / (L * L);
      femB -= (pl.P * a * a * b_dist) / (L * L);
    });

    memberFEM[b.id] = { a: femA, b: femB };
    memberM[b.id] = { a: femA, b: femB };
  });

  Object.keys(isRigidCol).forEach(cid => {
    const c = elements[cid];
    const topElev = levels[c.topLevelId || '']?.elevation ?? 3.0;
    const baseElev = levels[c.baseLevelId || '']?.elevation ?? 0;
    const L = Math.max(0.1, topElev - baseElev + (c.topOffset || 0) - (c.baseOffset || 0));
    
    const w_c = c.properties?.width || 0.20;
    const d_c = c.properties?.depth || 0.20;
    // Bending around major axis (depth)
    const I = (w_c * d_c * d_c * d_c) / 12;
    memberK[cid] = I / L;
    memberM[cid] = { a: 0, b: 0 }; // no initial moment
  });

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
      
      memberIds.forEach(id => {
        const el = elements[id];
        const DF = memberK[id] / totalK;
        const distMoment = -unbalanced * DF;
        
        if (el.nodeIds[0] === nid) {
          memberM[id].a += distMoment;
          memberM[id].b += distMoment * 0.5; // Carry over
        } else if (el.nodeIds[1] === nid) {
          memberM[id].b += distMoment;
          memberM[id].a += distMoment * 0.5; // Carry over
        }
      });
    });
  }

  // Exterior joints pinned ends
  Object.entries(joints).forEach(([nid, memberIds]) => {
    // If only one member connects, it's pinned.
    // Wait, if 1 beam and 1 column connect, it's a corner joint. It should distribute.
    // So only if total member = 1, it's pinned.
    if (memberIds.length === 1) {
      const id = memberIds[0];
      const el = elements[id];
      if (el.nodeIds[0] === nid) memberM[id].a = 0;
      if (el.nodeIds[1] === nid) memberM[id].b = 0;
    }
  });

  selectedBeams.forEach(b => {
    result[b.id] = {
      Ma: -memberM[b.id].a,
      Mb: memberM[b.id].b
    };
  });

  Object.keys(isRigidCol).forEach(cid => {
    // Node[0] is the top of the column
    columnMoments[cid] = -memberM[cid].a;
  });

  return { beamMoments: result, columnMoments };
};
`;

content = content.substring(0, startIndex) + newFunction + content.substring(endIndex);
fs.writeFileSync('src/utils/math.ts', content);
console.log("math.ts updated successfully");
