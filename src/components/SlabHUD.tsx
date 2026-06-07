import React from 'react';
import type { Element, Node } from '../store/useAppStore';

interface SlabHUDProps {
  slab: Element;
  nodes: Record<string, Node>;
  slabData?: {
    distribution: '1-way' | '2-way';
    Mx_pos: number;
    Mx_neg: number;
    My_pos: number;
    My_neg: number;
    Mxy?: number;
    w_u: number;
    Lx: number;
    Ly: number;
  };
}

export const SlabHUD: React.FC<SlabHUDProps> = ({ slab, slabData }) => {
  if (!slabData) return null;

  const { distribution, Mx_pos, Mx_neg, My_pos, My_neg, Mxy, w_u, Lx, Ly } = slabData;

  const svgWidth = 260;
  const svgHeight = 70; // For each strip
  const centerY = 35;

  const maxMoment = Math.max(Mx_pos, Mx_neg, My_pos, My_neg, 1);
  const bmdScale = 30 / maxMoment;

  // X-Strip BMD Path
  const dxX = svgWidth;
  const bmdPathX = `M 0,${centerY} Q ${dxX/2},${centerY + Mx_pos * bmdScale} ${dxX},${centerY}`;
  const negPathX1 = `M 0,${centerY} L 0,${centerY - Mx_neg * bmdScale} Q ${dxX*0.1},${centerY} ${dxX*0.2},${centerY}`;
  const negPathX2 = `M ${dxX},${centerY} L ${dxX},${centerY - Mx_neg * bmdScale} Q ${dxX*0.9},${centerY} ${dxX*0.8},${centerY}`;

  // Y-Strip BMD Path
  const dxY = svgWidth;
  const bmdPathY = `M 0,${centerY} Q ${dxY/2},${centerY + My_pos * bmdScale} ${dxY},${centerY}`;
  const negPathY1 = `M 0,${centerY} L 0,${centerY - My_neg * bmdScale} Q ${dxY*0.1},${centerY} ${dxY*0.2},${centerY}`;
  const negPathY2 = `M ${dxY},${centerY} L ${dxY},${centerY - My_neg * bmdScale} Q ${dxY*0.9},${centerY} ${dxY*0.8},${centerY}`;

  return (
    <div className="bg-[#1e1e1e]/95 backdrop-blur border border-[#444] rounded-xl shadow-2xl p-4 flex flex-col items-center min-w-[340px] pointer-events-auto shrink-0 z-50">
      <div className="text-white font-bold mb-3 border-b border-[#444] w-full text-center pb-2">
        Slab {slab.id.substring(0,8)} ({Lx.toFixed(2)}x{Ly.toFixed(2)}m) - {distribution.toUpperCase()}
      </div>
      <div className="flex gap-4 mb-3 w-full justify-center">
        <span className="text-yellow-400 font-bold text-sm">w<sub>u</sub> = {w_u.toFixed(0)} kg/m²</span>
        {Mxy !== undefined && Mxy > 0 && <span className="text-orange-400 font-bold text-sm">M<sub>xy</sub> = {Mxy.toFixed(0)} kg-m/m</span>}
      </div>

      <div className="grid grid-cols-2 gap-4 w-full">
        {/* X-Direction Column */}
        <div className="flex flex-col items-center bg-[#2a2a2a] p-2 rounded-lg border border-[#444]">
          <span className="text-cyan-400 font-bold mb-1 text-sm">X-Strip (M<sub>ux</sub>)</span>
          <span className="text-cyan-300 text-xs">+M<sub>u</sub>: {Mx_pos.toFixed(0)} kg-m/m</span>
          <span className="text-cyan-500 text-xs">-M<sub>u</sub>: {Mx_neg.toFixed(0)} kg-m/m</span>
          
          <svg width={svgWidth/2} height={svgHeight} viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="overflow-visible mt-2">
            <line x1={0} y1={centerY} x2={svgWidth} y2={centerY} stroke="#666" strokeWidth={2} strokeDasharray="5,5" />
            <path d={bmdPathX} fill="rgba(34, 211, 238, 0.3)" stroke="#22d3ee" strokeWidth={2} />
            {Mx_neg > 0 && <path d={negPathX1} fill="rgba(34, 211, 238, 0.3)" stroke="#22d3ee" strokeWidth={2} />}
            {Mx_neg > 0 && <path d={negPathX2} fill="rgba(34, 211, 238, 0.3)" stroke="#22d3ee" strokeWidth={2} />}
            <rect x={-5} y={centerY - 5} width={10} height={10} fill="#666" />
            <rect x={svgWidth - 5} y={centerY - 5} width={10} height={10} fill="#666" />
          </svg>
        </div>

        {/* Y-Direction Column */}
        <div className="flex flex-col items-center bg-[#2a2a2a] p-2 rounded-lg border border-[#444]">
          <span className="text-purple-400 font-bold mb-1 text-sm">Y-Strip (M<sub>uy</sub>)</span>
          <span className="text-purple-300 text-xs">+M<sub>u</sub>: {My_pos.toFixed(0)} kg-m/m</span>
          <span className="text-purple-500 text-xs">-M<sub>u</sub>: {My_neg.toFixed(0)} kg-m/m</span>
          
          <svg width={svgWidth/2} height={svgHeight} viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="overflow-visible mt-2">
            <line x1={0} y1={centerY} x2={svgWidth} y2={centerY} stroke="#666" strokeWidth={2} strokeDasharray="5,5" />
            <path d={bmdPathY} fill="rgba(192, 132, 252, 0.3)" stroke="#c084fc" strokeWidth={2} />
            {My_neg > 0 && <path d={negPathY1} fill="rgba(192, 132, 252, 0.3)" stroke="#c084fc" strokeWidth={2} />}
            {My_neg > 0 && <path d={negPathY2} fill="rgba(192, 132, 252, 0.3)" stroke="#c084fc" strokeWidth={2} />}
            <rect x={-5} y={centerY - 5} width={10} height={10} fill="#666" />
            <rect x={svgWidth - 5} y={centerY - 5} width={10} height={10} fill="#666" />
          </svg>
        </div>
      </div>
    </div>
  );
};
