import re

with open('utils/math.ts', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace Beam Equivalent Loads Initialization
old_init_beams = '''  // 1. Initialize Beam Equivalent Loads from Self-Weight
  Object.values(elements).forEach(beam => {
    if (beam.type === 'beam') {
      const dl = beam.properties?.dl || 0;
      const ll = beam.properties?.ll || 0;
      const width = beam.properties?.width || 0.20;
      const depth = beam.properties?.depth || 0.40;
      const sw = width * depth * CONFIG.CONCRETE_DENSITY; // Concrete self-weight kg/m
      beamEquivalentLoads[beam.id] = (LOAD_FACTORS.DL * (dl + sw)) + (LOAD_FACTORS.LL * ll);
      beamTorsionalLoads[beam.id] = 0;
    }
  });'''
new_init_beams = '''  // 1. Initialize Beam Equivalent Loads from Self-Weight
  Object.values(elements).forEach(beam => {
    if (beam.type === 'beam') {
      const dl = beam.properties?.dl || 0;
      const ll = beam.properties?.ll || 0;
      const width = beam.properties?.width || 0.20;
      const depth = beam.properties?.depth || 0.40;
      const sw = width * depth * CONFIG.CONCRETE_DENSITY; // Concrete self-weight kg/m
      beamEquivalentLoads[beam.id] = { dl: dl + sw, ll };
      beamTorsionalLoads[beam.id] = { dl: 0, ll: 0 };
    }
  });'''
content = content.replace(old_init_beams, new_init_beams)

# Replace Slab load calculation
old_slab_vars = '''      const width = (maxX - minX) / 50;
      const height = (maxY - minY) / 50;
      const dl = slab.properties?.dl || 0;
      const ll = slab.properties?.ll || 0;
      const thickness = slab.properties?.thickness || 0.15;
      const sw = thickness * CONFIG.CONCRETE_DENSITY; // Concrete self-weight kg/m2
      const w_u = (LOAD_FACTORS.DL * (dl + sw)) + (LOAD_FACTORS.LL * ll);
      const totalForce = w_u * width * height;
      const supportCount = supportedEdges.filter(Boolean).length;

      const addLoadToEdge = (p1: Point, p2: Point, loadPercent: number) => {
        if (loadPercent <= 0) return;
        const force = totalForce * loadPercent;
        Object.values(elements).forEach(beam => {
          if (beam.type !== 'beam') return;
          const bn1 = nodes[beam.nodeIds[0]];
          const bn2 = nodes[beam.nodeIds[1]];
          if (bn1 && bn2 && isPointOnSegment(p1, bn1, bn2) && isPointOnSegment(p2, bn1, bn2)) {
            const length = dist(bn1, bn2) / 50;
            const w_line = force / length;
            beamEquivalentLoads[beam.id] += w_line;
            
            // Torsion from eccentricity (baseOffset)
            const eccentricity = Math.abs(beam.properties?.baseOffset || 0);
            if (eccentricity > 0) {
              beamTorsionalLoads[beam.id] += w_line * eccentricity;
            }
          }
        });
      };'''
new_slab_vars = '''      const width = (maxX - minX) / 50;
      const height = (maxY - minY) / 50;
      const dl = slab.properties?.dl || 0;
      const ll = slab.properties?.ll || 0;
      const thickness = slab.properties?.thickness || 0.15;
      const sw = thickness * CONFIG.CONCRETE_DENSITY; // Concrete self-weight kg/m2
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
      };'''
content = content.replace(old_slab_vars, new_slab_vars)

with open('utils/math.ts', 'w', encoding='utf-8') as f:
    f.write(content)
print("Rewrite step 2 done.")
