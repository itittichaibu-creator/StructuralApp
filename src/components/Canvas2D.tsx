import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Stage, Layer, Circle, Line, Rect, Text } from 'react-konva';
import { useAppStore } from '../store/useAppStore';
import { calculateTributaryLines, calculateLoadTakedown, calculateContinuousMoments, calculateBeamDiagrams } from '../utils/math';
import { BeamHUD } from './BeamHUD';
import { ColumnHUD } from './ColumnHUD';
import { SlabHUD } from './SlabHUD';

export const Canvas2D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 400, y: 300 }); // Center by default

  const nodes = useAppStore(state => state.nodes);
  const elements = useAppStore(state => state.elements);
  const levels = useAppStore(state => state.levels);
  const activeLevelId = useAppStore(state => state.activeLevelId);
  const activeTool = useAppStore(state => state.activeTool);
  const addNode = useAppStore(state => state.addNode);
  const addElement = useAppStore(state => state.addElement);
  const selectedElementIds = useAppStore(state => state.selectedElementIds);
  const setSelectedElementId = useAppStore(state => state.setSelectedElementId);
  const designCode = useAppStore(state => state.designCode);
  const ignoreSelfWeight = useAppStore(state => state.ignoreSelfWeight);
  const showTributary = useAppStore(state => state.showTributary);
  const showTrafficLights = useAppStore(state => state.showTrafficLights);

  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [draftNodes, setDraftNodes] = useState<string[]>([]);

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight
        });
        setPosition({
          x: containerRef.current.offsetWidth / 2,
          y: containerRef.current.offsetHeight / 2
        })
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const handleWheel = (e: any) => {
    e.evt.preventDefault();
    const scaleBy = 1.1;
    const stage = e.target.getStage();
    const oldScale = stage.scaleX();
    const mousePointTo = {
      x: stage.getPointerPosition().x / oldScale - stage.x() / oldScale,
      y: stage.getPointerPosition().y / oldScale - stage.y() / oldScale,
    };
    const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
    setScale(newScale);
    setPosition({
      x: -(mousePointTo.x - stage.getPointerPosition().x / newScale) * newScale,
      y: -(mousePointTo.y - stage.getPointerPosition().y / newScale) * newScale,
    });
  };

  const getSnappedPosition = (x: number, y: number) => {
    const GRID_SIZE = 50;
    // Snap to grid
    let snapX = Math.round(x / GRID_SIZE) * GRID_SIZE;
    let snapY = Math.round(y / GRID_SIZE) * GRID_SIZE;

    // 1. Check if the snapped grid point EXACTLY matches an existing node
    for (const node of Object.values(nodes)) {
      if (Math.abs(node.x - snapX) < 1 && Math.abs(node.y - snapY) < 1) {
        return { x: node.x, y: node.y, nodeId: node.id };
      }
    }

    // 2. Smart Snapping to existing nodes (prioritize nodes over grid if close)
    const snapDistance = 20 / scale;
    for (const node of Object.values(nodes)) {
      const dist = Math.sqrt(Math.pow(x - node.x, 2) + Math.pow(y - node.y, 2));
      if (dist < snapDistance) {
        return { x: node.x, y: node.y, nodeId: node.id };
      }
    }
    return { x: snapX, y: snapY, nodeId: null };
  };

  const handleMouseMove = (e: any) => {
    const stage = e.target.getStage();
    const pos = stage.getRelativePointerPosition();
    const snapped = getSnappedPosition(pos.x, pos.y);
    setMousePos({ x: snapped.x, y: snapped.y });
  };

  const handleStageClick = (e: any) => {
    if (activeTool === 'select') {
      // Basic selection logic (can be expanded later)
      const clickedOnEmpty = e.target === e.target.getStage();
      if (clickedOnEmpty) {
        setSelectedElementId(null);
      }
      return;
    }

    const stage = e.target.getStage();
    const pos = stage.getRelativePointerPosition();
    const snapped = getSnappedPosition(pos.x, pos.y);

    const getNextId = (prefix: string, items: Record<string, any>) => {
      let max = 0;
      Object.keys(items).forEach(id => {
        if (id.startsWith(prefix)) {
          const num = parseInt(id.substring(prefix.length), 10);
          if (!isNaN(num) && num > max) {
            max = num;
          }
        }
      });
      return `${prefix}${max + 1}`;
    };

    let nodeId = snapped.nodeId;
    if (!nodeId) {
      nodeId = getNextId('N_', nodes);
      addNode({ id: nodeId, x: snapped.x, y: snapped.y });
    }

    if (activeTool === 'draw_column') {
      addElement({
        id: getNextId('C_', elements),
        type: 'column',
        nodeIds: [nodeId],
        baseLevelId: activeLevelId,
        topLevelId: activeLevelId,
        baseOffset: -3, // Default 3m down
        topOffset: 0,
        properties: { load: 0 } // Default load property
      });
      setSelectedElementId(null);
    } 
    else if (activeTool === 'draw_beam') {
      const newDraftNodes = [...draftNodes, nodeId];
      if (newDraftNodes.length === 2) {
        addElement({
          id: getNextId('B_', elements),
          type: 'beam',
          nodeIds: newDraftNodes,
          levelId: activeLevelId,
          properties: { lineLoad: 0, pointLoads: [] }
        });
        setDraftNodes([]); // Reset after drawing beam
        setSelectedElementId(null);
      } else {
        setDraftNodes(newDraftNodes);
      }
    }
    else if (activeTool === 'draw_slab') {
      const newDraftNodes = [...draftNodes, nodeId];
      // For slabs, user needs to close the loop (click on the first node)
      if (newDraftNodes.length > 2 && nodeId === newDraftNodes[0]) {
        // Remove the duplicated first node from the array
        newDraftNodes.pop(); 
        addElement({
          id: getNextId('S_', elements),
          type: 'slab',
          nodeIds: newDraftNodes,
          levelId: activeLevelId,
          properties: { dl: 0, ll: 0 } // Default load properties
        });
        setDraftNodes([]);
        setSelectedElementId(null);
      } else {
        setDraftNodes(newDraftNodes);
      }
    }
  };

  // Keyboard support to cancel drawing (Esc key)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDraftNodes([]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Grid drawing logic
  const GRID_SIZE = 50;
  const gridLines = [];
  const startX = Math.floor((-position.x / scale) / GRID_SIZE) * GRID_SIZE;
  const endX = Math.floor((dimensions.width - position.x) / scale / GRID_SIZE) * GRID_SIZE;
  const startY = Math.floor((-position.y / scale) / GRID_SIZE) * GRID_SIZE;
  const endY = Math.floor((dimensions.height - position.y) / scale / GRID_SIZE) * GRID_SIZE;

  for (let x = startX; x <= endX; x += GRID_SIZE) {
    gridLines.push(<Line key={`v${x}`} points={[x, startY, x, endY]} stroke="#333" strokeWidth={1 / scale} />);
  }
  for (let y = startY; y <= endY; y += GRID_SIZE) {
    gridLines.push(<Line key={`h${y}`} points={[startX, y, endX, y]} stroke="#333" strokeWidth={1 / scale} />);
  }

  // Draw Axes (X=Red, Y=Green like 3D)
  gridLines.push(<Line key="axis-x" points={[startX, 0, endX, 0]} stroke="#ef4444" strokeWidth={3 / scale} />);
  gridLines.push(<Text key="axis-x-label" x={endX - 40/scale} y={10/scale} text="X Axis" fill="#ef4444" fontSize={16/scale} fontStyle="bold" />);
  
  gridLines.push(<Line key="axis-y" points={[0, startY, 0, endY]} stroke="#22c55e" strokeWidth={3 / scale} />);
  gridLines.push(<Text key="axis-y-label" x={10/scale} y={endY - 20/scale} text="Y Axis" fill="#22c55e" fontSize={16/scale} fontStyle="bold" />);
  
  // Origin Marker
  gridLines.push(<Circle key="origin" x={0} y={0} radius={6 / scale} fill="#ffffff" />);
  gridLines.push(<Text key="origin-text" x={10 / scale} y={10 / scale} text="(0,0)" fill="#ffffff" fontSize={14 / scale} />);

  const memoizedStructuralData = useMemo(() => {
    // Filter elements by active level
    const activeElements = Object.values(elements).filter(e => {
      if (e.type === 'column') {
        return e.topLevelId === activeLevelId || e.baseLevelId === activeLevelId || e.levelId === activeLevelId;
      }
      return e.levelId === activeLevelId || !e.levelId;
    });

    const takedown = calculateLoadTakedown(nodes, elements, levels, designCode, ignoreSelfWeight);

    // Sort to ensure Slabs are drawn first (bottom), then Beams, then Columns (top)
    const order: Record<string, number> = { slab: 1, beam: 2, column: 3 };
    const sortedElements = [...activeElements].sort((a, b) => order[a.type] - order[b.type]);
    const activeBeamIds = activeElements.filter(e => e.type === 'beam').map(b => b.id);
    const { beamMoments } = calculateContinuousMoments(nodes, elements, takedown, activeBeamIds, levels);

    return { activeElements, takedown, beamMoments, sortedElements };
  }, [elements, nodes, levels, activeLevelId, designCode, ignoreSelfWeight]);

  const { activeElements, takedown, beamMoments, sortedElements } = memoizedStructuralData;

  return (
    <div ref={containerRef} className="w-full h-full bg-[#1e1e1e] relative overflow-hidden">
      {/* Tooltip hint at the top center */}
      {activeTool !== 'select' && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-blue-600/90 text-white px-4 py-2 rounded-full shadow-lg pointer-events-none flex items-center gap-2 z-10 text-sm animate-pulse">
          <span>ℹ️</span>
          <span>
            {activeTool === 'draw_beam' && 'คลิกจุดเริ่มต้น และจุดสิ้นสุดเพื่อวาดคาน'}
            {activeTool === 'draw_column' && 'คลิกเพื่อวางเสา'}
            {activeTool === 'draw_slab' && 'คลิกจุดตามมุมเพื่อวาดพื้น (คลิกจุดเริ่มซ้ำเพื่อจบการวาด)'}
          </span>
        </div>
      )}

      <Stage
        width={dimensions.width}
        height={dimensions.height}
        scaleX={scale}
        scaleY={scale}
        x={position.x}
        y={position.y}
        onWheel={handleWheel}
        onMouseMove={handleMouseMove}
        onClick={handleStageClick}
        draggable={activeTool === 'select'}
      >
        <Layer>
          {gridLines}
          
          {(() => {
            return (
              <>
                {/* Render Nodes */}
                {Object.values(nodes).map(node => {
                  const isUsed = activeElements.some(el => el.nodeIds.includes(node.id));
                  if (!isUsed) return null;
                  return <Circle key={node.id} x={node.x} y={node.y} radius={5 / scale} fill="#3b82f6" />;
                })}
                
                {/* Render Elements */}
                {sortedElements.map(el => {
            if (el.type === 'column') {
              const n1 = nodes[el.nodeIds[0]];
              if (!n1) return null;
              const isSelected = selectedElementIds.includes(el.id);
              
              return (
                <React.Fragment key={el.id}>
                    <Rect 
                      x={n1.x - 10}
                      y={n1.y - 10} 
                      width={20} 
                      height={20} 
                      fill={isSelected ? '#ef4444' : '#22c55e'} // Green for column
                      onClick={(e) => { 
                        if (activeTool === 'select') {
                          e.cancelBubble = true; 
                          setSelectedElementId(el.id, e.evt.shiftKey); 
                        }
                      }}
                    />
                </React.Fragment>
              );
            }
            if (el.type === 'beam') {
              const n1 = nodes[el.nodeIds[0]];
              const n2 = nodes[el.nodeIds[1]];
              if (!n1 || !n2) return null;
              const isSelected = selectedElementIds.includes(el.id);
              
              let strokeColor = '#f59e0b'; // Amber default
              if (isSelected) {
                strokeColor = '#ef4444'; // Red for selected
              } else if (showTrafficLights) {
                // Determine utilization ratio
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
                
                const diag = calculateBeamDiagrams(n1, n2, w_dl, w_ll, pls, 1, Ma_dl, Mb_dl, Ma_ll, Mb_ll, el, designCode, ll_patterns, Tmax);
                const ur = diag.utilizationRatio || 0;
                if (ur > 1.0) strokeColor = '#ef4444'; // Red
                else if (ur > 0.8) strokeColor = '#eab308'; // Yellow
                else strokeColor = '#22c55e'; // Green
              }

              return (
                <React.Fragment key={el.id}>
                  <Line 
                    points={[n1.x, n1.y, n2.x, n2.y]} 
                    stroke={strokeColor}
                    strokeWidth={6 / scale}
                    onClick={(e) => { 
                      if (activeTool === 'select') {
                        e.cancelBubble = true; 
                        setSelectedElementId(el.id, e.evt.shiftKey); 
                      }
                    }}
                  />
                </React.Fragment>
              );
            }
            if (el.type === 'slab') {
              const slabNodes = el.nodeIds.map(id => nodes[id]).filter(Boolean);
              const points = slabNodes.flatMap(n => [n.x, n.y]);
              if (points.length < 6) return null; // Needs at least 3 nodes
              const isSelected = selectedElementIds.includes(el.id);
              
              const supportedEdges = takedown.slabSupportedEdges[el.id] || [true, true, true, true];
              const distType = takedown.slabData?.[el.id]?.distribution || '2-way';
              const tributaryLines = calculateTributaryLines(slabNodes, supportedEdges, distType);

              // Calculate centroid and area for text display
              let area = 0;
              let cx = 0, cy = 0;
              const n = slabNodes.length;
              for (let i = 0; i < n; i++) {
                const j = (i + 1) % n;
                const p1 = slabNodes[i];
                const p2 = slabNodes[j];
                const factor = p1.x * p2.y - p2.x * p1.y;
                area += factor;
                cx += (p1.x + p2.x) * factor;
                cy += (p1.y + p2.y) * factor;
              }
              area = Math.abs(area / 2) / 2500; // 2500 is 50^2 (pixels to m^2)
              cx = cx / (6 * (area * 2500 * (area > 0 ? 1 : -1))) || slabNodes[0].x;
              cy = cy / (6 * (area * 2500 * (area > 0 ? 1 : -1))) || slabNodes[0].y;
              // Fallback to simple average if centroid calc fails or area is 0
              if (area === 0) {
                cx = slabNodes.reduce((sum, node) => sum + node.x, 0) / n;
                cy = slabNodes.reduce((sum, node) => sum + node.y, 0) / n;
              }

              return (
                <React.Fragment key={el.id}>
                  <Line
                    points={points}
                    closed
                    fill={isSelected ? 'rgba(239, 68, 68, 0.3)' : 'rgba(168, 85, 247, 0.3)'} // Purple for slab
                    stroke={isSelected ? '#ef4444' : '#a855f7'}
                    strokeWidth={2 / scale}
                    onClick={(e) => { 
                      if (activeTool === 'select') {
                        e.cancelBubble = true; 
                        setSelectedElementId(el.id, e.evt.shiftKey); 
                      }
                    }}
                  />
                  {/* Tributary area lines */}
                  {showTributary && tributaryLines.map((line, idx) => (
                    <Line
                      key={`trib-${idx}`}
                      points={[line[0].x, line[0].y, line[1].x, line[1].y]}
                      stroke="#a855f7"
                      strokeWidth={1.5 / scale}
                      dash={[5, 5]}
                      listening={false}
                    />
                  ))}
                </React.Fragment>
              );
            }
            return null;
          })}

          {/* Render Draft Lines for currently drawing elements */}
          {activeTool === 'draw_beam' && draftNodes.length === 1 && nodes[draftNodes[0]] && (
            <Line points={[nodes[draftNodes[0]].x, nodes[draftNodes[0]].y, mousePos.x, mousePos.y]} stroke="#f59e0b" strokeWidth={6 / scale} opacity={0.5} dash={[10, 5]} />
          )}
          {activeTool === 'draw_slab' && draftNodes.length > 0 && (
            <Line 
              points={[...draftNodes.flatMap(id => nodes[id] ? [nodes[id].x, nodes[id].y] : []), mousePos.x, mousePos.y]} 
              stroke="#a855f7" 
              strokeWidth={2 / scale} 
              opacity={0.5} 
              dash={[10, 5]} 
            />
          )}

          {/* Render Active Mouse Snapped Point */}
          {activeTool !== 'select' && (
            <Circle x={mousePos.x} y={mousePos.y} radius={8 / scale} stroke="#fff" strokeWidth={2 / scale} />
          )}
              </>
            );
          })()}
        </Layer>
      </Stage>

      {/* Fixed HUD for Selected Elements */}
      {(() => {
          const selectedElements = Object.values(elements).filter(e => selectedElementIds.includes(e.id));
          const selectedBeams = selectedElements.filter(e => e.type === 'beam');
          const selectedCols = selectedElements.filter(e => e.type === 'column');
          const selectedSlabs = selectedElements.filter(e => e.type === 'slab');

          if (selectedElements.length === 0) return null;

          return (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-4 pointer-events-none max-w-[90vw] overflow-x-auto items-end pb-2">
              {/* Selected Slabs */}
              {selectedSlabs.map(slab => (
                <SlabHUD key={slab.id} slab={slab} nodes={nodes} slabData={takedown.slabData?.[slab.id] as any} />
              ))}

              {/* Selected Beams */}
              {selectedBeams.map(beam => {
                const activeBeamsArray = Object.values(elements).filter(e => e.type === 'beam' && (e.levelId === activeLevelId || !e.levelId));
                const { beamMoments: continuousMoments } = calculateContinuousMoments(nodes, elements, takedown, activeBeamsArray.map(b => b.id), levels);
                return (
                  <BeamHUD 
                    key={beam.id} 
                    beam={beam} 
                    nodes={nodes} 
                    takedown={takedown} 
                    continuousMoments={continuousMoments} 
                  />
                );
              })}

              {/* Selected Columns */}
              {selectedCols.map(col => {
                const activeBeamsArray = Object.values(elements).filter(e => e.type === 'beam' && (e.levelId === activeLevelId || !e.levelId));
                const { columnMoments } = calculateContinuousMoments(nodes, elements, takedown, activeBeamsArray.map(b => b.id), levels);
                const totalLoad = (takedown.columnLoads[col.id]?.dl || 0) + (takedown.columnLoads[col.id]?.ll || 0);
                
                const colNodeId = col.nodeIds[0];
                const colNode = nodes[colNodeId];
                const allBeams = Object.values(elements).filter(e => e.type === 'beam');
                const connectingBeams = allBeams.filter(b => b.nodeIds.includes(colNodeId));
                
                const topElev = levels[col.topLevelId || '']?.elevation ?? 3.0;
                const baseElev = levels[col.baseLevelId || '']?.elevation ?? 0.0;
                
                const connectedBeamsData = connectingBeams.map(b => {
                  const elev = levels[b.levelId || '']?.elevation ?? 3.0;
                  const otherNodeId = b.nodeIds[0] === colNodeId ? b.nodeIds[1] : b.nodeIds[0];
                  const otherNode = nodes[otherNodeId];
                  let side: 'left' | 'right' = 'left';
                  if (colNode && otherNode) {
                    if (Math.abs(otherNode.x - colNode.x) > 0.1) {
                      side = otherNode.x < colNode.x ? 'left' : 'right';
                    } else {
                      side = otherNode.y < colNode.y ? 'left' : 'right';
                    }
                  }
                  return { elev, side };
                }).filter(data => data.elev >= baseElev && data.elev <= topElev);

                return (
                  <ColumnHUD 
                    key={col.id} 
                    column={col} 
                    totalLoad={totalLoad} 
                    moment={columnMoments[col.id]} 
                    topElevation={topElev}
                    baseElevation={baseElev}
                    connectedBeamsData={connectedBeamsData}
                  />
                );
              })}
            </div>
          );
        })()}
    </div>
  );
};
