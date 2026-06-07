import re

with open('components/Canvas3D.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Canvas3D.tsx changes
old_col_m = '''        const colM = moments.columnMoments[el.id] || { Mx: 0, My: 0 };
        const M = Math.sqrt(colM.Mx * colM.Mx + colM.My * colM.My);'''
new_col_m = '''        const colM_dl = moments.columnMoments[el.id]?.dl || { Mx: 0, My: 0 };
        const colM_ll = moments.columnMoments[el.id]?.ll || { Mx: 0, My: 0 };
        const Mx = 1.2 * colM_dl.Mx + 1.6 * colM_ll.Mx;
        const My = 1.2 * colM_dl.My + 1.6 * colM_ll.My;
        const M = Math.sqrt(Mx * Mx + My * My);'''
content = content.replace(old_col_m, new_col_m)

old_slab_hud = '''                    wu: {takedownData.slabData[hoveredElement.id]?.w_u?.toFixed(0)} kg/m²
                  </div>
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>Mx+: {takedownData.slabData[hoveredElement.id]?.Mx_pos?.toFixed(0)}</span>
                    <span>Mx-: {takedownData.slabData[hoveredElement.id]?.Mx_neg?.toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>My+: {takedownData.slabData[hoveredElement.id]?.My_pos?.toFixed(0)}</span>
                    <span>My-: {takedownData.slabData[hoveredElement.id]?.My_neg?.toFixed(0)}</span>
                  </div>'''
new_slab_hud = '''                    wd: {takedownData.slabData[hoveredElement.id]?.w_dl?.toFixed(0)} kg/m² | wl: {takedownData.slabData[hoveredElement.id]?.w_ll?.toFixed(0)} kg/m²
                  </div>
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>Mx+: {((takedownData.slabData[hoveredElement.id]?.Mx_pos_dl || 0) + (takedownData.slabData[hoveredElement.id]?.Mx_pos_ll || 0)).toFixed(0)}</span>
                    <span>Mx-: {((takedownData.slabData[hoveredElement.id]?.Mx_neg_dl || 0) + (takedownData.slabData[hoveredElement.id]?.Mx_neg_ll || 0)).toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>My+: {((takedownData.slabData[hoveredElement.id]?.My_pos_dl || 0) + (takedownData.slabData[hoveredElement.id]?.My_pos_ll || 0)).toFixed(0)}</span>
                    <span>My-: {((takedownData.slabData[hoveredElement.id]?.My_neg_dl || 0) + (takedownData.slabData[hoveredElement.id]?.My_neg_ll || 0)).toFixed(0)}</span>
                  </div>'''
content = content.replace(old_slab_hud, new_slab_hud)

old_col_hud = '''                    P: {takedownData.columnLoads[hoveredElement.id]?.toFixed(0) || 0} kg
                  </div>'''
new_col_hud = '''                    P: {((takedownData.columnLoads[hoveredElement.id]?.dl || 0) + (takedownData.columnLoads[hoveredElement.id]?.ll || 0)).toFixed(0)} kg
                  </div>'''
content = content.replace(old_col_hud, new_col_hud)

with open('components/Canvas3D.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
print("Rewrite Canvas3D done.")
