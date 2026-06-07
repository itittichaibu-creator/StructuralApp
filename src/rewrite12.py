import re

with open('components/BeamHUD.tsx', 'r', encoding='utf-8') as f:
    beam = f.read()

beam = beam.replace("Math.abs(M_A) > 1 || Math.abs(M_B) > 1", "Math.abs(M_A_dl) > 1 || Math.abs(M_B_dl) > 1")
beam = beam.replace("{w_u > 0 &&", "{(w_dl > 0 || w_ll > 0) &&")
beam = beam.replace("w_u = {w_u.toFixed(0)}", "w_d={w_dl.toFixed(0)} w_l={w_ll.toFixed(0)}")
beam = beam.replace("const fcPrime = beam.properties?.fcPrime ?? 240;\n  const fy = beam.properties?.fy ?? 4000;\n  const fyStirrup = beam.properties?.fyStirrup ?? 2400;\n", "")
beam = beam.replace("fcPrime, fy, fyStirrup", "")

with open('components/BeamHUD.tsx', 'w', encoding='utf-8') as f:
    f.write(beam)


with open('components/Canvas2D.tsx', 'r', encoding='utf-8') as f:
    c2 = f.read()

old_canvas2_slab = '''                <text x={cx} y={cy} fill="#4f46e5" fontSize={8} textAnchor="middle" opacity={0.8}>
                  {slabData.distribution}
                </text>
                <text x={cx} y={cy + 10} fill="#4f46e5" fontSize={8} textAnchor="middle" opacity={0.8}>
                  wu: {slabData.w_u?.toFixed(0)}
                </text>'''
new_canvas2_slab = '''                <text x={cx} y={cy} fill="#4f46e5" fontSize={8} textAnchor="middle" opacity={0.8}>
                  {slabData.distribution}
                </text>
                <text x={cx} y={cy + 10} fill="#4f46e5" fontSize={8} textAnchor="middle" opacity={0.8}>
                  wd: {slabData.w_dl?.toFixed(0)} wl: {slabData.w_ll?.toFixed(0)}
                </text>'''
c2 = c2.replace(old_canvas2_slab, new_canvas2_slab)

old_canvas2_col = '''                  <text x={px + 10} y={py + 5} fill="#b91c1c" fontSize={8} opacity={0.8}>
                    P: {takedown.columnLoads[el.id]?.toFixed(0) || 0}
                  </text>'''
new_canvas2_col = '''                  <text x={px + 10} y={py + 5} fill="#b91c1c" fontSize={8} opacity={0.8}>
                    P: {((takedown.columnLoads[el.id]?.dl || 0) + (takedown.columnLoads[el.id]?.ll || 0)).toFixed(0)}
                  </text>'''
c2 = c2.replace(old_canvas2_col, new_canvas2_col)

# The slabData type error is from casting. We will just remove the explicit type casting if it exists.
c2 = re.sub(r'as \{ distribution: "2-way" \| "1-way"; Mx_pos: number; Mx_neg: number; My_pos: number; My_neg: number; Mxy\?: number \| undefined; w_u: number; Lx: number; Ly: number; \}', 'as any', c2)

with open('components/Canvas2D.tsx', 'w', encoding='utf-8') as f:
    f.write(c2)

with open('components/Canvas3D.tsx', 'r', encoding='utf-8') as f:
    c3 = f.read()

c3 = re.sub(r'as \{ distribution: "2-way" \| "1-way"; Mx_pos: number; Mx_neg: number; My_pos: number; My_neg: number; Mxy\?: number \| undefined; w_u: number; Lx: number; Ly: number; \}', 'as any', c3)

with open('components/Canvas3D.tsx', 'w', encoding='utf-8') as f:
    f.write(c3)

with open('components/ReportModal.tsx', 'r', encoding='utf-8') as f:
    rm = f.read()
    
old_rm_calc = '''      const localDiagrams = calculateBeamDiagrams(localN1, localN2, takedown.beamEquivalentLoads[beam.id] || 0, takedown.beamPointLoads[beam.id] || [], 1, moments.beamMoments[beam.id]?.Ma || 0, moments.beamMoments[beam.id]?.Mb || 0, beam);'''
new_rm_calc = '''      const w_dl = takedown.beamEquivalentLoads[beam.id]?.dl || 0;
      const w_ll = takedown.beamEquivalentLoads[beam.id]?.ll || 0;
      const M_A_dl = moments.beamMoments[beam.id]?.dl?.Ma || 0;
      const M_B_dl = moments.beamMoments[beam.id]?.dl?.Mb || 0;
      const M_A_ll = moments.beamMoments[beam.id]?.ll?.Ma || 0;
      const M_B_ll = moments.beamMoments[beam.id]?.ll?.Mb || 0;
      const localDiagrams = calculateBeamDiagrams(localN1, localN2, w_dl, w_ll, takedown.beamPointLoads[beam.id] || [], 1, M_A_dl, M_B_dl, M_A_ll, M_B_ll, beam);'''
rm = rm.replace(old_rm_calc, new_rm_calc)

old_rm_col = '''                      <td className="p-2 border">{takedown.columnLoads[col.id]?.toFixed(2) || '0.00'}</td>
                      <td className="p-2 border">{moments.columnMoments[col.id]?.Mx?.toFixed(2) || '0.00'}</td>
                      <td className="p-2 border">{moments.columnMoments[col.id]?.My?.toFixed(2) || '0.00'}</td>'''
new_rm_col = '''                      <td className="p-2 border">{((takedown.columnLoads[col.id]?.dl || 0) + (takedown.columnLoads[col.id]?.ll || 0)).toFixed(2)}</td>
                      <td className="p-2 border">{((moments.columnMoments[col.id]?.dl?.Mx || 0) + (moments.columnMoments[col.id]?.ll?.Mx || 0)).toFixed(2)}</td>
                      <td className="p-2 border">{((moments.columnMoments[col.id]?.dl?.My || 0) + (moments.columnMoments[col.id]?.ll?.My || 0)).toFixed(2)}</td>'''
rm = rm.replace(old_rm_col, new_rm_col)

with open('components/ReportModal.tsx', 'w', encoding='utf-8') as f:
    f.write(rm)

print("Rewrite 12 done.")
