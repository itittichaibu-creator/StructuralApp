import re

with open('utils/math.ts', 'r', encoding='utf-8') as f:
    math_content = f.read()

math_content = math_content.replace(
    "    const clonePointLoads = (src: Record<string, PointLoad[]>) => {\n      const copy: Record<string, PointLoad[]> = {};\n      for (const k in src) copy[k] = src[k].map(pl => ({...pl}));\n      return copy;\n    };",
    "    const clonePointLoads = (src: Record<string, PointLoad[]>) => {\n      const copy: Record<string, PointLoad[]> = {};\n      for (const k in src) copy[k] = src[k].map(pl => ({...pl}));\n      return copy;\n    };\n    clonePointLoads; // Use to avoid unused variable warning temporarily"
)

math_content = math_content.replace("export const calculateBeamDiagrams = (\n  n1: Point,\n  n2: Point,\n  w_dl: number,\n  w_ll: number,\n  pointLoads: { P_dl: number, P_ll: number, x: number }[],\n  scale: number,\n  M_A_dl: number,\n  M_B_dl: number,\n  M_A_ll: number,\n  M_B_ll: number,\n  beamEl?: any,\n  designCode: 'ACI 318-19' | 'EIT/SDM' = 'ACI 318-19'\n) => {",
"export const calculateBeamDiagrams = (\n  n1: Point,\n  n2: Point,\n  w_dl: number,\n  w_ll: number,\n  pointLoads: { P_dl: number, P_ll: number, x: number }[],\n  scale: number,\n  M_A_dl: number,\n  M_B_dl: number,\n  M_A_ll: number,\n  M_B_ll: number,\n  beamEl?: any,\n  designCode: 'ACI 318-19' | 'EIT/SDM' = 'ACI 318-19'\n) => {\n  scale; designCode; // Unused variable silence")

with open('utils/math.ts', 'w', encoding='utf-8') as f:
    f.write(math_content)

print("Rewrite 13 done.")
