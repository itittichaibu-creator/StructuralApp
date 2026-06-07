import re

with open('utils/math.ts', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update interfaces
content = re.sub(
    r'export interface PointLoad \{[\s\S]*?\}',
    '''export interface PointLoad {
  P_dl: number;
  P_ll: number;
  x: number; // distance from start node n1 in meters
}''', content, count=1)

content = re.sub(
    r'export interface SlabTakedownData \{[\s\S]*?\}',
    '''export interface SlabTakedownData {
  distribution: '1-way' | '2-way';
  Mx_pos_dl: number;
  Mx_pos_ll: number;
  Mx_neg_dl: number;
  Mx_neg_ll: number;
  My_pos_dl: number;
  My_pos_ll: number;
  My_neg_dl: number;
  My_neg_ll: number;
  w_dl: number;
  w_ll: number;
  Lx: number;
  Ly: number;
}''', content, count=1)

content = re.sub(
    r'export interface TakedownResult \{[\s\S]*?\}',
    '''export interface TakedownResult {
  columnLoads: Record<string, { dl: number, ll: number }>;
  beamEquivalentLoads: Record<string, { dl: number, ll: number }>;
  beamTorsionalLoads: Record<string, { dl: number, ll: number }>;
  beamPointLoads: Record<string, PointLoad[]>;
  slabSupportedEdges: Record<string, boolean[]>;
  slabData: Record<string, SlabTakedownData>;
  beamConnections: { mainBeamId: string, subBeamId: string, subBeamNodeIndex: number, x: number }[];
}''', content, count=1)

# 2. Update calculateLoadTakedown locals
content = re.sub(
    r'const beamEquivalentLoads: Record<string, number> = \{\};\s*const beamTorsionalLoads: Record<string, number> = \{\};\s*const slabSupportedEdges: Record<string, boolean\[\]> = \{\};\s*const beamPointLoads: Record<string, PointLoad\[\]> = \{\};\s*const columnLoads: Record<string, number> = \{\};\s*const slabData: Record<string, any> = \{\};',
    '''const beamEquivalentLoads: Record<string, { dl: number, ll: number }> = {};
  const beamTorsionalLoads: Record<string, { dl: number, ll: number }> = {};
  const slabSupportedEdges: Record<string, boolean[]> = {};
  const beamPointLoads: Record<string, PointLoad[]> = {};
  const columnLoads: Record<string, { dl: number, ll: number }> = {};
  const slabData: Record<string, SlabTakedownData> = {};''', content, count=1)

with open('utils/math.ts', 'w', encoding='utf-8') as f:
    f.write(content)
print("Rewrite step 1 done.")
