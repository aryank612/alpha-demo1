
import { useState, useEffect, useRef, useCallback, useMemo } from "react"
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Activity, Clock, X, Shield } from 'lucide-react';
import { gsap } from "gsap";

// Button component with proper TypeScript types
interface ButtonProps {
  children: React.ReactNode;
  variant?: "default" | "ghost";
  size?: "default" | "sm";
  className?: string;
  onClick?: () => void;
}

const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = "default", 
  size = "default", 
  className = "", 
  onClick 
}) => {
  const baseClasses = "inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ring-offset-background";
  const variants = {
    default: "bg-primary text-primary-foreground hover:bg-primary/90",
    ghost: "hover:bg-accent hover:text-accent-foreground",
  };
  const sizes = {
    default: "h-10 py-2 px-4",
    sm: "h-9 px-3 rounded-md",
  };

  return (
    <button 
      className={`${baseClasses} ${variants[variant]} ${sizes[size]} ${className}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
};

interface DataSource {
  id: string
  name: string
  position: { x: number; y: number }
  isActive: boolean
  color: string
}

interface ThreatFlow {
  id: string
  sourceId: string
  progress: number
  classification: "true-positive" | "false-positive" | "manual" | null
  phase: "to-brain" | "processing" | "to-classification" | "completed"
  color: string
  timestamp: number
}

interface ClassificationStack {
  "true-positive": string[]
  "false-positive": string[]
  "manual": string[]
}

const dataSources: DataSource[] = [
  { id: "1", name: "NCFW", position: { x: 60, y: 30 }, isActive: false, color: "#EF4444" },
  { id: "2", name: "Amazon", position: { x: 30, y: 60 }, isActive: false, color: "#EF4444" },
  { id: "3", name: "Azure", position: { x: 30, y: 90 }, isActive: false, color: "#EF4444" },
  { id: "4", name: "Office 365", position: { x: 30, y: 120 }, isActive: false, color: "#EF4444" },
  { id: "5", name: "SharePoint", position: { x: 30, y: 150 }, isActive: false, color: "#EF4444" },
  { id: "6", name: "Apache", position: { x: 30, y: 180 }, isActive: false, color: "#EF4444" },
  { id: "7", name: "Prisma Cloud", position: { x: 30, y: 210 }, isActive: false, color: "#EF4444" },
]

export function ThreatVisualization() {
  const [sources, setSources] = useState<DataSource[]>(dataSources)
  const [threatFlows, setThreatFlows] = useState<ThreatFlow[]>([])
  const [classificationStacks, setClassificationStacks] = useState<ClassificationStack>({
    "true-positive": [],
    "false-positive": [],
    "manual": [],
  })
  const [rotationAngle, setRotationAngle] = useState(0)
  const [outputWires, setOutputWires] = useState({ tp: false, fp: false, manual: false })
  const svgRef = useRef<SVGSVGElement>(null)
  const [showAgentPopup, setShowAgentPopup] = useState(false)

  const agentAnalysisData = useMemo(() => ({
    status: "Active",
    confidence: 96.8,
    totalEvents: "2.3M",
    processedToday: 14672,
    threatsStopped: 847,
    falsePositives: 23,
    avgResponseTime: "1.2s",
    models: [
      { name: "Threat Detection Engine", accuracy: 94.2, status: "optimal" },
      { name: "Behavioral Analytics", accuracy: 91.7, status: "active" },
      { name: "ML Anomaly Detector", accuracy: 89.3, status: "learning" }
    ],
    recentActions: [
      { type: "Blocked", description: "Suspicious PowerShell execution", time: "2 min ago" },
      { type: "Quarantined", description: "Potential malware detected", time: "5 min ago" },
      { type: "Analyzed", description: "Network anomaly investigation", time: "12 min ago" }
    ]
  }), [])

  // Memoized layout calculations
  const layout = useMemo(() => {
    const rowHeight = 24
    const leftPanelWidth = 180
    const leftPanelX = 120 - leftPanelWidth
    const leftPanelY = 40
    const leftPanelHeight = 64 + sources.length * rowHeight + 32
    const CANVAS_W = 620
    const brainCenter = { x: 260, y: 220 }
    const truePositiveCenter = { x: 500, y: 80 }
    const falsePositiveCenter = { x: 500, y: 200 }
    const manualCenter = { x: 500, y: 340 }

    const headingBoxWidth = 130
    const headingBoxHeight = 28
    const bottomGap = 16
    const figureBottom = Math.max(
      leftPanelY + leftPanelHeight,
      brainCenter.y + 80,
      manualCenter.y + headingBoxHeight / 2
    )
    const bottomCardsY = figureBottom + bottomGap
    const bottomCardsHeight = 70
    const bottomPadding = 46
    const CANVAS_H = bottomCardsY + bottomCardsHeight + bottomPadding

    return {
      rowHeight, leftPanelWidth, leftPanelX, leftPanelY, leftPanelHeight,
      CANVAS_W, CANVAS_H, brainCenter, truePositiveCenter, falsePositiveCenter,
      manualCenter, headingBoxWidth, headingBoxHeight, bottomCardsY, bottomCardsHeight
    }
  }, [sources.length])

  // Optimized path calculations with useCallback
  const getSourceWirePath = useCallback((source: DataSource) => {
    const startX = 120
    const startY = source.position.y + 60
    const endX = layout.brainCenter.x - 45
    const endY = layout.brainCenter.y
    const c1x = startX + 50
    const c1y = startY + (endY - startY) * 0.3
    const c2x = endX - 40
    const c2y = endY + (startY - endY) * 0.2
    return `M ${startX} ${startY} C ${c1x} ${c1y} ${c2x} ${c2y} ${endX} ${endY}`
  }, [layout.brainCenter])

  const getOutputPath = useCallback((target: { x: number; y: number }) => {
    const startX = layout.brainCenter.x + 45
    const startY = layout.brainCenter.y
    const endX = target.x - 16
    const endY = target.y
    const c1x = startX + 200
    const c1y = startY + (endY - startY) * 0.6
    const c2x = endX - 40
    const c2y = endY + (startY - endY) * 0.2
    return `M ${startX} ${startY} C ${c1x} ${c1y} ${c2x} ${c2y} ${endX} ${endY}`
  }, [layout.brainCenter])

  // Optimized timeout management
  const timeoutRefs = useRef<Set<NodeJS.Timeout>>(new Set())

  const addTimeout = useCallback((callback: () => void, delay: number) => {
    const timeout = setTimeout(() => {
      callback()
      timeoutRefs.current.delete(timeout)
    }, delay)
    timeoutRefs.current.add(timeout)
    return timeout
  }, [])

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout))
      timeoutRefs.current.clear()
    }
  }, [])

  // Brain rotation effect
  useEffect(() => {
    const interval = setInterval(() => setRotationAngle((prev) => (prev + 1) % 360), 60)
    return () => clearInterval(interval)
  }, [])

  // GSAP wire gradient animations
  useEffect(() => {
    const ctx = gsap.context(() => {
      // Animate gradient offsets for input wires
      sources.forEach((source) => {
        const wireId = `inputGradient-${source.id}`
        gsap.to(`#${wireId} stop:nth-child(2)`, {
          attr: { offset: "100%" },
          duration: 2,
          ease: "power2.inOut",
          repeat: -1,
          yoyo: true,
          delay: Math.random() * 2
        })
      })

      // Animate gradient offsets for output wires
      gsap.to("#outputGradientTP stop:nth-child(2)", {
        attr: { offset: "100%" },
        duration: 1.8,
        ease: "power2.inOut",
        repeat: -1,
        yoyo: true
      })

      gsap.to("#outputGradientFP stop:nth-child(2)", {
        attr: { offset: "100%" },
        duration: 2.2,
        ease: "power2.inOut",
        repeat: -1,
        yoyo: true,
        delay: 0.5
      })

      gsap.to("#outputGradientManual stop:nth-child(2)", {
        attr: { offset: "100%" },
        duration: 2.5,
        ease: "power2.inOut",
        repeat: -1,
        yoyo: true,
        delay: 1
      })
    }, svgRef)

    return () => ctx.revert()
  }, [sources])

  // Threat generation effect
  useEffect(() => {
    const interval = setInterval(() => {
      const randomSource = sources[Math.floor(Math.random() * sources.length)]
      const newThreat: ThreatFlow = {
        id: `threat-${Date.now()}`,
        sourceId: randomSource.id,
        progress: 0,
        classification: null,
        phase: "to-brain",
        color: randomSource.color,
        timestamp: Date.now()
      }

      setSources((prev) => 
        prev.map((s) => s.id === randomSource.id ? { ...s, isActive: true } : s)
      )
      setThreatFlows((prev) => [...prev, newThreat])

      addTimeout(() => {
        setSources((prev) => 
          prev.map((s) => s.id === randomSource.id ? { ...s, isActive: false } : s)
        )
      }, 2000)
    }, 1800)

    return () => clearInterval(interval)
  }, [sources, addTimeout])

  // Threat processing effect with GSAP ball animations
  useEffect(() => {
    const interval = setInterval(() => {
      setThreatFlows((prev) =>
        prev.map((flow) => {
          if (flow.phase === "to-brain" && flow.progress >= 100) {
            const r = Math.random()
            const classification: ThreatFlow["classification"] =
              r > 0.6 ? "true-positive" : r > 0.3 ? "false-positive" : "manual"

            // Set output wire animation
            const wireKey = classification === "true-positive" ? "tp" :
                           classification === "false-positive" ? "fp" : "manual"

            setOutputWires((p) => ({ ...p, [wireKey]: true }))
            addTimeout(() => {
              setOutputWires((p) => ({ ...p, [wireKey]: false }))
            }, 2000)

            return { ...flow, classification, phase: "to-classification", progress: 0 }
          }

          if (flow.phase === "to-classification" && flow.progress >= 100) {
            if (flow.classification) {
              setClassificationStacks((prevStacks) => ({
                ...prevStacks,
                [flow.classification!]: [...prevStacks[flow.classification!].slice(-4), flow.sourceId],
              }))
            }
            return { ...flow, phase: "completed" }
          }

          if (flow.phase === "completed") return flow
          return { ...flow, progress: Math.min(flow.progress + 3, 100) }
        }),
      )
    }, 50)
    return () => clearInterval(interval)
  }, [addTimeout])

  // Cleanup completed threats
  useEffect(() => {
    const interval = setInterval(() => {
      setThreatFlows((prev) =>
        prev.filter((f) => f.phase !== "completed" || Date.now() - f.timestamp < 1000),
      )
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  

  const renderFloatingStack = useCallback((
    center: { x: number; y: number },
    items: string[],
    color: string,
    labelMap: (id: string) => string,
  ) => {
    const max = 5
    const list = items.slice(-max)
    const startX = center.x + 18
    const startY = center.y + 22
    const step = 12

    return (
      <g>
        {list.map((id, i) => {
          const y = startY + i * step
          const text = labelMap(id)
          const w = Math.max(28, Math.min(160, text.length * 6.6))
          return (
            <g key={`${center.x}-${center.y}-${i}-${id}`} transform={`translate(${startX}, ${y})`}>
              <rect
                x={0}
                y={-8}
                rx={4}
                ry={4}
                width={w}
                height={16}
                fill="rgba(148,163,184,0.18)"
                stroke={color}
                strokeOpacity={0.45}
                strokeWidth={0.8}
              />
              <text
                x={6}
                y={4}
                fontSize="10"
                fill={color}
                style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace" }}
              >
                {text}
              </text>
            </g>
          )
        })}
      </g>
    )
  }, [])

  const sourceNameMap = useMemo(() => 
    Object.fromEntries(sources.map(s => [s.id, s.name])), 
    [sources]
  )

  return (
    <div
      className="w-full bg-gradient-to-r from-[hsl(220,15%,5%)] via-[hsl(220,20%,8%)] to-[hsl(220,15%,5%)] font-mono overflow-hidden relative rounded-xl border border-[hsl(210,40%,35%)]/20"
      style={{ height: `${layout.CANVAS_H}px` }}
    >
      <svg
        ref={svgRef}
        width="100%"
        height="100%"
        viewBox={`0 0 ${layout.CANVAS_W} ${layout.CANVAS_H}`}
        className="w-full h-full"
      >
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="strongGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Input wire gradients - Red gradients for each source */}
          {sources.map((source) => (
            <linearGradient key={`gradient-${source.id}`} id={`inputGradient-${source.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={source.isActive ? "#DC2626" : "#7F1D1D"} stopOpacity={source.isActive ? "0.9" : "0.3"} />
              <stop offset="50%" stopColor={source.isActive ? "#EF4444" : "#991B1B"} stopOpacity={source.isActive ? "1" : "0.5"} />
              <stop offset="100%" stopColor={source.isActive ? "#F87171" : "#7F1D1D"} stopOpacity={source.isActive ? "0.8" : "0.3"} />
            </linearGradient>
          ))}

          {/* Output wire gradients - Blue gradients */}
          <linearGradient id="outputGradientTP" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.3" />
            <stop offset="50%" stopColor="#3B82F6" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id="outputGradientFP" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.3" />
            <stop offset="50%" stopColor="#3B82F6" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id="outputGradientManual" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.3" />
            <stop offset="50%" stopColor="#3B82F6" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.5" />
          </linearGradient>

          {/* Active output wire gradients - Brighter when active */}
          <linearGradient id="activeOutputGradientTP" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#3B82F6" stopOpacity="1" />
            <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id="activeOutputGradientFP" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#3B82F6" stopOpacity="1" />
            <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id="activeOutputGradientManual" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#3B82F6" stopOpacity="1" />
            <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.9" />
          </linearGradient>

          <linearGradient id="brainGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="50%" stopColor="transparent" stopOpacity="0" />
            <stop offset="50%" stopColor="transparent" stopOpacity="0" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
          <clipPath id="leftHalf">
            <rect x="-50" y="-50" width="50" height="100" />
          </clipPath>
          <clipPath id="rightHalf">
            <rect x="0" y="-50" width="50" height="100" />
          </clipPath>
          <clipPath id="circularClip">
            <circle cx="0" cy="0" r="40" />
          </clipPath>
        </defs>

        {/* Input wires with gradient colors */}
        {sources.map((source) => {
          const wirePath = getSourceWirePath(source)
          return (
            <g key={`wire-${source.id}`}>
              <path
                d={wirePath}
                stroke={`url(#inputGradient-${source.id})`}
                strokeWidth={source.isActive ? 4 : 2}
                fill="none"
                filter={source.isActive ? "url(#strongGlow)" : "url(#glow)"}
              />
            </g>
          )
        })}

        {/* Output wires with gradient colors */}
        <path 
          d={getOutputPath(layout.truePositiveCenter)} 
          stroke={outputWires.tp ? "url(#activeOutputGradientTP)" : "url(#outputGradientTP)"} 
          strokeWidth={outputWires.tp ? 5 : 2} 
          fill="none" 
          filter={outputWires.tp ? "url(#strongGlow)" : "url(#glow)"} 
        />
        <path 
          d={getOutputPath(layout.falsePositiveCenter)} 
          stroke={outputWires.fp ? "url(#activeOutputGradientFP)" : "url(#outputGradientFP)"} 
          strokeWidth={outputWires.fp ? 5 : 2} 
          fill="none" 
          filter={outputWires.fp ? "url(#strongGlow)" : "url(#glow)"} 
        />
        <path 
          d={getOutputPath(layout.manualCenter)} 
          stroke={outputWires.manual ? "url(#activeOutputGradientManual)" : "url(#outputGradientManual)"} 
          strokeWidth={outputWires.manual ? 5 : 2} 
          fill="none" 
          filter={outputWires.manual ? "url(#strongGlow)" : "url(#glow)"} 
        />

        {/* Brain with red-blue gradient circle background */}
        <g transform={`translate(${layout.brainCenter.x}, ${layout.brainCenter.y})`}>
          {/* Orbital particles around the brain */}
          {Array.from({ length: 16 }).map((_, i) => {
            const base = (i * 22.5 * Math.PI) / 180
            const rot = base + (rotationAngle * Math.PI) / 180
            const z = Math.sin(rot * 2) * 0.7
            const radius = 70 + Math.sin(i * 0.8) * 5
            const x = Math.cos(rot) * radius * (1 + z * 0.3)
            const y = Math.sin(rot) * radius * (0.6 + z * 0.4)
            const scale = 1 + z * 0.5
            const color = x < 0 ? "#EF4444" : "#3B82F6"
            return <circle key={i} cx={x} cy={y} r={1.5 * scale} fill={color} opacity={0.6 + z * 0.3} filter="url(#glow)" />
          })}

          {/* Brain connection lines */}
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i * 45 * Math.PI) / 180
            const color = Math.cos(a) < 0 ? "#EF4444" : "#3B82F6"
            return <line key={i} x1={Math.cos(a) * 15} y1={Math.sin(a) * 15} x2={Math.cos(a + Math.PI / 4) * 25} y2={Math.sin(a + Math.PI / 4) * 25} stroke={color} strokeWidth="1" opacity="0.7" />
          })}

          {/* Rounded background circle with red-blue gradient */}
          <circle 
            cx="0" 
            cy="0" 
            r="33" 
            fill="url(#brainGradient)" 
            filter="url(#strongGlow)" 
            opacity="0.3" 
            className="animate-pulse"
            style={{
              animation: 'breathe 3s ease-in-out infinite'
            }}
          />

          {/* Brain icon with split coloring */}
          <g>
            {/* Left half - Red */}
            <foreignObject x="-50" y="-50" width="100" height="100" clipPath="url(#leftHalf)">
              <div className="w-full h-full flex items-center justify-center cursor-pointer rounded-full overflow-hidden" onClick={() => setShowAgentPopup(true)}
                   style={{ borderRadius: '50%' }}>
                <Brain 
                  className="w-20 h-20 hover:scale-110 transition-transform duration-200" 
                  style={{
                    color: '#EF4444',
                    filter: 'drop-shadow(0 0 8px #EF4444) drop-shadow(0 0 16px #EF4444) drop-shadow(0 0 24px rgba(239, 68, 68, 0.5))',
                    borderRadius: '50%'
                  }}
                />
              </div>
            </foreignObject>

            {/* Right half - Blue */}
            <foreignObject x="-50" y="-50" width="100" height="100" clipPath="url(#rightHalf)">
              <div className="w-full h-full flex items-center justify-center cursor-pointer rounded-full overflow-hidden" onClick={() => setShowAgentPopup(true)}
                   style={{ borderRadius: '50%' }}>
                <Brain 
                  className="w-20 h-20 hover:scale-110 transition-transform duration-200" 
                  style={{
                    color: '#3B82F6',
                    filter: 'drop-shadow(0 0 8px #3B82F6) drop-shadow(0 0 16px #3B82F6) drop-shadow(0 0 24px rgba(59, 130, 246, 0.5))',
                    borderRadius: '50%'
                  }}
                />
              </div>
            </foreignObject>
          </g>
        </g>

        {/* Sources panel */}
        <foreignObject x={layout.leftPanelX} y={layout.leftPanelY} width={layout.leftPanelWidth} height={layout.leftPanelHeight}>
          <div className="bg-slate-900/30 backdrop-blur-md rounded-lg p-3 border border-[hsl(210,40%,35%)]/30 shadow-xl w-[180px]">
            <h3 className="text-[11px] font-bold text-[hsl(210,40%,35%)] mb-2 flex items-center gap-1">
              <div className="w-1 h-1 bg-[hsl(210,40%,35%)] rounded-full animate-pulse"></div>
              SOURCES
            </h3>
            <div className="space-y-1">
              {sources.map((source) => (
                <div
                  key={source.id}
                  className={`relative flex items-center justify-between px-2 py-1 rounded text-[11px] transition-all duration-300 ${
                    source.isActive ? "bg-slate-800/40 border-l-2 shadow-lg" : "bg-slate-800/20 border border-slate-700/30"
                  }`}
                  style={{ borderLeftColor: source.isActive ? source.color : "transparent" }}
                >
                  <span className={`font-medium truncate ${source.isActive ? "text-white" : "text-slate-300"}`}>
                    {source.name}
                  </span>
                  <div
                    className={`w-2 h-2 rounded-full transition-all duration-300 ${source.isActive ? "shadow-lg" : ""}`}
                    style={{
                      backgroundColor: source.isActive ? source.color : "#64748B",
                      boxShadow: source.isActive ? `0 0 8px ${source.color}` : "none",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </foreignObject>

        {/* Right headings */}
        <foreignObject x={layout.truePositiveCenter.x + 12} y={layout.leftPanelY} width={layout.headingBoxWidth} height={layout.headingBoxHeight}>
          <div className="bg-slate-900/35 backdrop-blur-md rounded-md px-3 py-1 border border-red-500/30 shadow">
            <div className="flex items-center justify-center gap-1">
              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
              <h3 className="text-[11px] font-bold text-red-300">TRUE+</h3>
            </div>
          </div>
        </foreignObject>
        <foreignObject x={layout.falsePositiveCenter.x + 12} y={layout.falsePositiveCenter.y - layout.headingBoxHeight / 2} width={layout.headingBoxWidth} height={layout.headingBoxHeight}>
          <div className="bg-slate-900/35 backdrop-blur-md rounded-md px-3 py-1 border border-yellow-500/30 shadow">
            <div className="flex items-center justify-center gap-1">
              <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
              <h3 className="text-[11px] font-bold text-yellow-300">FALSE+</h3>
            </div>
          </div>
        </foreignObject>
        <foreignObject x={layout.manualCenter.x + 12} y={layout.manualCenter.y - layout.headingBoxHeight / 2} width={layout.headingBoxWidth} height={layout.headingBoxHeight}>
          <div className="bg-slate-900/35 backdrop-blur-md rounded-md px-3 py-1 border border-blue-500/30 shadow">
            <div className="flex items-center justify-center gap-1">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <h3 className="text-[11px] font-bold text-blue-300">MANUAL</h3>
            </div>
          </div>
        </foreignObject>

        {/* Floating stacks */}
        {renderFloatingStack(layout.truePositiveCenter, classificationStacks["true-positive"], "#fca5a5", id => sourceNameMap[id] ?? "???")}
        {renderFloatingStack(layout.falsePositiveCenter, classificationStacks["false-positive"], "#fde68a", id => sourceNameMap[id] ?? "???")}
        {renderFloatingStack(layout.manualCenter, classificationStacks["manual"], "#93c5fd", id => sourceNameMap[id] ?? "???")}

        {/* Bottom info cards */}
        <foreignObject x={layout.leftPanelX} y={layout.bottomCardsY} width={layout.CANVAS_W - layout.leftPanelX - 20} height={layout.bottomCardsHeight}>
          <div className="flex items-stretch gap-3">
            <div className="bg-slate-900/30 backdrop-blur-md rounded p-3 border border-[hsl(210,40%,35%)]/30 shadow min-w-[120px]">
              <div className="text-sm font-bold text-cyan-300 leading-none">22</div>
              <div className="text-[11px] text-[hsl(210,40%,35%)] mt-1 leading-none">Events</div>
              <div className="text-[11px] text-cyan-300 font-medium mt-1 leading-none">GB/24H</div>
            </div>
            <div className="bg-slate-900/30 backdrop-blur-md rounded p-3 border border-[hsl(210,40%,35%)]/30 shadow min-w-[120px]">
              <div className="text-sm font-bold text-green-300 leading-none">36</div>
              <div className="text-[11px] text-[hsl(210,40%,35%)] mt-1 leading-none">Data</div>
              <div className="text-[11px] text-green-300 font-medium mt-1 leading-none">TB/24H</div>
            </div>
            <div className="bg-slate-900/30 backdrop-blur-md rounded p-3 border border-[hsl(210,40%,35%)]/30 shadow min-w-[120px]">
              <div className="text-sm font-bold text-orange-300 leading-none">12</div>
              <div className="text-[11px] text-[hsl(210,40%,35%)] mt-1 leading-none">Open</div>
            </div>
            <div className="bg-slate-900/30 backdrop-blur-md rounded p-3 border border-[hsl(210,40%,35%)]/30 shadow min-w-[120px]">
              <div className="text-sm font-bold text-purple-300 leading-none">157K</div>
              <div className="text-[11px] text-[hsl(210,40%,35%)] mt-1 leading-none">Prevented</div>
            </div>
          </div>
        </foreignObject>
      </svg>

      {/* Agent Analysis Popup Modal */}
      <AnimatePresence>
        {showAgentPopup && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowAgentPopup(false)}
          >
            <motion.div 
              initial={{ scale: 0.8, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 20 }}
              className="bg-black/80 backdrop-blur-md border border-[hsl(210,40%,35%)]/30 rounded-2xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
              style={{
                background: "linear-gradient(135deg, rgba(0,150,255,0.05) 0%, rgba(138,43,226,0.08) 50%, rgba(0,0,0,0.9) 100%)"
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold bg-gradient-to-r from-[hsl(210,40%,35%)] to-[hsl(267,100%,67%)] bg-clip-text text-transparent">
                  AI Agent Analysis Center
                </h2>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setShowAgentPopup(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>

              {/* Agent Status Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-[hsl(210,40%,35%)]/10 border border-[hsl(210,40%,35%)]/20 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-300">Agent Status</span>
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  </div>
                  <div className="text-2xl font-bold text-green-400">{agentAnalysisData.status}</div>
                  <div className="text-xs text-gray-400">Confidence: {agentAnalysisData.confidence}%</div>
                </div>

                <div className="bg-[hsl(267,100%,67%)]/10 border border-[hsl(267,100%,67%)]/20 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-300">Events Today</span>
                    <Activity className="w-4 h-4 text-[hsl(267,100%,67%)]" />
                  </div>
                  <div className="text-2xl font-bold text-[hsl(267,100%,67%)]">{agentAnalysisData.processedToday.toLocaleString()}</div>
                  <div className="text-xs text-gray-400">Total: {agentAnalysisData.totalEvents}</div>
                </div>

                <div className="bg-green-400/10 border border-green-400/20 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-300">Threats Blocked</span>
                    <Shield className="w-4 h-4 text-green-400" />
                  </div>
                  <div className="text-2xl font-bold text-green-400">{agentAnalysisData.threatsStopped}</div>
                  <div className="text-xs text-gray-400">FP Rate: {((agentAnalysisData.falsePositives / agentAnalysisData.threatsStopped) * 100).toFixed(1)}%</div>
                </div>
              </div>

              {/* AI Models Performance */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <Brain className="w-5 h-5 text-[hsl(267,100%,67%)] mr-2" />
                  Active AI Models
                </h3>
                <div className="space-y-3">
                  {agentAnalysisData.models.map((model, index) => (
                    <div key={index} className="bg-[hsl(0,0%,8%)]/50 border border-[hsl(210,40%,35%)]/10 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-white">{model.name}</span>
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          model.status === 'optimal' ? 'bg-green-400/10 text-green-400' :
                          model.status === 'active' ? 'bg-[hsl(210,40%,35%)]/10 text-[hsl(210,40%,35%)]' :
                          'bg-yellow-400/10 text-yellow-400'
                        }`}>
                          {model.status}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="flex-1 bg-gray-700 rounded-full h-2">
                          <div 
                            className="bg-gradient-to-r from-[hsl(210,40%,35%)] to-[hsl(267,100%,67%)] h-2 rounded-full transition-all duration-1000"
                            style={{ width: `${model.accuracy}%` }}
                          />
                        </div>
                        <span className="text-xs text-[hsl(210,40%,35%)] font-medium">{model.accuracy}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Actions */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <Clock className="w-5 h-5 text-[hsl(210,40%,35%)] mr-2" />
                  Recent Actions
                </h3>
                <div className="space-y-2">
                  {agentAnalysisData.recentActions.map((action, index) => (
                    <div key={index} className="bg-[hsl(0,0%,8%)]/50 border border-[hsl(210,40%,35%)]/10 rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className={`w-2 h-2 rounded-full ${
                            action.type === 'Blocked' ? 'bg-red-400' :
                            action.type === 'Quarantined' ? 'bg-orange-400' :
                            'bg-blue-400'
                          }`} />
                          <div>
                            <span className={`text-sm font-medium ${
                              action.type === 'Blocked' ? 'text-red-400' :
                              action.type === 'Quarantined' ? 'text-orange-400' :
                              'text-blue-400'
                            }`}>
                              {action.type}
                            </span>
                            <p className="text-xs text-gray-300">{action.description}</p>
                          </div>
                        </div>
                        <span className="text-xs text-gray-400">{action.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Performance Metrics */}
              <div className="bg-gradient-to-r from-[hsl(210,40%,35%)]/10 to-[hsl(267,100%,67%)]/10 border border-[hsl(210,40%,35%)]/20 rounded-xl p-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-[hsl(210,40%,35%)]">{agentAnalysisData.avgResponseTime}</div>
                    <div className="text-xs text-gray-400">Avg Response</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-400">99.2%</div>
                    <div className="text-xs text-gray-400">Uptime</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-[hsl(267,100%,67%)]">87%</div>
                    <div className="text-xs text-gray-400">Auto-resolved</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-yellow-400">2.3ms</div>
                    <div className="text-xs text-gray-400">Latency</div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
