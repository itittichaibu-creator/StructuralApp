import re

with open('components/ColumnHUD.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

old_vars = '''  const P_u = takedown.columnLoads[column.id] || 0;
  const colM = continuousMoments[column.id] || { Mx: 0, My: 0 };
  const Mx_u = Math.abs(colM.Mx);
  const My_u = Math.abs(colM.My);'''

new_vars = '''  const P_dl = takedown.columnLoads[column.id]?.dl || 0;
  const P_ll = takedown.columnLoads[column.id]?.ll || 0;
  const Mx_dl = continuousMoments[column.id]?.dl?.Mx || 0;
  const My_dl = continuousMoments[column.id]?.dl?.My || 0;
  const Mx_ll = continuousMoments[column.id]?.ll?.Mx || 0;
  const My_ll = continuousMoments[column.id]?.ll?.My || 0;
  
  // ACI Envelope (1.2D + 1.6L or 1.4D)
  const comb1 = { p: 1.4 * P_dl, mx: 1.4 * Mx_dl, my: 1.4 * My_dl };
  const comb2 = { p: 1.2 * P_dl + 1.6 * P_ll, mx: 1.2 * Mx_dl + 1.6 * Mx_ll, my: 1.2 * My_dl + 1.6 * My_ll };
  
  const P_u = Math.max(comb1.p, comb2.p);
  const Mx_u = Math.max(Math.abs(comb1.mx), Math.abs(comb2.mx));
  const My_u = Math.max(Math.abs(comb1.my), Math.abs(comb2.my));'''

content = content.replace(old_vars, new_vars)

old_hud = '''      <div className="bg-white/90 p-2 rounded shadow text-sm flex flex-col gap-1 w-32 border border-gray-200">
        <div className="font-bold text-gray-800 border-b pb-1">Col {column.id} HUD</div>
        <div className="flex justify-between"><span>Pu:</span><span className="font-semibold text-red-600">{P_u.toFixed(0)} kg</span></div>
        <div className="flex justify-between"><span>Mux:</span><span className="font-semibold text-blue-600">{Mx_u.toFixed(0)} kg-m</span></div>
        <div className="flex justify-between"><span>Muy:</span><span className="font-semibold text-blue-600">{My_u.toFixed(0)} kg-m</span></div>
        <div className="border-t my-1"></div>
        <div className="flex justify-between"><span>As:</span><span className="font-semibold text-gray-800">{As_req.toFixed(2)} cm?</span></div>
        <div className="flex justify-between text-xs"><span>(%?):</span><span className="font-semibold text-gray-500">{(rho * 100).toFixed(2)}%</span></div>
      </div>'''

new_hud = '''      <div className="bg-white/90 p-2 rounded shadow text-sm flex flex-col gap-1 w-36 border border-gray-200">
        <div className="font-bold text-gray-800 border-b pb-1">Col {column.id} Env</div>
        <div className="flex justify-between"><span>Env Pu:</span><span className="font-semibold text-red-600">{P_u.toFixed(0)} kg</span></div>
        <div className="flex justify-between"><span>Env Mux:</span><span className="font-semibold text-blue-600">{Mx_u.toFixed(0)} kg-m</span></div>
        <div className="flex justify-between"><span>Env Muy:</span><span className="font-semibold text-blue-600">{My_u.toFixed(0)} kg-m</span></div>
        <div className="border-t my-1"></div>
        <div className="flex justify-between"><span>As_req:</span><span className="font-semibold text-gray-800">{As_req.toFixed(2)} cm?</span></div>
        <div className="flex justify-between text-xs"><span>(%?):</span><span className="font-semibold text-gray-500">{(rho * 100).toFixed(2)}%</span></div>
      </div>'''

content = content.replace(old_hud, new_hud)

with open('components/ColumnHUD.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
print("Rewrite ColumnHUD done.")
