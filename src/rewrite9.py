import re

with open('components/Canvas2D.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Fix w_u display on canvas for slabs
old_canvas_slab = '''                <text x={cx} y={cy} fill="#4f46e5" fontSize={8} textAnchor="middle" opacity={0.8}>
                  {slabData.distribution}
                </text>
                <text x={cx} y={cy + 10} fill="#4f46e5" fontSize={8} textAnchor="middle" opacity={0.8}>
                  wu: {slabData.w_u?.toFixed(0)}
                </text>'''
new_canvas_slab = '''                <text x={cx} y={cy} fill="#4f46e5" fontSize={8} textAnchor="middle" opacity={0.8}>
                  {slabData.distribution}
                </text>
                <text x={cx} y={cy + 10} fill="#4f46e5" fontSize={8} textAnchor="middle" opacity={0.8}>
                  wd: {slabData.w_dl?.toFixed(0)} wl: {slabData.w_ll?.toFixed(0)}
                </text>'''
content = content.replace(old_canvas_slab, new_canvas_slab)

old_canvas_col = '''                  <text x={px + 10} y={py + 5} fill="#b91c1c" fontSize={8} opacity={0.8}>
                    P: {takedown.columnLoads[el.id]?.toFixed(0) || 0}
                  </text>'''
new_canvas_col = '''                  <text x={px + 10} y={py + 5} fill="#b91c1c" fontSize={8} opacity={0.8}>
                    P: {((takedown.columnLoads[el.id]?.dl || 0) + (takedown.columnLoads[el.id]?.ll || 0)).toFixed(0)}
                  </text>'''
content = content.replace(old_canvas_col, new_canvas_col)

with open('components/Canvas2D.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
print("Rewrite Canvas2D done.")
