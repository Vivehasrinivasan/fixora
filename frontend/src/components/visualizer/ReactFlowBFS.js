import React, { useEffect, useMemo } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  Handle,
  Position,
  Panel,
  useReactFlow,
  getNodesBounds,
  getViewportForBounds,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from 'dagre';
import { AlertTriangle, Code, Globe, Download, ShieldCheck } from 'lucide-react';
import { Badge } from '../ui/badge';
import { toPng, toSvg } from 'html-to-image';

const nodeWidth = 260;
const nodeHeight = 110;

const getLayoutedElements = (nodes, edges, direction = 'LR') => {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({ rankdir: direction, nodesep: 40, ranksep: 80 });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const newNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id) || { x: 0, y: 0 };
    return {
      ...node,
      targetPosition: direction === 'LR' ? Position.Left : Position.Top,
      sourcePosition: direction === 'LR' ? Position.Right : Position.Bottom,
      position: {
        x: nodeWithPosition.x - nodeWidth / 2,
        y: nodeWithPosition.y - nodeHeight / 2,
      },
    };
  });

  return { nodes: newNodes, edges };
};

// Custom BFS Graph Node
const BFSGraphNode = ({ data }) => {
  const {
    label,
    file,
    is_route,
    route,
    is_sink,
    vuln_type,
    is_current,
    is_visited,
    is_in_queue,
    is_promoted,
    is_chain_part,
  } = data;

  let borderColor = 'border-border/60';
  let bgColor = 'bg-card/90';
  let ringClass = '';
  let icon = <Code className="w-4 h-4 text-blue-400 shrink-0" />;

  if (is_route) {
    borderColor = 'border-emerald-500/60';
    bgColor = 'bg-emerald-500/10 dark:bg-emerald-950/20';
    icon = <Globe className="w-4 h-4 text-emerald-400 shrink-0" />;
  } else if (is_sink) {
    borderColor = 'border-red-500/70';
    bgColor = 'bg-red-500/10 dark:bg-red-950/20';
    icon = <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />;
  }

  if (is_current) {
    ringClass = 'ring-2 ring-primary ring-offset-2 ring-offset-background shadow-[0_0_20px_rgba(59,130,246,0.35)]';
  } else if (is_chain_part) {
    ringClass = 'ring-1 ring-emerald-400/80 shadow-[0_0_15px_rgba(16,185,129,0.25)]';
  }

  return (
    <div
      className={`min-w-[240px] max-w-[270px] p-3 rounded-xl border backdrop-blur-md transition-all duration-300 ${borderColor} ${bgColor} ${ringClass}`}
    >
      <Handle type="target" position={Position.Left} className="!bg-muted-foreground !w-2 !h-2" />
      
      {/* Node Header */}
      <div className="flex items-center justify-between gap-1 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          {icon}
          <span className="font-mono font-semibold text-xs text-foreground truncate">
            {label}()
          </span>
        </div>

        {is_route && route && (
          <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[9px] px-1.5 py-0 uppercase shrink-0 font-bold">
            {route.method || 'ROUTE'}
          </Badge>
        )}
        {is_sink && (
          <Badge className="bg-red-500/20 text-red-300 border-red-500/30 text-[9px] px-1.5 py-0 shrink-0 font-bold">
            {vuln_type || 'SINK'}
          </Badge>
        )}
      </div>

      {/* File & Details */}
      {file && (
        <div className="text-[10px] text-muted-foreground font-mono truncate mb-1" title={file}>
          {file}
        </div>
      )}

      {is_route && route?.path && (
        <div className="text-[10px] text-emerald-400 font-mono truncate bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
          {route.path}
        </div>
      )}

      {/* BFS Status Badges */}
      <div className="flex items-center gap-1 mt-2 flex-wrap">
        {is_current && (
          <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-primary bg-primary/15 border border-primary/30 px-1.5 py-0.2 rounded-full animate-pulse">
            ● Active
          </span>
        )}
        {is_in_queue && !is_current && (
          <span className="inline-flex items-center text-[9px] font-semibold text-amber-400 bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.2 rounded-full">
            In Queue
          </span>
        )}
        {is_visited && !is_current && (
          <span className="inline-flex items-center text-[9px] text-muted-foreground bg-muted/40 border border-border/50 px-1.5 py-0.2 rounded-full">
            Visited
          </span>
        )}
        {is_promoted && (
          <span className="inline-flex items-center gap-0.5 text-[9px] text-violet-400 bg-violet-500/15 border border-violet-500/30 px-1.5 py-0.2 rounded-full">
            <ShieldCheck className="w-2.5 h-2.5" /> Rule Promoted
          </span>
        )}
      </div>

      <Handle type="source" position={Position.Right} className="!bg-muted-foreground !w-2 !h-2" />
    </div>
  );
};

const nodeTypes = {
  bfsNode: BFSGraphNode,
};

function DownloadPanel() {
  const { getNodes } = useReactFlow();

  const downloadImage = (format) => {
    const nodes = getNodes();
    if (!nodes || nodes.length === 0) return;

    const nodesBounds = getNodesBounds(nodes);
    const imageWidth = nodesBounds.width + 120;
    const imageHeight = nodesBounds.height + 120;

    const transform = getViewportForBounds(
      nodesBounds,
      imageWidth,
      imageHeight,
      0.5,
      2
    );

    const viewport = document.querySelector('.react-flow__viewport');
    if (!viewport) return;

    const func = format === 'png' ? toPng : toSvg;

    func(viewport, {
      backgroundColor: document.documentElement.classList.contains('dark') ? '#020817' : '#f8fafc',
      width: imageWidth,
      height: imageHeight,
      style: {
        width: `${imageWidth}px`,
        height: `${imageHeight}px`,
        transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.zoom})`,
      },
    }).then((dataUrl) => {
      const a = document.createElement('a');
      a.setAttribute('download', `fixora-call-graph.${format}`);
      a.setAttribute('href', dataUrl);
      a.click();
    }).catch((err) => {
      console.error('Failed to export graph image', err);
    });
  };

  return (
    <Panel position="top-right" className="flex gap-2">
      <button 
        onClick={() => downloadImage('png')}
        className="bg-card/90 backdrop-blur-md border border-border/60 text-xs font-semibold py-1 px-2.5 rounded-lg shadow-sm hover:bg-muted text-foreground transition-colors flex items-center gap-1.5"
      >
        <Download className="w-3.5 h-3.5" /> PNG
      </button>
      <button 
        onClick={() => downloadImage('svg')}
        className="bg-card/90 backdrop-blur-md border border-border/60 text-xs font-semibold py-1 px-2.5 rounded-lg shadow-sm hover:bg-muted text-foreground transition-colors flex items-center gap-1.5"
      >
        <Download className="w-3.5 h-3.5" /> SVG
      </button>
    </Panel>
  );
}

const ReactFlowBFS = ({
  forwardGraph,
  reverseIndex,
  vulnerableTargets = [],
  currentStepData = null,
  activeChain = null,
}) => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const currentFunc = currentStepData?.current_func;
  const activeEdge = currentStepData?.active_edge;
  const queueFuncs = useMemo(() => (currentStepData?.queue || []).map(q => q.func), [currentStepData]);
  const visitedFuncs = useMemo(() => new Set(currentStepData?.visited || []), [currentStepData]);
  const chainSet = useMemo(() => new Set(activeChain || []), [activeChain]);

  // Build raw nodes and edges
  useEffect(() => {
    if (!forwardGraph) return;

    const rawNodesMap = new Map();
    const rawEdges = [];

    // Identify sink functions from vulnerable targets
    const sinkMap = new Map();
    (vulnerableTargets || []).forEach(v => {
      sinkMap.set(v.name, v);
    });

    // 1. Process forward nodes
    (forwardGraph.nodes || []).forEach((n) => {
      const isSink = sinkMap.has(n.name);
      const sinkInfo = sinkMap.get(n.name);
      const isCurrent = currentFunc === n.name;
      const isVisited = visitedFuncs.has(n.name);
      const isInQueue = queueFuncs.includes(n.name);
      const isChainPart = chainSet.has(n.name);

      rawNodesMap.set(n.name, {
        id: n.name,
        type: 'bfsNode',
        data: {
          label: n.name,
          file: n.file,
          is_route: Boolean(n.is_route),
          route: n.route,
          is_sink: isSink,
          vuln_type: sinkInfo?.vulnerability_type,
          is_current: isCurrent,
          is_visited: isVisited,
          is_in_queue: isInQueue,
          is_promoted: n.is_promoted || false,
          is_chain_part: isChainPart,
        },
      });
    });

    // Ensure all targets are in node map
    (vulnerableTargets || []).forEach((v) => {
      if (!rawNodesMap.has(v.name)) {
        rawNodesMap.set(v.name, {
          id: v.name,
          type: 'bfsNode',
          data: {
            label: v.name,
            file: v.file,
            is_route: false,
            route: null,
            is_sink: true,
            vuln_type: v.vulnerability_type,
            is_current: currentFunc === v.name,
            is_visited: visitedFuncs.has(v.name),
            is_in_queue: queueFuncs.includes(v.name),
            is_promoted: false,
            is_chain_part: chainSet.has(v.name),
          },
        });
      }
    });

    // 2. Process forward edges
    (forwardGraph.edges || []).forEach((e, idx) => {
      const sourceName = e.source_func || e.source.split('|')[0];
      const targetName = e.target;

      if (!rawNodesMap.has(sourceName) || !rawNodesMap.has(targetName)) {
        return;
      }

      // Check if this edge is actively being traversed during BFS
      const isEdgeActive =
        activeEdge &&
        ((activeEdge.source === sourceName && activeEdge.target === targetName) ||
         (activeEdge.source === targetName && activeEdge.target === sourceName));

      const isChainEdge =
        chainSet.has(sourceName) && chainSet.has(targetName);

      let strokeColor = '#64748b'; // slate-500
      let strokeWidth = 1.5;
      let animated = false;

      if (isEdgeActive) {
        strokeColor = '#f59e0b'; // amber-500
        strokeWidth = 3;
        animated = true;
      } else if (isChainEdge) {
        strokeColor = '#10b981'; // emerald-500
        strokeWidth = 2.5;
        animated = true;
      }

      rawEdges.push({
        id: `e-${sourceName}-${targetName}-${idx}`,
        source: sourceName,
        target: targetName,
        animated,
        style: {
          stroke: strokeColor,
          strokeWidth,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: strokeColor,
          width: 16,
          height: 16,
        },
      });
    });

    const initialNodes = Array.from(rawNodesMap.values());
    const layouted = getLayoutedElements(initialNodes, rawEdges, 'LR');
    setNodes(layouted.nodes);
    setEdges(layouted.edges);
  }, [forwardGraph, vulnerableTargets, currentFunc, activeEdge, queueFuncs, visitedFuncs, chainSet, setNodes, setEdges]);

  return (
    <div className="w-full h-full min-h-[420px] rounded-xl border border-border/40 overflow-hidden bg-background relative shadow-inner">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.25 }}
        minZoom={0.2}
        maxZoom={2}
      >
        <Background color="#334155" gap={18} size={1} />
        <Controls className="!bg-card !border-border/60 !shadow-md" />
        <DownloadPanel />
      </ReactFlow>
    </div>
  );
};

export default ReactFlowBFS;
