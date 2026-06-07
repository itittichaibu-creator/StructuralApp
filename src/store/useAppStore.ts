import { create } from 'zustand';

export interface Point {
  x: number;
  y: number;
}

export interface Node extends Point {
  id: string;
}

export interface Element {
  id: string;
  type: 'slab' | 'beam' | 'column' | 'footing';
  nodeIds: string[]; // for beams/columns typically 2 nodes. For slabs >= 3 nodes.
  levelId?: string; // For slab/beam
  baseLevelId?: string; // For column
  topLevelId?: string; // For column
  baseOffset?: number; // For column
  topOffset?: number; // For column
  properties?: any;
}

export interface Level {
  id: string;
  name: string;
  elevation: number;
}

interface AppState {
  nodes: Record<string, Node>;
  elements: Record<string, Element>;
  levels: Record<string, Level>;
  activeLevelId: string;
  activeTool: 'select' | 'draw_slab' | 'draw_beam' | 'draw_column' | 'draw_footing';
  designCode: 'ACI 318-19' | 'EIT/SDM';
  selectedElementId: string | null;
  selectedElementIds: string[];
  ignoreSelfWeight: boolean;
  showTributary: boolean;
  showTrafficLights: boolean;
  setDesignCode: (code: 'ACI 318-19' | 'EIT/SDM') => void;
  setIgnoreSelfWeight: (val: boolean) => void;
  setShowTributary: (val: boolean) => void;
  setShowTrafficLights: (val: boolean) => void;
  setActiveLevelId: (id: string) => void;
  addLevel: (level: Level) => void;
  updateLevel: (id: string, updates: Partial<Level>) => void;
  deleteLevel: (id: string) => void;
  setActiveTool: (tool: 'select' | 'draw_slab' | 'draw_beam' | 'draw_column' | 'draw_footing') => void;
  setSelectedElementId: (id: string | null, multi?: boolean) => void;
  addNode: (node: Node) => void;
  addElement: (element: Element) => void;
  updateElement: (id: string, updates: Partial<Element>) => void;
  changeElementId: (oldId: string, newId: string) => void;
  deleteElement: (id: string) => void;
  loadState: (state: Pick<AppState, 'nodes' | 'elements' | 'levels' | 'activeLevelId'>) => void;
  resetState: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  nodes: {},
  elements: {},
  levels: { 'L1': { id: 'L1', name: 'Level 1', elevation: 3.0 } },
  activeLevelId: 'L1',
  activeTool: 'select',
  designCode: 'ACI 318-19',
  selectedElementId: null,
  selectedElementIds: [],
  ignoreSelfWeight: false,
  showTributary: false,
  showTrafficLights: false,
  setDesignCode: (code) => set({ designCode: code }),
  setIgnoreSelfWeight: (val) => set({ ignoreSelfWeight: val }),
  setShowTributary: (val) => set({ showTributary: val }),
  setShowTrafficLights: (val) => set({ showTrafficLights: val }),
  setActiveLevelId: (id) => set({ activeLevelId: id, selectedElementId: null, selectedElementIds: [] }),
  addLevel: (level) => set((state) => ({ levels: { ...state.levels, [level.id]: level } })),
  updateLevel: (id, updates) => set((state) => ({ levels: { ...state.levels, [id]: { ...state.levels[id], ...updates } } })),
  deleteLevel: (id) => set((state) => {
    const newLevels = { ...state.levels };
    delete newLevels[id];
    // Reassign activeLevelId if deleted
    const keys = Object.keys(newLevels);
    return { levels: newLevels, activeLevelId: state.activeLevelId === id ? keys[0] || '' : state.activeLevelId };
  }),
  setActiveTool: (tool) => set({ activeTool: tool, selectedElementId: null, selectedElementIds: [] }),
  setSelectedElementId: (id, multi) => set((state) => {
    if (!id) return { selectedElementId: null, selectedElementIds: [] };
    if (multi) {
      const ids = state.selectedElementIds.includes(id) 
        ? state.selectedElementIds.filter(x => x !== id)
        : [...state.selectedElementIds, id];
      return { selectedElementId: ids.length > 0 ? ids[ids.length - 1] : null, selectedElementIds: ids };
    }
    return { selectedElementId: id, selectedElementIds: [id] };
  }),
  addNode: (node) => set((state) => ({ nodes: { ...state.nodes, [node.id]: node } })),
  addElement: (element) => set((state) => ({ elements: { ...state.elements, [element.id]: element } })),
  updateElement: (id, updates) => set((state) => ({
    elements: {
      ...state.elements,
      [id]: { ...state.elements[id], ...updates }
    }
  })),
  changeElementId: (oldId, newId) => set((state) => {
    if (!state.elements[oldId] || state.elements[newId]) return state; // Don't overwrite existing
    const newElements = { ...state.elements };
    const el = newElements[oldId];
    newElements[newId] = { ...el, id: newId };
    delete newElements[oldId];
    
    // Update selection if needed
    let newSelectedIds = [...state.selectedElementIds];
    if (newSelectedIds.includes(oldId)) {
      newSelectedIds = newSelectedIds.map(id => id === oldId ? newId : id);
    }
    
    return {
      elements: newElements,
      selectedElementIds: newSelectedIds,
      selectedElementId: state.selectedElementId === oldId ? newId : state.selectedElementId
    };
  }),
  deleteElement: (id) => set((state) => {
    const newElements = { ...state.elements };
    delete newElements[id];
    const newIds = state.selectedElementIds.filter(x => x !== id);
    return { 
      elements: newElements, 
      selectedElementId: newIds.length > 0 ? newIds[newIds.length - 1] : null,
      selectedElementIds: newIds 
    };
  }),
  loadState: (state) => set({ 
    nodes: state.nodes || {}, 
    elements: state.elements || {}, 
    levels: state.levels || { 'L1': { id: 'L1', name: 'Level 1', elevation: 3.0 } },
    activeLevelId: state.activeLevelId || 'L1',
    designCode: (state as any).designCode || 'ACI 318-19',
    ignoreSelfWeight: (state as any).ignoreSelfWeight || false,
    selectedElementId: null, 
    selectedElementIds: [] 
  }),
  resetState: () => set({ 
    nodes: {}, 
    elements: {}, 
    levels: { 'L1': { id: 'L1', name: 'Level 1', elevation: 3.0 } },
    activeLevelId: 'L1',
    designCode: 'ACI 318-19',
    selectedElementId: null, 
    selectedElementIds: [], 
    ignoreSelfWeight: false,
    activeTool: 'select' 
  }),
}));
