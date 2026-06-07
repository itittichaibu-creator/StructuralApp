import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Canvas2D } from './Canvas2D';
import { Canvas3D } from './Canvas3D';
import { ReportModal } from './ReportModal';
import { PropertiesPanel } from './PropertiesPanel';
import { GlossaryModal } from './GlossaryModal';
import { MousePointer2, Square, Ruler, Box, Trash2, Plus, File, Save, FolderOpen, FileText, Pencil, BookOpen, Layers, Activity, Zap } from 'lucide-react';
import { calculateLoadTakedown, calculateContinuousMoments, calculateBeamDiagrams } from '../utils/math';


export const AppLayout: React.FC = () => {
  const activeTool = useAppStore(state => state.activeTool);
  const setActiveTool = useAppStore(state => state.setActiveTool);
  const selectedElementId = useAppStore(state => state.selectedElementId);
  const deleteElement = useAppStore(state => state.deleteElement);
  const loadState = useAppStore(state => state.loadState);
  const resetState = useAppStore(state => state.resetState);
  
  const levels = useAppStore(state => state.levels);
  const activeLevelId = useAppStore(state => state.activeLevelId);
  const setActiveLevelId = useAppStore(state => state.setActiveLevelId);
  const addLevel = useAppStore(state => state.addLevel);
  const updateLevel = useAppStore(state => state.updateLevel);

  const designCode = useAppStore(state => state.designCode);
  const setDesignCode = useAppStore(state => state.setDesignCode);
  const ignoreSelfWeight = useAppStore(state => state.ignoreSelfWeight);
  const setIgnoreSelfWeight = useAppStore(state => state.setIgnoreSelfWeight);

  const showTributary = useAppStore(state => state.showTributary);
  const setShowTributary = useAppStore(state => state.setShowTributary);
  const showTrafficLights = useAppStore(state => state.showTrafficLights);
  const setShowTrafficLights = useAppStore(state => state.setShowTrafficLights);
  
  const nodes = useAppStore(state => state.nodes);
  const elements = useAppStore(state => state.elements);
  const updateElement = useAppStore(state => state.updateElement);

  const [showReport, setShowReport] = useState(false);
  const [viewMode, setViewMode] = useState<'2D' | '3D'>('2D');
  const [showNewModal, setShowNewModal] = useState(false);
  const [showLevelModal, setShowLevelModal] = useState(false);
  const [showGlossary, setShowGlossary] = useState(false);
  const [isEditingLevel, setIsEditingLevel] = useState(false);
  const [newLevelName, setNewLevelName] = useState('');
  const [newLevelElev, setNewLevelElev] = useState('');

  const handleNew = () => {
    setShowNewModal(true);
  };

  const confirmNew = () => {
    resetState();
    setShowNewModal(false);
  };

  const handleAutoSize = () => {
    // 1. Calculate Takedown & Moments for all active beams
    const activeElements = Object.values(elements).filter(e => e.type === 'beam' && (e.levelId === activeLevelId || !e.levelId));
    const takedown = calculateLoadTakedown(nodes, elements, levels, designCode, ignoreSelfWeight);
    const { beamMoments } = calculateContinuousMoments(nodes, elements, takedown, activeElements.map(b => b.id), levels);
    
    // 2. Loop through beams and increase dimensions if UR > 1.0
    let changesMade = false;
    for (const el of activeElements) {
      const n1 = nodes[el.nodeIds[0]];
      const n2 = nodes[el.nodeIds[1]];
      if (!n1 || !n2) continue;
      
      const w_dl = takedown.beamEquivalentLoads[el.id]?.dl || 0;
      const w_ll = takedown.beamEquivalentLoads[el.id]?.ll || 0;
      const pls = takedown.beamPointLoads[el.id] || [];
      const Ma_dl = beamMoments[el.id]?.dl?.Ma || 0;
      const Mb_dl = beamMoments[el.id]?.dl?.Mb || 0;
      const Ma_ll = beamMoments[el.id]?.ll?.Ma || 0;
      const Mb_ll = beamMoments[el.id]?.ll?.Mb || 0;
      const Tmax_dl = beamMoments[el.id]?.dl?.Tmax || 0;
      const Tmax_ll = beamMoments[el.id]?.ll?.Tmax || 0;
      const Tmax = designCode === 'ACI 318-19' ? (1.2 * Tmax_dl + 1.6 * Tmax_ll) : (1.4 * Tmax_dl + 1.7 * Tmax_ll);
      const ll_patterns = beamMoments[el.id]?.ll_patterns;
      
      let currentEl = { ...el };
      let ur = 2.0; // Assume failing initially
      let iterations = 0;
      
      while (ur > 1.0 && iterations < 20) {
        const diag = calculateBeamDiagrams(n1, n2, w_dl, w_ll, pls, 1, Ma_dl, Mb_dl, Ma_ll, Mb_ll, currentEl, designCode, ll_patterns, Tmax);
        ur = diag.utilizationRatio || 0;
        
        if (ur > 1.0) {
          // Increase depth by 5cm, or width by 5cm
          const currentProps = currentEl.properties || {};
          let b = currentProps.b || 0.20;
          let h = currentProps.h || 0.40;
          if (h / b < 2.5) {
            h += 0.05; // Increase depth first
          } else {
            b += 0.05; // Then width
          }
          currentEl = { ...currentEl, properties: { ...currentProps, b, h } };
          changesMade = true;
        }
        iterations++;
      }
      
      if (iterations > 0 && changesMade) {
        updateElement(el.id, { properties: currentEl.properties });
      }
    }
    
    if (changesMade) {
      alert("Auto-Sizer completed! Beams have been resized to satisfy code limits.");
    } else {
      alert("All beams are already optimal or safe.");
    }
  };
  const handleSave = () => {
    const state = useAppStore.getState();
    const data = JSON.stringify({ nodes: state.nodes, elements: state.elements, levels: state.levels });
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'structural_project.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLoad = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target?.result as string);
          loadState(data);
        } catch (err) {
          alert('Failed to load file.');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  return (
    <div className="flex flex-col h-screen bg-[#1e1e1e] text-white font-sans">
      {/* Top Bar */}
      <div className="h-14 bg-[#252526] border-b border-[#333] flex items-center px-4 justify-between">
        <div className="flex items-center gap-6">
          <div className="font-bold text-lg text-blue-400">StructuralApp v2</div>
          <div className="flex items-center gap-2 bg-[#333] px-2 py-1 rounded">
            <span className="text-xs text-gray-400">Code:</span>
            <select 
              value={designCode} 
              onChange={e => setDesignCode(e.target.value as any)}
              className="bg-transparent text-sm outline-none cursor-pointer text-yellow-400"
            >
              <option value="ACI 318-19">ACI 318-19 (1.2DL+1.6LL)</option>
              <option value="EIT/SDM">EIT/SDM (1.4DL+1.7LL)</option>
            </select>
          </div>
          <div className="flex items-center gap-2 bg-[#333] px-2 py-1 rounded">
            <input 
              type="checkbox" 
              id="ignoreSelfWeight" 
              checked={ignoreSelfWeight} 
              onChange={e => setIgnoreSelfWeight(e.target.checked)} 
              className="cursor-pointer"
            />
            <label htmlFor="ignoreSelfWeight" className="text-xs text-gray-400 cursor-pointer">Ignore Self-Weight</label>
          </div>
          <div className="flex items-center gap-2 bg-[#333] px-2 py-1 rounded">
            <span className="text-xs text-gray-400">Level:</span>
            <select 
              value={activeLevelId} 
              onChange={e => setActiveLevelId(e.target.value)}
              className="bg-transparent text-sm outline-none cursor-pointer"
            >
              {Object.values(levels).sort((a,b) => b.elevation - a.elevation).map(l => (
                <option key={l.id} value={l.id}>{l.name} ({l.elevation.toFixed(1)}m)</option>
              ))}
            </select>
            <button 
              className="text-gray-400 text-xs hover:text-white ml-2 flex items-center"
              onClick={() => {
                const lvl = levels[activeLevelId];
                if (lvl) {
                  setNewLevelName(lvl.name);
                  setNewLevelElev(lvl.elevation.toString());
                  setIsEditingLevel(true);
                  setShowLevelModal(true);
                }
              }}
              title="Edit Current Level"
            >
              <Pencil size={14} />
            </button>
            <button 
              className="text-blue-400 text-xs hover:text-blue-300 ml-2 flex items-center"
              onClick={() => {
                setNewLevelName('Level ' + (Object.keys(levels).length + 1));
                setNewLevelElev('');
                setIsEditingLevel(false);
                setShowLevelModal(true);
              }}
              title="Add New Level"
            >
              <Plus size={14} className="mr-1" /> Add
            </button>
          </div>
        </div>
        <div className="flex gap-4 text-sm">
          <button onClick={handleNew} className="hover:text-blue-400 px-2 py-1 rounded bg-[#333] flex items-center gap-1"><File size={16}/> New</button>
          <button onClick={handleSave} className="hover:text-blue-400 px-2 py-1 rounded bg-[#333] flex items-center gap-1"><Save size={16}/> Save</button>
          <button onClick={handleLoad} className="hover:text-blue-400 px-2 py-1 rounded bg-[#333] flex items-center gap-1"><FolderOpen size={16}/> Load</button>
          <button onClick={() => setShowReport(true)} className="hover:text-blue-400 px-2 py-1 rounded bg-[#333] font-bold text-yellow-400 flex items-center gap-1"><FileText size={16}/> Report</button>
          <button onClick={() => setShowGlossary(true)} className="hover:text-blue-400 px-2 py-1 rounded bg-[#333] font-bold text-indigo-400 flex items-center gap-1"><BookOpen size={16}/> Glossary</button>
          <button 
            onClick={() => setViewMode(v => v === '2D' ? '3D' : '2D')} 
            className="hover:text-blue-400 px-3 py-1 rounded bg-blue-600 font-bold ml-2 shadow"
          >
            {viewMode === '2D' ? '🌍 3D View' : '📐 2D Plan'}
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Toolbar */}
        <div className="w-20 bg-[#252526] border-r border-[#333] flex flex-col items-center py-4 gap-4">
          <button 
            className={`w-16 flex flex-col items-center justify-center p-2 rounded ${activeTool === 'select' ? 'bg-blue-600 text-white' : 'hover:bg-[#333] text-gray-400 hover:text-white'}`}
            onClick={() => setActiveTool('select')}
            title="Select Tool"
          >
            <MousePointer2 size={24} />
            <span className="text-[10px] mt-1">Select</span>
          </button>
          <button 
            className={`w-16 flex flex-col items-center justify-center p-2 rounded ${activeTool === 'draw_slab' ? 'bg-blue-600 text-white' : 'hover:bg-[#333] text-gray-400 hover:text-white'}`}
            onClick={() => setActiveTool('draw_slab')}
            title="Draw Slab"
          >
            <Square size={24} />
            <span className="text-[10px] mt-1">Slab</span>
          </button>
          <button 
            className={`w-16 flex flex-col items-center justify-center p-2 rounded ${activeTool === 'draw_beam' ? 'bg-blue-600 text-white' : 'hover:bg-[#333] text-gray-400 hover:text-white'}`}
            onClick={() => setActiveTool('draw_beam')}
            title="Draw Beam"
          >
            <Ruler size={24} />
            <span className="text-[10px] mt-1">Beam</span>
          </button>
          <button 
            className={`w-16 flex flex-col items-center justify-center p-2 rounded ${activeTool === 'draw_column' ? 'bg-blue-600 text-white' : 'hover:bg-[#333] text-gray-400 hover:text-white'}`}
            onClick={() => setActiveTool('draw_column')}
            title="Draw Column"
          >
            <Box size={24} />
            <span className="text-[10px] mt-1">Column</span>
          </button>
          <button 
            className={`w-16 flex flex-col items-center justify-center p-2 rounded ${activeTool === 'draw_footing' ? 'bg-blue-600 text-white' : 'hover:bg-[#333] text-gray-400 hover:text-white'}`}
            onClick={() => setActiveTool('draw_footing')}
            title="Draw Footing"
          >
            <Box size={24} className="opacity-70" />
            <span className="text-[10px] mt-1">Footing</span>
          </button>
          
          <div className="w-12 h-px bg-[#444] my-2"></div>
          
          <button 
            className={`w-16 flex flex-col items-center justify-center p-2 rounded ${showTributary ? 'bg-indigo-600/80 text-white' : 'hover:bg-[#333] text-indigo-300 hover:text-white'}`}
            onClick={() => setShowTributary(!showTributary)}
            title="Toggle Tributary Area"
          >
            <Layers size={24} />
            <span className="text-[9px] mt-1 text-center leading-tight">Trib<br/>Area</span>
          </button>

          <button 
            className={`w-16 flex flex-col items-center justify-center p-2 rounded ${showTrafficLights ? 'bg-amber-600/80 text-white' : 'hover:bg-[#333] text-amber-300 hover:text-white'}`}
            onClick={() => setShowTrafficLights(!showTrafficLights)}
            title="Toggle Utilization Colors"
          >
            <Activity size={24} />
            <span className="text-[9px] mt-1 text-center leading-tight">Traffic<br/>Lights</span>
          </button>
          
          <button 
            className="w-16 flex flex-col items-center justify-center p-2 rounded hover:bg-emerald-600/50 text-emerald-400 hover:text-emerald-200 transition-colors"
            onClick={handleAutoSize}
            title="Auto-Size Beams"
          >
            <Zap size={24} />
            <span className="text-[9px] mt-1 text-center leading-tight">Auto<br/>Size</span>
          </button>

          <div className="w-12 h-px bg-[#444] my-2"></div>

          <button 
            className="w-16 flex flex-col items-center justify-center p-2 rounded hover:bg-red-600/50 text-red-400 hover:text-red-200 transition-colors"
            onClick={() => {
              if (selectedElementId) {
                deleteElement(selectedElementId);
              }
            }}
            title="Delete Selected"
          >
            <Trash2 size={24} />
            <span className="text-[10px] mt-1">Delete</span>
          </button>
        </div>

        {/* Main Canvas Area */}
        <div className="flex-1 relative bg-[#1e1e1e] overflow-hidden">
          {/* Use CSS hidden instead of unmounting to preserve context */}
          <div className={`absolute inset-0 ${viewMode === '2D' ? 'block' : 'hidden'}`}>
            <Canvas2D />
          </div>
          <div className={`absolute inset-0 ${viewMode === '3D' ? 'block' : 'hidden'}`}>
            <Canvas3D onClose={() => setViewMode('2D')} />
          </div>
        </div>

        {/* Right Properties Panel */}
        <PropertiesPanel />
      </div>

      {/* New Project Modal */}
      {showNewModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-[#252526] border border-[#333] rounded-lg p-6 max-w-sm w-full shadow-xl">
            <h3 className="text-lg font-bold mb-4">Clear Canvas</h3>
            <p className="text-gray-300 text-sm mb-6">Are you sure you want to clear the canvas? This action cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 bg-[#333] hover:bg-[#444] rounded text-sm transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmNew}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded text-sm transition-colors text-white"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Level Modal */}
      {showLevelModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-[#252526] border border-[#333] rounded-lg p-6 max-w-sm w-full shadow-xl">
            <h3 className="text-lg font-bold mb-4">{isEditingLevel ? 'Edit Level' : 'Add New Level'}</h3>
            
            <label className="text-sm flex flex-col gap-1 mb-3">
              Level Name
              <input 
                type="text" 
                className="bg-[#333] border border-[#555] rounded px-3 py-2 outline-none focus:border-blue-500"
                value={newLevelName}
                onChange={e => setNewLevelName(e.target.value)}
                placeholder="e.g., Roof"
                autoFocus
              />
            </label>
            
            <label className="text-sm flex flex-col gap-1 mb-6">
              Elevation (meters)
              <input 
                type="number" 
                step="0.1"
                className="bg-[#333] border border-[#555] rounded px-3 py-2 outline-none focus:border-blue-500"
                value={newLevelElev}
                onChange={e => setNewLevelElev(e.target.value)}
                placeholder="e.g., 6.0"
              />
            </label>

            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setShowLevelModal(false)}
                className="px-4 py-2 bg-[#333] hover:bg-[#444] rounded text-sm transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  if (!newLevelName) return;
                  const elev = parseFloat(newLevelElev || '0');
                  if (isNaN(elev)) return;
                  
                  if (isEditingLevel) {
                    updateLevel(activeLevelId, { name: newLevelName, elevation: elev });
                  } else {
                    const id = `L_${Date.now()}`;
                    addLevel({ id, name: newLevelName, elevation: elev });
                    setActiveLevelId(id);
                  }
                  setShowLevelModal(false);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded text-sm transition-colors text-white"
              >
                {isEditingLevel ? 'Save Changes' : 'Add Level'}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {showReport && <ReportModal onClose={() => setShowReport(false)} />}
      {showGlossary && <GlossaryModal onClose={() => setShowGlossary(false)} />}
    </div>
  );
};
