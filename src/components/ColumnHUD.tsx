import React, { useState } from 'react';
import type { Element } from '../store/useAppStore';
import { calculateColumnPM } from '../utils/math';

interface ColumnHUDProps {
  column: Element;
  totalLoad: number;
  moment: { Mx: number, My: number } | undefined;
  topElevation?: number;
  baseElevation?: number;
  connectedBeamsData?: { elev: number, side: 'left' | 'right' }[];
}

export const ColumnHUD: React.FC<ColumnHUDProps> = ({ column, totalLoad, moment, topElevation, baseElevation, connectedBeamsData }) => {
  const [showDetails, setShowDetails] = useState(false);
  const mxCol = moment ? Math.abs(moment.Mx) : 0;
  const myCol = moment ? Math.abs(moment.My) : 0;
  const maxM = Math.max(mxCol, myCol);
  
  // Drawing diagrams
  // Column is vertical, let's draw diagrams vertically to match physical orientation
  
  const svgWidth = 160;
  const svgHeight = 200;
  const centerX = 80;
  const startY = 20;
  const endY = 180;

  // AFD is a simple rectangle on the left side
  const afdPath = `M ${centerX},${startY} L ${centerX - 30},${startY} L ${centerX - 30},${endY} L ${centerX},${endY} Z`;
  
  // BMD is a triangle on the right side (max at top, 0 at bottom)
  const bmdPath = maxM > 0 ? `M ${centerX},${startY} L ${centerX + 45},${startY} L ${centerX},${endY} Z` : '';

  const drawSupport = (type: string, cx: number, cy: number, isTop: boolean) => {
    if (type === 'free') return <text x={cx + 20} y={cy} fill="#999" fontSize={10} textAnchor="start">Free</text>;
    if (type === 'fixed') {
      const y = isTop ? cy - 4 : cy + 4;
      const xOffsets = [-15, -10, -5, 0, 5, 10, 15];
      const hatchPath = xOffsets.map(x => `M ${cx + x},${y} L ${cx + x - 3},${y + (isTop ? -5 : 5)}`).join(' ');
      return (
        <g>
          <line x1={cx - 15} y1={y} x2={cx + 15} y2={y} stroke="#ccc" strokeWidth={2} />
          <path d={hatchPath} stroke="#ccc" strokeWidth={1} />
        </g>
      );
    }
    if (type === 'pinned' && !isTop) {
      const xOffsets = [-15, -10, -5, 0, 5, 10, 15];
      const hatchPath = xOffsets.map(x => `M ${cx + x},${cy + 12} L ${cx + x - 3},${cy + 17}`).join(' ');
      return (
        <g>
          <polygon points={`${cx},${cy} ${cx - 8},${cy + 12} ${cx + 8},${cy + 12}`} fill="none" stroke="#ccc" strokeWidth={1.5} />
          <line x1={cx - 15} y1={cy + 12} x2={cx + 15} y2={cy + 12} stroke="#ccc" strokeWidth={1.5} />
          <path d={hatchPath} stroke="#ccc" strokeWidth={1} />
        </g>
      );
    }
    if (type === 'roller' && !isTop) {
      const xOffsets = [-15, -10, -5, 0, 5, 10, 15];
      const hatchPath = xOffsets.map(x => `M ${cx + x},${cy + 12} L ${cx + x - 3},${cy + 17}`).join(' ');
      return (
        <g>
           <circle cx={cx} cy={cy + 6} r={6} fill="none" stroke="#ccc" strokeWidth={1.5} />
           <line x1={cx - 15} y1={cy + 12} x2={cx + 15} y2={cy + 12} stroke="#ccc" strokeWidth={1.5} />
           <path d={hatchPath} stroke="#ccc" strokeWidth={1} />
        </g>
      );
    }
    // default
    return <rect x={cx - 4} y={cy - 4} width={8} height={8} fill="#3b82f6" />;
  };

  const supTop = column.properties?.supportTop || 'fixed';
  const supBase = column.properties?.supportBase || 'fixed';

  return (
    <div className="bg-[#1e1e1e]/95 backdrop-blur border border-[#444] rounded-xl shadow-2xl p-4 flex flex-col items-center min-w-[320px] pointer-events-auto shrink-0">
      <div className="text-white font-bold mb-1 border-b border-[#444] w-full text-center pb-2 flex gap-4 justify-between">
        <span>Column {column.id.substring(0,8)}</span>
        <span className="text-gray-400 font-normal">Size: {column.properties?.width || 0.20}x{column.properties?.depth || 0.20}m</span>
      </div>
      <div className="flex gap-4 mt-2 items-center text-sm w-full justify-center flex-wrap">
        <span className="text-green-500 font-bold">P<sub>u</sub>: {totalLoad.toFixed(0)} kg</span>
        {mxCol > 0 && <span className="text-blue-400 font-bold">M<sub>ux</sub>: {mxCol.toFixed(0)} kg-m</span>}
        {myCol > 0 && <span className="text-purple-400 font-bold">M<sub>uy</sub>: {myCol.toFixed(0)} kg-m</span>}
      </div>

      {/* Vertical Column Diagrams */}
      <svg width={svgWidth} height={svgHeight} className="overflow-visible mt-2">
        {/* Axis */}
        <line x1={centerX} y1={startY} x2={centerX} y2={endY} stroke="#666" strokeWidth={2} strokeDasharray="5,5" />
        
        {/* AFD (Green) */}
        <path d={afdPath} fill="rgba(34, 197, 94, 0.3)" stroke="#22c55e" strokeWidth={2} />
        
        {/* BMD (Blue) */}
        {bmdPath && <path d={bmdPath} fill="rgba(59, 130, 246, 0.3)" stroke="#3b82f6" strokeWidth={2} />}
        
        {/* Support symbols */}
        {drawSupport(supTop, centerX, startY, true)}
        {drawSupport(supBase, centerX, endY, false)}
        
        <text x={centerX - 35} y={startY + (endY - startY) / 2} fill="#22c55e" fontSize={10} textAnchor="end" dominantBaseline="middle">AFD</text>
        {maxM > 0 && (
          <text x={centerX + 25} y={startY + 20} fill="#3b82f6" fontSize={10} textAnchor="start">BMD</text>
        )}
        {/* Connected Beams Indicators */}
        {connectedBeamsData && connectedBeamsData.map((data, idx) => {
          const tElev = topElevation ?? 3.0;
          const bElev = baseElevation ?? 0.0;
          const h = tElev - bElev;
          const ratio = h > 0 ? (data.elev - bElev) / h : 1;
          const yPos = endY - ratio * (endY - startY);
          
          const x1 = data.side === 'left' ? centerX - 40 : centerX;
          const x2 = data.side === 'left' ? centerX : centerX + 40;
          
          return <line key={idx} x1={x1} y1={yPos} x2={x2} y2={yPos} stroke="#f59e0b" strokeWidth={4} opacity={0.8} />;
        })}

        <text x={centerX} y={startY - 15} fill="#999" fontSize={10} textAnchor="middle">Top</text>
        <text x={centerX} y={endY + 20} fill="#999" fontSize={10} textAnchor="middle">Base</text>
      </svg>
      
      <div className="flex justify-center mt-4">
        <button 
          onClick={() => setShowDetails(!showDetails)}
          className="text-xs bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded shadow"
        >
          {showDetails ? 'Hide Design Details' : 'Show Design Details'}
        </button>
      </div>

      {showDetails && (
        <div className="mt-4 p-3 bg-gray-900 rounded border border-gray-700 text-xs text-gray-300 w-full">
          {(() => {
            const fcPrime = column.properties?.fcPrime || 240;
            const fy = column.properties?.fy || 4000;
            const b = column.properties?.width || 0.20;
            const h = column.properties?.depth || 0.20;
            const width = b * 100;
            const depth = h * 100;
            const Ag = width * depth;
            const Ast_min = 0.01 * Ag;
            const phi = 0.65; // Tied
            const alpha = 0.80; // Tied
            const phiPn_max = phi * alpha * (0.85 * fcPrime * (Ag - Ast_min) + fy * Ast_min);
            const UR = totalLoad / phiPn_max;
            
            const totalBars = column.properties?.totalBars;
            const barSize = column.properties?.barSize;
            const coverCm = column.properties?.colCoverCm || 3.5;

            return (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-bold text-green-400 mb-1 border-b border-gray-700 pb-1">Axial Capacity</h4>
                  <p>f'c = {fcPrime} ksc</p>
                  <p>fy = {fy} ksc</p>
                  <p>Ag = {Ag.toFixed(0)} cm²</p>
                  <p>φP<sub>n,max</sub> = {phiPn_max.toFixed(0)} kg</p>
                  <p className={UR > 1 ? 'text-red-400 font-bold' : 'text-green-400 font-bold'}>
                    P<sub>u</sub> / φP<sub>n</sub> = {UR.toFixed(3)}
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-blue-400 mb-1 border-b border-gray-700 pb-1">Reinforcement</h4>
                  <p>ρ<sub>min</sub> = 0.01</p>
                  <p>As<sub>min</sub> = {Ast_min.toFixed(2)} cm²</p>
                  {totalBars && barSize && coverCm ? (
                    <div className="mt-2 pt-2 border-t border-gray-700">
                      <p className="text-yellow-400 font-bold mb-1">User Rebar: {totalBars}-DB{barSize}</p>
                      {(() => {
                        const pmPts = calculateColumnPM(b, h, fcPrime, fy, totalBars, barSize, coverCm);
                        const maxP = Math.max(...pmPts.map(p => p.P), totalLoad * 1.2);
                        const maxM_val = Math.max(...pmPts.map(p => p.M), maxM * 1.2, 1);
                        
                        // SVG Mapping
                        const W = 160, H = 160;
                        const padX = 30, padY = 20;
                        const mapX = (m: number) => padX + (m / maxM_val) * (W - padX - 10);
                        const mapY = (p: number) => H - padY - (p / maxP) * (H - padY - 10);
                        
                        const pathData = pmPts.map((p, i) => `${i===0?'M':'L'} ${mapX(p.M)},${mapY(p.P)}`).join(' ');
                        const isInside = pmPts.some(p => Math.abs(p.M) >= maxM && p.P >= totalLoad); // Rough check inside hull
                        const px = mapX(maxM);
                        const py = mapY(totalLoad);

                        return (
                          <div className="mt-2 text-center flex flex-col items-center">
                            <div className="text-xs text-gray-400 mb-1">P-M Interaction Diagram</div>
                            <svg width={W} height={H} className="bg-gray-800 rounded border border-gray-600">
                              {/* Axes */}
                              <line x1={padX} y1={10} x2={padX} y2={H-padY} stroke="#555" />
                              <line x1={padX} y1={H-padY} x2={W-10} y2={H-padY} stroke="#555" />
                              <text x={padX-2} y={15} fontSize={8} fill="#888" textAnchor="end">P (kg)</text>
                              <text x={W-15} y={H-padY+10} fontSize={8} fill="#888">M (kg-m)</text>
                              
                              {/* PM Curve */}
                              <path d={pathData} fill="rgba(96, 165, 250, 0.2)" stroke="#60a5fa" strokeWidth={1.5} />
                              
                              {/* Operating Point */}
                              <circle cx={px} cy={py} r={4} fill={isInside ? "#10b981" : "#ef4444"} stroke="#fff" strokeWidth={1} />
                              <text x={px+6} y={py} fontSize={8} fill="#eee">({maxM.toFixed(0)}, {totalLoad.toFixed(0)})</text>
                            </svg>
                            <div className={`mt-1 font-bold ${isInside ? 'text-green-400' : 'text-red-400'}`}>
                              {isInside ? 'OK (Inside P-M Curve)' : 'NG (Outside P-M Curve)'}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  ) : (
                    <p className="mt-2 text-gray-400 italic">*(Enter Rebar in properties to see P-M Diagram)*</p>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};
