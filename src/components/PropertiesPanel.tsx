import React from 'react';
import { useAppStore } from '../store/useAppStore';
import { Trash2 } from 'lucide-react';

export const PropertiesPanel: React.FC = () => {
  const activeTool = useAppStore(state => state.activeTool);
  const selectedElementId = useAppStore(state => state.selectedElementId);
  const elements = useAppStore(state => state.elements);
  const updateElement = useAppStore(state => state.updateElement);
  const deleteElement = useAppStore(state => state.deleteElement);
  const changeElementId = useAppStore(state => state.changeElementId);
  
  const levels = useAppStore(state => state.levels);
  const activeLevelId = useAppStore(state => state.activeLevelId);

  const selectedElement = selectedElementId ? elements[selectedElementId] : null;

  return (
    <div className="w-80 bg-[#252526] border-l border-[#333] flex flex-col">
      <div className="h-14 border-b border-[#333] flex items-center px-4 font-bold text-sm">
        Properties
      </div>
      {selectedElement ? (
        <div className="flex flex-col gap-4 p-4 overflow-y-auto">
          <div className="bg-[#1e1e1e] p-3 rounded border border-[#444]">
            <div className="text-sm font-semibold mb-2">Element Info</div>
            <label className="text-xs flex flex-col gap-1 text-gray-400 mb-2">
              ID
              <input 
                key={selectedElement.id}
                type="text" 
                className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500 text-white"
                defaultValue={selectedElement.id}
                onBlur={e => {
                  const newId = e.target.value.trim();
                  if (newId && newId !== selectedElement.id) {
                    if (elements[newId]) {
                      alert(`ID "${newId}" is already in use.`);
                      e.target.value = selectedElement.id;
                    } else {
                      changeElementId(selectedElement.id, newId);
                    }
                  }
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  }
                }}
              />
            </label>
            <div className="text-xs text-gray-400 capitalize">Type: {selectedElement.type}</div>
          </div>

          {selectedElement.type === 'slab' && (
            <div className="bg-[#1e1e1e] p-3 rounded border border-[#444] flex flex-col gap-3">
              <div className="text-sm font-semibold">Slab Properties</div>
              <label className="text-xs flex flex-col gap-1">
                Load Distribution
                <select 
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                  value={selectedElement.properties?.distribution || 'auto'}
                  onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, distribution: e.target.value }})}
                >
                  <option value="auto">Auto (Ratio &gt; 2 = 1-Way)</option>
                  <option value="1-way">1-Way (Longest direction)</option>
                  <option value="2-way">2-Way</option>
                </select>
              </label>
              <label className="text-xs flex flex-col gap-1 border-t border-[#444] pt-2">
                Superimposed Dead Load (kg/m²)
                <input 
                  type="number" 
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                  value={selectedElement.properties?.dl || 0}
                  onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, dl: Number(e.target.value) }})}
                />
              </label>
              <label className="text-xs flex flex-col gap-1">
                Live Load (kg/m²)
                <input 
                  type="number" 
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                  value={selectedElement.properties?.ll || 0}
                  onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, ll: Number(e.target.value) }})}
                />
              </label>
              <div className="text-sm font-semibold border-t border-[#444] mt-2 pt-2">Section Properties</div>
              <label className="text-xs flex flex-col gap-1">
                Thickness (m)
                <input 
                  type="number" 
                  step="0.01"
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                  value={selectedElement.properties?.thickness || 0.15}
                  onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, thickness: Number(e.target.value) }})}
                />
              </label>
              <label className="text-xs flex items-center gap-2 mt-2">
                <input 
                  type="checkbox"
                  className="bg-[#333] border-[#555] rounded outline-none accent-blue-500"
                  checked={selectedElement.properties?.rigidDiaphragm ?? true}
                  onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, rigidDiaphragm: e.target.checked }})}
                />
                Rigid Diaphragm (In-plane stiffness)
              </label>
              <div className="text-sm font-semibold border-t border-[#444] mt-2 pt-2">Material Properties</div>
              <div className="flex gap-2 mt-2">
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  f'<sub>c</sub> (ksc)
                  <input 
                    type="number" 
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.fcPrime || 240}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, fcPrime: Number(e.target.value) }})}
                  />
                </label>
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  f<sub>y</sub> (ksc)
                  <select 
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.fy || 4000}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, fy: Number(e.target.value) }})}
                  >
                    <option value={2400}>SR24 (2,400)</option>
                    <option value={3000}>SD30 (3,000)</option>
                    <option value={4000}>SD40 (4,000)</option>
                    <option value={5000}>SD50 (5,000)</option>
                  </select>
                </label>
              </div>

              {/* ─── SLAB TYPE + REBAR ─── */}
              <div className="text-sm font-semibold border-t border-[#444] mt-2 pt-2">Slab Type</div>
              <select className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none text-xs"
                value={selectedElement.properties?.slabType || '2-Way CIP'}
                onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, slabType: e.target.value }})}>
                <option value="2-Way CIP">2-Way Cast-In-Place</option>
                <option value="1-Way CIP">1-Way Cast-In-Place</option>
                <option value="1-Way Precast">1-Way Precast (Simple Span)</option>
              </select>
              {(selectedElement.properties?.slabType || '2-Way CIP').startsWith('1-Way') && (
                <div className="flex gap-3 items-center text-xs mt-1">
                  <span className="text-gray-400">Span Direction:</span>
                  {['X','Y'].map(dir => (
                    <label key={dir} className="flex items-center gap-1 cursor-pointer">
                      <input type="radio" name={`spanDir-${selectedElement.id}`} value={dir}
                        checked={(selectedElement.properties?.spanDirection || 'X') === dir}
                        onChange={() => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, spanDirection: dir }})} />
                      {dir}
                    </label>
                  ))}
                </div>
              )}

              <div className="text-sm font-semibold border-t border-[#444] mt-2 pt-2">User Reinforcement (per 1m width)</div>
              <div className="text-xs text-gray-400 mb-1">Size (mm) + Spacing (cm). Leave empty = auto.</div>
              {(['Bot-X|rebarBotX','Bot-Y|rebarBotY','Top-X|rebarTopX','Top-Y|rebarTopY'] as const).map(item => {
                const [label, key] = item.split('|');
                return (
                  <div key={key} className="flex gap-2 items-center mt-1">
                    <span className="text-xs w-14 text-gray-300">{label}:</span>
                    <span className="text-xs text-gray-500">DB</span>
                    <input type="number" placeholder="mm" step="1"
                      className="bg-[#333] border border-[#555] rounded px-1 py-0.5 w-12 text-xs"
                      value={(selectedElement.properties?.[key] as any)?.size || ''}
                      onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, [key]: { ...((selectedElement.properties?.[key] as any) || {}), size: Number(e.target.value) }}})} />
                    <span className="text-xs text-gray-500">@</span>
                    <input type="number" placeholder="cm" step="1"
                      className="bg-[#333] border border-[#555] rounded px-1 py-0.5 w-12 text-xs"
                      value={(selectedElement.properties?.[key] as any)?.spacing || ''}
                      onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, [key]: { ...((selectedElement.properties?.[key] as any) || {}), spacing: Number(e.target.value) }}})} />
                    <span className="text-xs text-gray-500">cm</span>
                  </div>
                );
              })}
            </div>
          )}

          {selectedElement.type === 'beam' && (
            <div className="bg-[#1e1e1e] p-3 rounded border border-[#444] flex flex-col gap-3">
              <div className="text-sm font-semibold">Beam Line Loads</div>
              <label className="text-xs flex flex-col gap-1">
                Dead Load (kg/m)
                <input 
                  type="number" 
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                  value={selectedElement.properties?.dl || 0}
                  onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, dl: Number(e.target.value) }})}
                />
              </label>
              <label className="text-xs flex flex-col gap-1">
                Live Load (kg/m)
                <input 
                  type="number" 
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                  value={selectedElement.properties?.ll || 0}
                  onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, ll: Number(e.target.value) }})}
                />
              </label>

              <div className="text-sm font-semibold mt-2 border-t border-[#444] pt-2">Manual Point Loads</div>
              {(selectedElement.properties?.pointLoads || []).map((pl: any, idx: number) => (
                <div key={idx} className="flex gap-2 items-center">
                  <input 
                    type="number" 
                    placeholder="Load (kg)" 
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 w-20 outline-none focus:border-blue-500 text-xs"
                    value={pl.P || ''}
                    onChange={e => {
                      const newPLs = [...(selectedElement.properties?.pointLoads || [])];
                      newPLs[idx] = { ...newPLs[idx], P: Number(e.target.value) };
                      updateElement(selectedElement.id, { properties: { ...selectedElement.properties, pointLoads: newPLs }});
                    }}
                  />
                  <input 
                    type="number" 
                    placeholder="Dist (m)" 
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 w-20 outline-none focus:border-blue-500 text-xs"
                    value={pl.x || ''}
                    onChange={e => {
                      const newPLs = [...(selectedElement.properties?.pointLoads || [])];
                      newPLs[idx] = { ...newPLs[idx], x: Number(e.target.value) };
                      updateElement(selectedElement.id, { properties: { ...selectedElement.properties, pointLoads: newPLs }});
                    }}
                  />
                  <button 
                    className="text-red-500 hover:text-red-400 text-xs"
                    onClick={() => {
                      const newPLs = (selectedElement.properties?.pointLoads || []).filter((_: any, i: number) => i !== idx);
                      updateElement(selectedElement.id, { properties: { ...selectedElement.properties, pointLoads: newPLs }});
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <button 
                className="text-xs bg-[#333] hover:bg-[#444] py-1 rounded transition-colors flex justify-center items-center h-6"
                onClick={() => {
                  const newPLs = [...(selectedElement.properties?.pointLoads || []), { P: 0, x: 0 }];
                  updateElement(selectedElement.id, { properties: { ...selectedElement.properties, pointLoads: newPLs }});
                }}
              >
                + Add Point Load
              </button>

              <div className="text-sm font-semibold border-t border-[#444] mt-2 pt-2">Boundary Conditions</div>
              <div className="flex gap-2">
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  Start (N1) Support
                  <select 
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.supportN1 || 'continuous'}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, supportN1: e.target.value }})}
                  >
                    <option value="continuous">Continuous</option>
                    <option value="pinned">Pinned (Simple Span)</option>
                    <option value="fixed">Fixed</option>
                    <option value="free">Free (Cantilever)</option>
                  </select>
                </label>
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  End (N2) Support
                  <select 
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.supportN2 || 'continuous'}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, supportN2: e.target.value }})}
                  >
                    <option value="continuous">Continuous</option>
                    <option value="pinned">Pinned (Simple Span)</option>
                    <option value="fixed">Fixed</option>
                    <option value="free">Free (Cantilever)</option>
                  </select>
                </label>
              </div>

              <div className="text-sm font-semibold border-t border-[#444] mt-2 pt-2">Material Properties</div>
              <div className="flex gap-2 mt-2">
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  f'<sub>c</sub> (ksc)
                  <input 
                    type="number" 
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.fcPrime || 240}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, fcPrime: Number(e.target.value) }})}
                  />
                </label>
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  f<sub>y</sub> (ksc)
                  <select 
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.fy || 4000}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, fy: Number(e.target.value) }})}
                  >
                    <option value={2400}>SR24 (2,400)</option>
                    <option value={3000}>SD30 (3,000)</option>
                    <option value={4000}>SD40 (4,000)</option>
                    <option value={5000}>SD50 (5,000)</option>
                  </select>
                </label>
              </div>
              <label className="text-xs flex flex-col gap-1 mt-2">
                Stirrup f<sub>yt</sub> (ksc)
                <select 
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                  value={selectedElement.properties?.fyStirrup || 2400}
                  onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, fyStirrup: Number(e.target.value) }})}
                >
                  <option value={2400}>SR24 (2,400)</option>
                  <option value={3000}>SD30 (3,000)</option>
                  <option value={4000}>SD40 (4,000)</option>
                  <option value={5000}>SD50 (5,000)</option>
                </select>
              </label>

              <div className="text-sm font-semibold border-t border-[#444] mt-2 pt-2">Geometry & Section Properties</div>
              <label className="text-xs flex flex-col gap-1 mt-2">
                Base Offset (m)
                <input 
                  type="number" step="0.05"
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                  value={selectedElement.properties?.baseOffset || 0}
                  onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, baseOffset: Number(e.target.value) }})}
                />
              </label>
              <div className="flex gap-2 mt-2">
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  Width (m)
                  <input 
                    type="number" 
                    step="0.01"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.width || 0.20}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, width: Number(e.target.value) }})}
                  />
                </label>
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  Depth (m)
                  <input 
                    type="number" 
                    step="0.01"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.depth || 0.40}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, depth: Number(e.target.value) }})}
                  />
                </label>
              </div>
              <div className="flex gap-2 mt-2">
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  J (m⁴)
                  <input 
                    type="number" 
                    step="0.0001"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.J || 0}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, J: Number(e.target.value) }})}
                    placeholder="Torsional Const."
                  />
                </label>
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  Iy (m⁴)
                  <input 
                    type="number" 
                    step="0.0001"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.Iy || 0}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, Iy: Number(e.target.value) }})}
                    placeholder="Weak axis MOI"
                  />
                </label>
              </div>

              {/* ─── USER-DEFINED REINFORCEMENT ─── */}
              <div className="text-sm font-semibold border-t border-[#444] mt-2 pt-2">User-Defined Reinforcement</div>
              <div className="text-xs text-gray-400 mb-1 leading-tight">Leave empty to use auto-design. Cover = clear cover to stirrup face.</div>

              {/* Cover */}
              <div className="flex gap-2 items-center mt-1">
                <span className="text-xs w-24 text-gray-300">Cover (cm):</span>
                <input
                  type="number" step="0.5" placeholder="3.5"
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 w-20 text-xs"
                  value={selectedElement.properties?.coverCm ?? ''}
                  onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, coverCm: Number(e.target.value) }})}
                />
                <span className="text-xs text-gray-500">(def: 3.5)</span>
              </div>

              {/* TOP LAYERS */}
              <div className="mt-2 border border-[#555] rounded p-2 bg-[#181818]">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs font-semibold text-red-400">Top Reinforcement (Layer 1 = outermost)</span>
                  <button className="text-xs bg-[#333] hover:bg-[#444] px-2 py-0.5 rounded" onClick={() => {
                    const layers = [...(selectedElement.properties?.rebarTopLayers || [])];
                    layers.push({ count: 0, size: 16, type: 'main' });
                    updateElement(selectedElement.id, { properties: { ...selectedElement.properties, rebarTopLayers: layers }});
                  }}>+ Layer</button>
                </div>
                {(selectedElement.properties?.rebarTopLayers || []).map((layer: any, idx: number) => (
                  <div key={idx} className="flex gap-1 items-center mt-1">
                    <span className="text-xs text-gray-400 w-5">L{idx+1}</span>
                    <input type="number" placeholder="n" title="Count"
                      className="bg-[#333] border border-[#555] rounded px-1 py-0.5 w-10 text-xs"
                      value={layer.count || ''}
                      onChange={e => {
                        const ls = [...(selectedElement.properties?.rebarTopLayers || [])];
                        ls[idx] = { ...ls[idx], count: Number(e.target.value) };
                        updateElement(selectedElement.id, { properties: { ...selectedElement.properties, rebarTopLayers: ls }});
                      }} />
                    <span className="text-xs">-DB</span>
                    <input type="number" placeholder="mm" title="Bar diameter (mm)"
                      className="bg-[#333] border border-[#555] rounded px-1 py-0.5 w-12 text-xs"
                      value={layer.size || ''}
                      onChange={e => {
                        const ls = [...(selectedElement.properties?.rebarTopLayers || [])];
                        ls[idx] = { ...ls[idx], size: Number(e.target.value) };
                        updateElement(selectedElement.id, { properties: { ...selectedElement.properties, rebarTopLayers: ls }});
                      }} />
                    <select title="Main or Extra" className="bg-[#333] border border-[#555] rounded px-1 py-0.5 text-xs"
                      value={layer.type || 'main'}
                      onChange={e => {
                        const ls = [...(selectedElement.properties?.rebarTopLayers || [])];
                        ls[idx] = { ...ls[idx], type: e.target.value };
                        updateElement(selectedElement.id, { properties: { ...selectedElement.properties, rebarTopLayers: ls }});
                      }}>
                      <option value="main">Main</option>
                      <option value="extra">Extra</option>
                    </select>
                    <button className="text-red-500 hover:text-red-400 text-xs ml-auto" onClick={() => {
                      const ls = (selectedElement.properties?.rebarTopLayers || []).filter((_:any, i:number) => i !== idx);
                      updateElement(selectedElement.id, { properties: { ...selectedElement.properties, rebarTopLayers: ls }});
                    }}>✕</button>
                  </div>
                ))}
                {(selectedElement.properties?.rebarTopLayers || []).length === 0 && (
                  <div className="text-xs text-gray-600 italic">No layers — auto design</div>
                )}
              </div>

              {/* BOTTOM LAYERS */}
              <div className="mt-2 border border-[#555] rounded p-2 bg-[#181818]">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs font-semibold text-blue-400">Bottom Reinforcement (Layer 1 = outermost)</span>
                  <button className="text-xs bg-[#333] hover:bg-[#444] px-2 py-0.5 rounded" onClick={() => {
                    const layers = [...(selectedElement.properties?.rebarBotLayers || [])];
                    layers.push({ count: 0, size: 16, type: 'main' });
                    updateElement(selectedElement.id, { properties: { ...selectedElement.properties, rebarBotLayers: layers }});
                  }}>+ Layer</button>
                </div>
                {(selectedElement.properties?.rebarBotLayers || []).map((layer: any, idx: number) => (
                  <div key={idx} className="flex gap-1 items-center mt-1">
                    <span className="text-xs text-gray-400 w-5">L{idx+1}</span>
                    <input type="number" placeholder="n" title="Count"
                      className="bg-[#333] border border-[#555] rounded px-1 py-0.5 w-10 text-xs"
                      value={layer.count || ''}
                      onChange={e => {
                        const ls = [...(selectedElement.properties?.rebarBotLayers || [])];
                        ls[idx] = { ...ls[idx], count: Number(e.target.value) };
                        updateElement(selectedElement.id, { properties: { ...selectedElement.properties, rebarBotLayers: ls }});
                      }} />
                    <span className="text-xs">-DB</span>
                    <input type="number" placeholder="mm" title="Bar diameter (mm)"
                      className="bg-[#333] border border-[#555] rounded px-1 py-0.5 w-12 text-xs"
                      value={layer.size || ''}
                      onChange={e => {
                        const ls = [...(selectedElement.properties?.rebarBotLayers || [])];
                        ls[idx] = { ...ls[idx], size: Number(e.target.value) };
                        updateElement(selectedElement.id, { properties: { ...selectedElement.properties, rebarBotLayers: ls }});
                      }} />
                    <select title="Main or Extra" className="bg-[#333] border border-[#555] rounded px-1 py-0.5 text-xs"
                      value={layer.type || 'main'}
                      onChange={e => {
                        const ls = [...(selectedElement.properties?.rebarBotLayers || [])];
                        ls[idx] = { ...ls[idx], type: e.target.value };
                        updateElement(selectedElement.id, { properties: { ...selectedElement.properties, rebarBotLayers: ls }});
                      }}>
                      <option value="main">Main</option>
                      <option value="extra">Extra</option>
                    </select>
                    <button className="text-red-500 hover:text-red-400 text-xs ml-auto" onClick={() => {
                      const ls = (selectedElement.properties?.rebarBotLayers || []).filter((_:any, i:number) => i !== idx);
                      updateElement(selectedElement.id, { properties: { ...selectedElement.properties, rebarBotLayers: ls }});
                    }}>✕</button>
                  </div>
                ))}
                {(selectedElement.properties?.rebarBotLayers || []).length === 0 && (
                  <div className="text-xs text-gray-600 italic">No layers — auto design</div>
                )}
              </div>

              {/* STIRRUPS */}
              <div className="mt-2 border border-[#555] rounded p-2 bg-[#181818]">
                <span className="text-xs font-semibold text-green-400">Stirrups</span>
                <div className="flex gap-2 items-center mt-1">
                  <span className="text-xs w-12 text-gray-300">Size:</span>
                  <select
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none text-xs"
                    value={selectedElement.properties?.stirrupSize || ''}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, stirrupSize: Number(e.target.value) }})}>
                    <option value="">Auto</option>
                    <option value="6">RB6</option>
                    <option value="9">RB9</option>
                    <option value="12">DB12</option>
                    <option value="16">DB16</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-1 mt-1">
                  <label className="text-xs flex flex-col gap-0.5 text-gray-400">
                    @End zone (cm)
                    <input type="number" step="1" placeholder="e.g. 10"
                      className="bg-[#333] border border-[#555] rounded px-2 py-1 text-xs"
                      value={selectedElement.properties?.stirrupSpacingEndCm || ''}
                      onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, stirrupSpacingEndCm: Number(e.target.value) }})} />
                  </label>
                  <label className="text-xs flex flex-col gap-0.5 text-gray-400">
                    @Mid zone (cm)
                    <input type="number" step="1" placeholder="e.g. 20"
                      className="bg-[#333] border border-[#555] rounded px-2 py-1 text-xs"
                      value={selectedElement.properties?.stirrupSpacingMidCm || ''}
                      onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, stirrupSpacingMidCm: Number(e.target.value) }})} />
                  </label>
                </div>
                <div className="text-xs text-gray-500 mt-1">End zone = 2d from support face (ACI 318-19)</div>
              </div>
            </div>
          )}


          {selectedElement.type === 'column' && (

            <div className="bg-[#1e1e1e] p-3 rounded border border-[#444] flex flex-col gap-3">
              <div className="text-sm font-semibold">Column Properties</div>
              <label className="text-xs flex flex-col gap-1">
                Top Level
                <select 
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none"
                  value={selectedElement.topLevelId || activeLevelId}
                  onChange={e => updateElement(selectedElement.id, { topLevelId: e.target.value })}
                >
                  {Object.values(levels).map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </label>
              <label className="text-xs flex flex-col gap-1">
                Top Offset (m)
                <input 
                  type="number" 
                  step="0.1"
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                  value={selectedElement.topOffset || 0}
                  onChange={e => updateElement(selectedElement.id, { topOffset: Number(e.target.value) })}
                />
              </label>

              <div className="text-sm font-semibold border-t border-[#444] mt-2 pt-2">Boundary Conditions (X-Axis)</div>
              <div className="flex gap-2">
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  Top Support (X)
                  <select 
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.supportTopX || selectedElement.properties?.supportTop || 'fixed'}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, supportTopX: e.target.value, supportTop: e.target.value }})}
                  >
                    <option value="fixed">Fixed</option>
                    <option value="pinned">Pinned</option>
                    <option value="free">Free</option>
                  </select>
                </label>
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  Base Support (X)
                  <select 
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.supportBaseX || selectedElement.properties?.supportBase || 'fixed'}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, supportBaseX: e.target.value, supportBase: e.target.value }})}
                  >
                    <option value="fixed">Fixed</option>
                    <option value="pinned">Pinned</option>
                    <option value="roller">Roller</option>
                  </select>
                </label>
              </div>

              <div className="text-sm font-semibold border-t border-[#444] mt-2 pt-2">Boundary Conditions (Y-Axis)</div>
              <div className="flex gap-2">
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  Top Support (Y)
                  <select 
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.supportTopY || selectedElement.properties?.supportTop || 'fixed'}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, supportTopY: e.target.value }})}
                  >
                    <option value="fixed">Fixed</option>
                    <option value="pinned">Pinned</option>
                    <option value="free">Free</option>
                  </select>
                </label>
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  Base Support (Y)
                  <select 
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.supportBaseY || selectedElement.properties?.supportBase || 'fixed'}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, supportBaseY: e.target.value }})}
                  >
                    <option value="fixed">Fixed</option>
                    <option value="pinned">Pinned (Hinge)</option>
                    <option value="roller">Roller</option>
                    <option value="free">Free (Hanging)</option>
                  </select>
                </label>
              </div>

              <div className="text-sm font-semibold border-t border-[#444] mt-2 pt-2">Section Properties</div>
              <div className="flex gap-2">
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  Width (m)
                  <input 
                    type="number" 
                    step="0.01"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.width || 0.20}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, width: Number(e.target.value) }})}
                  />
                </label>
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  Depth (m)
                  <input 
                    type="number" 
                    step="0.01"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.depth || 0.20}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, depth: Number(e.target.value) }})}
                  />
                </label>
              </div>
              <div className="flex gap-2 mt-2">
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  Kx Factor
                  <input 
                    type="number" 
                    step="0.1"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.kx || 1.0}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, kx: Number(e.target.value) }})}
                    placeholder="Effective length factor X"
                  />
                </label>
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  Ky Factor
                  <input 
                    type="number" 
                    step="0.1"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.ky || 1.0}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, ky: Number(e.target.value) }})}
                    placeholder="Effective length factor Y"
                  />
                </label>
              </div>
              <label className="text-xs flex flex-col gap-1 mt-2">
                Support Type
                <select 
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none"
                  value={selectedElement.properties?.supportType || 'rigid'}
                  onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, supportType: e.target.value }})}
                >
                  <option value="rigid">Rigid (Moment Connection)</option>
                  <option value="pinned">Pinned (Shear Only)</option>
                </select>
              </label>
              <label className="text-xs flex flex-col gap-1 mt-2">
                Base Level
                <select 
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none"
                  value={selectedElement.baseLevelId || activeLevelId}
                  onChange={e => updateElement(selectedElement.id, { baseLevelId: e.target.value })}
                >
                  {Object.values(levels).map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </label>
              <label className="text-xs flex flex-col gap-1">
                Base Offset (m)
                <input 
                  type="number" step="0.1"
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                  value={selectedElement.baseOffset === undefined ? -3 : selectedElement.baseOffset}
                  onChange={e => updateElement(selectedElement.id, { baseOffset: Number(e.target.value) })}
                />
              </label>
              <div className="text-sm font-semibold border-t border-[#444] mt-2 pt-2">Material Properties</div>
              <div className="flex gap-2 mt-2">
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  f'<sub>c</sub> (ksc)
                  <input 
                    type="number" 
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.fcPrime || 240}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, fcPrime: Number(e.target.value) }})}
                  />
                </label>
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  f<sub>y</sub> (ksc)
                  <select 
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.fy || 4000}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, fy: Number(e.target.value) }})}
                  >
                    <option value={2400}>SR24 (2,400)</option>
                    <option value={3000}>SD30 (3,000)</option>
                    <option value={4000}>SD40 (4,000)</option>
                    <option value={5000}>SD50 (5,000)</option>
                  </select>
                </label>
              </div>
              <label className="text-xs flex flex-col gap-1 mt-2">
                Stirrup f<sub>yt</sub> (ksc)
                <select 
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                  value={selectedElement.properties?.fyStirrup || 2400}
                  onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, fyStirrup: Number(e.target.value) }})}
                >
                  <option value={2400}>SR24 (2,400)</option>
                  <option value={3000}>SD30 (3,000)</option>
                  <option value={4000}>SD40 (4,000)</option>
                </select>
              </label>

              {/* ─── COLUMN REINFORCEMENT ─── */}
              <div className="text-sm font-semibold border-t border-[#444] mt-2 pt-2">Column Reinforcement</div>
              <div className="text-xs text-gray-400 mb-1">Leave empty for auto-design.</div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs flex flex-col gap-1">
                  Total Bars
                  <input type="number" step="1" placeholder="e.g. 8"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.totalBars || ''}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, totalBars: Number(e.target.value) }})} />
                </label>
                <label className="text-xs flex flex-col gap-1">
                  Bar Size (DB-mm)
                  <input type="number" step="1" placeholder="e.g. 20"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.barSize || ''}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, barSize: Number(e.target.value) }})} />
                </label>
                <label className="text-xs flex flex-col gap-1">
                  Cover (cm)
                  <input type="number" step="0.5" placeholder="3.5"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.colCoverCm || ''}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, colCoverCm: Number(e.target.value) }})} />
                </label>
                <label className="text-xs flex flex-col gap-1">
                  Tie Size
                  <select className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none"
                    value={selectedElement.properties?.tieSize || ''}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, tieSize: e.target.value }})}>
                    <option value="">Auto</option>
                    <option value="RB6">RB6</option>
                    <option value="RB9">RB9</option>
                    <option value="DB12">DB12</option>
                  </select>
                </label>
                <label className="text-xs flex flex-col gap-1 col-span-2">
                  Tie Spacing (cm)
                  <input type="number" step="1" placeholder="e.g. 20"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.tieSpacingCm || ''}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, tieSpacingCm: Number(e.target.value) }})} />
                </label>
              </div>

              <label className="text-xs flex flex-col gap-1 mt-2 border-t border-[#444] pt-2">
                Axial Load (kg)
                <input 
                  type="number" 
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                  value={selectedElement.properties?.load || 0}
                  onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, load: Number(e.target.value) }})}
                />
              </label>
            </div>
          )}

          {selectedElement.type === 'footing' && (
            <div className="bg-[#1e1e1e] p-3 rounded border border-[#444] flex flex-col gap-3">
              <div className="text-sm font-semibold">Footing Properties</div>
              <div className="flex gap-2">
                <label className="text-xs flex flex-col gap-1 w-1/3">
                  B (m)
                  <input type="number" step="0.1"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.B || 1.5}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, B: Number(e.target.value) }})} />
                </label>
                <label className="text-xs flex flex-col gap-1 w-1/3">
                  L (m)
                  <input type="number" step="0.1"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.L || 1.5}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, L: Number(e.target.value) }})} />
                </label>
                <label className="text-xs flex flex-col gap-1 w-1/3">
                  Thickness (m)
                  <input type="number" step="0.05"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.thickness || 0.4}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, thickness: Number(e.target.value) }})} />
                </label>
              </div>
              <label className="text-xs flex flex-col gap-1">
                Soil Bearing Capacity (kg/m²)
                <input type="number" step="1000"
                  className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                  value={selectedElement.properties?.soilBearingCapacity || 10000}
                  onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, soilBearingCapacity: Number(e.target.value) }})} />
              </label>
              <div className="flex gap-2">
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  f'c (ksc)
                  <input type="number"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none focus:border-blue-500"
                    value={selectedElement.properties?.fcPrime || 240}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, fcPrime: Number(e.target.value) }})} />
                </label>
                <label className="text-xs flex flex-col gap-1 w-1/2">
                  fy (ksc)
                  <select className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none"
                    value={selectedElement.properties?.fy || 4000}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, fy: Number(e.target.value) }})}>
                    <option value={3000}>SD30</option>
                    <option value={4000}>SD40</option>
                    <option value={5000}>SD50</option>
                  </select>
                </label>
              </div>
              <div className="text-sm font-semibold border-t border-[#444] mt-2 pt-2">Footing Reinforcement</div>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <label className="text-xs flex flex-col gap-1">
                  Rebar Size (DB-mm)
                  <input type="number" step="1"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none"
                    value={selectedElement.properties?.rebarSize || ''}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, rebarSize: Number(e.target.value) }})} />
                </label>
                <label className="text-xs flex flex-col gap-1">
                  Spacing (cm)
                  <input type="number" step="1"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none"
                    value={selectedElement.properties?.rebarSpacingCm || ''}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, rebarSpacingCm: Number(e.target.value) }})} />
                </label>
                <label className="text-xs flex flex-col gap-1">
                  Cover (cm)
                  <input type="number" step="0.5"
                    className="bg-[#333] border border-[#555] rounded px-2 py-1 outline-none"
                    value={selectedElement.properties?.coverCm || 7.5}
                    onChange={e => updateElement(selectedElement.id, { properties: { ...selectedElement.properties, coverCm: Number(e.target.value) }})} />
                </label>
              </div>
            </div>
          )}
          
          <div className="mt-4 pt-4 border-t border-[#444]">
            <button 
              className="w-full bg-red-600 hover:bg-red-700 text-white text-sm py-2 rounded flex items-center justify-center gap-2 transition-colors"
              onClick={() => deleteElement(selectedElement.id)}
            >
              <Trash2 size={16} /> Delete {selectedElement.type}
            </button>
          </div>
        </div>
      ) : (
        <div className="text-sm text-gray-300 p-4 text-center mt-4">
          {activeTool === 'select' && 'Select an element to view and edit its properties.'}
          {activeTool === 'draw_slab' && 'Click on the canvas to define slab corners.'}
          {activeTool === 'draw_beam' && 'Click two points to draw a beam.'}
          {activeTool === 'draw_column' && 'Click a point to place a column.'}
          {activeTool === 'draw_footing' && 'Click a column or point to place a footing.'}
        </div>
      )}
    </div>
  );
};
