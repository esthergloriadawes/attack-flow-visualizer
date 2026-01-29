import { useState, useRef } from 'react';
import { AttackFlowGraph } from '@/components/AttackFlowGraph';
import { EntityGraph } from '@/components/EntityGraph';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Upload, FileJson, Activity, Share2, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { parseJsonl, ReportData } from '@/lib/parser';
import { toast } from 'sonner';

export default function Home() {
  const [activeTab, setActiveTab] = useState('attack-flow');
  const [data, setData] = useState<ReportData[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      try {
        const parsedData = parseJsonl(content);
        if (parsedData.length > 0) {
          setData(parsedData);
          toast.success('Report data loaded successfully');
        } else {
          toast.error('No valid JSONL data found');
        }
      } catch (err) {
        toast.error('Failed to parse file');
      }
    };
    reader.readAsText(file);
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/30">
      {/* Header / HUD */}
      <header className="border-b border-border bg-card/50 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto h-16 flex items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-primary/20 border border-primary flex items-center justify-center">
              <ShieldAlert className="w-5 h-5 text-primary animate-pulse" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight font-display text-primary uppercase">
                Attack Flow <span className="text-foreground">Visualizer</span>
              </h1>
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest">
                v1.0.0 // SYSTEM READY
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              className="hidden"
              accept=".jsonl,.json,.txt"
            />
            <Button 
              variant="outline" 
              size="sm" 
              className="gap-2 border-dashed border-primary/50 hover:border-primary hover:bg-primary/10"
              onClick={triggerFileUpload}
            >
              <Upload className="w-4 h-4" />
              Upload JSONL
            </Button>
            <div className="h-4 w-px bg-border" />
            <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              LIVE CONNECTION
            </div>
          </div>
        </div>
      </header>

      {/* Main Dashboard */}
      <main className="container mx-auto p-4 h-[calc(100vh-64px)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full">
          
          {/* Left Panel: Controls & Details */}
          <div className="lg:col-span-3 flex flex-col gap-4 h-full overflow-hidden">
            {/* Report Info Card */}
            <Card className="p-4 bg-card/50 border-border backdrop-blur-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <FileJson className="w-4 h-4" />
                  Report Metadata
                </h2>
                <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded border border-primary/20">
                  CONFIDENTIAL
                </span>
              </div>
              
              {data.length > 0 ? (
                <div className="space-y-3 font-mono text-xs">
                  <div>
                    <div className="text-muted-foreground mb-1">Raw Text Preview</div>
                    <div className="font-semibold line-clamp-4 text-[10px] leading-relaxed opacity-80">
                      {data[0].text}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="text-muted-foreground mb-1">Entities</div>
                      <div>{data[0].spo_list_pred?.length || 0} Found</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">Techniques</div>
                      <div>{data[0].mitre_technique_list_pred?.length || 0} Mapped</div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-muted-foreground text-center py-8 border border-dashed border-border rounded">
                  No report loaded. Upload a JSONL file to begin analysis.
                </div>
              )}
            </Card>

            {/* Entity List (Scrollable) */}
            <Card className="flex-1 p-0 bg-card/50 border-border backdrop-blur-sm overflow-hidden flex flex-col">
              <div className="p-4 border-b border-border bg-card/80">
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                  Detected Entities
                </h2>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
                {data.length > 0 && data[0].spo_list_pred ? (
                  // Aggregate unique entities for list
                  Array.from(new Set(data[0].spo_list_pred.flatMap(s => [
                    JSON.stringify({ name: s.subject, type: s.subject_type }),
                    JSON.stringify({ name: s.object, type: s.object_type })
                  ]))).map(e => JSON.parse(e)).map((entity: any, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded hover:bg-white/5 cursor-pointer group transition-colors">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className={cn(
                          "w-2 h-2 rounded-full",
                          ['malware', 'malware_tool'].includes(entity.type) ? "bg-blue-500" :
                          ['campaign', 'apt_group'].includes(entity.type) ? "bg-red-500" :
                          ['ip', 'ip_address'].includes(entity.type) ? "bg-orange-500" :
                          ['domain', 'url'].includes(entity.type) ? "bg-yellow-500" : "bg-purple-500"
                        )} />
                        <span className="text-sm font-mono truncate group-hover:text-primary transition-colors">
                          {entity.name}
                        </span>
                      </div>
                      <span className="text-[10px] text-muted-foreground uppercase bg-black/20 px-1.5 rounded">
                        {entity.type}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="p-4 text-xs text-muted-foreground text-center">
                    No entities detected
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Center/Right Panel: Visualization */}
          <div className="lg:col-span-9 flex flex-col h-full overflow-hidden">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <TabsList className="bg-card/50 border border-border p-1 h-auto">
                  <TabsTrigger value="attack-flow" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                    <Activity className="w-4 h-4" />
                    Attack Flow
                  </TabsTrigger>
                  <TabsTrigger value="entity-graph" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                    <Share2 className="w-4 h-4" />
                    Entity Graph
                  </TabsTrigger>
                </TabsList>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-mono mr-2">
                    {activeTab === 'attack-flow' ? 'MITRE ATT&CK MAPPING' : 'FORCE-DIRECTED GRAPH'}
                  </span>
                </div>
              </div>

              <div className="flex-1 relative min-h-0">
                <TabsContent value="attack-flow" className="h-full m-0 data-[state=active]:flex flex-col">
                  <AttackFlowGraph data={data} />
                </TabsContent>
                <TabsContent value="entity-graph" className="h-full m-0 data-[state=active]:flex flex-col">
                  <EntityGraph data={data} />
                </TabsContent>
              </div>
            </Tabs>
          </div>

        </div>
      </main>
    </div>
  );
}
