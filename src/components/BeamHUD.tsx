import React, { useState } from 'react';
import type { Element, Node } from '../store/useAppStore';
import { calculateBeamDiagrams, dist } from '../utils/math';

interface BeamHUDProps {
  beam: Element;
  nodes: Record<string, Node>;
  takedown: any;
  continuousMoments: any;
}

export const BeamHUD: React.FC<BeamHUDProps> = ({ beam, nodes, takedown, continuousMoments }) => {
  const n1 = nodes[beam.nodeIds[0]];
  const n2 = nodes[beam.nodeIds[1]];
  if (!n1 || !n2) return null;

  
  const w_dl = takedown.beamEquivalentLoads[beam.id]?.dl || 0;
  const w_ll = takedown.beamEquivalentLoads[beam.id]?.ll || 0;
  const pointLoads = takedown.beamPointLoads[beam.id] || [];
  const M_A_dl = continuousMoments[beam.id]?.dl?.Ma || 0;
  const M_B_dl = continuousMoments[beam.id]?.dl?.Mb || 0;
  const M_A_ll = continuousMoments[beam.id]?.ll?.Ma || 0;
  const M_B_ll = continuousMoments[beam.id]?.ll?.Mb || 0;
  
  // Design values
  const Tmax_dl = continuousMoments[beam.id]?.dl?.Tmax || 0;
  const Tmax_ll = continuousMoments[beam.id]?.ll?.Tmax || 0;
  const Tmax = (1.2 * Tmax_dl) + (1.6 * Tmax_ll); // Simple conservative envelope for UI
  
  const length = dist(n1, n2) / 50;

  const localN1 = { x: 0, y: 0 };
  const localN2 = { x: length * 50, y: 0 }; 
  const ll_patterns = continuousMoments[beam.id]?.ll_patterns;
  const localDiagrams = calculateBeamDiagrams(localN1, localN2, w_dl, w_ll, pointLoads, 1, M_A_dl, M_B_dl, M_A_ll, M_B_ll, beam, 'ACI 318-19', ll_patterns, Tmax);
  
  const maxShear = localDiagrams.maxShear;
  const maxMoment = localDiagrams.maxMoment;
  const maxDeflection = localDiagrams.maxDeflection;
  const As_top = localDiagrams.As_top;
  const As_bot = localDiagrams.As_bot;
  const Av_s = localDiagrams.Av_s;
  const s_max = localDiagrams.s_max;
  const details = (localDiagrams as any).details;
  const userRebarCheck = (localDiagrams as any).userRebarCheck;
  const svgWidth = length * 50;
  const centerY = 80;
  const [showDetails, setShowDetails] = useState(false);
  const [showRebarCheck, setShowRebarCheck] = useState(false);
  
  const sfdPath = localDiagrams.sfdPoints.reduce((acc, val, idx) => {
    if (idx % 2 === 0) return acc + (idx === 0 ? 'M ' : ' L ') + val;
    return acc + ',' + (centerY + val); 
  }, '');

  const bmdPath = localDiagrams.bmdPoints.reduce((acc, val, idx) => {
    if (idx % 2 === 0) return acc + (idx === 0 ? 'M ' : ' L ') + val;
    return acc + ',' + (centerY + val); 
  }, '');

  const defPath = localDiagrams.defPoints?.reduce((acc, val, idx) => {
    if (idx % 2 === 0) return acc + (idx === 0 ? 'M ' : ' L ') + val;
    return acc + ',' + (centerY + val); 
  }, '');

  const drawSupport = (type: string, cx: number, cy: number, isStart: boolean) => {
    if (type === 'free') return <text x={cx} y={cy + 15} fill="#999" fontSize={10} textAnchor="middle">Free</text>;
    if (type === 'fixed') {
      const yOffsets = [-15, -10, -5, 0, 5, 10, 15];
      const hatchPath = yOffsets.map(y => `M ${cx},${cy + y} L ${isStart ? cx - 6 : cx + 6},${cy + y + (isStart ? 6 : -6)}`).join(' ');
      return (
        <g>
          <line x1={cx} y1={cy - 15} x2={cx} y2={cy + 15} stroke="#ccc" strokeWidth={2} />
          <path d={hatchPath} stroke="#ccc" strokeWidth={1} />
        </g>
      );
    }
    if (type === 'pinned') {
      const xOffsets = [-10, -5, 0, 5, 10];
      const hatchPath = xOffsets.map(x => `M ${cx + x},${cy + 12} L ${cx + x - 4},${cy + 16}`).join(' ');
      return (
        <g>
          <polygon points={`${cx},${cy} ${cx - 8},${cy + 12} ${cx + 8},${cy + 12}`} fill="none" stroke="#ccc" strokeWidth={1.5} />
          <line x1={cx - 12} y1={cy + 12} x2={cx + 12} y2={cy + 12} stroke="#ccc" strokeWidth={1.5} />
          <path d={hatchPath} stroke="#ccc" strokeWidth={1} />
        </g>
      );
    }
    // continuous / default
    return <rect x={cx - 4} y={cy - 4} width={8} height={8} fill="#3b82f6" />;
  };

  const sup1 = beam.properties?.supportN1 || 'continuous';
  const sup2 = beam.properties?.supportN2 || 'continuous';

  return (
    <div className="bg-[#1e1e1e]/95 backdrop-blur border border-[#444] rounded-xl shadow-2xl p-4 flex flex-col items-center pointer-events-auto shrink-0 min-w-[320px]">
      <div className="text-white font-bold mb-2 border-b border-[#444] w-full text-center pb-2 flex justify-between px-4">
        <span>Beam {beam.id.substring(0,8)}</span>
        <span className="text-gray-400 font-normal ml-4">Length: {length.toFixed(2)}m | Size: {beam.properties?.width || 0.20}x{beam.properties?.depth || 0.40}m</span>
      </div>
      <div className="flex gap-4 mb-2 w-full justify-center text-sm flex-wrap">
        <span className="text-amber-500 font-bold">V<sub>u</sub>: {maxShear.toFixed(0)} kg</span>
        <span className="text-red-500 font-bold">+M<sub>u</sub>: {maxMoment.toFixed(0)} kg-m</span>
        <span className="text-pink-500 font-bold">-M<sub>u</sub>: {((localDiagrams as any).maxNegMoment || 0).toFixed(0)} kg-m</span>
        {Tmax > 0 && <span className="text-indigo-400 font-bold">T<sub>u</sub>: {Tmax.toFixed(0)} kg-m</span>}
      </div>
      <div className="flex gap-4 mb-2 w-full justify-center text-sm flex-wrap bg-[#2a2a2a] p-1 rounded border border-[#444]">
        <span className="text-green-400 font-bold">As<sub>top</sub>: {As_top?.toFixed(2)} cm²</span>
        <span className="text-emerald-400 font-bold">As<sub>bot</sub>: {As_bot?.toFixed(2)} cm²</span>
        <span className={`font-bold ${Math.abs(maxDeflection || 0) > (length * 1000 / 240) ? 'text-red-500' : 'text-cyan-400'}`}>
          Δ<sub>max</sub>: {Math.abs(maxDeflection || 0).toFixed(1)} mm
        </span>
      </div>
      <div className="flex gap-4 mb-2 w-full justify-center text-sm flex-wrap bg-[#2a2a2a] p-1 rounded border border-[#444]">
        <span className="text-orange-400 font-bold">Av/s: {Av_s?.toFixed(2)} cm²/cm</span>
        {(details?.shear?.At_s > 0) && (
          <span className="text-purple-400 font-bold">At/s: {details.shear.At_s.toFixed(2)} cm²/cm</span>
        )}
        <span className="text-orange-300 font-bold">s ≤ {s_max?.toFixed(1)} cm</span>
      </div>
      
      <div className="flex gap-4 justify-center text-xs mt-2 w-full text-gray-300">
        <span className="flex items-center gap-1"><div className="w-3 h-3 bg-[rgba(239,68,68,0.3)] border border-[#ef4444]"></div> Moment (M)</span>
        <span className="flex items-center gap-1"><div className="w-3 h-3 bg-[rgba(245,158,11,0.3)] border border-[#f59e0b]"></div> Shear (V)</span>
        <span className="flex items-center gap-1"><div className="w-4 h-0 border-b-2 border-dashed border-[#22d3ee]"></div> Deflection (Δ)</span>
      </div>

      <svg width={svgWidth} height={160} className="overflow-visible mt-2 mb-2">
        <line x1={0} y1={centerY} x2={svgWidth} y2={centerY} stroke="#666" strokeWidth={2} strokeDasharray="5,5" />
        {sfdPath && <path d={sfdPath} fill="rgba(245, 158, 11, 0.3)" stroke="#f59e0b" strokeWidth={2} />}
        {bmdPath && <path d={bmdPath} fill="rgba(239, 68, 68, 0.3)" stroke="#ef4444" strokeWidth={2} />}
        {defPath && <path d={defPath} fill="none" stroke="#22d3ee" strokeWidth={2} strokeDasharray="4,4" />}
        
        {drawSupport(sup1, 0, centerY, true)}
        {drawSupport(sup2, svgWidth, centerY, false)}

        <text x={svgWidth/2} y={centerY - 5} fill="#facc15" fontSize={12} textAnchor="middle">
          {(w_dl > 0 || w_ll > 0) ? `wd: ${w_dl.toFixed(0)} wl: ${w_ll.toFixed(0)}` : ''}
        </text>
      </svg>
      <div className="flex justify-center mt-2 gap-2">
        <button 
          onClick={() => setShowDetails(!showDetails)}
          className="text-xs bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded shadow"
        >
          {showDetails ? 'Hide Design Details' : 'Show Design Details'}
        </button>
        {userRebarCheck && (
          <button
            onClick={() => setShowRebarCheck(!showRebarCheck)}
            className={`text-xs px-3 py-1 rounded shadow text-white ${
              (!userRebarCheck.top.ok || !userRebarCheck.bot.ok ||
               (userRebarCheck.stirrup && (!userRebarCheck.stirrup.sEndOK || !userRebarCheck.stirrup.sMidOK)))
              ? 'bg-red-700 hover:bg-red-600' : 'bg-green-700 hover:bg-green-600'
            }`}
          >
            {showRebarCheck ? 'Hide Rebar Check' : 'Show Rebar Check'}
          </button>
        )}
      </div>
      
      {showDetails && details && (
        <div className="mt-4 p-3 bg-gray-900 rounded border border-gray-700 text-xs text-gray-300">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="font-bold text-blue-400 mb-1 border-b border-gray-700 pb-1">Flexure (Bottom)</h4>
              <p>d = {details.d.toFixed(1)} cm</p>
              <p>c = {(details.botParams.c * 100).toFixed(2)} cm</p>
              <p>a = {(details.botParams.a * 100).toFixed(2)} cm (β₁ = {details.botParams.beta1.toFixed(2)})</p>
              <p>ρ = {details.botParams.rho.toFixed(5)}</p>
              <p>ε_t = {details.botParams.epsilon_t.toFixed(4)}</p>
              <p>φ = {details.botParams.phi.toFixed(2)}</p>
            </div>
            <div>
              <h4 className="font-bold text-red-400 mb-1 border-b border-gray-700 pb-1">Flexure (Top)</h4>
              <p>d = {details.d.toFixed(1)} cm</p>
              <p>c = {(details.topParams.c * 100).toFixed(2)} cm</p>
              <p>a = {(details.topParams.a * 100).toFixed(2)} cm (β₁ = {details.topParams.beta1.toFixed(2)})</p>
              <p>ρ = {details.topParams.rho.toFixed(5)}</p>
              <p>ε_t = {details.topParams.epsilon_t.toFixed(4)}</p>
              <p>φ = {details.topParams.phi.toFixed(2)}</p>
            </div>
            <div>
              <h4 className="font-bold text-green-400 mb-1 border-b border-gray-700 pb-1">Shear & Torsion</h4>
              <p>Vc = {details.shear.Vc.toFixed(0)} kg (λs = {details.shear.lambda_s?.toFixed(2) || '1.0'})</p>
              <p>Vs_req = {details.shear.Vs_req.toFixed(0)} kg</p>
              <p>φ_v = {details.shear.phi_v.toFixed(2)}</p>
              {details.shear.At_s > 0 && (
                <>
                  <p className="text-purple-400 mt-1">Acp: {(details.shear.Acp * 10000).toFixed(0)} cm² | pcp: {(details.shear.pcp * 100).toFixed(0)} cm</p>
                  <p className="text-purple-400">Aoh: {(details.shear.Aoh * 10000).toFixed(0)} cm² | Ao: {(details.shear.Ao * 10000).toFixed(0)} cm²</p>
                  <p className="text-purple-400 font-bold mt-1">At/s = {details.shear.At_s.toFixed(3)} cm²/cm</p>
                  <p className="text-purple-400 font-bold">Al = {details.shear.Al.toFixed(2)} cm²</p>
                </>
              )}
            </div>
            <div>
              <h4 className="font-bold text-cyan-400 mb-1 border-b border-gray-700 pb-1">Deflection</h4>
              <p>Ig = {(details.deflection.I_g * 1e8).toFixed(0)} cm⁴</p>
              <p>Icr = {(details.deflection.I_cr * 1e8).toFixed(0)} cm⁴</p>
              <p>Mcr = {details.deflection.M_cr.toFixed(0)} kg-m</p>
              <p>Ie = {(details.deflection.I_e * 1e8).toFixed(0)} cm⁴</p>
            </div>
          </div>
        </div>
      )}

      {/* ─── USER REBAR CHECK PANEL ─── */}
      {showRebarCheck && userRebarCheck && (() => {
        const urc = userRebarCheck;
        const URBar = ({ ur, ok }: { ur: number; ok: boolean }) => (
          <div className="flex items-center gap-1 mt-0.5">
            <div className="h-2 rounded-full flex-1 bg-[#333] overflow-hidden">
              <div className={`h-full rounded-full ${ok ? 'bg-green-500' : 'bg-red-500'}`} style={{ width: `${Math.min(ur * 100, 100)}%` }} />
            </div>
            <span className={`text-xs font-bold w-10 text-right ${ok ? 'text-green-400' : 'text-red-400'}`}>{(ur * 100).toFixed(0)}%</span>
            <span className={`text-xs px-1 rounded ${ok ? 'bg-green-800 text-green-200' : 'bg-red-800 text-red-200'}`}>{ok ? 'OK' : 'NG'}</span>
          </div>
        );

        // Cross-section SVG renderer
        const BeamSection = ({ side, layers, b, h, coverCm, stirrupDb, label }: {
          side: 'top' | 'bot'; layers: any[]; b: number; h: number; coverCm: number; stirrupDb: number; label: string;
        }) => {
          const W = 110; const H = Math.round(W * h / b);
          const scale = W / b;
          const cover = coverCm / 100 * scale;
          const dbStirrup = stirrupDb / 1000 * scale;
          const clearGap = 0.025 * scale;

          const layerDots: React.ReactElement[] = [];
          const layerLabels: React.ReactElement[] = [];
          let distFromFace = cover + dbStirrup;

          layers.forEach((layer, li) => {
            if (!layer.count || !layer.size) return;
            const db = layer.size / 1000 * scale;
            const cx_dist = distFromFace + db / 2;
            const yPos = side === 'bot' ? H - cx_dist : cx_dist;
            const totalWidth = b * scale - 2 * (cover + dbStirrup);
            const n = layer.count;
            const spacing = n > 1 ? totalWidth / (n - 1) : 0;
            const startX = cover + dbStirrup;

            for (let i = 0; i < n; i++) {
              const cx = startX + (n > 1 ? i * spacing : totalWidth / 2);
              layerDots.push(
                <circle key={`${li}-${i}`} cx={cx} cy={yPos} r={db / 2}
                  fill={layer.type === 'extra' ? '#fbbf24' : '#60a5fa'} stroke="#1e1e1e" strokeWidth={0.5} />
              );
            }
            layerLabels.push(
              <text key={`lbl-${li}`} x={W / 2} y={yPos + (side === 'bot' ? 8 : -6)}
                textAnchor="middle" fontSize={6} fill={layer.type === 'extra' ? '#fbbf24' : '#93c5fd'}>
                {n}-DB{layer.size} ({layer.type})
              </text>
            );
            distFromFace = cx_dist + db / 2 + clearGap;
          });

          return (
            <div className="flex flex-col items-center">
              <div className="text-xs text-gray-400 mb-1">{label}</div>
              <svg width={W} height={H} className="rounded">
                <rect x={0} y={0} width={W} height={H} fill="#2a2a2a" stroke="#555" strokeWidth={1} />
                {/* Cover lines */}
                <rect x={cover} y={cover} width={W - 2*cover} height={H - 2*cover} fill="none" stroke="#666" strokeWidth={0.5} strokeDasharray="2,2" />
                {/* Stirrup */}
                <rect x={cover} y={cover} width={W - 2*cover} height={H - 2*cover} fill="none" stroke="#a78bfa" strokeWidth={1} />
                {layerDots}
                {/* Dimensions */}
                <text x={W/2} y={H - 2} textAnchor="middle" fontSize={6} fill="#888">b={b*100}cm</text>
                <text x={2} y={H/2} textAnchor="middle" fontSize={6} fill="#888" transform={`rotate(-90,4,${H/2})`}>h={h*100}cm</text>
              </svg>
              <div className="text-xs text-gray-500 mt-0.5">d={side==='bot' ? urc.bot.d_eff_cm?.toFixed(1) : urc.top.d_eff_cm?.toFixed(1)} cm</div>
            </div>
          );
        };

        const b = beam.properties?.width || 0.2;
        const h = beam.properties?.depth || 0.4;
        const coverCm = beam.properties?.coverCm ?? 3.5;
        const stirrupDb = beam.properties?.stirrupSize || 9;

        return (
          <div className="mt-3 p-3 bg-[#111] rounded border border-[#555] text-xs">
            <div className="font-bold text-yellow-300 mb-2 border-b border-[#444] pb-1">🔩 User Rebar Check</div>

            {/* Cross-sections side by side */}
            {(urc.top.layers?.length > 0 || urc.bot.layers?.length > 0) && (
              <div className="flex gap-4 justify-center mb-3 pb-3 border-b border-[#333]">
                <BeamSection side="bot" layers={urc.bot.layers || []} b={b} h={h} coverCm={coverCm} stirrupDb={stirrupDb} label="Mid-span (Bot)" />
                <BeamSection side="top" layers={urc.top.layers || []} b={b} h={h} coverCm={coverCm} stirrupDb={stirrupDb} label="At Support (Top)" />
              </div>
            )}

            {/* Moment capacity table */}
            <div className="grid grid-cols-2 gap-3 mb-2">
              {/* Top rebar */}
              <div className="bg-[#1a1a1a] p-2 rounded border border-red-900">
                <div className="font-semibold text-red-400 mb-1">Top (–Mu)</div>
                <div>As = {urc.top.As_cm2?.toFixed(2)} cm²</div>
                <div>d = {urc.top.d_eff_cm?.toFixed(1)} cm</div>
                <div>φMn = <span className="font-bold">{urc.top.phiMn?.toFixed(0)}</span> kg-m</div>
                <div>Mu = {urc.top.Mu?.toFixed(0)} kg-m</div>
                <URBar ur={urc.top.UR} ok={urc.top.ok} />
              </div>
              {/* Bot rebar */}
              <div className="bg-[#1a1a1a] p-2 rounded border border-blue-900">
                <div className="font-semibold text-blue-400 mb-1">Bot (+Mu)</div>
                <div>As = {urc.bot.As_cm2?.toFixed(2)} cm²</div>
                <div>d = {urc.bot.d_eff_cm?.toFixed(1)} cm</div>
                <div>φMn = <span className="font-bold">{urc.bot.phiMn?.toFixed(0)}</span> kg-m</div>
                <div>Mu = {urc.bot.Mu?.toFixed(0)} kg-m</div>
                <URBar ur={urc.bot.UR} ok={urc.bot.ok} />
              </div>
            </div>

            {/* Stirrup zone check */}
            {urc.stirrup && (
              <div className="bg-[#1a1a1a] p-2 rounded border border-green-900 mb-2">
                <div className="font-semibold text-green-400 mb-1">Stirrups (DB{urc.stirrup.db})</div>
                <div className="grid grid-cols-2 gap-1">
                  <div>@End zone: <span className={urc.stirrup.sEndOK ? 'text-green-400' : 'text-red-400'}>{urc.stirrup.sEndCm} cm {urc.stirrup.sEndOK ? '✓' : '✗'}</span></div>
                  <div>@Mid zone: <span className={urc.stirrup.sMidOK !== false ? 'text-green-400' : 'text-red-400'}>{urc.stirrup.sMidCm ? `${urc.stirrup.sMidCm} cm` : 'N/A'} {urc.stirrup.sMidOK !== false ? '✓' : '✗'}</span></div>
                  <div className="text-gray-400">End zone = {urc.stirrup.zoneEndM?.toFixed(2)} m (2d)</div>
                  <div className="text-gray-400">s_max = {urc.stirrup.sMaxCode_cm?.toFixed(1)} cm</div>
                </div>
              </div>
            )}

            {/* ACI Cut-off distances */}
            <div className="bg-[#1a1a1a] p-2 rounded border border-yellow-900">
              <div className="font-semibold text-yellow-400 mb-1">ACI Cut-off (Extra bars)</div>
              <div>Top Extra: cut at <span className="text-yellow-300 font-bold">{urc.top.cutoffExtraM?.toFixed(2)} m</span> from each support (L/3)</div>
              <div>Bot Extra: cut at <span className="text-yellow-300 font-bold">{urc.bot.cutoffExtraM?.toFixed(2)} m</span> from each end (L/4)</div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
