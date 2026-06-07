import React from 'react';
import { useAppStore } from '../store/useAppStore';
import type { Element } from '../store/useAppStore';
import { calculateLoadTakedown, calculateBeamDiagrams, calculateContinuousMoments } from '../utils/math';

interface ReportModalProps {
  onClose: () => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({ onClose }) => {
  const nodes = useAppStore(state => state.nodes);
  const elements = useAppStore(state => state.elements);
  const levels = useAppStore(state => state.levels);
  const designCode = useAppStore(state => state.designCode);
  const ignoreSelfWeight = useAppStore(state => state.ignoreSelfWeight);
  const [detailedMode, setDetailedMode] = React.useState(false);

  // Recalculate to ensure fresh data
  const takedown = calculateLoadTakedown(nodes, elements, levels, designCode, ignoreSelfWeight);
  
  const columns = Object.values(elements).filter(e => e.type === 'column');
  const beams = Object.values(elements).filter(e => e.type === 'beam');
  const slabs = Object.values(elements).filter(e => e.type === 'slab');
  const footings = Object.values(elements).filter(e => e.type === 'footing');

  // Calculate continuous moments first
  const { beamMoments: supportMoments } = calculateContinuousMoments(nodes, elements, takedown, beams.map(b => b.id), levels);

  // We can calculate diagrams per beam in the render loop or map here
  const getDiagramData = (b: Element) => {
    const w_dl = takedown.beamEquivalentLoads[b.id]?.dl || 0;
    const w_ll = takedown.beamEquivalentLoads[b.id]?.ll || 0;
    const pls = takedown.beamPointLoads[b.id] || [];
    const Ma_dl = supportMoments[b.id]?.dl?.Ma || 0;
    const Mb_dl = supportMoments[b.id]?.dl?.Mb || 0;
    const Ma_ll = supportMoments[b.id]?.ll?.Ma || 0;
    const Mb_ll = supportMoments[b.id]?.ll?.Mb || 0;
    const Tmax_dl = supportMoments[b.id]?.dl?.Tmax || 0;
    const Tmax_ll = supportMoments[b.id]?.ll?.Tmax || 0;
    const Tmax = designCode === 'ACI 318-19' ? (1.2 * Tmax_dl + 1.6 * Tmax_ll) : (1.4 * Tmax_dl + 1.7 * Tmax_ll);
    
    const ll_patterns = supportMoments[b.id]?.ll_patterns;
    const n1 = nodes[b.nodeIds[0]];
    const n2 = nodes[b.nodeIds[1]];
    if (!n1 || !n2) return null;
    const length = Math.sqrt(Math.pow(n2.x - n1.x, 2) + Math.pow(n2.y - n1.y, 2));
    return {
      ...calculateBeamDiagrams(n1, n2, w_dl, w_ll, pls, 1, Ma_dl, Mb_dl, Ma_ll, Mb_ll, b, designCode, ll_patterns, Tmax),
      length, w_dl, w_ll, Tmax
    };
  };

  const exportBeamsCSV = () => {
    let csv = 'Beam ID,Size,Span(m),w_dl(kg/m),w_ll(kg/m),Tu(kg-m),M+(kg-m),M-(kg-m),Vmax(kg),As_top(cm2),As_bot(cm2),Av_s(cm2/cm)\n';
    beams.forEach(b => {
      const data = getDiagramData(b);
      if (!data) return;
      const bLabel = b.id;
      csv += `${bLabel},${(b.properties?.width || 0.2)*100}x${(b.properties?.depth || 0.4)*100},${(data.length/50).toFixed(2)},${data.w_dl.toFixed(0)},${data.w_ll.toFixed(0)},${data.Tmax.toFixed(0)},${(data.maxPosMoment || 0).toFixed(0)},${(data.maxNegMoment || 0).toFixed(0)},${data.maxShear.toFixed(0)},${data.As_top.toFixed(2)},${data.As_bot.toFixed(2)},${data.Av_s.toFixed(2)}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Beam_Design_Schedule.csv';
    a.click();
  };

  const exportColumnsCSV = () => {
    let csv = 'Column ID,Location (X Y),DL (kg),LL (kg),Self Wt. (kg),Factored Pu (kg)\n';
    columns.forEach(col => {
      const node = nodes[col.nodeIds[0]];
      const dl = takedown.columnLoads[col.id]?.dl || 0;
      const ll = takedown.columnLoads[col.id]?.ll || 0;
      const topElev = levels[col.topLevelId || '']?.elevation ?? 3.0;
      const baseElev = levels[col.baseLevelId || '']?.elevation ?? 0.0;
      const colHeight = Math.max(0.1, topElev - baseElev + (col.topOffset || 0) - (col.baseOffset || 0));
      const width = col.properties?.width || 0.20;
      const depth = col.properties?.depth || 0.20;
      const selfWt = ignoreSelfWeight ? 0 : width * depth * colHeight * 2400;
      const netDl = Math.max(0, dl - selfWt);
      const pu = designCode === 'ACI 318-19' ? (1.2 * dl + 1.6 * ll) : (1.4 * dl + 1.7 * ll);
      csv += `${col.id},${node ? `"(${node.x.toFixed(1)}, ${node.y.toFixed(1)})"` : '-'},${netDl.toFixed(0)},${ll.toFixed(0)},${selfWt.toFixed(0)},${pu.toFixed(0)}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Column_Reactions.csv';
    a.click();
  };

  const exportSlabsCSV = () => {
    let csv = 'Slab ID,Area (m2),Type,Thick. (cm),w_dl (kg/m2),w_ll (kg/m2),+Mx (kg-m),+My (kg-m),Factored Load (kg)\n';
    slabs.forEach(slab => {
      const slabNodes = slab.nodeIds.map(id => nodes[id]).filter(Boolean);
      let area = 0;
      const n = slabNodes.length;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        area += slabNodes[i].x * slabNodes[j].y - slabNodes[j].x * slabNodes[i].y;
      }
      area = Math.abs(area / 2) / 2500;
      const sData = takedown.slabData?.[slab.id];
      const thickness = (slab.properties?.thickness || 0.15) * 100;
      const dl = sData?.w_dl || slab.properties?.dl || 0;
      const ll = sData?.w_ll || slab.properties?.ll || 0;
      const totalLoad = designCode === 'ACI 318-19' ? area * (1.2 * dl + 1.6 * ll) : area * (1.4 * dl + 1.7 * ll);
      const mx = sData ? sData.Mx_pos : 0;
      const my = sData ? sData.My_pos : 0;
      csv += `${slab.id},${area.toFixed(2)},${sData?.distribution || '2-way'},${thickness.toFixed(0)},${dl.toFixed(0)},${ll.toFixed(0)},${mx > 0 ? mx.toFixed(0) : '-'},${my > 0 ? my.toFixed(0) : '-'},${totalLoad.toFixed(0)}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Slab_Information.csv';
    a.click();
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 overflow-auto flex justify-center p-8 print:p-0 print:bg-white">
      <div className="bg-white text-black w-full max-w-4xl min-h-full rounded shadow-2xl p-8 print:shadow-none print:w-full print:max-w-full">
        {/* Header - Hidden in app, visible in print but styled well */}
        <div className="flex justify-between items-start border-b-2 border-gray-800 pb-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold uppercase tracking-wider">Structural Calculation Report</h1>
            <p className="text-gray-600 mt-2">Project: StructuralApp v2 Preliminary Design</p>
            <p className="text-gray-600">Date: {new Date().toLocaleDateString()}</p>
          </div>
          <div className="text-right text-sm">
            <p><strong>Code:</strong> {designCode}</p>
            <p><strong>Load Comb:</strong> {designCode === 'ACI 318-19' ? 'U = 1.2DL + 1.6LL' : 'U = 1.4DL + 1.7LL'}</p>
            <p><strong>Units:</strong> kg, m</p>
            <p className="text-red-600 font-bold mt-2">Gravity Axial Loads Only</p>
            {ignoreSelfWeight && <p className="text-orange-600 font-bold">⚠️ Self-Weight Ignored</p>}
          </div>
        </div>

        {/* Buttons - Hidden in print */}
        <div className="flex gap-4 mb-8 print:hidden justify-end flex-wrap">
          <button 
            onClick={() => setDetailedMode(!detailedMode)}
            className="bg-green-600 text-white px-4 py-2 rounded shadow hover:bg-green-700 font-bold"
          >
            {detailedMode ? '📝 Simple Mode' : '🔍 Detailed Mode'}
          </button>
          <button 
            onClick={exportColumnsCSV}
            className="bg-emerald-600 text-white px-4 py-2 rounded shadow hover:bg-emerald-700 font-bold"
          >
            📊 CSV (Columns)
          </button>
          <button 
            onClick={exportBeamsCSV}
            className="bg-emerald-600 text-white px-4 py-2 rounded shadow hover:bg-emerald-700 font-bold"
          >
            📊 CSV (Beams)
          </button>
          <button 
            onClick={exportSlabsCSV}
            className="bg-emerald-600 text-white px-4 py-2 rounded shadow hover:bg-emerald-700 font-bold"
          >
            📊 CSV (Slabs)
          </button>
          <button 
            onClick={() => window.print()}
            className="bg-blue-600 text-white px-6 py-2 rounded shadow hover:bg-blue-700 font-bold"
          >
            🖨️ Print Report
          </button>
          <button 
            onClick={onClose}
            className="bg-gray-200 text-gray-800 px-6 py-2 rounded shadow hover:bg-gray-300 font-bold"
          >
            ❌ Close
          </button>
        </div>

        {/* Design Criteria */}
        <section className="mb-12" style={{ pageBreakInside: 'avoid' }}>
          <h2 className="text-xl font-bold mb-4 bg-gray-100 p-2 border-l-4 border-blue-600">Design Criteria & Materials</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p><strong>Concrete Strength (f'c):</strong> 240 kg/cm²</p>
              <p><strong>Concrete Density:</strong> 2,400 kg/m³</p>
            </div>
            <div>
              <p><strong>Main Rebar Yield (fy):</strong> 4,000 kg/cm²</p>
              <p><strong>Stirrup Yield (fyt):</strong> 2,400 kg/cm²</p>
            </div>
          </div>
        </section>

        {/* 1. Column Reactions */}
        <section className="mb-12" style={{ pageBreakInside: 'avoid' }}>
          <h2 className="text-xl font-bold mb-4 bg-gray-100 p-2 border-l-4 border-blue-600">1. Column Reactions (Gravity Only)</h2>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-800 text-white">
                <th className="p-2 border border-gray-600">Column ID</th>
                <th className="p-2 border border-gray-600">Location (X, Y)</th>
                <th className="p-2 border border-gray-600 text-right">DL (kg)</th>
                <th className="p-2 border border-gray-600 text-right">LL (kg)</th>
                <th className="p-2 border border-gray-600 text-right">Self Wt. (kg)</th>
                <th className="p-2 border border-gray-600 text-right">Factored Pu (kg)</th>
              </tr>
            </thead>
            <tbody>
              {columns.map((col, idx) => {
                const node = nodes[col.nodeIds[0]];
                const dl = takedown.columnLoads[col.id]?.dl || 0;
                const ll = takedown.columnLoads[col.id]?.ll || 0;
                
                const topElev = levels[col.topLevelId || '']?.elevation ?? 3.0;
                const baseElev = levels[col.baseLevelId || '']?.elevation ?? 0.0;
                const colHeight = Math.max(0.1, topElev - baseElev + (col.topOffset || 0) - (col.baseOffset || 0));
                const width = col.properties?.width || 0.20;
                const depth = col.properties?.depth || 0.20;
                const selfWt = ignoreSelfWeight ? 0 : width * depth * colHeight * 2400;
                const netDl = Math.max(0, dl - selfWt);
                
                const pu = designCode === 'ACI 318-19' ? (1.2 * dl + 1.6 * ll) : (1.4 * dl + 1.7 * ll);

                return (
                  <tr key={col.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="p-2 border border-gray-300">{col.id.substring(0, 8)}</td>
                    <td className="p-2 border border-gray-300">{node ? `(${node.x.toFixed(1)}, ${node.y.toFixed(1)})` : '-'}</td>
                    <td className="p-2 border border-gray-300 text-right">{netDl.toFixed(0)}</td>
                    <td className="p-2 border border-gray-300 text-right">{ll.toFixed(0)}</td>
                    <td className="p-2 border border-gray-300 text-right text-gray-500">{selfWt.toFixed(0)}</td>
                    <td className="p-2 border border-gray-300 text-right font-bold">{pu.toFixed(0)}</td>
                  </tr>
                );
              })}
              {columns.length === 0 && <tr><td colSpan={3} className="p-4 text-center text-gray-500">No columns found.</td></tr>}
            </tbody>
          </table>
        </section>

        {/* 2. Beam Design Forces */}
        <section className="mb-12" style={{ pageBreakInside: 'avoid' }}>
          <h2 className="text-xl font-bold mb-4 bg-gray-100 p-2 border-l-4 border-blue-600">2. Beam Design Forces</h2>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-800 text-white">
                <th className="p-2 border border-gray-600">Beam ID</th>
                <th className="p-2 border border-gray-600">Size (cm)</th>
                <th className="p-2 border border-gray-600">Span (m)</th>
                <th className="p-2 border border-gray-600 text-right">w_dl (kg/m)</th>
                <th className="p-2 border border-gray-600 text-right">w_ll (kg/m)</th>
                <th className="p-2 border border-gray-600 text-right">Tu (kg-m)</th>
                <th className="p-2 border border-gray-600 text-right">M+ (kg-m)</th>
                <th className="p-2 border border-gray-600 text-right">M- (kg-m)</th>
                <th className="p-2 border border-gray-600 text-right">V max (kg)</th>
                <th className="p-2 border border-gray-600 text-right">As+ / As- (cm²)</th>
                {detailedMode && (
                  <>
                    <th className="p-2 border border-gray-600 text-right bg-gray-700">d (cm)</th>
                    <th className="p-2 border border-gray-600 text-right bg-gray-700">β₁</th>
                    <th className="p-2 border border-gray-600 text-right bg-gray-700">λs</th>
                    <th className="p-2 border border-gray-600 text-right bg-gray-700">At/s (cm²/cm)</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {beams.map((beam, idx) => {
                const bDiag = getDiagramData(beam);
                const n1 = nodes[beam.nodeIds[0]];
                const n2 = nodes[beam.nodeIds[1]];
                const dx = n2 ? n2.x - n1.x : 0;
                const dy = n2 ? n2.y - n1.y : 0;
                const length = Math.sqrt(dx * dx + dy * dy) / 50;
                const width = (beam.properties?.width || 0.20) * 100;
                const depth = (beam.properties?.depth || 0.40) * 100;
                const w_dl = takedown.beamEquivalentLoads[beam.id]?.dl || 0;
                const w_ll = takedown.beamEquivalentLoads[beam.id]?.ll || 0;
                const Tu_dl = takedown.beamTorsionalLoads[beam.id]?.dl || 0;
                const Tu_ll = takedown.beamTorsionalLoads[beam.id]?.ll || 0;
                const Tu_total = designCode === 'ACI 318-19' ? (1.2 * Tu_dl + 1.6 * Tu_ll) : (1.4 * Tu_dl + 1.7 * Tu_ll);

                return (
                  <tr key={beam.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="p-2 border border-gray-300">{beam.id.substring(0, 8)}</td>
                    <td className="p-2 border border-gray-300">{width.toFixed(0)}x{depth.toFixed(0)}</td>
                    <td className="p-2 border border-gray-300">{length.toFixed(2)}</td>
                    <td className="p-2 border border-gray-300 text-right">{w_dl.toFixed(0)}</td>
                    <td className="p-2 border border-gray-300 text-right">{w_ll.toFixed(0)}</td>
                    <td className="p-2 border border-gray-300 text-right font-bold text-indigo-600">{Tu_total > 0 ? Tu_total.toFixed(0) : '-'}</td>
                    <td className="p-2 border border-gray-300 text-right font-bold text-red-600">{bDiag && (bDiag.maxPosMoment || 0) > 0 ? (bDiag.maxPosMoment || 0).toFixed(0) : '0'}</td>
                    <td className="p-2 border border-gray-300 text-right font-bold text-blue-600">{bDiag ? (bDiag.maxNegMoment || 0).toFixed(0) : '0'}</td>
                    <td className="p-2 border border-gray-300 text-right font-bold text-green-600">{bDiag ? bDiag.maxShear.toFixed(0) : '-'}</td>
                    <td className="p-2 border border-gray-300 text-right font-bold">{bDiag ? `${bDiag.As_bot.toFixed(2)} / ${bDiag.As_top.toFixed(2)}` : '-'}</td>
                    {detailedMode && (
                      <>
                        <td className="p-2 border border-gray-300 text-right text-gray-500 bg-gray-100">{bDiag?.details?.d?.toFixed(1) || '-'}</td>
                        <td className="p-2 border border-gray-300 text-right text-gray-500 bg-gray-100">{bDiag?.details?.botParams?.beta1?.toFixed(2) || '-'}</td>
                        <td className="p-2 border border-gray-300 text-right text-gray-500 bg-gray-100">{bDiag?.details?.shear?.lambda_s?.toFixed(2) || '-'}</td>
                        <td className="p-2 border border-gray-300 text-right text-purple-600 bg-gray-100 font-bold">{bDiag?.details?.shear?.At_s ? bDiag.details.shear.At_s.toFixed(3) : '-'}</td>
                      </>
                    )}
                  </tr>
                );
              })}
              {beams.length === 0 && <tr><td colSpan={detailedMode ? 14 : 10} className="p-4 text-center text-gray-500">No beams found.</td></tr>}
            </tbody>
          </table>
        </section>

        {/* 3. Slab Information */}
        <section className="mb-12" style={{ pageBreakInside: 'avoid' }}>
          <h2 className="text-xl font-bold mb-4 bg-gray-100 p-2 border-l-4 border-blue-600">3. Slab Information</h2>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-800 text-white">
                <th className="p-2 border border-gray-600">Slab ID</th>
                <th className="p-2 border border-gray-600 text-right">Area (m²)</th>
                <th className="p-2 border border-gray-600">Type</th>
                <th className="p-2 border border-gray-600 text-right">Thick. (cm)</th>
                <th className="p-2 border border-gray-600 text-right">w_dl (kg/m²)</th>
                <th className="p-2 border border-gray-600 text-right">w_ll (kg/m²)</th>
                <th className="p-2 border border-gray-600 text-right">+Mx (kg-m)</th>
                <th className="p-2 border border-gray-600 text-right">+My (kg-m)</th>
                <th className="p-2 border border-gray-600 text-right">Factored Load (kg)</th>
              </tr>
            </thead>
            <tbody>
              {slabs.map((slab, idx) => {
                const slabNodes = slab.nodeIds.map(id => nodes[id]).filter(Boolean);
                let area = 0;
                const n = slabNodes.length;
                for (let i = 0; i < n; i++) {
                  const j = (i + 1) % n;
                  area += slabNodes[i].x * slabNodes[j].y - slabNodes[j].x * slabNodes[i].y;
                }
                area = Math.abs(area / 2) / 2500;
                const sData = takedown.slabData?.[slab.id];
                const thickness = (slab.properties?.thickness || 0.15) * 100;
                const dl = sData?.w_dl || slab.properties?.dl || 0;
                const ll = sData?.w_ll || slab.properties?.ll || 0;
                const totalLoad = designCode === 'ACI 318-19' ? area * (1.2 * dl + 1.6 * ll) : area * (1.4 * dl + 1.7 * ll);
                
                const mx = sData ? sData.Mx_pos : 0;
                const my = sData ? sData.My_pos : 0;

                return (
                  <tr key={slab.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="p-2 border border-gray-300">{slab.id.substring(0, 8)}</td>
                    <td className="p-2 border border-gray-300 text-right">{area.toFixed(2)}</td>
                    <td className="p-2 border border-gray-300">{sData?.distribution || '2-way'}</td>
                    <td className="p-2 border border-gray-300 text-right">{thickness.toFixed(0)}</td>
                    <td className="p-2 border border-gray-300 text-right">{dl.toFixed(0)}</td>
                    <td className="p-2 border border-gray-300 text-right">{ll.toFixed(0)}</td>
                    <td className="p-2 border border-gray-300 text-right font-bold text-red-600">{mx > 0 ? mx.toFixed(0) : '-'}</td>
                    <td className="p-2 border border-gray-300 text-right font-bold text-blue-600">{my > 0 ? my.toFixed(0) : '-'}</td>
                    <td className="p-2 border border-gray-300 text-right font-bold">{totalLoad.toFixed(0)}</td>
                  </tr>
                );
              })}
              {slabs.length === 0 && <tr><td colSpan={5} className="p-4 text-center text-gray-500">No slabs found.</td></tr>}
            </tbody>
          </table>
        </section>
        {/* 4. Beam Cross Sections */}
        {beams.some(b => b.properties?.rebarTopLayers || b.properties?.rebarBotLayers) && (
          <section className="mb-12" style={{ pageBreakInside: 'avoid' }}>
            <h2 className="text-xl font-bold mb-4 bg-gray-100 p-2 border-l-4 border-blue-600">4. Beam Cross Sections</h2>
            <div className="flex flex-wrap gap-8">
              {beams.map(beam => {
                const props = beam.properties;
                if (!props?.rebarTopLayers && !props?.rebarBotLayers) return null;
                const width = (props.width || 0.2) * 100;
                const height = (props.depth || 0.4) * 100;
                const d_eff = height - (props.coverCm || 3.5) - 0.9 - 1.25; // approx
                
                return (
                  <div key={beam.id} className="border border-gray-300 p-4 rounded bg-white text-center">
                    <h3 className="font-bold text-lg mb-2">Beam {beam.id.substring(0, 8)}</h3>
                    <div className="flex gap-8 justify-center">
                      <div>
                        <div className="text-sm font-semibold mb-1">Mid-span</div>
                        <svg width={120} height={200} className="border border-gray-200">
                          {/* Beam Outline */}
                          <rect x={10} y={10} width={100} height={180} fill="#f3f4f6" stroke="#000" strokeWidth={2} />
                          {/* Stirrup */}
                          <rect x={15} y={15} width={90} height={170} fill="none" stroke="#666" strokeWidth={1} />
                          {/* Bot Bars (Mid-span Highlight) */}
                          {props.rebarBotLayers?.map((layer: any, i: number) => (
                            layer.n > 0 && <circle key={i} cx={60} cy={190 - 20 - i*25} r={4} fill="#ef4444" />
                          ))}
                          {/* Top Bars */}
                          {props.rebarTopLayers?.map((layer: any, i: number) => (
                            layer.n > 0 && <circle key={i} cx={60} cy={10 + 20 + i*25} r={3} fill="#9ca3af" />
                          ))}
                          <text x={60} y={205} fontSize={10} textAnchor="middle">{width} x {height} cm</text>
                        </svg>
                      </div>
                      <div>
                        <div className="text-sm font-semibold mb-1">At Support</div>
                        <svg width={120} height={200} className="border border-gray-200">
                          {/* Beam Outline */}
                          <rect x={10} y={10} width={100} height={180} fill="#f3f4f6" stroke="#000" strokeWidth={2} />
                          {/* Stirrup */}
                          <rect x={15} y={15} width={90} height={170} fill="none" stroke="#666" strokeWidth={1} />
                          {/* Bot Bars */}
                          {props.rebarBotLayers?.map((layer: any, i: number) => (
                            layer.n > 0 && <circle key={i} cx={60} cy={190 - 20 - i*25} r={3} fill="#9ca3af" />
                          ))}
                          {/* Top Bars (Support Highlight) */}
                          {props.rebarTopLayers?.map((layer: any, i: number) => (
                            layer.n > 0 && <circle key={i} cx={60} cy={10 + 20 + i*25} r={4} fill="#3b82f6" />
                          ))}
                          <text x={60} y={205} fontSize={10} textAnchor="middle">d_eff ≈ {d_eff.toFixed(1)} cm</text>
                        </svg>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 5. Column Cross Sections */}
        {columns.some(c => c.properties?.totalBars) && (
          <section className="mb-12" style={{ pageBreakInside: 'avoid' }}>
            <h2 className="text-xl font-bold mb-4 bg-gray-100 p-2 border-l-4 border-blue-600">5. Column Cross Sections</h2>
            <div className="flex flex-wrap gap-8">
              {columns.map(col => {
                const props = col.properties;
                if (!props?.totalBars) return null;
                const w = (props.width || 0.2) * 100;
                const h = (props.depth || 0.2) * 100;
                const numBars = props.totalBars || 8;
                return (
                  <div key={col.id} className="border border-gray-300 p-4 rounded bg-white text-center">
                    <h3 className="font-bold text-lg mb-2">Column {col.id.substring(0, 8)}</h3>
                    <svg width={120} height={120} className="border border-gray-200">
                      <rect x={10} y={10} width={100} height={100} fill="#f3f4f6" stroke="#000" strokeWidth={2} />
                      <rect x={20} y={20} width={80} height={80} fill="none" stroke="#666" strokeWidth={1} />
                      {Array.from({ length: numBars }).map((_, i) => {
                        const angle = (i / numBars) * 2 * Math.PI;
                        const r = 40; // Approx tie radius
                        return <circle key={i} cx={60 + r * Math.cos(angle)} cy={60 + r * Math.sin(angle)} r={4} fill="#10b981" />;
                      })}
                      <text x={60} y={118} fontSize={10} textAnchor="middle">{w} x {h} cm</text>
                    </svg>
                    <div className="text-xs mt-2">{numBars}-DB{props.barSize}</div>
                    <div className="text-xs text-gray-500">{props.tieSize}@{props.tieSpacingCm}</div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 6. Slab Detailing */}
        {slabs.some(s => s.properties?.userRebar) && (
          <section className="mb-12" style={{ pageBreakInside: 'avoid' }}>
            <h2 className="text-xl font-bold mb-4 bg-gray-100 p-2 border-l-4 border-blue-600">6. Slab Detailing</h2>
            <div className="flex flex-wrap gap-8">
              {slabs.map(slab => {
                const props = slab.properties;
                if (!props?.userRebar) return null;
                const rb = props.userRebar;
                const t = (props.thickness || 0.15) * 100;
                return (
                  <div key={slab.id} className="border border-gray-300 p-4 rounded bg-white flex flex-col items-center">
                    <h3 className="font-bold text-lg mb-2">Slab {slab.id.substring(0, 8)}</h3>
                    <div className="flex gap-4">
                      {/* Plan View */}
                      <div className="text-center">
                        <div className="text-xs mb-1">Plan View</div>
                        <svg width={120} height={120} className="border border-gray-200">
                          <rect x={10} y={10} width={100} height={100} fill="#f3f4f6" stroke="#000" strokeWidth={2} />
                          <line x1={10} y1={60} x2={110} y2={60} stroke="#ef4444" strokeWidth={2} strokeDasharray="4" />
                          <line x1={60} y1={10} x2={60} y2={110} stroke="#3b82f6" strokeWidth={2} strokeDasharray="4" />
                          <text x={115} y={63} fontSize={8} fill="#ef4444">{rb.botX}</text>
                          <text x={60} y={10} fontSize={8} fill="#3b82f6" textAnchor="middle">{rb.botY}</text>
                        </svg>
                      </div>
                      {/* Section View */}
                      <div className="text-center">
                        <div className="text-xs mb-1">Section View</div>
                        <svg width={120} height={80} className="border border-gray-200 mt-5">
                          <rect x={10} y={20} width={100} height={40} fill="#f3f4f6" stroke="#000" strokeWidth={2} />
                          {/* Bot bars */}
                          <line x1={10} y1={52} x2={110} y2={52} stroke="#ef4444" strokeWidth={2} />
                          <circle cx={40} cy={52} r={3} fill="#ef4444" />
                          <circle cx={60} cy={52} r={3} fill="#ef4444" />
                          <circle cx={80} cy={52} r={3} fill="#ef4444" />
                          {/* Top bars */}
                          <line x1={10} y1={28} x2={110} y2={28} stroke="#3b82f6" strokeWidth={2} />
                          <circle cx={40} cy={28} r={3} fill="#3b82f6" />
                          <circle cx={60} cy={28} r={3} fill="#3b82f6" />
                          <circle cx={80} cy={28} r={3} fill="#3b82f6" />
                          <text x={10} y={15} fontSize={8}>t = {t.toFixed(0)}cm</text>
                        </svg>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 7. Footings */}
        {footings.length > 0 && (
          <section className="mb-12" style={{ pageBreakInside: 'avoid' }}>
            <h2 className="text-xl font-bold mb-4 bg-gray-100 p-2 border-l-4 border-blue-600">7. Footing Information & Detailing</h2>
            <div className="flex flex-wrap gap-8">
              {footings.map(ftg => {
                const props = ftg.properties;
                const B = props?.B || 1.5;
                const L = props?.L || 1.5;
                const t = props?.thickness || 0.4;
                const rbSize = props?.rebarSize || 16;
                const rbSp = props?.rebarSpacingCm || 20;
                return (
                  <div key={ftg.id} className="border border-gray-300 p-4 rounded bg-white flex flex-col items-center">
                    <h3 className="font-bold text-lg mb-2">Footing {ftg.id.substring(0, 8)}</h3>
                    <div className="text-sm mb-2 text-center">
                      <div>{B}m x {L}m x {t}m</div>
                      <div>Rebar: DB{rbSize} @ {rbSp}cm</div>
                    </div>
                    <div className="flex gap-4">
                      <div className="text-center">
                        <div className="text-xs mb-1">Plan View</div>
                        <svg width={120} height={120} className="border border-gray-200">
                          <rect x={10} y={10} width={100} height={100} fill="#f3f4f6" stroke="#000" strokeWidth={2} />
                          <rect x={50} y={50} width={20} height={20} fill="#ccc" stroke="#000" />
                          <line x1={10} y1={30} x2={110} y2={30} stroke="#999" strokeDasharray="2" />
                          <line x1={10} y1={90} x2={110} y2={90} stroke="#999" strokeDasharray="2" />
                          <line x1={30} y1={10} x2={30} y2={110} stroke="#999" strokeDasharray="2" />
                          <line x1={90} y1={10} x2={90} y2={110} stroke="#999" strokeDasharray="2" />
                        </svg>
                      </div>
                      <div className="text-center">
                        <div className="text-xs mb-1">Section View</div>
                        <svg width={120} height={80} className="border border-gray-200 mt-5">
                          <rect x={10} y={40} width={100} height={30} fill="#f3f4f6" stroke="#000" strokeWidth={2} />
                          <rect x={50} y={10} width={20} height={30} fill="#ccc" stroke="#000" />
                          <line x1={10} y1={65} x2={110} y2={65} stroke="#ef4444" strokeWidth={2} />
                          <circle cx={30} cy={65} r={3} fill="#ef4444" />
                          <circle cx={50} cy={65} r={3} fill="#ef4444" />
                          <circle cx={70} cy={65} r={3} fill="#ef4444" />
                          <circle cx={90} cy={65} r={3} fill="#ef4444" />
                        </svg>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

      </div>
    </div>
  );
};
