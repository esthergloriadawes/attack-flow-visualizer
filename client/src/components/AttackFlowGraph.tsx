import { useEffect, useMemo } from 'react';
import ReactFlow, {
  Background,
  Edge,
  Handle,
  MarkerType,
  Node,
  NodeProps,
  Position,
  useEdgesState,
  useNodesState,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { cn } from '@/lib/utils';
import { ReportData } from '@/lib/parser';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// Custom Diamond Node for Tactics/Techniques
const DiamondNode = ({ data, isConnectable }: NodeProps) => {
  return (
    <TooltipProvider>
      <Tooltip delayDuration={0}>
        <TooltipTrigger asChild>
          <div className="relative flex items-center justify-center w-8 h-8 group cursor-pointer">
            <Handle
              type="target"
              position={Position.Left}
              isConnectable={isConnectable}
              className="!bg-primary !w-2 !h-2 opacity-0 group-hover:opacity-100 transition-opacity"
            />
            <div className={cn(
              "w-6 h-6 rotate-45 border-2 transition-all duration-300 z-10",
              data.isActive 
                ? "bg-primary/20 border-primary shadow-[0_0_15px_rgba(6,182,212,0.4)]" 
                : "bg-card border-muted-foreground/50"
            )} />
            {/* Label with background for readability */}
            <div className="absolute top-9 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 bg-background/80 border border-border/50 rounded backdrop-blur-sm z-20">
              <span className="text-[10px] font-mono text-foreground font-semibold tracking-tight">
                {data.label}
              </span>
            </div>
            <Handle
              type="source"
              position={Position.Right}
              isConnectable={isConnectable}
              className="!bg-primary !w-2 !h-2 opacity-0 group-hover:opacity-100 transition-opacity"
            />
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-[300px] bg-card/95 backdrop-blur-md border-border p-3 shadow-xl z-50">
          <div className="flex flex-col gap-2">
            <div className="font-bold text-primary text-xs uppercase tracking-wider border-b border-border/50 pb-1">
              Evidence
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed font-mono">
              {data.evidence || "No specific evidence provided."}
            </p>
            {data.confidence && (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[10px] text-muted-foreground uppercase">Confidence:</span>
                <span className={cn(
                  "text-[10px] px-1.5 py-0.5 rounded font-bold",
                  data.confidence === 'High' ? "bg-green-500/20 text-green-400" :
                  data.confidence === 'Medium' ? "bg-yellow-500/20 text-yellow-400" :
                  "bg-red-500/20 text-red-400"
                )}>
                  {data.confidence}
                </span>
              </div>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

// Custom Tactic Swimlane Node
const TacticNode = ({ data }: NodeProps) => {
  return (
    <div className="h-full w-full border-b border-border/30 bg-card/5 relative overflow-hidden">
      {/* Left Header Bar */}
      <div className="absolute top-0 bottom-0 left-0 w-48 bg-card/20 border-r border-border/30 backdrop-blur-[2px] flex items-center px-4">
        <div className="flex flex-col gap-1">
          <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest opacity-60">
            Phase {data.index + 1}
          </div>
          <div className="text-sm font-bold font-display text-primary uppercase tracking-wider">
            {data.label}
          </div>
        </div>
      </div>
      
      {/* Subtle Grid Pattern in Content Area */}
      <div className="absolute inset-0 left-48 pointer-events-none opacity-[0.03] bg-[linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] bg-[size:40px_40px]"></div>
    </div>
  );
};

const nodeTypes = {
  diamond: DiamondNode,
  tactic: TacticNode,
};

// MITRE Tactics in order
const TACTICS = [
  'Reconnaissance',
  'Resource Development',
  'Initial Access',
  'Execution',
  'Persistence',
  'Privilege Escalation',
  'Defense Evasion',
  'Credential Access',
  'Discovery',
  'Lateral Movement',
  'Collection',
  'Command and Control',
  'Exfiltration',
  'Impact',
];

interface AttackFlowGraphProps {
  data: ReportData[];
}

export function AttackFlowGraph({ data }: AttackFlowGraphProps) {
  const { nodes: initialNodes, edges: initialEdges } = useMemo(() => {
    const nodes: Node[] = [];
    const edges: Edge[] = [];
    
    // Create Swimlanes (Group Nodes)
    TACTICS.forEach((tactic, index) => {
      nodes.push({
        id: `tactic-${index}`,
        type: 'tactic',
        data: { label: tactic, index },
        position: { x: 0, y: index * 160 }, // Increased height slightly
        style: {
          width: 1200, // Wider to accommodate the sidebar
          height: 160,
        },
        draggable: false,
        selectable: false,
        zIndex: -1,
      });
    });

    // If no data, return empty graph structure
    if (!data || data.length === 0) return { nodes, edges };

    // Use the first report for visualization
    const report = data[0];
    const techniques = report.mitre_technique_list_pred || [];
    
    // Sort techniques by tactic index to establish flow
    const sortedTechniques = [...techniques].sort((a, b) => {
      const tacticA = TACTICS.indexOf(a.tactics[0]);
      const tacticB = TACTICS.indexOf(b.tactics[0]);
      return tacticA - tacticB;
    });

    // Map techniques to nodes
    sortedTechniques.forEach((tech, i) => {
      // Find the primary tactic index
      const tacticName = tech.tactics.find(t => TACTICS.includes(t)) || tech.tactics[0];
      const tacticIndex = TACTICS.findIndex(t => t === tacticName);
      
      if (tacticIndex === -1) return;

      // Stagger x position based on index to avoid overlap
      // Shift xPos by 200px to account for the new sidebar header
      const xPos = 220 + (i % 3) * 250 + (Math.random() * 50); 
      
      nodes.push({
        id: tech.technique_id,
        type: 'diamond',
        data: { 
          label: tech.technique_name, 
          isActive: true,
          evidence: tech.evidence,
          confidence: tech.confidence
        },
        position: { x: xPos, y: 65 }, // Relative to parent group, centered vertically in 160px height
        parentNode: `tactic-${tacticIndex}`,
        extent: 'parent',
        zIndex: 10,
      });

      // Create sequential edges (implied flow)
      if (i < sortedTechniques.length - 1) {
        const nextTech = sortedTechniques[i + 1];
        const nextTacticIndex = TACTICS.findIndex(t => nextTech.tactics.includes(t));
        
        // Only link if it moves forward in the kill chain
        if (nextTacticIndex >= tacticIndex) {
          edges.push({
            id: `e-${tech.technique_id}-${nextTech.technique_id}`,
            source: tech.technique_id,
            target: nextTech.technique_id,
            type: 'smoothstep',
            animated: true,
            style: { stroke: '#ef4444', strokeWidth: 2, strokeDasharray: '5,5' },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: '#ef4444',
            },
          });
        }
      }
    });

    return { nodes, edges };
  }, [data]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Update nodes when data changes
  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  return (
    <div className="w-full h-full min-h-[600px] bg-background/50 border border-border/50 rounded-lg overflow-hidden backdrop-blur-sm">

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-right"
        className="bg-background [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
        minZoom={0.2}
        maxZoom={4}
      >
        <Background color="#334155" gap={20} size={1} />
      </ReactFlow>
    </div>
  );
}
