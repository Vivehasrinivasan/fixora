import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Network,
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Globe,
  AlertTriangle,
  CheckCircle,
  Layers,
  ArrowRight,
  ShieldCheck,
  Terminal,
  Search,
  GitBranch,
  FileCode,
  Sliders,
  Code2,
  BookOpen,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import ReactFlowBFS from './ReactFlowBFS';

const BFSCallGraphStage = ({ data }) => {
  // Available sub-tabs: 'stepper' | 'graph' | 'forward' | 'reverse' | 'chains' | 'code'
  const [activeTab, setActiveTab] = useState('stepper');
  const [searchQuery, setSearchQuery] = useState('');

  // Extract graph data
  const forwardGraph = useMemo(() => data?.forward_graph || { nodes: [], edges: [], adjacency_list: {} }, [data]);
  const reverseIndex = useMemo(() => data?.reverse_index || { mapping: {}, inverted_edges: [] }, [data]);
  const vulnerableTargets = useMemo(() => data?.vulnerable_targets || [], [data]);
  const verifiedChains = useMemo(() => data?.verified_chains || [], [data]);
  const promotedWrappers = useMemo(() => data?.promoted_wrappers || [], [data]);
  const bfsSteps = useMemo(() => data?.bfs_steps || [], [data]);
  const engineAlgorithms = useMemo(() => data?.engine_algorithms || [], [data]);

  // "How It Is Found" Code View State
  const [selectedCodeChainIndex, setSelectedCodeChainIndex] = useState(0);
  const [codeViewMode, setCodeViewMode] = useState('chain_hops'); // 'chain_hops' | 'algorithms'
  const [selectedAlgoIndex, setSelectedAlgoIndex] = useState(0);

  // Stepper state
  const [selectedTarget, setSelectedTarget] = useState(vulnerableTargets[0]?.name || 'all');
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1); // 0.5x, 1x, 2x
  const timerRef = useRef(null);

  // Filter steps by selected target if specific target chosen
  const filteredSteps = useMemo(() => {
    if (!bfsSteps.length) return [];
    if (selectedTarget === 'all') return bfsSteps;
    return bfsSteps.filter(s => s.target_func === selectedTarget);
  }, [bfsSteps, selectedTarget]);

  // Ensure step index stays in bounds
  const totalSteps = filteredSteps.length;
  const currentStep = filteredSteps[stepIndex] || filteredSteps[0] || null;

  // Reset step index when target changes
  useEffect(() => {
    setStepIndex(0);
    setIsPlaying(false);
  }, [selectedTarget]);

  // Autoplay loop
  useEffect(() => {
    if (isPlaying) {
      const intervalMs = Math.round(1800 / playbackSpeed);
      timerRef.current = setInterval(() => {
        setStepIndex((prev) => {
          if (prev >= totalSteps - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, intervalMs);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, totalSteps, playbackSpeed]);

  const handleNextStep = useCallback(() => {
    setStepIndex(prev => Math.min(prev + 1, totalSteps - 1));
  }, [totalSteps]);

  const handlePrevStep = useCallback(() => {
    setStepIndex(prev => Math.max(prev - 1, 0));
  }, []);

  const handleReset = useCallback(() => {
    setStepIndex(0);
    setIsPlaying(false);
  }, []);

  // Filter forward adjacency by search
  const filteredForwardList = useMemo(() => {
    const list = Object.entries(forwardGraph.adjacency_list || {});
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(([caller, callees]) =>
      caller.toLowerCase().includes(q) || callees.some(c => c.toLowerCase().includes(q))
    );
  }, [forwardGraph.adjacency_list, searchQuery]);

  // Filter reverse index by search
  const filteredReverseList = useMemo(() => {
    const list = Object.entries(reverseIndex.mapping || {});
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(([callee, callers]) =>
      callee.toLowerCase().includes(q) || callers.some(c => c.toLowerCase().includes(q))
    );
  }, [reverseIndex.mapping, searchQuery]);

  // Current selected chain for the "How It Is Found" Code tab
  const activeCodeChain = verifiedChains[selectedCodeChainIndex] || verifiedChains[0] || null;

  return (
    <div className="space-y-4">
      {/* Top Metric Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-card/70 border border-border/50 rounded-xl p-3">
          <div className="text-[11px] text-muted-foreground uppercase font-medium flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-emerald-400" /> Discovered Chains
          </div>
          <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
            {verifiedChains.length}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">Route → Sink Paths</p>
        </div>

        <div className="bg-card/70 border border-border/50 rounded-xl p-3">
          <div className="text-[11px] text-muted-foreground uppercase font-medium flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-violet-400" /> Promoted Wrappers
          </div>
          <div className="text-xl font-bold font-mono text-violet-400 mt-1">
            {promotedWrappers.length}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">Taint rules synthesized</p>
        </div>

        <div className="bg-card/70 border border-border/50 rounded-xl p-3">
          <div className="text-[11px] text-muted-foreground uppercase font-medium flex items-center gap-1.5">
            <GitBranch className="w-3.5 h-3.5 text-blue-400" /> Forward Adjacency
          </div>
          <div className="text-xl font-bold font-mono text-blue-400 mt-1">
            {forwardGraph.total_callers || 0}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {forwardGraph.total_edges || 0} function calls
          </p>
        </div>

        <div className="bg-card/70 border border-border/50 rounded-xl p-3">
          <div className="text-[11px] text-muted-foreground uppercase font-medium flex items-center gap-1.5">
            <Network className="w-3.5 h-3.5 text-amber-400" /> Reverse Index
          </div>
          <div className="text-xl font-bold font-mono text-amber-400 mt-1">
            {reverseIndex.total_callees || 0}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">Inverted target nodes</p>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center justify-between border-b border-border/50 pb-2 flex-wrap gap-2">
        <div className="flex items-center gap-1 bg-muted/30 p-1 rounded-xl border border-border/40 flex-wrap">
          <button
            onClick={() => setActiveTab('stepper')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'stepper'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>BFS Stepper</span>
          </button>

          <button
            onClick={() => setActiveTab('graph')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'graph'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            <span>Full Flow Graph</span>
          </button>

          <button
            onClick={() => setActiveTab('forward')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'forward'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>Forward Adjacency</span>
          </button>

          <button
            onClick={() => setActiveTab('reverse')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'reverse'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reverse Index</span>
          </button>

          <button
            onClick={() => setActiveTab('chains')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'chains'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Attack Chains ({verifiedChains.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('code')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'code'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Code2 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-semibold text-emerald-300">How It Is Found (Code)</span>
          </button>
        </div>

        {/* Search for forward/reverse views */}
        {(activeTab === 'forward' || activeTab === 'reverse') && (
          <div className="relative w-48 sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Filter functions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-card border border-border/50 rounded-lg pl-8 pr-3 py-1 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
            />
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* VIEW 1: STEP-BY-STEP BFS STEPPER */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'stepper' && (
        <div className="space-y-4">
          {/* Stepper Controls Bar */}
          <div className="bg-card/80 backdrop-blur-md border border-border/60 rounded-xl p-3 flex items-center justify-between gap-3 flex-wrap">
            {/* Target Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-medium shrink-0">Sink Target:</span>
              <select
                value={selectedTarget}
                onChange={(e) => setSelectedTarget(e.target.value)}
                className="bg-muted/40 border border-border/50 text-xs text-foreground rounded-lg px-2.5 py-1.5 font-mono focus:outline-none focus:border-primary"
              >
                <option value="all">All Sinks ({vulnerableTargets.length})</option>
                {vulnerableTargets.map((t) => (
                  <option key={t.name} value={t.name}>
                    {t.name}() [{t.vulnerability_type}]
                  </option>
                ))}
              </select>
            </div>

            {/* Stepper Buttons & Play/Pause */}
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="h-8 px-2 text-muted-foreground hover:text-foreground"
                title="Reset to Step 1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handlePrevStep}
                disabled={stepIndex === 0}
                className="h-8 px-2 text-muted-foreground hover:text-foreground"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>

              <Button
                variant={isPlaying ? 'destructive' : 'default'}
                size="sm"
                onClick={() => setIsPlaying(!isPlaying)}
                className="h-8 px-3 gap-1.5 text-xs font-semibold"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                <span>{isPlaying ? 'Pause' : 'Play BFS'}</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleNextStep}
                disabled={stepIndex >= totalSteps - 1}
                className="h-8 px-2 text-muted-foreground hover:text-foreground"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>

              {/* Speed selector */}
              <div className="flex items-center gap-1 ml-2 bg-muted/40 p-0.5 rounded-lg border border-border/40 text-[10px]">
                {[0.5, 1, 2].map((s) => (
                  <button
                    key={s}
                    onClick={() => setPlaybackSpeed(s)}
                    className={`px-1.5 py-0.5 rounded ${
                      playbackSpeed === s ? 'bg-primary text-primary-foreground font-bold' : 'text-muted-foreground'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>

            {/* Step Counter */}
            <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
              <span>Step</span>
              <span className="font-bold text-foreground text-sm tabular-nums">
                {totalSteps > 0 ? stepIndex + 1 : 0}
              </span>
              <span>/</span>
              <span className="tabular-nums">{totalSteps}</span>
            </div>
          </div>

          {/* Step Timeline Scrubber */}
          {totalSteps > 1 && (
            <div className="px-1">
              <input
                type="range"
                min={0}
                max={totalSteps - 1}
                value={stepIndex}
                onChange={(e) => setStepIndex(Number(e.target.value))}
                className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
              />
            </div>
          )}

          {/* Stepper Two-Column Layout: Left State / Right Graph */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left Column: Algorithm Internal State */}
            <div className="lg:col-span-5 space-y-3">
              {/* Action Banner */}
              <div className="bg-card border border-border/60 rounded-xl p-3.5 space-y-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-primary" />
                    <span className="text-xs font-mono font-bold text-foreground uppercase tracking-wider">
                      Action: {currentStep?.action || 'STANDBY'}
                    </span>
                  </div>
                  {currentStep?.is_route && (
                    <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/40 text-[10px]">
                      Route Matched!
                    </Badge>
                  )}
                </div>

                <p className="text-xs text-foreground/90 leading-relaxed font-sans">
                  {currentStep?.explanation || 'No step recorded.'}
                </p>

                {currentStep?.code_snippet && (
                  <div className="bg-black/60 rounded-lg p-2 font-mono text-[11px] text-emerald-400 border border-emerald-500/20 overflow-x-auto">
                    <code>{currentStep.code_snippet}</code>
                  </div>
                )}
              </div>

              {/* FIFO Queue Status */}
              <div className="bg-card/70 border border-border/50 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-amber-400" />
                    FIFO Queue (collections.deque)
                  </span>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {currentStep?.queue?.length || 0} item(s)
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-1.5 min-h-[38px] p-2 bg-muted/20 border border-border/30 rounded-lg items-center">
                  {(!currentStep?.queue || currentStep.queue.length === 0) ? (
                    <span className="text-[11px] text-muted-foreground italic">Queue is empty</span>
                  ) : (
                    currentStep.queue.map((item, idx) => (
                      <motion.div
                        key={`${item.func}-${idx}`}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono border flex items-center gap-1 ${
                          idx === 0
                            ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 font-semibold'
                            : 'bg-muted/40 border-border/60 text-muted-foreground'
                        }`}
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                      >
                        {idx === 0 && <span className="text-[9px] uppercase font-bold text-amber-400">Head:</span>}
                        <span>{item.func}()</span>
                        <span className="text-[9px] opacity-70">d:{item.depth}</span>
                      </motion.div>
                    ))
                  )}
                </div>
              </div>

              {/* Visited Set Status */}
              <div className="bg-card/70 border border-border/50 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-blue-400" />
                    Visited Set (Cycle Prevention)
                  </span>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {currentStep?.visited?.length || 0} visited
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-1.5 min-h-[38px] p-2 bg-muted/20 border border-border/30 rounded-lg items-center">
                  {(!currentStep?.visited || currentStep.visited.length === 0) ? (
                    <span className="text-[11px] text-muted-foreground italic">No functions visited yet</span>
                  ) : (
                    currentStep.visited.map((v) => (
                      <span
                        key={v}
                        className="px-2 py-0.5 rounded text-[11px] font-mono border bg-blue-500/10 border-blue-500/30 text-blue-300"
                      >
                        {v}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Current Chain Path */}
              {currentStep?.current_chain && currentStep.current_chain.length > 0 && (
                <div className="bg-card/70 border border-border/50 rounded-xl p-3 space-y-1.5">
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
                    Current Chain Path Being Evaluated:
                  </span>
                  <div className="flex items-center gap-1 flex-wrap pt-1 font-mono text-xs">
                    {currentStep.current_chain.map((c, idx) => (
                      <React.Fragment key={c}>
                        {idx > 0 && <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />}
                        <span
                          className={`px-2 py-0.5 rounded border text-[11px] ${
                            idx === 0 && currentStep.is_route
                              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-bold'
                              : idx === currentStep.current_chain.length - 1
                              ? 'bg-red-500/20 border-red-500/40 text-red-300 font-bold'
                              : 'bg-muted/40 border-border/60 text-foreground'
                          }`}
                        >
                          {c}()
                        </span>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Synced Visual Flow Graph */}
            <div className="lg:col-span-7 h-[460px] min-h-[460px] relative">
              <ReactFlowBFS
                forwardGraph={forwardGraph}
                reverseIndex={reverseIndex}
                vulnerableTargets={vulnerableTargets}
                currentStepData={currentStep}
                activeChain={currentStep?.current_chain}
              />
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* VIEW 2: FULL FLOW GRAPH */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'graph' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Route Endpoint
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" /> Internal Function
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" /> Vulnerable Sink
              </span>
            </div>
            <span>Direction: Left (Entry Routes) → Right (Dangerous Sinks)</span>
          </div>

          <div className="h-[520px] min-h-[520px]">
            <ReactFlowBFS
              forwardGraph={forwardGraph}
              reverseIndex={reverseIndex}
              vulnerableTargets={vulnerableTargets}
              currentStepData={null}
              activeChain={verifiedChains[0]?.chain}
            />
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* VIEW 3: FORWARD ADJACENCY LIST */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'forward' && (
        <div className="space-y-3">
          <div className="bg-primary/5 border border-primary/15 rounded-xl p-3 text-xs text-foreground/80 leading-relaxed">
            <span className="font-semibold text-primary">Forward Call Graph: </span>
            Extracted from the AST by walking every function and collecting its outgoing calls (
            <code className="text-primary font-mono">ast.Call</code>). Route handlers are tagged with HTTP methods and parameters.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pr-1">
            {filteredForwardList.length === 0 ? (
              <div className="col-span-2 text-center py-12 text-muted-foreground text-sm">
                No matching functions found.
              </div>
            ) : (
              filteredForwardList.map(([callerKey, callees]) => {
                const funcName = callerKey.split('|')[0];
                const filePath = callerKey.split('|')[1] || '';
                const isRoute = callerKey in (data?.forward_graph?.route_map || {});
                const routeInfo = (data?.forward_graph?.route_map || {})[callerKey];

                return (
                  <div
                    key={callerKey}
                    className="bg-card border border-border/50 rounded-xl p-3.5 space-y-2.5 hover:border-border transition-all"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {isRoute ? (
                            <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <FileCode className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          )}
                          <code className="text-xs font-mono font-bold text-foreground truncate">
                            {funcName}()
                          </code>
                        </div>
                        <p className="text-[10px] text-muted-foreground font-mono truncate mt-0.5">
                          {filePath}
                        </p>
                      </div>

                      {isRoute && routeInfo && (
                        <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[9px] uppercase font-bold shrink-0">
                          {routeInfo.method} {routeInfo.path}
                        </Badge>
                      )}
                    </div>

                    {/* Callees outgoing list */}
                    <div className="pt-1 border-t border-border/30">
                      <span className="text-[10px] text-muted-foreground uppercase font-medium">
                        Calls ({callees.length}):
                      </span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {callees.map((callee) => (
                          <span
                            key={callee}
                            className="px-2 py-0.5 rounded text-[10px] font-mono bg-muted/40 border border-border/40 text-foreground"
                          >
                            → {callee}()
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* VIEW 4: REVERSE INDEX */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'reverse' && (
        <div className="space-y-3">
          <div className="bg-primary/5 border border-primary/15 rounded-xl p-3 text-xs text-foreground/80 leading-relaxed">
            <span className="font-semibold text-primary">Reverse Index Inversion: </span>
            To find which HTTP routes reach a sink, Fixora inverts the forward call graph.
            Instead of searching every route downwards, it queries: <code className="text-primary font-mono">reverse_index[sink_name]</code> to walk backwards directly to the entry points in O(V + E) time.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pr-1">
            {filteredReverseList.length === 0 ? (
              <div className="col-span-2 text-center py-12 text-muted-foreground text-sm">
                No matching inverted entries found.
              </div>
            ) : (
              filteredReverseList.map(([calleeName, callers]) => (
                <div
                  key={calleeName}
                  className="bg-card border border-border/50 rounded-xl p-3.5 space-y-2.5 hover:border-border transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <code className="text-xs font-mono font-bold text-foreground">
                        {calleeName}()
                      </code>
                    </div>
                    <Badge variant="outline" className="text-[10px] font-mono text-muted-foreground">
                      Called by {callers.length} function(s)
                    </Badge>
                  </div>

                  {/* Callers incoming list */}
                  <div className="pt-1 border-t border-border/30">
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">
                      Incoming Callers:
                    </span>
                    <div className="space-y-1 mt-1">
                      {callers.map((callerKey) => {
                        const cFunc = callerKey.split('|')[0];
                        const cFile = callerKey.split('|')[1] || '';
                        return (
                          <div
                            key={callerKey}
                            className="flex items-center justify-between px-2 py-1 rounded text-[11px] font-mono bg-muted/30 border border-border/30"
                          >
                            <span className="text-foreground font-semibold">← {cFunc}()</span>
                            <span className="text-[10px] text-muted-foreground truncate max-w-[150px]">
                              {cFile}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* VIEW 5: VERIFIED ATTACK CHAINS */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'chains' && (
        <div className="space-y-4">
          <div className="bg-primary/5 border border-primary/15 rounded-xl p-3 text-xs text-foreground/80 leading-relaxed flex items-center justify-between flex-wrap gap-2">
            <span>
              <span className="font-semibold text-primary">Cross-File Attack Chains Discovered: </span>
              The BFS algorithm verified complete paths from user-facing HTTP route handlers to dangerous security sinks.
              Intermediate functions have been promoted so that Semgrep generates custom cross-file taint rules!
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveTab('code');
                setCodeViewMode('chain_hops');
              }}
              className="text-xs gap-1.5 h-7 border-primary/40 text-primary hover:bg-primary/10"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>View Source Code & Detection Logic</span>
            </Button>
          </div>

          {verifiedChains.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">
              No cross-file vulnerability chains discovered in this scan.
            </div>
          ) : (
            <div className="space-y-3">
              {verifiedChains.map((chainItem, cIdx) => (
                <div
                  key={cIdx}
                  className="bg-card border border-border/60 rounded-xl p-4 space-y-3 shadow-sm hover:border-primary/40 transition-colors"
                >
                  {/* Chain Header */}
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px] uppercase font-bold">
                          {chainItem.route?.method || 'GET'} {chainItem.route?.path || '/'}
                        </Badge>
                        <span className="text-xs text-muted-foreground font-mono">
                          in {chainItem.route?.file}
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-foreground mt-1 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                        Reaches Sink: <code className="text-red-400 font-mono">{chainItem.sink?.func}()</code>
                        <span className="text-muted-foreground font-normal text-xs">
                          ({chainItem.sink?.vuln_type})
                        </span>
                      </h4>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedCodeChainIndex(cIdx);
                          setActiveTab('code');
                          setCodeViewMode('chain_hops');
                        }}
                        className="text-xs gap-1 h-7 text-primary hover:bg-primary/10"
                      >
                        <Code2 className="w-3 h-3" />
                        <span>Inspect Code</span>
                      </Button>
                      <Badge variant="outline" className="text-xs font-mono">
                        Depth: {chainItem.depth} hops
                      </Badge>
                    </div>
                  </div>

                  {/* Chain Flow Sequence */}
                  <div className="p-3 bg-muted/20 border border-border/30 rounded-lg">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block mb-2">
                      End-to-End Taint Path:
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap font-mono text-xs">
                      {chainItem.chain.map((hop, hIdx) => (
                        <React.Fragment key={hop}>
                          {hIdx > 0 && <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
                          <span
                            className={`px-2.5 py-1 rounded-lg border ${
                              hIdx === 0
                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 font-bold'
                                : hIdx === chainItem.chain.length - 1
                                ? 'bg-red-500/15 border-red-500/30 text-red-300 font-bold'
                                : 'bg-card border-border/60 text-foreground font-semibold'
                            }`}
                          >
                            {hop}()
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>

                  {/* Route Parameters */}
                  {chainItem.route?.params && chainItem.route.params.length > 0 && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-muted-foreground font-medium">Tainted Route Parameters:</span>
                      <div className="flex gap-1">
                        {chainItem.route.params.map((p) => (
                          <code key={p} className="bg-orange-500/15 text-orange-300 px-1.5 py-0.5 rounded text-[11px] font-mono border border-orange-500/30">
                            {p}
                          </code>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* VIEW 6: HOW IT IS FOUND (CODE & DETECTION LOGIC) */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'code' && (
        <div className="space-y-4">
          {/* Header & Mode Switcher */}
          <div className="bg-card border border-border/60 rounded-xl p-4 flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Code2 className="w-4 h-4 text-emerald-400" />
                How Vulnerability Chains Are Found
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Inspect the actual source code across files and the exact Python algorithms used by Fixora to discover them.
              </p>
            </div>

            <div className="flex items-center gap-1.5 bg-muted/40 p-1 rounded-lg border border-border/40">
              <button
                onClick={() => setCodeViewMode('chain_hops')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                  codeViewMode === 'chain_hops'
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Hop-by-Hop Attack Code
              </button>
              <button
                onClick={() => setCodeViewMode('algorithms')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                  codeViewMode === 'algorithms'
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Fixora Detection Engine Code
              </button>
            </div>
          </div>

          {/* SUB-VIEW A: HOP-BY-HOP ATTACK CODE */}
          {codeViewMode === 'chain_hops' && (
            <div className="space-y-4">
              {/* Chain Selector Tabs */}
              {verifiedChains.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {verifiedChains.map((c, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedCodeChainIndex(idx)}
                      className={`px-3 py-2 rounded-xl border text-xs font-medium text-left transition-all shrink-0 ${
                        selectedCodeChainIndex === idx
                          ? 'bg-primary/10 border-primary text-foreground shadow-sm'
                          : 'bg-card border-border/60 text-muted-foreground hover:border-border'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold font-mono">Chain #{idx + 1}:</span>
                        <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[9px] uppercase">
                          {c.route?.method || 'GET'} {c.route?.path}
                        </Badge>
                        <ArrowRight className="w-3 h-3 text-muted-foreground" />
                        <span className="text-red-400 font-mono font-semibold">{c.sink?.func}()</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {activeCodeChain ? (
                <div className="space-y-4">
                  {/* Summary Card for Active Chain */}
                  <div className="bg-card/70 border border-border/60 rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-red-500/20 text-red-300 border-red-500/30 text-xs font-bold uppercase">
                          {activeCodeChain.sink?.vuln_type || 'Security Sink'}
                        </Badge>
                        <span className="text-sm font-semibold text-foreground">
                          {activeCodeChain.title || 'Cross-File Attack Chain'}
                        </span>
                      </div>
                      <Badge variant="outline" className="text-xs font-mono">
                        {activeCodeChain.depth} Hops Traversed
                      </Badge>
                    </div>

                    {activeCodeChain.impact && (
                      <p className="text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground">Potential Impact:</span> {activeCodeChain.impact}
                      </p>
                    )}

                    {activeCodeChain.malicious_payload && (
                      <div className="flex items-center gap-2 text-xs pt-1">
                        <span className="font-semibold text-red-400">Sample Attack Payload:</span>
                        <code className="bg-black/60 text-red-300 px-2 py-0.5 rounded font-mono border border-red-500/30">
                          {activeCodeChain.malicious_payload}
                        </code>
                      </div>
                    )}
                  </div>

                  {/* Hop-by-Hop Code Progression */}
                  <div className="space-y-3">
                    <h4 className="text-xs uppercase font-bold tracking-wider text-muted-foreground flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-primary" />
                      Cross-File Source Code Execution Chain:
                    </h4>

                    {(activeCodeChain.hops_code && activeCodeChain.hops_code.length > 0) ? (
                      activeCodeChain.hops_code.map((hop, hIdx) => (
                        <div
                          key={hIdx}
                          className="bg-card border border-border/60 rounded-xl overflow-hidden shadow-sm"
                        >
                          {/* Hop Header */}
                          <div className="bg-muted/30 px-4 py-2.5 border-b border-border/40 flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-primary/20 text-primary text-[11px] font-bold flex items-center justify-center font-mono">
                                {hop.step || hIdx + 1}
                              </span>
                              <span className="text-xs font-bold text-foreground">
                                {hop.role}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <code className="text-xs font-mono font-semibold text-primary">
                                {hop.function}()
                              </code>
                              <span className="text-[11px] text-muted-foreground font-mono">
                                in {hop.file}
                              </span>
                            </div>
                          </div>

                          {/* Code Content */}
                          <div className="p-3 bg-black/60 font-mono text-xs text-emerald-400 overflow-x-auto leading-relaxed border-b border-border/20">
                            <pre>{hop.code}</pre>
                          </div>

                          {/* Explanation */}
                          <div className="px-4 py-2 bg-muted/10 text-xs text-muted-foreground">
                            <span className="font-semibold text-foreground">Analysis: </span>
                            {hop.explanation}
                          </div>
                        </div>
                      ))
                    ) : (
                      // Fallback hop display if raw hops_code not populated
                      activeCodeChain.chain.map((hopName, hIdx) => (
                        <div key={hopName} className="bg-card border border-border/60 rounded-xl p-3.5 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-primary/20 text-primary text-[11px] font-bold flex items-center justify-center font-mono">
                              {hIdx + 1}
                            </span>
                            <code className="text-xs font-mono font-bold text-foreground">
                              {hopName}()
                            </code>
                            <Badge variant="outline" className="text-[10px]">
                              {hIdx === 0 ? 'Route Handler' : hIdx === activeCodeChain.chain.length - 1 ? 'Sink' : 'Service Layer'}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground pl-7">
                            Input parameter flows into <code className="text-primary font-mono">{hopName}()</code> and continues along the backward traversal chain.
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Synthesized Semgrep Rule */}
                  {activeCodeChain.generated_rule_yaml && (
                    <div className="bg-card border border-border/60 rounded-xl overflow-hidden">
                      <div className="bg-muted/30 px-4 py-2.5 border-b border-border/40 flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-violet-400" />
                          Synthesized Cross-File Semgrep Taint Rule:
                        </span>
                        <Badge className="bg-violet-500/20 text-violet-300 border-violet-500/30 text-[10px] font-mono">
                          Generated by Fixora
                        </Badge>
                      </div>
                      <div className="p-3 bg-black/70 font-mono text-xs text-cyan-300 overflow-x-auto leading-relaxed">
                        <pre>{activeCodeChain.generated_rule_yaml}</pre>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground text-sm">
                  No verified chain selected.
                </div>
              )}
            </div>
          )}

          {/* SUB-VIEW B: FIXORA DETECTION ENGINE CODE */}
          {codeViewMode === 'algorithms' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                {engineAlgorithms.map((algo, idx) => (
                  <button
                    key={algo.id}
                    onClick={() => setSelectedAlgoIndex(idx)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      selectedAlgoIndex === idx
                        ? 'bg-primary/10 border-primary text-foreground shadow-sm'
                        : 'bg-card border-border/50 text-muted-foreground hover:border-border'
                    }`}
                  >
                    <div className="text-xs font-bold text-foreground truncate">{algo.title}</div>
                    <div className="text-[10px] text-muted-foreground font-mono truncate mt-1">{algo.file}</div>
                  </button>
                ))}
              </div>

              {engineAlgorithms[selectedAlgoIndex] && (
                <div className="bg-card border border-border/60 rounded-xl overflow-hidden shadow-sm space-y-0">
                  <div className="p-4 border-b border-border/40 space-y-1 bg-muted/20">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-foreground">
                        {engineAlgorithms[selectedAlgoIndex].title}
                      </h4>
                      <code className="text-[11px] font-mono text-primary bg-primary/10 px-2 py-0.5 rounded">
                        {engineAlgorithms[selectedAlgoIndex].file}
                      </code>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed pt-1">
                      {engineAlgorithms[selectedAlgoIndex].description}
                    </p>
                  </div>

                  <div className="p-4 bg-black/70 font-mono text-xs text-emerald-400 overflow-x-auto leading-relaxed">
                    <pre>{engineAlgorithms[selectedAlgoIndex].code}</pre>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BFSCallGraphStage;
