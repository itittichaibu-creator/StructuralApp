import React from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, Edges, Text } from '@react-three/drei';
import * as THREE from 'three';
import { useAppStore } from '../store/useAppStore';
import { calculateLoadTakedown, calculateContinuousMoments } from '../utils/math';
import type { Element } from '../store/useAppStore';
import { BeamHUD } from './BeamHUD';
import { ColumnHUD } from './ColumnHUD';
import { SlabHUD } from './SlabHUD';

const SCALE = 1 / 50; // Same as 2D scale to translate pixels to meters

interface Canvas3DProps {
  onClose?: () => void;
}

export const Canvas3D: React.FC<Canvas3DProps> = ({ onClose }) => {
  const nodes = useAppStore(state => state.nodes);
  const elements = useAppStore(state => state.elements);
  const selectedElementId = useAppStore(state => state.selectedElementId);
  const setSelectedElementId = useAppStore(state => state.setSelectedElementId);
  const levels = useAppStore(state => state.levels);
  const designCode = useAppStore(state => state.designCode);
  const ignoreSelfWeight = useAppStore(state => state.ignoreSelfWeight);
  
  const [xRayMode, setXRayMode] = React.useState(false);

  const takedown = calculateLoadTakedown(nodes, elements, levels, designCode, ignoreSelfWeight);
  
  const continuousMoments: Record<string, any> = {};
  const columnMoments: Record<string, { Mx: number, My: number }> = {};
  
  const levelsToProcess = Object.keys(levels).length > 0 ? Object.values(levels) : [{ id: '' }];
  
  levelsToProcess.forEach(level => {
    const levelBeams = Object.values(elements).filter(e => e.type === 'beam' && (e.levelId === level.id || !e.levelId));
    const res = calculateContinuousMoments(nodes, elements, takedown, levelBeams.map(b => b.id), levels);
    
    Object.assign(continuousMoments, res.beamMoments);
    Object.entries(res.columnMoments).forEach(([colId, M]) => {
      const prev = columnMoments[colId] || { Mx: 0, My: 0 };
      columnMoments[colId] = { Mx: prev.Mx + Math.abs(M.Mx), My: prev.My + Math.abs(M.My) };
    });
  });

  const columns = Object.values(elements).filter(e => e.type === 'column');
  const beams = Object.values(elements).filter(e => e.type === 'beam');
  const slabs = Object.values(elements).filter(e => e.type === 'slab');

  // Utility to convert 2D canvas coordinates to 3D world coordinates
  const getPos3D = (x: number, y: number, height = 0) => {
    // In 2D: X goes right, Y goes down
    // In 3D: X goes right, Z goes down (or up, but let's make Y = UP)
    // So 3D: x = x*SCALE, y = height, z = y*SCALE
    return [x * SCALE, height, y * SCALE] as [number, number, number];
  };

  return (
    <div className="w-full h-full relative bg-gray-900">
      <Canvas camera={{ position: [10, 15, 20], fov: 50 }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 20, 10]} intensity={1} castShadow />
        
        {/* Ground Grid and Axes */}
        <Grid infiniteGrid fadeDistance={50} cellColor="#666" sectionColor="#999" />
        <axesHelper args={[20]} />
        <Text position={[21, 0, 0]} color="#ef4444" fontSize={1} outlineWidth={0.05} outlineColor="black">X</Text>
        <Text position={[0, 21, 0]} color="#22c55e" fontSize={1} outlineWidth={0.05} outlineColor="black">Y</Text>
        <Text position={[0, 0, 21]} color="#3b82f6" fontSize={1} outlineWidth={0.05} outlineColor="black">Z</Text>
        <OrbitControls makeDefault />

        {/* Render Columns */}
        {columns.map(col => {
          const node = nodes[col.nodeIds[0]];
          if (!node) return null;
          // Calculate column height based on levels and offsets
          const topElev = levels[col.topLevelId || '']?.elevation ?? 3.0;
          const baseElev = levels[col.baseLevelId || '']?.elevation ?? 3.0;
          const topY = topElev + (col.topOffset || 0);
          const baseY = baseElev + (col.baseOffset ?? -3);
          const colHeight = Math.abs(topY - baseY);
          const midY = (topY + baseY) / 2;

          const pos = getPos3D(node.x, node.y, midY); 
          const isSelected = col.id === selectedElementId;
          return (
            <mesh 
              key={col.id} 
              position={pos} 
              castShadow 
              receiveShadow
              onClick={(e) => { e.stopPropagation(); setSelectedElementId(col.id); }}
              onPointerMissed={(e) => { if(e.type === 'click') setSelectedElementId(null); }}
            >
              <boxGeometry args={[col.properties?.width || 0.20, colHeight, col.properties?.depth || 0.20]} />
              <meshStandardMaterial color={isSelected ? "#ef4444" : "#4ade80"} emissive={isSelected ? "#ef4444" : "#000000"} emissiveIntensity={0.5} transparent={xRayMode} opacity={xRayMode ? 0.3 : 1} />
              <Edges color="black" />
              
            </mesh>
          );
        })}

        {/* Render Beams */}
        {beams.map(beam => {
          const n1 = nodes[beam.nodeIds[0]];
          const n2 = nodes[beam.nodeIds[1]];
          if (!n1 || !n2) return null;
          
          const dx = (n2.x - n1.x) * SCALE;
          const dz = (n2.y - n1.y) * SCALE;
          const length = Math.sqrt(dx * dx + dz * dz);
          const baseOffset = beam.properties?.baseOffset || 0;
          const elev = (levels[beam.levelId || '']?.elevation ?? 3.0) + baseOffset;
          const depth = beam.properties?.depth || 0.40;
          const midPos = getPos3D((n1.x + n2.x) / 2, (n1.y + n2.y) / 2, elev - (depth / 2));
          const angle = Math.atan2(dz, dx);

          const isSelected = beam.id === selectedElementId;
          return (
            <group key={beam.id}>
              <mesh 
                position={midPos} 
                rotation={[0, -angle, 0]} 
                castShadow 
                receiveShadow
                onClick={(e) => { e.stopPropagation(); setSelectedElementId(beam.id); }}
              >
                <boxGeometry args={[length, beam.properties?.depth || 0.40, beam.properties?.width || 0.20]} />
                <meshStandardMaterial color={isSelected ? "#ef4444" : "#fbbf24"} emissive={isSelected ? "#ef4444" : "#000000"} emissiveIntensity={0.5} transparent={xRayMode} opacity={xRayMode ? 0.4 : 1} />
                <Edges color="black" />
              </mesh>
            </group>
          );
        })}

        {/* Render Slabs */}
        {slabs.map(slab => {
          const slabNodes = slab.nodeIds.map(id => nodes[id]).filter(Boolean);
          if (slabNodes.length < 3) return null;
          const isSelected = slab.id === selectedElementId;
          const elev = levels[slab.levelId || '']?.elevation ?? 3.0;
          return (
            <SlabMesh 
              key={slab.id} 
              slab={slab} 
              nodes={nodes} 
              elevation={elev}
              isSelected={isSelected} 
              xRayMode={xRayMode}
              onClick={(e: any) => { e.stopPropagation(); setSelectedElementId(slab.id); }} 
            />
          );
        })}
      </Canvas>

      {/* Fixed HUD for Selected Elements (Bottom Center) */}
      {(() => {
        const selectedElements = Object.values(elements).filter(e => e.id === selectedElementId);
        const selectedBeams = selectedElements.filter(e => e.type === 'beam');
        const selectedCols = selectedElements.filter(e => e.type === 'column');
        const selectedSlabs = selectedElements.filter(e => e.type === 'slab');

        if (selectedElements.length === 0) return null;

        return (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-4 pointer-events-none max-w-[90vw] overflow-x-auto items-end pb-2">
            {selectedSlabs.map(slab => (
              <SlabHUD 
                key={slab.id} 
                slab={slab} 
                nodes={nodes} 
                slabData={takedown.slabData?.[slab.id] as any} 
              />
            ))}
            {selectedBeams.map(beam => (
              <BeamHUD 
                key={beam.id} 
                beam={beam} 
                nodes={nodes} 
                takedown={takedown} 
                continuousMoments={continuousMoments} 
              />
            ))}
            {selectedCols.map(col => (
              <ColumnHUD 
                key={col.id} 
                column={col} 
                totalLoad={(takedown.columnLoads[col.id]?.dl || 0) + (takedown.columnLoads[col.id]?.ll || 0)} 
                moment={columnMoments[col.id]} 
              />
            ))}
          </div>
        );
      })()}

      {/* 2D/3D Toggle UI overlay */}
      {onClose && (
        <div className="absolute top-4 right-4 flex gap-4">
          <button 
            onClick={() => setXRayMode(!xRayMode)}
            className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-6 rounded shadow-lg"
          >
            {xRayMode ? "Disable X-Ray" : "Enable X-Ray"}
          </button>
          <button 
            onClick={onClose}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded shadow-lg"
          >
            Back to 2D
          </button>
        </div>
      )}
    </div>
  );
};

const SlabMesh = ({ slab, nodes, elevation = 0, isSelected, xRayMode, onClick }: { slab: Element, nodes: any, elevation?: number, isSelected?: boolean, xRayMode?: boolean, onClick?: any }) => {
  const shape = React.useMemo(() => {
    const slabNodes = slab.nodeIds.map((id: string) => nodes[id]).filter(Boolean);
    const shape = new THREE.Shape();
    if (slabNodes.length < 3) return shape;
    
    shape.moveTo(slabNodes[0].x * SCALE, -slabNodes[0].y * SCALE);
    for (let i = 1; i < slabNodes.length; i++) {
      shape.lineTo(slabNodes[i].x * SCALE, -slabNodes[i].y * SCALE);
    }
    shape.lineTo(slabNodes[0].x * SCALE, -slabNodes[0].y * SCALE);
    return shape;
  }, [slab.nodeIds, nodes]);

  const thickness = slab.properties?.thickness || 0.15;
  const extrudeSettings = React.useMemo(() => ({
    depth: thickness,
    bevelEnabled: false,
  }), [thickness]);

  // Note: Shape is in XY plane, but we want it in XZ plane (floor).
  // So we rotate the mesh -90 degrees around X.
  
  // We want the TOP of the slab to be at `elevation`.
  // Since rotation is [-PI/2, 0, 0], local +Z points to global -Y.
  // ExtrudeGeometry builds from z=0 to z=thickness.
  // So setting position.y = elevation means the top is at elevation, and bottom is at elevation - thickness.
  return (
    <group position={[0, elevation, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} onClick={onClick}>
        <extrudeGeometry args={[shape, extrudeSettings]} />
        <meshStandardMaterial color={isSelected ? "#ef4444" : "#8b5cf6"} transparent opacity={isSelected ? 0.8 : (xRayMode ? 0.1 : 0.6)} emissive={isSelected ? "#ef4444" : "#000000"} emissiveIntensity={0.3} />
        <Edges color="white" />
      </mesh>
    </group>
  );
};
