import re

with open('components/ReportModal.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# ReportModal changes
old_report_takedown = '''                      <td className="p-2 border">{takedown.columnLoads[col.id]?.toFixed(2) || '0.00'}</td>
                      <td className="p-2 border">{moments.columnMoments[col.id]?.Mx?.toFixed(2) || '0.00'}</td>
                      <td className="p-2 border">{moments.columnMoments[col.id]?.My?.toFixed(2) || '0.00'}</td>'''
new_report_takedown = '''                      <td className="p-2 border">{((takedown.columnLoads[col.id]?.dl || 0) + (takedown.columnLoads[col.id]?.ll || 0)).toFixed(2)}</td>
                      <td className="p-2 border">{((moments.columnMoments[col.id]?.dl?.Mx || 0) + (moments.columnMoments[col.id]?.ll?.Mx || 0)).toFixed(2)}</td>
                      <td className="p-2 border">{((moments.columnMoments[col.id]?.dl?.My || 0) + (moments.columnMoments[col.id]?.ll?.My || 0)).toFixed(2)}</td>'''
content = content.replace(old_report_takedown, new_report_takedown)

old_report_calc = '''      const localN1 = { x: 0, y: 0 };
      const localN2 = { x: length * 50, y: 0 }; 
      const localDiagrams = calculateBeamDiagrams(localN1, localN2, takedown.beamEquivalentLoads[beam.id] || 0, takedown.beamPointLoads[beam.id] || [], 1, moments.beamMoments[beam.id]?.Ma || 0, moments.beamMoments[beam.id]?.Mb || 0, beam);'''
new_report_calc = '''      const localN1 = { x: 0, y: 0 };
      const localN2 = { x: length * 50, y: 0 };
      const w_dl = takedown.beamEquivalentLoads[beam.id]?.dl || 0;
      const w_ll = takedown.beamEquivalentLoads[beam.id]?.ll || 0;
      const M_A_dl = moments.beamMoments[beam.id]?.dl?.Ma || 0;
      const M_B_dl = moments.beamMoments[beam.id]?.dl?.Mb || 0;
      const M_A_ll = moments.beamMoments[beam.id]?.ll?.Ma || 0;
      const M_B_ll = moments.beamMoments[beam.id]?.ll?.Mb || 0;
      const localDiagrams = calculateBeamDiagrams(localN1, localN2, w_dl, w_ll, takedown.beamPointLoads[beam.id] || [], 1, M_A_dl, M_B_dl, M_A_ll, M_B_ll, beam);'''
content = content.replace(old_report_calc, new_report_calc)

old_report_slab = '''                      <td className="p-2 border">{slabData.w_u?.toFixed(2)}</td>
                      <td className="p-2 border">{slabData.Mx_pos?.toFixed(2)}</td>
                      <td className="p-2 border">{slabData.Mx_neg?.toFixed(2)}</td>
                      <td className="p-2 border">{slabData.My_pos?.toFixed(2)}</td>
                      <td className="p-2 border">{slabData.My_neg?.toFixed(2)}</td>'''
new_report_slab = '''                      <td className="p-2 border">{((slabData.w_dl || 0) + (slabData.w_ll || 0)).toFixed(2)}</td>
                      <td className="p-2 border">{((slabData.Mx_pos_dl || 0) + (slabData.Mx_pos_ll || 0)).toFixed(2)}</td>
                      <td className="p-2 border">{((slabData.Mx_neg_dl || 0) + (slabData.Mx_neg_ll || 0)).toFixed(2)}</td>
                      <td className="p-2 border">{((slabData.My_pos_dl || 0) + (slabData.My_pos_ll || 0)).toFixed(2)}</td>
                      <td className="p-2 border">{((slabData.My_neg_dl || 0) + (slabData.My_neg_ll || 0)).toFixed(2)}</td>'''
content = content.replace(old_report_slab, new_report_slab)

with open('components/ReportModal.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

# math.worker.ts changes
with open('workers/math.worker.ts', 'r', encoding='utf-8') as f:
    worker = f.read()

worker = worker.replace(
    "const result = calculateContinuousMoments(nodes, elements, takedownResult, selectedIds, levels);",
    "const result = calculateContinuousMoments(nodes, elements, takedownResult, selectedIds, levels);"
)
with open('workers/math.worker.ts', 'w', encoding='utf-8') as f:
    f.write(worker)

print("Rewrite ReportModal and Worker done.")
