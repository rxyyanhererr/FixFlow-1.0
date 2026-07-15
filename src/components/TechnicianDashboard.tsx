import React, { useState } from 'react';
import { 
  ClipboardCheck, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  Play, 
  MapPin, 
  User, 
  Calendar,
  LogOut,
  Sparkles,
  Search,
  Wrench,
  DollarSign,
  PenTool,
  ArrowRight,
  Info,
  History,
  CheckCircle2,
  MessageSquare
} from 'lucide-react';
import { UserAccount, Issue, ChatMessage } from '../types';
import { THEME_MAP } from '../theme';
import { motion, AnimatePresence } from 'motion/react';

interface TechnicianDashboardProps {
  currentUser: UserAccount;
  issues: Issue[];
  onStartJob: (id: string) => void;
  onResolveJob: (id: string, notes: string, parts: string, cost: number) => void;
  onLogout: () => void;
  logo?: string;
  themeColor?: string;
  chatMessages?: ChatMessage[];
  onSendChatMessage?: (ticketId: string, message: string) => void;
}

export default function TechnicianDashboard({
  currentUser,
  issues,
  onStartJob,
  onResolveJob,
  onLogout,
  logo,
  themeColor = 'emerald',
  chatMessages = [],
  onSendChatMessage
}: TechnicianDashboardProps) {
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [activeMode, setActiveMode] = useState<'jobs' | 'support'>('jobs');
  const [supportAssetId, setSupportAssetId] = useState<string>('');
  const [supportChatText, setSupportChatText] = useState('');
  const themeConfig = THEME_MAP[themeColor] || THEME_MAP.emerald;
  const [leftTab, setLeftTab] = useState<'backlog' | 'completed'>('backlog');
  const [chatInputText, setChatInputText] = useState('');
  
  // Resolution form inputs
  const [notes, setNotes] = useState('');
  const [parts, setParts] = useState('');
  const [cost, setCost] = useState<number>(0);
  const [formError, setFormError] = useState('');

  // Technician see ONLY assigned issues
  const myIssues = issues.filter(issue => issue.assignedToStaffId === currentUser.id);
  
  // Filtered lists based on left tab selection
  const backlogIssues = myIssues.filter(j => j.status !== 'Resolved');
  const completedIssues = myIssues.filter(j => j.status === 'Resolved');
  
  // Stats calculations
  const totalAssigned = myIssues.length;
  const pendingJobs = myIssues.filter(j => j.status === 'Assigned').length;
  const underRepairJobs = myIssues.filter(j => j.status === 'Under Repair').length;
  const completedJobs = myIssues.filter(j => j.status === 'Resolved').length;

  const handleStartRepair = (issueId: string) => {
    onStartJob(issueId);
    // Refresh selected issue if open
    if (selectedIssue && selectedIssue.id === issueId) {
      setSelectedIssue(prev => prev ? { ...prev, status: 'Under Repair' } : null);
    }
  };

  const handleResolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!notes.trim()) {
      setFormError('Inspection/Maintenance notes are mandatory before resolving this issue!');
      return;
    }

    if (!selectedIssue) return;

    onResolveJob(selectedIssue.id, notes, parts, cost);
    
    // Clear inputs and close details modal/view
    setNotes('');
    setParts('');
    setCost(0);
    setSelectedIssue(null);
  };

  const getPriorityColor = (priority: Issue['priority']) => {
    switch (priority) {
      case 'Low': return 'bg-neutral-900 text-neutral-300 border border-neutral-800';
      case 'Medium': return 'bg-yellow-950/40 text-yellow-500 border border-yellow-900/20';
      case 'High': return 'bg-amber-950/50 text-amber-500 border border-amber-900/30';
      case 'Urgent': return 'bg-red-950/60 text-red-400 border border-red-900/40';
    }
  };

  // Find other history for the same asset inside the company context
  const getAssetHistory = (assetId: string, currentIssueId: string) => {
    return issues.filter(issue => issue.assetId === assetId && issue.id !== currentIssueId);
  };

  const activeIssuesList = leftTab === 'backlog' ? backlogIssues : completedIssues;

  return (
    <div className="min-h-screen bg-transparent text-white flex flex-col font-sans relative overflow-x-hidden">
      {/* Background Video Wrapper */}
      <div className="fixed inset-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover opacity-50 scale-[1.01]"
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
        >
          <source src="/technicianL.mp4" type="video/mp4" />
        </video>
        {/* Glass overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/85 via-slate-950/75 to-black/85 backdrop-blur-[0.5px]"></div>
      </div>

      {/* Technician Portal Top Bar - Black/White Premium */}
      <header className="bg-white/[0.02] border-b border-white/[0.08] backdrop-blur-xl px-6 py-4 flex items-center justify-between shadow-[0_4px_30px_rgba(0,0,0,0.5)] relative z-20 transition-all duration-300 hover:border-blue-500/25">
        <div className="flex items-center gap-3">
          <div className={`h-10 w-10 rounded-xl ${logo ? 'bg-black/40' : 'bg-white'} flex items-center justify-center overflow-hidden shadow-[0_0_15px_rgba(59,130,246,0.15)] border border-white/[0.08]`}>
            {logo ? (
              <img src={logo} alt="Logo" className="h-full w-full object-contain" referrerPolicy="no-referrer" />
            ) : (
              <Wrench className="h-5 w-5 text-black" />
            )}
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
              FixFlow <span className="text-[10px] bg-white/[0.04] text-neutral-300 px-2 py-0.5 rounded-full border border-white/[0.08] font-normal">Technician Console</span>
            </h1>
            <p className="text-xs text-neutral-400">Technician: <strong className="text-neutral-200">{currentUser.name}</strong></p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden md:block">
            <div className="text-sm font-bold text-neutral-200">{currentUser.name}</div>
            <div className="text-xs text-yellow-500 font-mono font-bold">{currentUser.designation || 'Technician'}</div>
          </div>

          {/* Work / Support High-tech Toggle Mode */}
          <div className="flex items-center bg-black/40 border border-white/[0.08] p-1 rounded-xl gap-1">
            <button
              onClick={() => setActiveMode('jobs')}
              type="button"
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeMode === 'jobs'
                  ? 'bg-yellow-500 text-black shadow-[0_0_12px_rgba(234,179,8,0.25)] font-extrabold'
                  : 'text-neutral-400 hover:text-white hover:bg-white/[0.02]'
              }`}
            >
              🔧 Jobs
            </button>
            <button
              onClick={() => setActiveMode('support')}
              type="button"
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeMode === 'support'
                  ? 'bg-indigo-600 text-white shadow-[0_0_12px_rgba(99,102,241,0.25)] font-extrabold'
                  : 'text-neutral-400 hover:text-white hover:bg-white/[0.02]'
              }`}
            >
              💬 Support Chat
            </button>
          </div>

          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onLogout}
            className="flex items-center gap-2 bg-red-950/25 hover:bg-red-950/45 hover:text-red-300 text-neutral-300 px-4 py-2 rounded-xl border border-red-900/30 hover:border-red-500/40 transition-all text-xs font-bold uppercase tracking-wider cursor-pointer shadow-lg shadow-black/40 font-sans"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </motion.button>
        </div>
      </header>

      {/* Stats Cards Section - Premium Black/White Grid */}
      <div className="bg-white/[0.01] border-b border-white/[0.06] backdrop-blur-md p-6 relative z-10">
        <div className="max-w-7xl mx-auto w-full grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white/[0.02] border border-white/[0.08] rounded-2xl p-4 backdrop-blur-md shadow-[0_4px_20px_rgba(0,0,0,0.3)] space-y-1">
            <span className="text-[10px] text-neutral-400 font-bold uppercase block tracking-wider">Total Assigned</span>
            <div className="text-2xl font-black text-white font-mono">{totalAssigned}</div>
          </div>
          <div className="bg-white/[0.02] border border-white/[0.08] rounded-2xl p-4 backdrop-blur-md shadow-[0_4px_20px_rgba(0,0,0,0.3)] space-y-1">
            <span className="text-[10px] text-yellow-500 font-bold uppercase block tracking-wider">Pending</span>
            <div className="text-2xl font-black text-yellow-500 font-mono">{pendingJobs}</div>
          </div>
          <div className="bg-white/[0.02] border border-white/[0.08] rounded-2xl p-4 backdrop-blur-md shadow-[0_4px_20px_rgba(0,0,0,0.3)] space-y-1">
            <span className="text-[10px] text-amber-500 font-bold uppercase block tracking-wider">Under Repair</span>
            <div className="text-2xl font-black text-amber-500 font-mono">{underRepairJobs}</div>
          </div>
          <div className="bg-white/[0.02] border border-white/[0.08] rounded-2xl p-4 backdrop-blur-md shadow-[0_4px_20px_rgba(0,0,0,0.3)] space-y-1">
            <span className="text-[10px] text-green-500 font-bold uppercase block tracking-wider">Completed</span>
            <div className="text-2xl font-black text-green-500 font-mono">{completedJobs}</div>
          </div>
        </div>
      </div>

      {/* Content Layout */}
      {activeMode === 'support' ? (
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex-1 max-w-7xl mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10"
        >
          {/* Left Column: Assigned Asset Selector */}
          <div className="lg:col-span-4 bg-[#121214] border border-neutral-800 p-5 rounded-2xl space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-yellow-500 flex items-center gap-2">
              <Wrench className="h-4 w-4" />
              <span>Assigned Repair Assets</span>
            </h3>
            <p className="text-xs text-neutral-400 leading-relaxed font-medium text-left">
              Select any asset currently in your maintenance queue to tag it onto your Direct Admin Support Chat.
            </p>
            <div className="space-y-2 text-left">
              {(() => {
                const repairingAssets = Array.from(
                  new Map(
                    myIssues.map(issue => [
                      issue.assetId,
                      { id: issue.assetId, name: issue.assetName }
                    ])
                  ).values()
                );

                if (repairingAssets.length > 0) {
                  return repairingAssets.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => {
                        setSupportAssetId(asset.id);
                        setSupportChatText(prev => prev ? prev : `Regarding repair asset ${asset.name} (${asset.id}): `);
                      }}
                      className={`w-full p-3 rounded-xl border text-left transition-all duration-300 cursor-pointer ${
                        supportAssetId === asset.id
                          ? 'bg-yellow-500/10 border-yellow-500/50 shadow-[0_0_15px_rgba(234,179,8,0.15)] text-white'
                          : 'bg-black/30 border-white/[0.05] text-neutral-400 hover:bg-white/[0.02] hover:text-white'
                      }`}
                    >
                      <div className="font-bold text-xs">{asset.name}</div>
                      <div className="text-[10px] font-mono text-neutral-500 mt-0.5">{asset.id}</div>
                    </button>
                  ));
                } else {
                  return (
                    <div className="text-xs text-neutral-500 italic p-3 border border-white/[0.05] rounded-xl text-center font-medium">
                      No repair jobs currently assigned.
                    </div>
                  );
                }
              })()}
            </div>
          </div>

          {/* Right Column: Direct Chat Area with Company Admin */}
          <div className="lg:col-span-8 bg-[#121214] border border-neutral-800 p-6 rounded-2xl flex flex-col h-[500px]">
            <div className="pb-3 border-b border-neutral-850 flex items-center justify-between">
              <div className="text-left">
                <div className="text-xs font-black text-white uppercase tracking-wider">IT Admin Support Messenger</div>
                <span className="text-[10px] text-yellow-500 flex items-center gap-1 mt-0.5 font-bold">
                  <span className="h-2.5 w-2.5 rounded-full bg-yellow-500 animate-pulse inline-block"></span>
                  ADMINISTRATOR SUPPORT PANEL ONLINE
                </span>
              </div>
              {supportAssetId && (
                <div className="bg-yellow-500/15 border border-yellow-500/30 text-yellow-500 text-[10px] px-2.5 py-1 rounded-lg font-mono font-bold">
                  TAGGED ASSET: {supportAssetId}
                </div>
              )}
            </div>

            {/* Chat Messages Stream */}
            <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1 text-xs flex flex-col min-h-0">
              {chatMessages.filter(msg => msg.ticketId === `support_${currentUser.id}`).length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center space-y-2 opacity-60">
                  <MessageSquare className="h-8 w-8 text-neutral-500 animate-pulse" />
                  <p className="text-xs text-neutral-450 font-bold max-w-sm">No prior support logs. Type a message below to connect with your corporate IT administrator.</p>
                </div>
              ) : (
                chatMessages.filter(msg => msg.ticketId === `support_${currentUser.id}`).map((msg) => {
                  const isMe = msg.senderId === currentUser.id;
                  return (
                    <div
                      key={msg.id}
                      className={`p-3 rounded-2xl max-w-[75%] border text-left transition-all duration-300 ${
                        isMe
                          ? 'bg-yellow-500/10 border-yellow-500/25 text-white self-end shadow-[0_4px_12px_rgba(234,179,8,0.15)]'
                          : 'bg-black/40 border-white/[0.05] text-slate-200 self-start'
                      }`}
                    >
                      <div className="font-bold text-[9px] opacity-75 mb-0.5 font-mono">
                        {msg.senderName} ({msg.senderRole.replace('_', ' ').toUpperCase()})
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                      <div className="text-[8px] opacity-40 mt-1 font-mono text-right">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Support Message Input */}
            <div className="pt-4 border-t border-neutral-850 flex gap-2">
              <input
                type="text"
                placeholder="Type your priority query to IT admin..."
                value={supportChatText}
                onChange={(e) => setSupportChatText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && supportChatText.trim() && onSendChatMessage) {
                    onSendChatMessage(`support_${currentUser.id}`, supportChatText);
                    setSupportChatText('');
                  }
                }}
                className="flex-1 bg-[#18181b] border border-neutral-800 hover:border-neutral-700 focus:border-yellow-500 text-white rounded-xl px-4 py-3 text-xs focus:outline-none transition-all duration-300 font-sans"
              />
              <button
                type="button"
                onClick={() => {
                  if (supportChatText.trim() && onSendChatMessage) {
                    onSendChatMessage(`support_${currentUser.id}`, supportChatText);
                    setSupportChatText('');
                  }
                }}
                className="bg-yellow-500 hover:bg-yellow-400 text-black font-black px-6 rounded-xl text-xs transition-all duration-300 uppercase tracking-widest cursor-pointer font-sans"
              >
                Send
              </button>
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex-1 max-w-7xl mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10"
        >
        
        {/* Left Column: Assigned Job List with Tab Toggle */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Segmented Tab selector for backlog vs completed */}
          <div className="grid grid-cols-2 gap-1 bg-neutral-950 p-1 rounded-xl border border-neutral-850">
            <button
              onClick={() => setLeftTab('backlog')}
              className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                leftTab === 'backlog' 
                  ? 'bg-neutral-800 text-white shadow' 
                  : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              Active Backlog ({backlogIssues.length})
            </button>
            <button
              onClick={() => setLeftTab('completed')}
              className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                leftTab === 'completed' 
                  ? 'bg-neutral-800 text-white shadow' 
                  : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              My Completed ({completedIssues.length})
            </button>
          </div>

          <h2 className="text-xs font-black text-neutral-400 uppercase tracking-widest flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-yellow-500" />
            {leftTab === 'backlog' ? 'Active Work Requests' : 'Your Resolved Repair Logs'}
          </h2>

          {activeIssuesList.length === 0 ? (
            <div className="bg-[#121214] border border-neutral-800 rounded-xl p-12 text-center">
              <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-3" />
              <p className="text-neutral-300 font-bold">No jobs in this folder!</p>
              <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
                {leftTab === 'backlog' 
                  ? 'Hooray! No pending maintenance requests assigned to your queue at this moment.' 
                  : 'No solved incident reports found in your completion archive.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeIssuesList.map(issue => {
                const isSelected = selectedIssue?.id === issue.id;
                const pastHistoryCount = getAssetHistory(issue.assetId, issue.id).length;
                return (
                  <div
                    key={issue.id}
                    onClick={() => { setSelectedIssue(issue); setNotes(''); setParts(''); setCost(0); setFormError(''); }}
                    className={`bg-[#121214] border rounded-xl p-4 hover:border-neutral-700 transition-all cursor-pointer text-left space-y-3 ${
                      isSelected ? 'border-white ring-1 ring-white/20 bg-[#17171a]' : 'border-neutral-800'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-mono font-bold text-neutral-500 uppercase">{issue.id}</span>
                          {pastHistoryCount > 0 && (
                            <span className="bg-yellow-950/60 text-yellow-400 border border-yellow-900/40 text-[8px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider animate-pulse">
                              ⚠️ RE-ISSUED
                            </span>
                          )}
                        </div>
                        <h3 className="font-extrabold text-neutral-100 text-sm line-clamp-1">{issue.problem}</h3>
                      </div>
                      <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${getPriorityColor(issue.priority)}`}>
                        {issue.priority}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs text-neutral-400 bg-black/60 px-3 py-1.5 rounded-lg border border-neutral-850/40">
                      <span className="font-semibold text-neutral-300 font-mono">{issue.assetName}</span>
                      <span>{issue.timeOfDay}</span>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-neutral-900 text-[10px] uppercase font-bold tracking-wider">
                      <span className="text-neutral-500">Status State:</span>
                      {issue.status === 'Assigned' && (
                        <span className="text-yellow-500 flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> Assigned
                        </span>
                      )}
                      {issue.status === 'Under Repair' && (
                        <span className="text-amber-500 flex items-center gap-1 animate-pulse">
                          <Play className="h-3.5 w-3.5" /> Under Repair
                        </span>
                      )}
                      {issue.status === 'Resolved' && (
                        <span className="text-green-500 flex items-center gap-1">
                          <CheckCircle className="h-3.5 w-3.5" /> Resolved
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Selected Job Action Workspace */}
        <div className="lg:col-span-7">
          {selectedIssue ? (
            <div className="bg-[#121214] border border-neutral-800 rounded-xl p-6 space-y-6">
              
              {/* Job Specs Header */}
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 pb-4 border-b border-neutral-850">
                <div className="space-y-1 text-left">
                  <span className="text-[10px] font-mono text-yellow-500 uppercase font-extrabold block">TICKET LOG: {selectedIssue.id} • {selectedIssue.assetId}</span>
                  <h2 className="text-xl font-black text-white">{selectedIssue.problem}</h2>
                  <p className="text-xs text-neutral-400">Reported By Employee: <strong className="text-neutral-200">{selectedIssue.reportedByUserName}</strong></p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span className={`text-xs font-bold uppercase px-3 py-1 rounded ${getPriorityColor(selectedIssue.priority)}`}>
                    {selectedIssue.priority} Priority
                  </span>
                </div>
              </div>

              {/* SPECIFIC RE-ISSUE MAINTENANCE HISTORY HIGHLIGHT */}
              {(() => {
                const sameAssetPriorHistory = getAssetHistory(selectedIssue.assetId, selectedIssue.id);
                if (sameAssetPriorHistory.length > 0) {
                  return (
                    <div className="bg-yellow-950/20 border border-yellow-900/50 p-4 rounded-xl text-left space-y-3">
                      <div className="flex items-center gap-2 text-yellow-400">
                        <AlertTriangle className="h-4 w-4 animate-bounce flex-shrink-0" />
                        <h3 className="text-xs font-extrabold uppercase tracking-wider">
                          SAME ASSET MAINTENANCE HISTORY DETECTED ({sameAssetPriorHistory.length} Prior Log)
                        </h3>
                      </div>
                      <p className="text-[11px] text-neutral-400 leading-relaxed">
                        This specific asset ({selectedIssue.assetName}) has been reported or repaired previously. Review historical insights below to diagnose recurring flaws.
                      </p>
                      
                      <div className="space-y-2 max-h-48 overflow-y-auto pt-1 pr-1">
                        {sameAssetPriorHistory.map((histIssue) => (
                          <div key={histIssue.id} className="bg-black/40 border border-neutral-850 p-2.5 rounded text-xs space-y-1.5">
                            <div className="flex justify-between text-[10px] font-mono">
                              <span className="text-neutral-400">ID: {histIssue.id} • {histIssue.status}</span>
                              <span className="text-neutral-500 font-semibold">{histIssue.history[0]?.date || 'Prior date'}</span>
                            </div>
                            <p className="font-extrabold text-neutral-200">{histIssue.problem}</p>
                            {histIssue.inspectionNotes && (
                              <p className="text-[11px] text-neutral-400 bg-black/60 p-1.5 rounded border border-neutral-900">
                                <span className="text-yellow-500 font-bold">Findings:</span> {histIssue.inspectionNotes}
                              </p>
                            )}
                            {histIssue.partsUsed && (
                              <p className="text-[10px] text-neutral-500">
                                Replaced: <span className="text-neutral-300 font-medium">{histIssue.partsUsed}</span>
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }
                return null;
              })()}

              {/* Description and metadata */}
              <div className="bg-black border border-neutral-850 p-4 rounded-lg space-y-3 text-xs text-left">
                <div>
                  <span className="text-neutral-500 block uppercase font-bold text-[9px] tracking-wider mb-0.5">Asset Details</span>
                  <p className="text-neutral-200 font-bold text-sm font-mono">{selectedIssue.assetName} ({selectedIssue.assetId})</p>
                </div>

                <div>
                  <span className="text-neutral-500 block uppercase font-bold text-[9px] tracking-wider mb-0.5">Original Complaint Description</span>
                  <p className="text-neutral-300 italic font-medium leading-relaxed">"{selectedIssue.rawComplaint}"</p>
                </div>

                {selectedIssue.adminMessage && (
                  <div className="pt-2 border-t border-neutral-900">
                    <span className="text-yellow-500 block uppercase font-bold text-[9px] tracking-wider mb-0.5">Instruction from Administrator</span>
                    <p className="text-slate-300">"{selectedIssue.adminMessage}"</p>
                  </div>
                )}
              </div>

              {/* Start Repair Button or Maintenance Resolution Form */}
              {selectedIssue.status === 'Assigned' && (
                <div className="bg-black border border-neutral-800 p-5 rounded-lg space-y-3 text-center">
                  <AlertTriangle className="mx-auto h-8 w-8 text-yellow-500" />
                  <div className="space-y-1">
                    <h3 className="font-bold text-white text-sm">Repair Job is currently Pending</h3>
                    <p className="text-xs text-neutral-400 max-w-md mx-auto">Click Start Inspection to alert the company admin and reporting employee that you are actively investigating the issue.</p>
                  </div>
                  <button
                    onClick={() => handleStartRepair(selectedIssue.id)}
                    className="flex items-center justify-center gap-2 bg-yellow-500 hover:bg-yellow-400 text-black font-extrabold px-6 py-2.5 rounded-lg text-xs w-full cursor-pointer transition-colors"
                  >
                    <Play className="h-4 w-4" />
                    [ Start Repair Work ]
                  </button>
                </div>
              )}

              {selectedIssue.status === 'Under Repair' && (
                <form onSubmit={handleResolveSubmit} className="space-y-4 text-left">
                  <div className="flex items-center gap-2 text-yellow-500 bg-yellow-950/20 border border-yellow-900/40 p-3 rounded-lg text-xs">
                    <Play className="h-4 w-4 animate-pulse flex-shrink-0" />
                    <span>You are actively repairing this device. Fill the maintenance details below to resolve the ticket.</span>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-bold text-neutral-300 block mb-1">
                        Inspection Findings & Repair Action <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        value={notes}
                        onChange={e => setNotes(e.target.value)}
                        placeholder="Detail findings and precise action taken to repair..."
                        rows={4}
                        className="w-full bg-black border border-neutral-800 rounded-lg px-3 py-2 text-xs text-neutral-100 focus:outline-none focus:border-yellow-500 resize-none font-medium"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold text-neutral-300 block mb-1">Parts Replaced / Materials Used</label>
                        <input
                          type="text"
                          value={parts}
                          onChange={e => setParts(e.target.value)}
                          placeholder="e.g. Compressor Fan, Fuse"
                          className="w-full bg-black border border-neutral-800 rounded-lg px-3 py-2 text-xs text-neutral-100 focus:outline-none focus:border-yellow-500"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-neutral-300 block mb-1">Total Repair Cost (PKR)</label>
                        <input
                          type="number"
                          value={cost}
                          onChange={e => setCost(Number(e.target.value))}
                          placeholder="0"
                          min={0}
                          className="w-full bg-black border border-neutral-800 rounded-lg px-3 py-2 text-xs text-neutral-100 focus:outline-none focus:border-yellow-500 font-mono"
                        />
                      </div>
                    </div>

                    {formError && (
                      <p className="text-red-400 text-xs font-bold">{formError}</p>
                    )}

                    <div className="pt-2 border-t border-neutral-850 flex justify-end">
                      <button
                        type="submit"
                        className="bg-green-500 hover:bg-green-400 text-black font-extrabold px-6 py-2.5 rounded-lg text-xs cursor-pointer shadow-md"
                      >
                        [ Mark Resolved & Operational ]
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {selectedIssue.status === 'Resolved' && (
                <div className="bg-green-950/20 border border-green-900/40 p-6 rounded-lg text-center space-y-3 text-left">
                  <div className="text-center space-y-2">
                    <CheckCircle2 className="mx-auto h-12 w-12 text-green-500" />
                    <h3 className="font-black text-white text-base">Job Resolved</h3>
                    <p className="text-xs text-neutral-400 max-w-sm mx-auto">The device has been certified. Admin and Employee logs are synchronized.</p>
                  </div>

                  <div className="pt-4 border-t border-neutral-850/80 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-black/40 p-4 rounded-lg">
                    <div>
                      <span className="text-neutral-500 block uppercase font-bold text-[9px] tracking-wider mb-0.5">Notes Recorded</span>
                      <p className="text-neutral-200 font-semibold">{selectedIssue.inspectionNotes}</p>
                    </div>
                    <div>
                      <span className="text-neutral-500 block uppercase font-bold text-[9px] tracking-wider mb-0.5">Parts Replaced</span>
                      <p className="text-neutral-200 font-semibold">{selectedIssue.partsUsed || 'None'}</p>
                    </div>
                    <div>
                      <span className="text-neutral-500 block uppercase font-bold text-[9px] tracking-wider mb-0.5">Financial Cost</span>
                      <p className="text-green-500 font-black font-mono">PKR {selectedIssue.repairCost?.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Ticket Chat Section */}
              <div className="pt-4 border-t border-neutral-850 text-left space-y-3">
                <h4 className="text-[10px] font-bold text-yellow-500 uppercase tracking-wider flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Live Ticket Chatroom
                </h4>

                <div className="bg-black/60 p-4 rounded-xl border border-neutral-850 space-y-3">
                  {/* Messages area */}
                  <div className="max-h-48 overflow-y-auto space-y-2 pr-1 text-xs flex flex-col">
                    {chatMessages.filter(msg => msg.ticketId === selectedIssue.id).length === 0 ? (
                      <p className="text-neutral-500 italic py-2 text-center text-[11px]">No messages yet. Ask admin/employee about progress or access here!</p>
                    ) : (
                      chatMessages.filter(msg => msg.ticketId === selectedIssue.id).map((msg) => {
                        const isMe = msg.senderId === currentUser.id;
                        return (
                          <div 
                            key={msg.id} 
                            className={`p-2 rounded-lg max-w-[85%] text-[11px] ${
                              isMe 
                                ? 'bg-yellow-600 text-black font-semibold self-end text-right' 
                                : 'bg-[#18181b] text-neutral-200 self-start text-left border border-neutral-800'
                            }`}
                          >
                            <div className="font-bold text-[9px] opacity-75 mb-0.5">
                              {msg.senderName} ({msg.senderRole.replace('_', ' ').toUpperCase()})
                            </div>
                            <p className="whitespace-pre-wrap">{msg.message}</p>
                            <div className="text-[8px] opacity-50 mt-1">
                              {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Message Input form */}
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      placeholder="Type a message to employee or admin..."
                      value={chatInputText}
                      onChange={(e) => setChatInputText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && chatInputText.trim() && onSendChatMessage) {
                          onSendChatMessage(selectedIssue.id, chatInputText);
                          setChatInputText('');
                        }
                      }}
                      className="flex-1 bg-[#18181b] border border-neutral-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-yellow-500"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (chatInputText.trim() && onSendChatMessage) {
                          onSendChatMessage(selectedIssue.id, chatInputText);
                          setChatInputText('');
                        }
                      }}
                      className="bg-yellow-500 hover:bg-yellow-400 text-black font-extrabold px-3 py-1.5 rounded-lg text-xs"
                    >
                      Send
                    </button>
                  </div>
                </div>
              </div>

              {/* History details for current ticket */}
              <div className="pt-4 border-t border-neutral-850 text-left">
                <h4 className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-3 flex items-center gap-1">
                  <History className="h-3.5 w-3.5" /> Incident Timeline Log
                </h4>
                <div className="space-y-3 pl-3 border-l border-neutral-800">
                  {selectedIssue.history.map((hist, hIdx) => (
                    <div key={hIdx} className="text-xs relative">
                      <span className="absolute -left-[17px] top-1 h-1.5 w-1.5 rounded-full bg-neutral-600 ring-4 ring-[#121214]"></span>
                      <div className="flex items-center gap-2 text-[10px] text-neutral-500 font-mono">
                        <span>{hist.date} {hist.time}</span>
                        <span>•</span>
                        <span className="font-bold text-neutral-400">{hist.user}</span>
                      </div>
                      <p className="text-neutral-300 mt-0.5">{hist.action}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#121214] border border-neutral-800 rounded-xl p-12 text-center h-full flex flex-col items-center justify-center space-y-3">
              <Sparkles className="h-10 w-10 text-neutral-600 animate-pulse" />
              <div className="text-center">
                <h3 className="font-bold text-neutral-300 text-sm">Select a job to view specifications</h3>
                <p className="text-xs text-neutral-500 max-w-sm mx-auto mt-1 leading-relaxed">
                  Select any ticket on the left menu to view historical data on the asset, read employee complaints, and input resolution details.
                </p>
              </div>
            </div>
          )}
        </div>
      </motion.div>
      )}
    </div>
  );
}
