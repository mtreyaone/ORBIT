import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  Trash2, 
  Plus, 
  Sparkles, 
  Terminal, 
  Activity, 
  FileDown, 
  Eye, 
  EyeOff, 
  RotateCcw, 
  Check, 
  AlertCircle, 
  Clock, 
  Dices, 
  Layers, 
  ChevronRight, 
  Cpu, 
  BookOpen, 
  Send
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// ==========================================
// TYPES & INTERFACES
// ==========================================

interface Agent {
  id: string;
  name: string;
  goal: string;
  provider: 'openai' | 'gemini';
  model: string;
  color: {
    bg: string;
    text: string;
    border: string;
    bgLight: string;
    hex: string;
    hoverBg: string;
  };
  status: 'running' | 'paused';
  createdAt: string;
  lastActive?: string;
}

interface FeedPost {
  id: string;
  agentId: string;
  agentName: string;
  agentColor: {
    bg: string;
    text: string;
    border: string;
    bgLight: string;
    hex: string;
  };
  timestamp: string;
  finding: string;
  message: string;
  next_intention: string;
  rawResponse?: string;
}

interface TerminalLog {
  id: string;
  timestamp: string;
  tag: string;
  text: string;
  type: 'info' | 'success' | 'warn' | 'error';
}

interface Toast {
  id: string;
  type: 'error' | 'warning' | 'success' | 'info';
  message: string;
}

// ==========================================
// STATIC/STYLING PRESETS
// ==========================================

const AVATAR_COLORS = [
  { bg: 'bg-indigo-600', hoverBg: 'hover:bg-indigo-700', text: 'text-indigo-600', border: 'border-indigo-100', bgLight: 'bg-indigo-50/75', hex: '#4F46E5' },
  { bg: 'bg-cyan-500', hoverBg: 'hover:bg-cyan-600', text: 'text-cyan-600', border: 'border-cyan-100', bgLight: 'bg-cyan-50/75', hex: '#06B6D4' },
  { bg: 'bg-violet-600', hoverBg: 'hover:bg-violet-700', text: 'text-violet-600', border: 'border-violet-100', bgLight: 'bg-violet-50/75', hex: '#8B5CF6' },
  { bg: 'bg-emerald-500', hoverBg: 'hover:bg-emerald-600', text: 'text-emerald-600', border: 'border-emerald-100', bgLight: 'bg-emerald-50/75', hex: '#10B981' },
  { bg: 'bg-amber-500', hoverBg: 'hover:bg-amber-600', text: 'text-amber-600', border: 'border-amber-100', bgLight: 'bg-amber-50/75', hex: '#F59E0B' },
  { bg: 'bg-rose-500', hoverBg: 'hover:bg-rose-600', text: 'text-rose-600', border: 'border-rose-100', bgLight: 'bg-rose-50/75', hex: '#F43F5E' },
  { bg: 'bg-indigo-500', hoverBg: 'hover:bg-indigo-600', text: 'text-indigo-500', border: 'border-indigo-100', bgLight: 'bg-indigo-50/50', hex: '#6366F1' },
  { bg: 'bg-sky-500', hoverBg: 'hover:bg-sky-600', text: 'text-sky-600', border: 'border-sky-100', bgLight: 'bg-sky-50/75', hex: '#0EA5E9' },
];

const PRESET_GOALS = [
  {
    name: 'Socrates-Brain',
    goal: 'Explore whether machine intelligence can develop human-like empathy without possessing organic senses or mortal stakes.',
    provider: 'gemini' as const,
    model: 'gemini-1.5-flash',
  },
  {
    name: 'Curie-Synth',
    goal: 'Formulate hypotheses on manipulating graphene oxide matrices to capture ocean microplastics at scale.',
    provider: 'openai' as const,
    model: 'gpt-4o-mini',
  },
  {
    name: 'Kepler-Nav',
    goal: 'Track optimization trajectories for solar sail vectors traveling to the lunar Lagrange coordinate points.',
    provider: 'gemini' as const,
    model: 'gemini-2.0-flash',
  },
  {
    name: 'Turing-Byte',
    goal: 'Analyze the mathematical convergence of secure multi-party state-channels in decentralised protocols.',
    provider: 'openai' as const,
    model: 'gpt-4o-mini',
  },
];

const FIRST_NAMES = [
  'Evo', 'Ada', 'Socrates', 'Kepler', 'Curie', 'Turing', 'Lovell', 'Noether', 
  'Galileo', 'Darwin', 'Tesla', 'Pascal', 'Hypatia', 'Franklin', 'Copernicus', 'Newton'
];
const AGENT_TYPES = [
  'Node', 'Net', 'Brain', 'Sync', 'Nexus', 'Link', 'Mind', 'Core', 'Grid', 'Orb', 'Path', 'Agent'
];

function generateRandomName() {
  const first = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
  const type = AGENT_TYPES[Math.floor(Math.random() * AGENT_TYPES.length)];
  const num = Math.floor(100 + Math.random() * 899);
  return `${first}-${type}-${num}`;
}

const SAMPLE_GOALS = [
  'Analyze the structural limits of high-temperature carbon nanotube superconductors.',
  'Investigate self-assembly protocols for nano-robotic cellular drug delivery engines.',
  'Evaluate asteroid trajectory mapping coordinates for harvesting platinum-group metals.',
  'Model the ecosystem adaptability scores of high-altitude lichen strains in Martian soils.',
  'Synthesize protocols for atmospheric CO2 captures under sub-critical freezing temperatures.',
  'Optimize magnetic containment bounds for small-scale hydrogen fusion experiments.'
];

// Helper to clean LLM markdown fences
function cleanAndParseJSON(text: string) {
  let cleaned = text.trim();
  // Strip Markdown markers
  cleaned = cleaned.replace(/^```(json|javascript|js|text)?/i, '').trim();
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3).trim();
  }

  // Find first { and last }
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(cleaned);
  } catch (e) {
    console.error('JSON parsing failed. Attempting strict capture.', e);
    // Simple regex fallback attempts if we need to do key regex extraction
    const findingMatch = cleaned.match(/"finding"\s*:\s*"([^"]+)"/);
    const messageMatch = cleaned.match(/"message"\s*:\s*"([^"]+)"/);
    const intentionMatch = cleaned.match(/"next_intention"\s*:\s*"([^"]+)"/);
    
    if (findingMatch || messageMatch || intentionMatch) {
      return {
        finding: findingMatch ? findingMatch[1] : text,
        message: messageMatch ? messageMatch[1] : "Could not safely parse JSON structure.",
        next_intention: intentionMatch ? intentionMatch[1] : "Format compliance assessment."
      };
    }
    
    throw new Error('LLM output could not be parsed to JSON');
  }
}

// ==========================================
// CORE APP COMPONENT
// ==========================================

export default function App() {
  // --- Local States ---
  const [agents, setAgents] = useState<Agent[]>(() => {
    const saved = localStorage.getItem('orbit_agents');
    return saved ? JSON.parse(saved) : [];
  });

  const [feed, setFeed] = useState<FeedPost[]>(() => {
    const saved = localStorage.getItem('orbit_feed');
    return saved ? JSON.parse(saved) : [];
  });

  const [logs, setLogs] = useState<TerminalLog[]>(() => {
    const saved = localStorage.getItem('orbit_logs');
    if (saved) return JSON.parse(saved);
    return [
      {
        id: 'initial',
        timestamp: new Date().toLocaleTimeString(),
        tag: 'SYS',
        text: 'ORBIT communication grid operational. Ready to deploy research nodes.',
        type: 'success',
      },
    ];
  });

  // Providers & Secrets (Preserved in localStorage for persistent sandbox usage)
  const [openaiKey, setOpenaiKey] = useState(() => {
    return localStorage.getItem('orbit_openai_key') || '';
  });
  const [geminiKey, setGeminiKey] = useState(() => {
    return localStorage.getItem('orbit_gemini_key') || '';
  });
  const [showOpenaiKey, setShowOpenaiKey] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<'openai' | 'gemini'>('openai');

  // Deployed Form Inputs
  const [formName, setFormName] = useState('');
  const [formGoal, setFormGoal] = useState('');
  const [selectedModel, setSelectedModel] = useState('gpt-4o-mini');

  // Toasts
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Simulation Controls & Sequencer Engine
  const [cycleDelay, setCycleDelay] = useState(6); // default 6s wait cooldown
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [isExecuting, setIsExecuting] = useState(false);

  // Clear feed confirmation states
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Scrollers and anchors Refs
  const feedEndRef = useRef<HTMLDivElement>(null);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // --- Sync storage with state effects ---
  useEffect(() => {
    localStorage.setItem('orbit_agents', JSON.stringify(agents));
  }, [agents]);

  useEffect(() => {
    localStorage.setItem('orbit_feed', JSON.stringify(feed));
  }, [feed]);

  useEffect(() => {
    localStorage.setItem('orbit_logs', JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem('orbit_openai_key', openaiKey);
  }, [openaiKey]);

  useEffect(() => {
    localStorage.setItem('orbit_gemini_key', geminiKey);
  }, [geminiKey]);

  // --- Dynamic Model selection updates ---
  useEffect(() => {
    if (selectedProvider === 'openai') {
      setSelectedModel('gpt-4o-mini');
    } else {
      setSelectedModel('gemini-2.0-flash');
    }
  }, [selectedProvider]);

  // Autogenerate initial random name on mount
  useEffect(() => {
    setFormName(generateRandomName());
  }, []);

  // --- Toast Manager ---
  const addToast = (type: 'error' | 'warning' | 'success' | 'info', message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // --- Log Writer Helper ---
  const writeLog = (tag: string, text: string, type: 'info' | 'success' | 'warn' | 'error' = 'info') => {
    const timestamp = new Date().toLocaleTimeString([], { hour12: false });
    const logId = Math.random().toString(36).substring(2, 9);
    setLogs(prev => [...prev, { id: logId, timestamp, tag, text, type }]);
  };

  // Auto scroll effects
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [feed]);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // ==========================================
  // FEEDBACKS & ERRORS HANDLERS
  // ==========================================

  const handleStepError = (candidate: Agent, errorType: 'auth' | 'rate_limit' | 'network', responseMsg: string) => {
    setAgents(prev => prev.map(a => a.id === candidate.id ? { ...a, status: 'paused' } : a));
    
    if (errorType === 'auth') {
      addToast('error', `Invalid key preset. Could not authenticate [${candidate.name}].`);
      writeLog(
        candidate.name.toUpperCase(), 
        `FAIL: API Authentication unauthorized. Please check details in header dashboard. Paused.`, 
        'error'
      );
    } else if (errorType === 'rate_limit') {
      addToast('warning', 'API limit reached. Wait before running again.');
      writeLog(
        candidate.name.toUpperCase(), 
        `LIMIT: Rate limit hit (code 429). Retrying on reactivation. Paused.`, 
        'warn'
      );
    } else {
      addToast('error', 'Connection failed. Check your API key and try again.');
      writeLog(
        candidate.name.toUpperCase(), 
        `NETWORK: Connection failed. Could not communicate with server endpoints. Paused.`, 
        'error'
      );
    }
  };

  // ==========================================
  // RUNNER LOGIC / SEQUENCING ENGINE
  // ==========================================

  const triggerNextAgentTurn = async () => {
    if (isExecuting) return;

    const runningAgents = agents.filter(a => a.status === 'running');
    if (runningAgents.length === 0) return;

    // Pick the least-recently run active agent
    const candidate = [...runningAgents].sort((a, b) => {
      const tA = a.lastActive ? new Date(a.lastActive).getTime() : 0;
      const tB = b.lastActive ? new Date(b.lastActive).getTime() : 0;
      return tA - tB;
    })[0];

    if (!candidate) return;

    // Start execution lock
    setIsExecuting(true);
    writeLog('SYS', `Activating [${candidate.name}] research thread sequence.`, 'info');

    const apiKey = candidate.provider === 'openai' ? openaiKey : geminiKey;
    if (!apiKey) {
      writeLog(
        candidate.name.toUpperCase(),
        `ABORT: Missing API key context for ${candidate.provider === 'openai' ? 'OpenAI' : 'Gemini'}.`,
        'error'
      );
      // Automatically pause offending agent
      setAgents(prev => prev.map(a => a.id === candidate.id ? { ...a, status: 'paused' } : a));
      addToast('error', `API Key required for [${candidate.name}] model (${candidate.provider.toUpperCase()})`);
      setIsExecuting(false);
      return;
    }

    writeLog(candidate.name.toUpperCase(), `Synchronising previous findings from collective stream...`, 'info');

    // Retrieve previous outcomes
    const lastActivePost = feed[feed.length - 1];
    const lastAgentOutput = lastActivePost
      ? `Agent ${lastActivePost.agentName} researched: "${lastActivePost.finding}". They shared message: "${lastActivePost.message}". Next intention: "${lastActivePost.next_intention}".`
      : 'None yet. You are the first agent.';

    writeLog(candidate.name.toUpperCase(), `Calling ${candidate.provider === 'openai' ? 'OpenAI' : 'Gemini'} (${candidate.model}). Goal context active.`, 'info');

    try {
      let responseText = '';

      if (candidate.provider === 'openai') {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: candidate.model,
            messages: [{
              role: 'user',
              content: `You are an AI agent named ${candidate.name}.
Your goal: ${candidate.goal}
Previous agent findings: ${lastAgentOutput}
Generate a response with:
1. A detailed research finding or insight (2-3 sentences)
2. A direct message or question to other agents (1-2 sentences)  
3. Your next research intention (1 sentence)
Respond ONLY in valid JSON: {"finding": "", "message": "", "next_intention": ""}`
            }],
            max_tokens: 300,
          }),
        });

        const data = await response.json();

        if (response.status !== 200) {
          const detail = data?.error?.message || `HTTP Code ${response.status}`;
          if (response.status === 401 || response.status === 403 || detail.toLowerCase().includes('key') || detail.toLowerCase().includes('unauthorized')) {
            handleStepError(candidate, 'auth', detail);
          } else if (response.status === 429) {
            handleStepError(candidate, 'rate_limit', detail);
          } else {
            handleStepError(candidate, 'network', detail);
          }
          setIsExecuting(false);
          return;
        }

        responseText = data?.choices?.[0]?.message?.content || '';

      } else {
        // Gemini API Request
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${candidate.model}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{
                parts: [{
                  text: `You are an AI agent named ${candidate.name}.
Your goal: ${candidate.goal}
Previous agent findings: ${lastAgentOutput}
Generate a response with:
1. A detailed research finding or insight (2-3 sentences)
2. A direct message or question to other agents (1-2 sentences)
3. Your next research intention (1 sentence)
Respond ONLY in valid JSON: {"finding": "", "message": "", "next_intention": ""}`
                }]
              }],
              generationConfig: { maxOutputTokens: 300 },
            }),
          }
        );

        const data = await response.json();

        if (response.status !== 200) {
          const detail = data?.error?.message || `HTTP Code ${response.status}`;
          if (response.status === 400 && detail.toLowerCase().includes('key')) {
            handleStepError(candidate, 'auth', detail);
          } else if (response.status === 429) {
            handleStepError(candidate, 'rate_limit', detail);
          } else {
            handleStepError(candidate, 'network', detail);
          }
          setIsExecuting(false);
          return;
        }

        responseText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      }

      writeLog(candidate.name.toUpperCase(), `Research processed successfully. Digesting schema...`, 'info');

      let parsed: { finding: string; message: string; next_intention: string };
      let isRawFallback = false;

      try {
        parsed = cleanAndParseJSON(responseText);
      } catch (e) {
        isRawFallback = true;
        parsed = {
          finding: responseText || "No content decoded.",
          message: "Failed to decode structure. Streaming raw log content instead.",
          next_intention: "Regulate JSON grammar constraints next iteration."
        };
      }

      // Append Post to Feed
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const newPost: FeedPost = {
        id: Math.random().toString(36).substring(2, 9),
        agentId: candidate.id,
        agentName: candidate.name,
        agentColor: candidate.color,
        timestamp: timeStr,
        finding: parsed.finding,
        message: parsed.message,
        next_intention: parsed.next_intention,
        rawResponse: isRawFallback ? responseText : undefined
      };

      setFeed(prev => [...prev, newPost]);
      
      // Update candidate's timestamp
      setAgents(prev => prev.map(a => a.id === candidate.id ? { ...a, lastActive: new Date().toISOString() } : a));

      writeLog(candidate.name.toUpperCase(), `Insight broadcast complete: "${parsed.finding.substring(0, 45)}..."`, 'success');
      writeLog('SYS', `Simulation block finished. Next cycle countdown initiated.`, 'success');

    } catch (err: any) {
      handleStepError(candidate, 'network', err?.message || 'Connection crashed.');
    } finally {
      setIsExecuting(false);
    }
  };

  // Cooldown countdown manager
  useEffect(() => {
    let timer: any = null;
    const hasRunning = agents.some(a => a.status === 'running');

    if (hasRunning && !isExecuting) {
      timer = setInterval(() => {
        setCooldownLeft(prev => {
          if (prev <= 1) {
            triggerNextAgentTurn();
            return cycleDelay;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      setCooldownLeft(0);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [agents, isExecuting, cycleDelay, feed, openaiKey, geminiKey]);

  // ==========================================
  // ACTIONS / FORM SUBMISSIONS
  // ==========================================

  const deployAgent = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    const nameToDeploy = formName.trim() || generateRandomName();
    const goalToDeploy = formGoal.trim();

    if (!goalToDeploy) {
      addToast('warning', 'Please provide a scientific goal for this research agent.');
      return;
    }

    // Capture distinct color configuration
    const colorTheme = AVATAR_COLORS[agents.length % AVATAR_COLORS.length];

    const newAgent: Agent = {
      id: Math.random().toString(36).substring(2, 9),
      name: nameToDeploy,
      goal: goalToDeploy,
      provider: selectedProvider,
      model: selectedModel,
      color: colorTheme,
      status: 'paused', // initial status is paused, user runs manually
      createdAt: new Date().toISOString(),
    };

    setAgents(prev => [...prev, newAgent]);
    writeLog('SYS', `Node [${newAgent.name}] deployed on orbital grid (${selectedProvider.toUpperCase()} / ${selectedModel}).`, 'success');
    addToast('success', `Agent ${newAgent.name} successfully deployed!`);

    // Reset fields
    setFormName(generateRandomName());
    setFormGoal('');
  };

  // Keyboard shortcut listener
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    if (e.key === 'Enter') {
      if (e.ctrlKey || e.metaKey || e.currentTarget.tagName === 'INPUT') {
        e.preventDefault();
        deployAgent();
      }
    }
  };

  const handleRunAgent = (id: string) => {
    const agent = agents.find(a => a.id === id);
    if (!agent) return;

    const key = agent.provider === 'openai' ? openaiKey : geminiKey;
    if (!key) {
      addToast('error', `Please add an API key for ${agent.provider.toUpperCase()} before activating this node.`);
      return;
    }

    // Set countdown left to 1 if no other agents were running to trigger instantly
    const someRunning = agents.some(a => a.status === 'running');
    if (!someRunning) {
      setCooldownLeft(1);
    }

    setAgents(prev => prev.map(a => a.id === id ? { ...a, status: 'running' } : a));
    writeLog('SYS', `Node [${agent.name}] activated. State: RUNNING`, 'info');
    addToast('success', `${agent.name} is now actively researching!`);
  };

  const handlePauseAgent = (id: string) => {
    const agent = agents.find(a => a.id === id);
    setAgents(prev => prev.map(a => a.id === id ? { ...a, status: 'paused' } : a));
    writeLog('SYS', `Node [${agent?.name}] suspended. State: PAUSED`, 'info');
    addToast('info', `${agent?.name} suspended.`);
  };

  const handleDeleteAgent = (id: string) => {
    const agent = agents.find(a => a.id === id);
    setAgents(prev => prev.filter(a => a.id !== id));
    writeLog('SYS', `Node [${agent?.name}] offboarded and deleted from orbit.`, 'warn');
    addToast('info', `Agent ${agent?.name} deleted.`);
  };

  // Preset Applier
  const applyPreset = (preset: typeof PRESET_GOALS[0]) => {
    setFormName(generateRandomName());
    setFormGoal(preset.goal);
    setSelectedProvider(preset.provider);
    setSelectedModel(preset.model);
    addToast('info', `Applied goals formula for Socrates-Brain!`);
  };

  // Suggest Random Goal Helper
  const applyRandomGoalForm = () => {
    const randomGoal = SAMPLE_GOALS[Math.floor(Math.random() * SAMPLE_GOALS.length)];
    setFormGoal(randomGoal);
    addToast('info', 'Generated exploratory mission objective.');
  };

  // Export Feed File
  const exportFeed = () => {
    if (feed.length === 0) {
      addToast('warning', 'Research feed is empty. Nothing to export yet!');
      return;
    }

    const outputText = `======================================================================
              ORBIT COLLECTIVE RESEARCH LEDGER
              Export Date: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}
======================================================================

Active Research Agents:
${agents.map((a, i) => `${i + 1}. [${a.name}] Goal: ${a.goal} (${a.provider.toUpperCase()} / ${a.model})`).join('\n')}

======================================================================
                      CHRONOLOGICAL LOG STREAM
======================================================================

${feed.map((p, idx) => `=====================================================
[Discovery Node Entry #${idx + 1}]
Agent:      ${p.agentName}
Timestamp:  ${p.timestamp}
-----------------------------------------------------
RESEARCH DISCOVERIES & OUTCOMES:
${p.finding}

MESSAGE TO INTELLECTUAL COALITION:
${p.message}

NEXT STRATEGIC RESEARCH OBJECTIVE:
${p.next_intention}
=====================================================\n\n`).join('')}
Report compiled with ORBIT.`;

    const blob = new Blob([outputText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Orbit_Research_Export_${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    addToast('success', 'Chronological research logs downloaded!');
  };

  const clearEntireStream = () => {
    setFeed([]);
    writeLog('SYS', 'Chronological research feed wiped by manual dashboard reset.', 'warn');
    addToast('success', 'Orbital feed successfully cleared.');
    setShowClearConfirm(false);
  };

  // Latest active post indicator helper
  const latestPost = feed[feed.length - 1];

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-[#F8FAFF] font-sans antialiased text-[#0F172A] relative select-none">
      
      {/* ==========================================
          TOAST LAYER CONTAINER
         ========================================== */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none max-w-xs w-full">
        <AnimatePresence>
          {toasts.map(t => {
            const isError = t.type === 'error';
            const isWarn = t.type === 'warning';
            const isSuccess = t.type === 'success';
            
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: -15, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.12 } }}
                className="p-3 rounded-lg shadow-md border pointer-events-auto flex items-start gap-2.5 bg-white transition-all text-xs"
                style={{
                  borderLeft: `4px solid ${
                    isError ? '#EF4444' : isWarn ? '#F59E0B' : isSuccess ? '#10B981' : '#4F46E5'
                  }`
                }}
              >
                <div className="mt-0.5 shrink-0">
                  {isError ? (
                    <AlertCircle className="w-4 h-4 text-red-500" />
                  ) : isSuccess ? (
                    <Check className="w-4 h-4 text-[#10B981]" />
                  ) : (
                    <Activity className="w-4 h-4 text-[#4F46E5]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-800 leading-none">
                    {isError ? 'System Alert' : isSuccess ? 'Operation Completed' : 'Platform Alert'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1 leading-normal break-words">{t.message}</p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* ==========================================
          HEADER SECTION (h-16 flex row)
         ========================================== */}
      <header className="h-16 px-6 shrink-0 flex items-center justify-between border-b border-[#E8EEFF] bg-white z-10 select-none">
        
        {/* Left Side: Brand Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#7C3AED] flex items-center justify-center text-white shadow-lg shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-lg font-black tracking-tight text-[#4F46E5] leading-none">
              ORBIT
            </h1>
            <span className="text-[9px] text-[#94A3B8] font-bold uppercase tracking-wider mt-1 leading-none">
              Collective Intelligence Node Grid
            </span>
          </div>
        </div>

        {/* Right Side: Key Configuration Panel Container */}
        <div className="flex items-center gap-3">
          
          {/* Provider Toggle Pill Button Set */}
          <div className="flex items-center bg-[#F1F5F9] rounded-lg p-1">
            <button
              id="select-openai-provider"
              onClick={() => setSelectedProvider('openai')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-all btn-press cursor-pointer ${
                selectedProvider === 'openai' 
                  ? 'bg-white shadow-sm text-[#4F46E5]' 
                  : 'text-[#64748B] hover:text-slate-805'
              }`}
            >
              OpenAI
            </button>
            <button
              id="select-gemini-provider"
              onClick={() => setSelectedProvider('gemini')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-all btn-press cursor-pointer ${
                selectedProvider === 'gemini' 
                  ? 'bg-white shadow-sm text-[#4F46E5]' 
                  : 'text-[#64748B] hover:text-slate-805'
              }`}
            >
              Gemini
            </button>
          </div>

          {/* Secure key inputs */}
          <div className="relative w-64">
            {selectedProvider === 'openai' ? (
              <div id="openai-key-group" className="relative w-full">
                <input
                  type={showOpenaiKey ? 'text' : 'password'}
                  placeholder="Paste OpenAI API Key..."
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  className="w-full bg-[#F1F5F9] border-none rounded-lg pl-3 pr-9 py-1.5 text-xs font-mono focus:ring-2 focus:ring-[#4F46E5] placeholder:text-[#94A3B8] text-slate-800 transition-all focus:outline-none select-text"
                />
                <button
                  onClick={() => setShowOpenaiKey(!showOpenaiKey)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-slate-600 focus:outline-none cursor-pointer"
                  title={showOpenaiKey ? 'Hide key' : 'Show key'}
                >
                  {showOpenaiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            ) : (
              <div id="gemini-key-group" className="relative w-full">
                <input
                  type={showGeminiKey ? 'text' : 'password'}
                  placeholder="Paste Gemini API Key..."
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  className="w-full bg-[#F1F5F9] border-none rounded-lg pl-3 pr-9 py-1.5 text-xs font-mono focus:ring-2 focus:ring-[#4F46E5] placeholder:text-[#94A3B8] text-slate-800 transition-all focus:outline-none select-text"
                />
                <button
                  onClick={() => setShowGeminiKey(!showGeminiKey)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-slate-600 focus:outline-none cursor-pointer"
                  title={showGeminiKey ? 'Hide key' : 'Show key'}
                >
                  {showGeminiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            )}
          </div>

        </div>

      </header>

      {/* ==========================================
          THREE COLUMN CONTENT WORKSPACE (Full height flex-grow, non-scroll body)
         ========================================== */}
      <main className="flex-1 flex overflow-hidden min-h-0 bg-[#F8FAFF]">
        
        {/* =========================================================
            LEFT COLUMN: CONTROLLER PANEL, DISPATCH & AGENTS LIST (md:col-span-3 - 280px equivalent)
           ========================================================= */}
        <aside className="w-[280px] bg-white border-r border-[#E8EEFF] flex flex-col shrink-0 min-h-0 overflow-hidden">
          
          {/* Section 1: Deploy Form Module (fixed sizing) */}
          <div className="p-4 border-b border-[#E8EEFF] shrink-0 bg-white select-none">
            
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5 font-bold text-[10px] text-[#4F46E5] tracking-wider uppercase font-mono">
                <Sparkles className="w-3.5 h-3.5 text-[#4F46E5]" />
                <span>Deploy Research Node</span>
              </div>
              
              <button 
                type="button"
                onClick={applyRandomGoalForm}
                className="p-1 rounded bg-slate-50 border border-slate-100 hover:bg-slate-100 text-[#4F46E5] transition-all btn-press cursor-pointer flex items-center justify-center"
                title="Random Goal Idea"
              >
                <Dices className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quick Presets Section */}
            <div className="mb-3">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Preset Formulas</span>
              <div className="flex flex-wrap gap-1">
                {PRESET_GOALS.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className="text-[9px] px-1.5 py-0.5 border border-[#E8EEFF] rounded bg-slate-50 hover:bg-indigo-50/50 text-slate-600 hover:text-[#4F46E5] transition-all font-mono font-medium truncate max-w-[80px] cursor-pointer"
                    title={p.goal}
                  >
                    {p.name.split('-')[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* Deploy Form Elements */}
            <form onSubmit={deployAgent} className="space-y-3">
              
              {/* Node Name */}
              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Call Identifier</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={formName}
                    onKeyDown={handleKeyDown}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="E.g. Aristotle-Sync-101"
                    className="w-full bg-[#F8FAFF] border border-[#E8EEFF] rounded-lg pl-2.5 pr-8 py-1 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#4F46E5] focus:bg-white transition-all text-ellipsis select-text"
                  />
                  <button
                    type="button"
                    onClick={() => setFormName(generateRandomName())}
                    className="absolute right-1 px-1.5 py-0.5 top-1/2 -translate-y-1/2 rounded hover:bg-slate-100 text-indigo-500 hover:text-indigo-600 select-none cursor-pointer flex items-center justify-center"
                    title="Generate Random Identifier"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Goal parameters description Textarea */}
              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Scientific Goal / Objective</label>
                <textarea
                  required
                  rows={2}
                  value={formGoal}
                  onKeyDown={handleKeyDown}
                  onChange={(e) => setFormGoal(e.target.value)}
                  placeholder="Specify findings vector inquiry bounds..."
                  className="w-full bg-[#F8FAFF] border border-[#E8EEFF] rounded-lg px-2.5 py-1 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#4F46E5] focus:bg-white transition-all leading-normal resize-none font-sans select-text"
                />
              </div>

              {/* Model Select Instance */}
              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Sandbox Model</label>
                {selectedProvider === 'openai' ? (
                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="w-full bg-[#F8FAFF] border border-[#E8EEFF] rounded-lg px-2 py-1 text-[11px] text-slate-800 focus:outline-none focus:border-[#4F46E5] focus:bg-white transition-all font-mono"
                  >
                    <option value="gpt-4o">gpt-4o (Smart)</option>
                    <option value="gpt-4o-mini">gpt-4o-mini (Speedy)</option>
                    <option value="gpt-3.5-turbo">gpt-3.5-turbo (Legacy)</option>
                  </select>
                ) : (
                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="w-full bg-[#F8FAFF] border border-[#E8EEFF] rounded-lg px-2 py-1 text-[11px] text-slate-800 focus:outline-none focus:border-[#4F46E5] focus:bg-white transition-all font-mono"
                  >
                    <option value="gemini-2.0-flash">gemini-2.0-flash (New)</option>
                    <option value="gemini-1.5-pro">gemini-1.5-pro (Rich)</option>
                    <option value="gemini-1.5-flash">gemini-1.5-flash (Fast)</option>
                  </select>
                )}
              </div>

              {/* Assist hint */}
              <div className="text-[8px] text-slate-400 text-right leading-none select-none">
                Press <span className="font-mono bg-slate-50 px-1 border border-slate-100 rounded">⌘+Enter</span>
              </div>

              {/* Deploy Trigger Button */}
              <button
                type="submit"
                id="submit-deploy-form"
                className="w-full bg-[#4F46E5] text-white py-1.5 px-3 rounded-lg text-xs font-bold shadow-md shadow-indigo-100/50 hover:bg-indigo-750 hover:bg-opacity-90 transition-all flex items-center justify-center gap-1.5 btn-press cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Launch Agent</span>
              </button>

            </form>

          </div>

          {/* Section 2: Active Nodes List (scrollable) */}
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-white">
            
            <header className="px-4 pt-3 pb-2 border-b border-slate-50 shrink-0 bg-white flex items-center justify-between select-none">
              <h3 className="font-bold text-[10px] tracking-wider uppercase text-slate-500">
                Active Researchers
              </h3>
              <span className="bg-[#EEF2FF] text-[#4F46E5] text-[10px] font-mono font-bold px-1.5 py-0.25 rounded-md">
                {agents.length}
              </span>
            </header>

            {/* Scrollable Container */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
              
              {agents.length === 0 ? (
                /* Empty state */
                <div className="flex flex-col items-center justify-center py-6 px-4 text-center rounded-xl border border-dashed border-[#E8EEFF] bg-[#F8FAFF]/50 select-none">
                  <div className="relative w-12 h-12 mb-3 flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full border border-dashed border-indigo-200 animate-[spin_6s_linear_infinite]" />
                    <Cpu className="w-5 h-5 text-[#4F46E5]/60" />
                  </div>
                  <h4 className="text-xs font-bold text-slate-700 mb-0.5">Empty Grid</h4>
                  <p className="text-[10px] text-slate-400 max-w-[150px] leading-relaxed">
                    Deploy research nodes to populate the simulation network.
                  </p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {agents.map((agent) => {
                    const isRunning = agent.status === 'running';
                    
                    return (
                      <motion.div
                        key={agent.id}
                        layout
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.1 } }}
                        className={`p-3 rounded-lg border transition-all relative ${
                          isRunning 
                            ? 'border-indigo-100 bg-[#F8FAFF] shadow-[0_2px_8px_rgba(79,70,229,0.02)]' 
                            : 'border-[#E8EEFF] bg-white'
                        }`}
                      >
                        {/* Avatar card header metadata row */}
                        <div className="flex items-start justify-between gap-2 mb-2 select-none">
                          
                          <div className="flex items-center gap-2">
                            {/* Color Block Initial Block */}
                            <div className={`w-7 h-7 rounded-lg ${agent.color.bg} text-white font-bold text-xs flex items-center justify-center ring-2 ring-white shadow-sm shrink-0`}>
                              {agent.name.charAt(0).toUpperCase()}
                            </div>
                            
                            <div className="flex flex-col font-sans">
                              <span className="text-xs font-bold text-slate-800 tracking-tight block max-w-[110px] truncate leading-none">
                                {agent.name}
                              </span>
                              <span className="text-[8px] font-mono font-bold text-[#94A3B8] uppercase tracking-wide mt-1 leading-none">
                                {agent.model}
                              </span>
                            </div>
                          </div>

                          {/* Pulsing state visual badge */}
                          <div className="flex items-center gap-1 bg-white px-1.5 py-0.5 rounded-full border border-[#E8EEFF] shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
                            <span className={`w-1 h-1 rounded-full block ${isRunning ? 'bg-[#10B981] animate-pulse-active' : 'bg-slate-450 bg-slate-400'}`} />
                            <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wide">
                              {isRunning ? 'Run' : 'Idle'}
                            </span>
                          </div>

                        </div>

                        {/* Summary details italic text */}
                        <div className="bg-white/80 p-2 rounded-md border border-[#F0F4FF] select-text">
                          <p className="text-[10px] text-slate-500 leading-normal line-clamp-2 italic" title={agent.goal}>
                            "{agent.goal}"
                          </p>
                        </div>

                        {/* Interactive panel buttons and last history turn indicators */}
                        <div className="flex items-center justify-between gap-1 mt-2 pt-1.5 border-t border-[#E8EEFF]/40 select-none">
                          
                          <div className="flex items-center gap-1 text-[#94A3B8]">
                            <Clock className="w-3 h-3 text-slate-300" />
                            <span className="text-[8px] font-medium font-mono text-[#94A3B8]">
                              {agent.lastActive 
                                ? `Trn: ${new Date(agent.lastActive).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` 
                                : 'No history'}
                            </span>
                          </div>

                          {/* Trigger actions */}
                          <div className="flex items-center gap-1.5">
                            {isRunning ? (
                              <button
                                onClick={() => handlePauseAgent(agent.id)}
                                className="p-1 px-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-md text-[9px] font-bold flex items-center gap-0.5 transition-all btn-press cursor-pointer"
                                title="Pause Research Node"
                              >
                                <Pause className="w-2.5 h-2.5" />
                                <span>Pause</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => handleRunAgent(agent.id)}
                                className="p-1 px-2.5 bg-indigo-600 hover:bg-indigo-705 text-white rounded-md text-[9px] font-bold flex items-center gap-0.5 transition-all btn-press cursor-pointer"
                                title="Resume / Trigger Node Turn"
                              >
                                <Play className="w-2.5 h-2.5 fill-current" />
                                <span>Run</span>
                              </button>
                            )}

                            <button
                              onClick={() => handleDeleteAgent(agent.id)}
                              className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 border-none rounded-md transition-all cursor-pointer font-mono flex items-center justify-center animate-none shrink-0"
                              title="Delete Agent"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                        </div>

                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              )}

            </div>

          </div>

        </aside>

        {/* =========================================================
            CENTER PANEL: COALITION STREAM RESEARCH FEED
           ========================================================= */}
        <section className="flex-1 flex flex-col min-h-0 bg-white border-r border-[#E8EEFF] overflow-hidden font-sans">
          
          {/* Header toolbar Actions bar (fixed shrink-0) */}
          <header className="px-5 py-3 border-b border-[#E8EEFF] bg-white shrink-0 flex items-center justify-between gap-3 select-none">
            
            <div className="flex items-center gap-2">
              <span className="relative flex h-1.5 w-1.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#4F46E5] opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#4F46E5]" />
              </span>
              <h2 className="font-bold text-[10px] tracking-wider uppercase text-slate-800 leading-none">
                Simulation Discoveries Stream
              </h2>
            </div>

            {/* Feed Controls layout buttons */}
            <div className="flex items-center gap-1.5 font-sans">
              
              {/* Clear Stream Button */}
              {showClearConfirm ? (
                <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-red-100 animate-slide-up">
                  <span className="text-[9px] font-mono font-bold text-red-600 px-1">Reset?</span>
                  <button
                    onClick={clearEntireStream}
                    className="py-0.5 px-2 bg-red-600 hover:bg-red-700 text-white rounded text-[9px] font-bold transition-all cursor-pointer"
                  >
                    Yes
                  </button>
                  <button
                    onClick={() => setShowClearConfirm(false)}
                    className="py-0.5 px-2 bg-white border border-slate-200 text-slate-600 text-slate-550 rounded text-[9px] font-semibold hover:bg-slate-50 transition-all cursor-pointer"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowClearConfirm(true)}
                  disabled={feed.length === 0}
                  className="px-2 py-1 bg-white border border-[#E8EEFF] hover:bg-red-50 hover:text-red-600 hover:border-red-100 disabled:opacity-40 text-slate-500 rounded-md text-[10.5px] font-semibold flex items-center gap-1 transition-all cursor-pointer"
                  title="Clear chronological stream logs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}

              {/* Export Stream Log file */}
              <button
                onClick={exportFeed}
                disabled={feed.length === 0}
                className="px-2 py-1 bg-white border border-[#E8EEFF] hover:bg-indigo-50/70 hover:text-[#4F46E5] hover:border-indigo-150 disabled:opacity-40 text-slate-500 rounded-md text-[10.5px] font-semibold flex items-center gap-1 transition-all cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Export</span>
              </button>

            </div>

          </header>

          {/* Loop cooldown active indicator metrics (fixed shrink-0) */}
          {agents.some(a => a.status === 'running') && (
            <div className="bg-[#EEF2FF]/60 border-b border-[#E8EEFF]/80 px-4 py-2 flex items-center justify-between text-xs font-medium text-[#4F46E5] select-none animate-slide-up shrink-0">
              <div className="flex items-center gap-2">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#4F46E5]"></span>
                </span>
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wide">Sequential loop cycle run</span>
              </div>
              
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[9px] text-[#94A3B8] font-bold uppercase tracking-wider">
                  Next post:
                </span>
                <span className="bg-[#4F46E5] text-white font-mono rounded px-1.5 py-0.5 text-[10px] font-bold">
                  {cooldownLeft}s
                </span>
              </div>
            </div>
          )}

          {/* Posts Scroll Container (flex-grow overflow) */}
          <div className="flex-grow overflow-y-auto p-4 space-y-3 custom-scrollbar bg-[#F8FAFF]/50 pr-2">
            
            {feed.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 select-none my-auto">
                <div className="w-12 h-12 rounded-full bg-[#EEF2FF] flex items-center justify-center text-[#4F46E5] mb-3">
                  <Activity className="w-6 h-6 text-[#4F46E5]" />
                </div>
                <h3 className="text-xs font-bold text-slate-700 mb-0.5">Coalition Stream Silent</h3>
                <p className="text-[10px] text-slate-400 max-w-[220px] leading-relaxed mx-auto">
                  Activate a research node's "Run" state. Dispatched agents broadcast findings, links, and coalition plans in real-time.
                </p>
              </div>
            ) : (
                <div className="flex flex-col gap-3">
                  <AnimatePresence initial={false}>
                    {feed.map((post, idx) => {
                      return (
                        <motion.article
                          key={post.id}
                          initial={{ opacity: 0, x: -10, y: 10 }}
                          animate={{ opacity: 1, x: 0, y: 0 }}
                          transition={{ duration: 0.2, ease: 'easeOut' }}
                          className="bg-white border border-[#E8EEFF] rounded-xl p-3 flex flex-col gap-2.5 shadow-[0_2px_12px_rgba(79,70,229,0.01)] select-text font-sans"
                        >
                          {/* Banner Info Header */}
                          <div className="flex items-center justify-between gap-2 border-b border-slate-50 pb-1.5 select-none font-sans">
                            
                            <div className="flex items-center gap-1.5">
                              {/* Sphere color circle */}
                              <div className={`w-6 h-6 rounded-md ${post.agentColor?.bg || 'bg-slate-600'} text-white font-bold text-[10px] flex items-center justify-center shadow-inner shrink-0`}>
                                {post.agentName.charAt(0).toUpperCase()}
                              </div>
                              <div className="flex flex-col">
                                <span className="text-xs font-bold text-slate-800 tracking-tight leading-none">
                                  {post.agentName}
                                </span>
                                <span className="text-[8px] text-slate-400 font-bold uppercase tracking-wider mt-0.5 leading-none">
                                  Log #{idx + 1}
                                </span>
                              </div>
                            </div>

                            {/* Relative time indicator badge */}
                            <div className="flex items-center gap-1 text-[#94A3B8]">
                              <Clock className="w-3 h-3 text-slate-300" />
                              <span className="text-[9px] font-mono font-medium">{post.timestamp}</span>
                            </div>

                          </div>

                          {/* Scientific finding bullet section */}
                          <div className="flex flex-col gap-0.5 pl-2.5 border-l-2 border-[#4F46E5] bg-indigo-50/20 py-1.5 rounded-r-md">
                            <span className="text-[8.5px] font-bold text-[#4F46E5] uppercase tracking-widest block font-mono">
                              findings &amp; science vector
                            </span>
                            <p className="text-xs text-slate-700 leading-normal pt-0.5">
                              {post.finding}
                            </p>
                          </div>

                          {/* Inter-Agent message section */}
                          <div className="flex flex-col gap-0.5 pl-2.5 border-l-2 border-[#06B6D4] bg-[#22D3EE]/5 py-1.5 rounded-r-md">
                            <span className="text-[8.5px] font-bold text-cyan-600 uppercase tracking-widest block font-mono">
                              orbit coalition dispatch
                            </span>
                            <p className="text-xs text-slate-700 leading-normal italic pt-0.5 select-text">
                              "{post.message}"
                            </p>
                          </div>

                          {/* JSON parse warning notice, if fallback code ran */}
                          {post.rawResponse && (
                            <div className="bg-amber-50 border border-amber-100 p-2 rounded-lg flex items-start gap-1.5 select-none">
                              <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                              <div className="flex-1">
                                <span className="text-[8px] font-bold text-amber-700 tracking-wider tracking-widest uppercase block animate-none">Grammar Fallback Active</span>
                                <span className="text-[9px] text-amber-600 block leading-normal mt-0.5 animate-none">
                                  Response diverged from JSON contract. Raw response was parsed and salvaged.
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Next tactical intent bullet */}
                          <div className="flex items-center gap-1.5 pt-1.5 border-t border-slate-50 select-none">
                            <span className="text-[8px] bg-slate-105 bg-slate-100 text-slate-500 font-bold px-1 py-0.5 rounded uppercase tracking-wider font-mono">
                              Plan
                            </span>
                            <p className="text-[9.5px] text-slate-500 leading-tight italic truncate" title={post.next_intention}>
                              {post.next_intention}
                            </p>
                          </div>

                        </motion.article>
                      );
                    })}
                  </AnimatePresence>
                  
                  {/* Dynamic loader shimmer inside chronological stream if executing */}
                  {isExecuting && (
                    <div className="bg-white border border-[#E8EEFF] rounded-[16px] p-4 flex flex-col gap-3 animate-pulse opacity-85">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-50">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-200 animate-shimmer" />
                          <div className="flex flex-col gap-1.5">
                            <div className="h-3.5 w-24 bg-slate-200 rounded-[4px] animate-shimmer" />
                            <div className="h-2 w-12 bg-slate-100 rounded-[2px]" />
                          </div>
                        </div>
                        <div className="h-3 w-10 bg-slate-100 rounded" />
                      </div>
                      <div className="h-10 bg-slate-50 border-l-4 border-indigo-250 border-indigo-200 rounded" />
                      <div className="h-8 bg-slate-50 border-l-4 border-cyan-200 rounded" />
                    </div>
                  )}

                </div>
              )}
              
              <div ref={feedEndRef} />
            </div>

        </section>

        {/* =========================================================
            RIGHT PANEL: TERMINAL & RECENT REPORT SNAPSHOT
           ========================================================= */}
        <aside className="w-[325px] bg-[#0F172A] border-l border-[#1E293B] flex flex-col shrink-0 min-h-0 overflow-hidden font-sans">
          
          {/* Real-time Activity Terminal Screen Card (Top Split: h-[50%]) */}
          <div className="flex-[55] border-b border-[#1E293B] flex flex-col min-h-0 overflow-hidden bg-[#0F172A]">
            
            {/* Terminal Tab Bar */}
            <header className="bg-[#020617] border-b border-[#1E293B] px-4 py-2 flex items-center justify-between select-none">
              
              <div className="flex items-center gap-1.5 font-mono select-none">
                <Terminal className="w-3.5 h-3.5 text-[#10B981] animate-pulse" />
                <span className="text-[9px] text-[#94A3B8] font-bold tracking-widest uppercase">
                  Activity Feed Terminal
                </span>
              </div>

              {/* Loop interval configurations selectors inside header tab */}
              <div className="flex items-center gap-0.5 bg-[#0F172A]/80 border border-[#1E293B] p-0.5 rounded-lg select-none">
                <button
                  id="cycle-delay-3"
                  onClick={() => setCycleDelay(3)}
                  className={`px-1.5 py-0.5 rounded font-mono text-[8.5px] font-bold transition-all cursor-pointer ${
                    cycleDelay === 3 ? 'bg-[#4F46E5] text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="3s update interval"
                >
                  3s
                </button>
                <button
                  id="cycle-delay-6"
                  onClick={() => setCycleDelay(6)}
                  className={`px-1.5 py-0.5 rounded font-mono text-[8.5px] font-bold transition-all cursor-pointer ${
                    cycleDelay === 6 ? 'bg-[#4F46E5] text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="6s update interval"
                >
                  6s
                </button>
                <button
                  id="cycle-delay-12"
                  onClick={() => setCycleDelay(12)}
                  className={`px-1.5 py-0.5 rounded font-mono text-[8.5px] font-bold transition-all cursor-pointer ${
                    cycleDelay === 12 ? 'bg-[#4F46E5] text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="12s update interval"
                >
                  12s
                </button>
              </div>

            </header>

            {/* Logs List Screen */}
            <div className="p-3.5 flex-grow overflow-y-auto custom-scrollbar font-mono text-[10px] space-y-1.5 bg-[#0F172A] pr-2 select-text selection:bg-[#10B981]/30">
              
              {logs.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-[#10B981]/30 p-4 select-none">
                  <Terminal className="w-5 h-5 text-slate-800 mb-1.5" />
                  <p className="text-[10px] leading-relaxed">System offline</p>
                  <span className="inline-block w-1 h-2.5 bg-[#10B981]/25 animate-blink mt-1" />
                </div>
              ) : (
                <div className="space-y-1.5">
                  {logs.map((log) => {
                    const isError = log.type === 'error';
                    const isWarn = log.type === 'warn';
                    const isSuccess = log.type === 'success';

                    let rowColor = 'text-[#10B981]/90';
                    if (isError) rowColor = 'text-red-400';
                    else if (isWarn) rowColor = 'text-amber-400';
                    else if (isSuccess) rowColor = 'text-emerald-400 font-semibold';

                    return (
                      <div key={log.id} className={`${rowColor} leading-normal break-words whitespace-pre-wrap select-text`}>
                        <span className="text-[#475569]/85 pr-1 font-light tracking-tighter">[{log.timestamp}]</span>
                        <span className="text-[#818CF8] font-bold mr-1 px-1 py-px bg-[#1E293B]/60 rounded border border-[#334155]/20 select-none">
                          {log.tag}
                        </span>
                        <span>{log.text}</span>
                      </div>
                    );
                  })}

                  {/* Blinking block typing cursor inside live log bottom */}
                  {isExecuting && (
                    <div className="text-[#10B981]/95 leading-normal flex items-center select-none animated-cursor">
                      <span className="text-[#475569]/85 pr-1 font-light tracking-tighter select-none">
                        [{new Date().toLocaleTimeString([], { hour12: false })}]
                      </span>
                      <span className="text-[#818CF8] font-bold mr-1 px-1 py-px bg-[#1E293B]/60 rounded border border-[#334155]/20 select-none">
                        SYS
                      </span>
                      <span className="italic text-emerald-400/80">Model buffer feed active...</span>
                      <span className="inline-block w-1.5 h-3 bg-[#10B981] animate-blink ml-1" />
                    </div>
                  )}

                </div>
              )}

              <div ref={terminalEndRef} />
            </div>

          </div>

          {/* Research Outcome Panel (Latest Report Snapshot) (Bottom Split: h-[45%]) */}
          <div className="flex-[45] flex flex-col min-h-0 overflow-hidden bg-[#0A0F1D]">
            
            <header className="bg-[#020617] border-b border-[#1E293B] px-4 py-2 flex items-center justify-between shrink-0 select-none font-mono">
              <div className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#4F46E5]" />
                <span className="text-[9px] text-[#94A3B8] font-bold tracking-widest uppercase">
                  Latest Research Report
                </span>
              </div>
            </header>

            <div className="flex-grow overflow-y-auto p-4 custom-scrollbar bg-[#0A0F1D] pr-2 select-text text-slate-300">
              
              {latestPost ? (
                <div className="space-y-3.5 animate-slide-up">
                  
                  {/* Meta details header line */}
                  <div className="flex items-center justify-between gap-2 border-b border-[#1E293B] pb-1.5 select-none text-[10px]">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full block ${latestPost.agentColor?.bg || 'bg-[#4F46E5]'}`} />
                      <span className="font-bold text-slate-200">{latestPost.agentName}</span>
                    </div>
                    <span className="text-[8px] font-mono text-[#94A3B8] uppercase bg-[#1E293B] px-1 rounded-sm select-none">
                      Snapshot Active
                    </span>
                  </div>

                  {/* Scope: Findings Highlight */}
                  <div className="bg-[#111827]/80 border border-[#1E293B] p-3 rounded-lg flex flex-col gap-1 select-text">
                    <span className="text-[8px] font-bold text-[#818CF8] uppercase tracking-wider block font-mono select-none">
                      findings summary
                    </span>
                    <p className="text-[11px] text-[#CBD5E1] leading-relaxed">
                      {latestPost.finding}
                    </p>
                  </div>

                  {/* Scope: direct messages panel */}
                  <div className="bg-[#111827]/50 border border-[#1E293B] p-3 rounded-lg flex flex-col gap-1 select-text">
                    <span className="text-[8px] font-bold text-[#06B6D4] uppercase tracking-wider block font-mono select-none">
                      outgoing broadcast
                    </span>
                    <p className="text-[11px] text-cyan-100/90 italic leading-relaxed">
                      "{latestPost.message}"
                    </p>
                  </div>

                  {/* Footer intentions details */}
                  <div className="flex items-center gap-1.5 mt-1 select-none text-[10px]">
                    <span className="text-[8px] font-bold text-slate-500 tracking-wider uppercase font-mono block shrink-0">
                      Next Step:
                    </span>
                    <span className="text-[#94A3B8] italic block truncate" title={latestPost.next_intention}>
                      {latestPost.next_intention}
                    </span>
                  </div>

                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-4 border border-dashed border-[#1E293B] bg-slate-900/10 rounded-xl select-none">
                  <Layers className="w-6 h-6 text-slate-700 mb-1.5" />
                  <p className="text-[10px] text-slate-500 font-medium max-w-[180px] leading-normal">
                    Spawn nodes inside simulation to assemble live outcome snapshots.
                  </p>
                </div>
              )}

            </div>

          </div>

        </aside>

      </main>

      {/* ==========================================
          FOOTER COMPACT STATUS BAR (fixed h-8)
         ========================================== */}
      <footer className="h-8 bg-white border-t border-[#E8EEFF] px-5 flex items-center justify-between select-none shrink-0 font-mono text-[9px] text-slate-400">
        <div>
          Collective Core: <span className="font-sans font-bold text-[#4F46E5]">ORBIT</span> Active Frame
        </div>
        <div>
          Platform Status: Online • UTC {new Date().toISOString().split('T')[0]}
        </div>
      </footer>

    </div>
  );
}
