import re

with open('utils/math.ts', 'r', encoding='utf-8') as f:
    content = f.read()

# Define the start and end of calculateBeamDiagrams
start_idx = content.find("export const calculateBeamDiagrams = (")

if start_idx == -1:
    print("Could not find calculateBeamDiagrams")
    exit(1)

new_code = '''export const calculateBeamDiagrams = (
  n1: Point,
  n2: Point,
  w_dl: number,
  w_ll: number,
  pointLoads: { P_dl: number, P_ll: number, x: number }[],
  scale: number,
  M_A_dl: number,
  M_B_dl: number,
  M_A_ll: number,
  M_B_ll: number,
  beamEl?: any,
  designCode: 'ACI 318-19' | 'EIT/SDM' = 'ACI 318-19'
) => {
  const dx = n2.x - n1.x;
  const dy = n2.y - n1.y;
  const lengthPx = Math.sqrt(dx * dx + dy * dy);
  const lengthM = lengthPx / 50;
  
  if (lengthM === 0 || (w_dl === 0 && w_ll === 0 && pointLoads.length === 0)) {
    return { sfdPoints: [], bmdPoints: [], maxShear: 0, maxMoment: 0, As_bot: 0, As_top: 0, Av_s: 0, s_max: 0, maxDeflection: 0, defPoints: [] };
  }

  const fcPrime = beamEl?.properties?.fcPrime || 240;
  const fy = beamEl?.properties?.fy || 4000;
  const fyStirrup = beamEl?.properties?.fyStirrup || 2400;

  const getLoadFactors = () => {
    if (designCode === 'EIT/SDM') return [{ dl: 1.4, ll: 1.7 }];
    return [{ dl: 1.4, ll: 0 }, { dl: 1.2, ll: 1.6 }];
  };
  const combinations = getLoadFactors();
  const serviceComb = { dl: 1.0, ll: 1.0 };

  const computeCase = (w: number, pls: { P: number, x: number }[], MA: number, MB: number) => {
    let R1 = (w * lengthM) / 2;
    pls.forEach(pl => { R1 += pl.P * (lengthM - pl.x) / lengthM; });
    R1 -= (MA - MB) / lengthM;

    const getShear = (x: number) => {
      let V = R1 - w * x;
      pls.forEach(pl => { if (x > pl.x + 0.001) V -= pl.P; });
      return V;
    };

    const getMoment = (x: number) => {
      let M = MA + R1 * x - (w * x * x) / 2;
      pls.forEach(pl => { if (x > pl.x) M -= pl.P * (x - pl.x); });
      return M;
    };
    return { getShear, getMoment };
  };

  const cases = combinations.map(comb => {
    const w = w_dl * comb.dl + w_ll * comb.ll;
    const pls = pointLoads.map(pl => ({ P: pl.P_dl * comb.dl + pl.P_ll * comb.ll, x: pl.x }));
    const MA = M_A_dl * comb.dl + M_A_ll * comb.ll;
    const MB = M_B_dl * comb.dl + M_B_ll * comb.ll;
    return computeCase(w, pls, MA, MB);
  });

  const serviceW = w_dl * serviceComb.dl + w_ll * serviceComb.ll;
  const servicePls = pointLoads.map(pl => ({ P: pl.P_dl * serviceComb.dl + pl.P_ll * serviceComb.ll, x: pl.x }));
  const serviceMA = M_A_dl * serviceComb.dl + M_A_ll * serviceComb.ll;
  const serviceMB = M_B_dl * serviceComb.dl + M_B_ll * serviceComb.ll;
  const serviceCase = computeCase(serviceW, servicePls, serviceMA, serviceMB);

  let maxShear = 0;
  let maxMoment = 0;
  let maxPosMoment = 0;
  let maxNegMoment = 0;
  const numSegments = 50;

  let xPointsM = [];
  for (let i = 0; i <= numSegments; i++) xPointsM.push((i / numSegments) * lengthM);
  pointLoads.forEach(pl => {
    xPointsM.push(pl.x - 0.001);
    xPointsM.push(pl.x);
    xPointsM.push(pl.x + 0.001);
  });
  xPointsM.sort((a, b) => a - b);
  xPointsM = xPointsM.filter((val, i, arr) => i === 0 || Math.abs(val - arr[i - 1]) > 0.0001);

  const envV_max: number[] = [];
  const envV_min: number[] = [];
  const envM_max: number[] = [];
  const envM_min: number[] = [];

  xPointsM.forEach(xM => {
    let vmax = -Infinity, vmin = Infinity;
    let mmax = -Infinity, mmin = Infinity;
    cases.forEach(c => {
      const V = c.getShear(xM);
      const M = c.getMoment(xM);
      if (V > vmax) vmax = V;
      if (V < vmin) vmin = V;
      if (M > mmax) mmax = M;
      if (M < mmin) mmin = M;
    });
    envV_max.push(vmax);
    envV_min.push(vmin);
    envM_max.push(mmax);
    envM_min.push(mmin);

    maxShear = Math.max(maxShear, Math.abs(vmax), Math.abs(vmin));
    maxMoment = Math.max(maxMoment, Math.abs(mmax), Math.abs(mmin));
    if (mmax > 0) maxPosMoment = Math.max(maxPosMoment, mmax);
    if (mmin < 0) maxNegMoment = Math.max(maxNegMoment, Math.abs(mmin));
  });

  if (maxShear < 1) maxShear = 1;
  if (maxMoment < 1) maxMoment = 1;

  const sfdDrawScale = Math.min(40 / maxShear, 20);
  const bmdDrawScale = Math.min(40 / maxMoment, 20);
  const angle = Math.atan2(dy, dx);
  
  const toGlobal = (localX: number, localY: number) => {
    const cosA = Math.cos(angle), sinA = Math.sin(angle);
    return { x: n1.x + localX * cosA - localY * sinA, y: n1.y + localX * sinA + localY * cosA };
  };

  const sfdPoints: number[] = [];
  xPointsM.forEach((xM, i) => {
    const localX = (xM / lengthM) * lengthPx;
    const pt = toGlobal(localX, (envV_max[i] * sfdDrawScale) / scale);
    sfdPoints.push(pt.x, pt.y);
  });
  for (let i = xPointsM.length - 1; i >= 0; i--) {
    const xM = xPointsM[i];
    const localX = (xM / lengthM) * lengthPx;
    const pt = toGlobal(localX, (envV_min[i] * sfdDrawScale) / scale);
    sfdPoints.push(pt.x, pt.y);
  }

  const bmdPoints: number[] = [];
  xPointsM.forEach((xM, i) => {
    const localX = (xM / lengthM) * lengthPx;
    const pt = toGlobal(localX, (envM_max[i] * bmdDrawScale) / scale);
    bmdPoints.push(pt.x, pt.y);
  });
  for (let i = xPointsM.length - 1; i >= 0; i--) {
    const xM = xPointsM[i];
    const localX = (xM / lengthM) * lengthPx;
    const pt = toGlobal(localX, (envM_min[i] * bmdDrawScale) / scale);
    bmdPoints.push(pt.x, pt.y);
  }

  // Deflection based on Service Load
  const deflections: number[] = new Array(101).fill(0);
  let maxDeflection = 0;
  let defPoints: number[] = [];
  let As_top = 0;
  let As_bot = 0;
  let Av_s = 0;
  let s_max = 0;

  if (beamEl) {
    const E = 2.5e9;
    const b = beamEl.properties?.width || 0.2;
    const h = beamEl.properties?.depth || 0.4;
    const I_g = (b * Math.pow(h, 3)) / 12;
    
    const f_c = fcPrime * 10000;
    const f_y = fy * 10000;
    const cover = 0.035;
    const d = h - cover;
    
    const calculateAs = (Mu: number) => {
      if (Mu <= 0) return 0;
      const phi = 0.9;
      const Rn = Mu / (phi * b * d * d);
      if (Rn > 0.85 * f_c / 2) return 0;
      const ratio = 1 - Math.sqrt(Math.max(0, 1 - (2 * Rn) / (0.85 * f_c)));
      let rho = (0.85 * f_c / f_y) * ratio;
      const rho_min = Math.max(14 * 10000 / f_y, 0.8 * Math.sqrt(f_c/10000) * 10000 / f_y);
      if (rho < rho_min) rho = rho_min;
      return rho * b * d;
    };

    As_bot = calculateAs(maxPosMoment) * 10000;
    As_top = calculateAs(maxNegMoment) * 10000;

    const phi_v = 0.75;
    const Vu = maxShear;
    const Vc = 0.53 * Math.sqrt(f_c / 10000) * (b * 100) * (d * 100) / 10;
    const Vs_req = (Vu / phi_v) - Vc;
    const f_yt = fyStirrup * 10000;
    
    if (Vs_req > 0) {
      Av_s = Vs_req / (f_yt / 10000 * d * 100);
      s_max = Math.min((d * 100) / 2, 60);
      const Vs_max = 2.12 * Math.sqrt(f_c / 10000) * (b * 100) * (d * 100) / 10;
      if (Vs_req > Vs_max) {
        Av_s = -1;
      }
    } else {
      Av_s = 0;
      s_max = Math.min((d * 100) / 2, 60);
    }

    // Cracked Deflection (Service)
    const M_max_service = Math.max(
      ...xPointsM.map(xM => Math.abs(serviceCase.getMoment(xM)))
    );

    const f_r = 2.0 * Math.sqrt(f_c / 10000) * 10000;
    const y_t = h / 2;
    const M_cr = (f_r * I_g) / y_t;
    const As = (As_bot > 0 ? As_bot : (As_top > 0 ? As_top : 0.0001)) / 10000;
    const Es = 2.0e10;
    const n = Es / E;
    const rho = As / (b * d);
    const k = Math.sqrt(2 * rho * n + Math.pow(rho * n, 2)) - rho * n;
    const I_cr = (b * Math.pow(k * d, 3)) / 3 + n * As * Math.pow(d - k * d, 2);

    let I_e = I_g;
    if (M_max_service > M_cr) {
      const ratio = M_cr / M_max_service;
      I_e = Math.pow(ratio, 3) * I_g + (1 - Math.pow(ratio, 3)) * I_cr;
      if (I_e > I_g) I_e = I_g;
    }

    const EI = E * I_e;

    // Use conjugate beam method for accurate deflection
    let totalArea = 0;
    let centroidSum = 0;
    const M_vals: number[] = [];
    for (let i = 0; i <= numSegments; i++) {
      const xM = (i / numSegments) * lengthM;
      M_vals.push(serviceCase.getMoment(xM));
    }

    for (let i = 0; i < numSegments; i++) {
      const x1 = (i / numSegments) * lengthM;
      const x2 = ((i + 1) / numSegments) * lengthM;
      const m1 = M_vals[i];
      const m2 = M_vals[i+1];
      const area = ((m1 + m2) / 2) * (lengthM / numSegments);
      const c = x1 + (lengthM / numSegments) / 2;
      totalArea += area;
      centroidSum += area * c;
    }
    const R1_conj = totalArea - centroidSum / lengthM;
    
    let shearConj = R1_conj;
    for (let i = 0; i <= 100; i++) {
      const xM = (i / 100) * lengthM;
      if (i > 0) {
        const x1 = ((i - 1) / 100) * lengthM;
        const m1 = serviceCase.getMoment(x1);
        const m2 = serviceCase.getMoment(xM);
        const area = ((m1 + m2) / 2) * (lengthM / 100);
        shearConj -= area;
      }
      const M_conj = R1_conj * xM - shearConj * xM; // simplified
      deflections[i] = (M_conj / EI) * 1000; // mm
      if (Math.abs(deflections[i]) > Math.abs(maxDeflection)) {
        maxDeflection = deflections[i];
      }
    }

    const startDef = toGlobal(0, 0);
    defPoints.push(startDef.x, startDef.y);
    for (let i = 0; i <= 100; i++) {
      const localX = (i / 100) * lengthPx;
      const pt = toGlobal(localX, deflections[i] * 5); // display scale
      defPoints.push(pt.x, pt.y);
    }
  }

  return { sfdPoints, bmdPoints, maxShear, maxMoment, As_top, As_bot, Av_s, s_max, maxDeflection, defPoints };
};
'''

content = content[:start_idx] + new_code

with open('utils/math.ts', 'w', encoding='utf-8') as f:
    f.write(content)
print("Rewrite step 6 done.")
