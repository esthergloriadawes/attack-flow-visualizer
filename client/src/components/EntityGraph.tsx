import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { cn } from '@/lib/utils';
import { ReportData, SpoEntity } from '@/lib/parser';

interface EntityGraphProps {
  data: ReportData[];
}

interface Node extends d3.SimulationNodeDatum {
  id: string;
  group: string;
  radius: number;
}

interface Link extends d3.SimulationLinkDatum<Node> {
  source: string | Node;
  target: string | Node;
  value: number;
}

export function EntityGraph({ data }: EntityGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    // Clear previous graph
    d3.select(svgRef.current).selectAll("*").remove();

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    // Process Data from JSON
    const nodes: Node[] = [];
    const links: Link[] = [];
    
    if (data && data.length > 0) {
      const report = data[0];
      const spoList = report.spo_list_pred || [];
      const nodeMap = new Map<string, Node>();

      // Helper to add node if not exists
      const addNode = (id: string, type: string) => {
        if (!nodeMap.has(id)) {
          let radius = 15;
          if (type === 'campaign' || type === 'apt_group') radius = 25;
          if (type === 'malware' || type === 'malware_tool') radius = 20;
          if (type === 'sector' || type === 'target') radius = 22;
          if (type === 'hash') radius = 12;

          const node: Node = { id, group: type, radius };
          nodeMap.set(id, node);
          nodes.push(node);
        }
      };

      spoList.forEach((spo: SpoEntity) => {
        addNode(spo.subject, spo.subject_type);
        addNode(spo.object, spo.object_type);

        links.push({
          source: spo.subject,
          target: spo.object,
          value: 1
        });
      });
    }

    // Fallback if no data
    if (nodes.length === 0) {
       // Keep mock data for empty state if desired, or render "No Data" message
       // For now, let's just return if empty to avoid d3 errors
       return;
    }

    // Color Scale
    const color = d3.scaleOrdinal<string>()
      .domain(["apt_group", "malware", "ip_address", "domain", "country", "hash", "target"])
      .range([
        "#ef4444", // apt_group (Red)
        "#3b82f6", // malware (Blue)
        "#f97316", // ip_address (Orange)
        "#eab308", // domain (Yellow)
        "#8b5cf6", // country (Purple)
        "#ec4899", // hash (Pink)
        "#10b981", // target (Green)
      ]);

    // Simulation
    const simulation = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(links).id((d: any) => d.id).distance(100))
      .force("charge", d3.forceManyBody().strength(-300))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collide", d3.forceCollide().radius((d: any) => d.radius + 5));

    const svg = d3.select(svgRef.current)
      .attr("viewBox", [0, 0, width, height])
      .attr("style", "max-width: 100%; height: auto;");

    // Add glowing filter
    const defs = svg.append("defs");
    const filter = defs.append("filter")
      .attr("id", "glow");
    filter.append("feGaussianBlur")
      .attr("stdDeviation", "2.5")
      .attr("result", "coloredBlur");
    const feMerge = filter.append("feMerge");
    feMerge.append("feMergeNode").attr("in", "coloredBlur");
    feMerge.append("feMergeNode").attr("in", "SourceGraphic");

    // Links
    const link = svg.append("g")
      .attr("stroke", "#475569")
      .attr("stroke-opacity", 0.6)
      .selectAll("line")
      .data(links)
      .join("line")
      .attr("stroke-width", (d: any) => Math.sqrt(d.value) * 1.5);

    // Nodes
    const node = svg.append("g")
      .attr("stroke", "#fff")
      .attr("stroke-width", 1.5)
      .selectAll("circle")
      .data(nodes)
      .join("circle")
      .attr("r", (d: any) => d.radius)
      .attr("fill", (d: any) => color(d.group))
      .attr("filter", "url(#glow)") // Apply glow
      .attr("cursor", "pointer")
      .call(d3.drag<any, Node>()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended));

    // Labels
    const label = svg.append("g")
      .selectAll("text")
      .data(nodes)
      .join("text")
      .attr("dx", 12)
      .attr("dy", ".35em")
      .text((d: any) => d.id)
      .attr("fill", "#e2e8f0")
      .attr("font-size", "10px")
      .attr("font-family", "JetBrains Mono, monospace")
      .attr("pointer-events", "none")
      .style("text-shadow", "0 1px 2px rgba(0,0,0,0.8)");

    // Tooltip interaction
    node.on("mouseover", (event: any, d: any) => {
      setSelectedNode(d);
      d3.select(event.currentTarget)
        .attr("stroke", "#06b6d4")
        .attr("stroke-width", 3);
    }).on("mouseout", (event: any, d: any) => {
      setSelectedNode(null);
      d3.select(event.currentTarget)
        .attr("stroke", "#fff")
        .attr("stroke-width", 1.5);
    });

    simulation.on("tick", () => {
      link
        .attr("x1", (d: any) => d.source.x)
        .attr("y1", (d: any) => d.source.y)
        .attr("x2", (d: any) => d.target.x)
        .attr("y2", (d: any) => d.target.y);

      node
        .attr("cx", (d: any) => d.x)
        .attr("cy", (d: any) => d.y);

      label
        .attr("x", (d: any) => d.x)
        .attr("y", (d: any) => d.y);
    });

    function dragstarted(event: any) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      event.subject.fx = event.subject.x;
      event.subject.fy = event.subject.y;
    }

    function dragged(event: any) {
      event.subject.fx = event.x;
      event.subject.fy = event.y;
    }

    function dragended(event: any) {
      if (!event.active) simulation.alphaTarget(0);
      event.subject.fx = null;
      event.subject.fy = null;
    }

    return () => {
      simulation.stop();
    };
  }, [data]);

  return (
    <div ref={containerRef} className="relative w-full h-full min-h-[600px] bg-background/50 border border-border/50 rounded-lg overflow-hidden backdrop-blur-sm">

      <svg ref={svgRef} className="w-full h-full" />
      
      {/* Legend */}
      <div className="absolute bottom-4 right-4 bg-card/90 p-3 rounded border border-border text-xs shadow-lg">
        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-red-500"></div>APT Group</div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-blue-500"></div>Malware</div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-orange-500"></div>IP Address</div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-yellow-500"></div>Domain</div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-purple-500"></div>Country</div>
        </div>
      </div>
    </div>
  );
}
