import React, { useState } from 'react';
import { 
  Home, 
  Scan, 
  ClipboardList, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  PlusCircle, 
  Cpu, 
  MapPin, 
  Calendar,
  LogOut,
  Bell,
  Layers,
  Sparkles,
  Info,
  Check,
  Smartphone,
  ChevronRight,
  RefreshCw,
  X,
  Search,
  MessageSquare,
  Video
} from 'lucide-react';
import { UserAccount, Issue, RoomAsset, ChatMessage } from '../types';
import { generateProfessionalSummary } from '../data/presets';
import { THEME_MAP } from '../theme';
import { motion, AnimatePresence } from 'motion/react';

interface EmployeeDashboardProps {
  currentUser: UserAccount;
  issues: Issue[];
  onReportIssue: (issueData: Omit<Issue, 'id' | 'companyCode' | 'reportedByUserId' | 'reportedByUserName' | 'createdAt' | 'status' | 'history'>) => void;
  onLogout: () => void;
  logo?: string;
  themeColor?: string;
  chatMessages?: ChatMessage[];
  onSendChatMessage?: (ticketId: string, message: string) => void;
}

export default function EmployeeDashboard({
  currentUser,
  issues,
  onReportIssue,
  onLogout,
  logo,
  themeColor = 'emerald',
  chatMessages = [],
  onSendChatMessage
}: EmployeeDashboardProps) {
  const [activeTab, setActiveTab] = useState<'home' | 'report' | 'my-issues' | 'support'>('home');
  const themeConfig = THEME_MAP[themeColor] || THEME_MAP.emerald;
  const [selectedAsset, setSelectedAsset] = useState<RoomAsset | null>(null);
  
  // Collapsible MacBook/Linux Dock Sidebar
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);

  // Direct Customer Admin Support states
  const [supportAssetId, setSupportAssetId] = useState<string>('');
  const [supportChatText, setSupportChatText] = useState('');

  // QR Scanning Simulator
  const [showScanner, setShowScanner] = useState(false);
  const [scannedAssetId, setScannedAssetId] = useState('');
  const [scannerError, setScannerError] = useState('');
  const [scannerSuccess, setScannerSuccess] = useState(false);

  // Live Webcam video stream for QR Scanning
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const [webcamStream, setWebcamStream] = useState<MediaStream | null>(null);

  // Trigger webcam stream on showScanner
  React.useEffect(() => {
    if (showScanner) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then(stream => {
          setWebcamStream(stream);
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        })
        .catch(err => {
          console.warn("Camera media access blocked or unavailable, rendering premium backup scan radar.", err);
        });
    } else {
      if (webcamStream) {
        webcamStream.getTracks().forEach(track => track.stop());
        setWebcamStream(null);
      }
    }
    return () => {
      if (webcamStream) {
        webcamStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [showScanner]);

  // Complaint inputs
  const [rawText, setRawText] = useState('');
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [timeOfDay, setTimeOfDay] = useState<'Morning' | 'Day' | 'Night' | 'Late Night'>('Day');
  
  // AI Suggestions states
  const [aiProposedTitle, setAiProposedTitle] = useState('');
  const [aiProposedPriority, setAiProposedPriority] = useState<'Low' | 'Medium' | 'High' | 'Urgent'>('Medium');
  const [isAiGenerated, setIsAiGenerated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Chat integration states
  const [activeChatTicketId, setActiveChatTicketId] = useState<string | null>(null);
  const [chatInputText, setChatInputText] = useState('');

  // Filter & Search
  const [issueSearch, setIssueSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Employee notifications list (simulated)
  const employeeIssues = issues.filter(issue => issue.reportedByUserId === currentUser.id);
  const pendingCount = employeeIssues.filter(issue => issue.status === 'Reported').length;
  const assignedCount = employeeIssues.filter(issue => issue.status === 'Assigned').length;
  const repairCount = employeeIssues.filter(issue => issue.status === 'Under Repair').length;
  const resolvedCount = employeeIssues.filter(issue => issue.status === 'Resolved').length;

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setScannerError('');
    setScannerSuccess(false);

    // Search room assets for matching ID or QR code string
    const match = currentUser.roomAssets?.find(
      asset => asset.id.toLowerCase() === scannedAssetId.toLowerCase() || 
               asset.qrCode.toLowerCase() === scannedAssetId.toLowerCase()
    );

    if (match) {
      setSelectedAsset(match);
      setScannerSuccess(true);
      setTimeout(() => {
        setShowScanner(false);
        setScannedAssetId('');
        setScannerSuccess(false);
        setActiveTab('report');
      }, 1200);
    } else {
      setScannerError('Asset Code / QR Code not found in your assigned room list! Try AC-015, Printer-02 or Computer-05.');
    }
  };

  const triggerAiRefinement = () => {
    if (!rawText || !selectedAsset) return;
    setIsGenerating(true);
    
    setTimeout(() => {
      const refined = generateProfessionalSummary(rawText, selectedAsset.name);
      setAiProposedTitle(refined.problem);
      setAiProposedPriority(refined.priority);
      setIsAiGenerated(true);
      setIsGenerating(false);
    }, 900);
  };

  const handleComplaintSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset) return;

    // Fallback if AI was not run or user edits
    const finalTitle = aiProposedTitle || rawText || "Hardware check request";
    const finalPriority = aiProposedPriority;

    onReportIssue({
      assetId: selectedAsset.id,
      assetName: selectedAsset.name,
      problem: finalTitle,
      rawComplaint: rawText,
      priority: finalPriority,
      issueStartDate: issueDate,
      timeOfDay: timeOfDay
    });

    // Reset Form
    setRawText('');
    setSelectedAsset(null);
    setAiProposedTitle('');
    setIsAiGenerated(false);
    setActiveTab('my-issues');
  };

  const getStatusBadge = (status: Issue['status']) => {
    switch (status) {
      case 'Reported':
        return (
          <span className="bg-amber-950/40 text-amber-400 border border-amber-500/30 text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_10px_rgba(245,158,11,0.1)]">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse"></span>
            Holding on Admin Desk (Awaiting Assignment)
          </span>
        );
      case 'Assigned':
        return (
          <span className="bg-blue-950/40 text-blue-400 border border-blue-500/30 text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_10px_rgba(59,130,246,0.1)]">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-ping"></span>
            Staff Dispatched (Passed to Technician)
          </span>
        );
      case 'Under Repair':
        return (
          <span className="bg-purple-950/40 text-purple-400 border border-purple-500/30 text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_15px_rgba(168,85,247,0.25)] animate-pulse">
            <span className="h-1.5 w-1.5 rounded-full bg-purple-400 animate-spin"></span>
            Active Repair (Under Repair / Working)
          </span>
        );
      case 'Resolved':
        return (
          <span className="bg-emerald-950/40 text-emerald-400 border border-emerald-500/30 text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_10px_rgba(16,185,129,0.1)]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
            Completed & Verified (Fully Operational)
          </span>
        );
      default:
        return null;
    }
  };

  const getPriorityBadge = (priority: Issue['priority']) => {
    switch (priority) {
      case 'Low':
        return <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-bold uppercase">Low</span>;
      case 'Medium':
        return <span className="text-[10px] bg-blue-950 text-blue-400 px-2 py-0.5 rounded font-bold uppercase">Medium</span>;
      case 'High':
        return <span className="text-[10px] bg-amber-950 text-amber-400 px-2 py-0.5 rounded font-bold uppercase">High</span>;
      case 'Urgent':
        return <span className="text-[10px] bg-red-950 text-red-400 px-2 py-0.5 rounded font-bold uppercase animate-bounce">Urgent</span>;
    }
  };

  // Filter issues list
  const filteredIssues = employeeIssues.filter(issue => {
    const matchesSearch = issue.problem.toLowerCase().includes(issueSearch.toLowerCase()) || 
                          issue.assetName.toLowerCase().includes(issueSearch.toLowerCase()) ||
                          issue.id.toLowerCase().includes(issueSearch.toLowerCase());
    
    if (statusFilter === 'all') return matchesSearch;
    return issue.status === statusFilter && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-transparent text-neutral-100 flex flex-col font-sans relative overflow-x-hidden">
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
          <source src="/employeeL.mp4" type="video/mp4" />
        </video>
        {/* Glass overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/85 via-slate-950/75 to-black/85 backdrop-blur-[0.5px]"></div>
      </div>

      {/* Employee Top Header */}
      <header className="bg-white/[0.02] border-b border-white/[0.08] backdrop-blur-xl px-6 py-4 flex items-center justify-between shadow-[0_4px_30px_rgba(0,0,0,0.5)] relative z-20 transition-all duration-300 hover:border-blue-500/25">
        <div className="flex items-center gap-3">
          <div className={`h-10 w-10 rounded-xl ${logo ? 'bg-black/40' : themeConfig.primaryBg} flex items-center justify-center overflow-hidden shadow-[0_0_15px_rgba(59,130,246,0.15)] border border-white/[0.08]`}>
            {logo ? (
              <img src={logo} alt="Logo" className="h-full w-full object-contain" referrerPolicy="no-referrer" />
            ) : (
              <Smartphone className="h-5 w-5 text-white" />
            )}
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
              FixFlow Portal <span className="text-[10px] bg-white/[0.04] text-neutral-300 px-2.5 py-0.5 rounded-full border border-white/[0.08] font-bold">EMPLOYEE WORKSPACE</span>
            </h1>
            <p className="text-[11px] text-neutral-400">Company Code: <strong className="text-indigo-400 font-mono">{currentUser.associatedCompanyCode}</strong></p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden md:block">
            <div className="text-xs font-bold text-neutral-200">{currentUser.name}</div>
            <div className="text-[10px] text-neutral-400 font-mono">
              Floor {currentUser.floorNumber} • Room {currentUser.roomNumber}
            </div>
          </div>

          {/* Collapsible MacBook category slider button */}
          <button
            onClick={() => setIsSidebarExpanded(!isSidebarExpanded)}
            className={`p-2.5 rounded-xl border transition-all duration-300 flex items-center justify-center cursor-pointer ${
              isSidebarExpanded 
                ? 'bg-indigo-600/10 border-indigo-500/40 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.2)]' 
                : 'bg-white/[0.04] border-white/[0.08] text-neutral-300 hover:text-white hover:bg-white/[0.08]'
            }`}
            title="Toggle Sidebar Category Dock"
          >
            <Layers className="h-4 w-4" />
          </button>

          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onLogout}
            className="flex items-center gap-2 bg-red-950/25 hover:bg-red-950/45 hover:text-red-300 text-neutral-300 px-4 py-2 rounded-xl border border-red-900/30 hover:border-red-500/40 transition-all text-xs font-bold uppercase tracking-wider cursor-pointer shadow-lg shadow-black/40"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </motion.button>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex flex-1 flex-col lg:flex-row relative z-10">
        {/* Collapsible Slide-out Category Sidebar with MacBook layout transition */}
        <motion.aside
          animate={{ 
            width: isSidebarExpanded ? 256 : 0, 
            minWidth: isSidebarExpanded ? 256 : 0,
            opacity: isSidebarExpanded ? 1 : 0,
            padding: isSidebarExpanded ? 16 : 0
          }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
          className="bg-white/[0.01] border-b lg:border-r lg:border-b-0 border-white/[0.06] flex flex-row lg:flex-col gap-2 lg:gap-1.5 flex-shrink-0 scrollbar-none backdrop-blur-lg overflow-hidden"
        >
          {isSidebarExpanded && (
            <div className="flex flex-col gap-1.5 w-full">
              <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest px-3 mb-3 hidden lg:block opacity-60">My Workspace</div>
              
              <motion.button
                whileHover={{ scale: 1.02, x: 2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab('home')}
                className={`flex-shrink-0 lg:w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                  activeTab === 'home' 
                    ? 'bg-gradient-to-r from-blue-500/20 to-indigo-500/15 backdrop-blur-md text-white border border-blue-400/30 shadow-[0_4px_15px_rgba(59,130,246,0.25)]' 
                    : 'text-neutral-400 hover:bg-white/[0.03] hover:text-white border border-transparent'
                }`}
              >
                <Home className="h-4 w-4" />
                <span>Home / My Assets</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02, x: 2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab('report')}
                className={`flex-shrink-0 lg:w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                  activeTab === 'report' 
                    ? 'bg-gradient-to-r from-blue-500/20 to-indigo-500/15 backdrop-blur-md text-white border border-blue-400/30 shadow-[0_4px_15px_rgba(59,130,246,0.25)]' 
                    : 'text-neutral-400 hover:bg-white/[0.03] hover:text-white border border-transparent'
                }`}
              >
                <PlusCircle className="h-4 w-4" />
                <span>Report Room Problem</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02, x: 2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab('my-issues')}
                className={`flex-shrink-0 lg:w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                  activeTab === 'my-issues' 
                    ? 'bg-gradient-to-r from-blue-500/20 to-indigo-500/15 backdrop-blur-md text-white border border-blue-400/30 shadow-[0_4px_15px_rgba(59,130,246,0.25)]' 
                    : 'text-neutral-400 hover:bg-white/[0.03] hover:text-white border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <ClipboardList className="h-4 w-4" />
                  <span>My Complaints</span>
                </div>
                <span className="ml-2 lg:ml-auto bg-white/[0.05] text-neutral-300 text-[10px] px-2 py-0.5 rounded-md border border-white/[0.08] font-mono font-bold">
                  {employeeIssues.length}
                </span>
              </motion.button>

              {/* Direct Support Chat Tab option */}
              <motion.button
                whileHover={{ scale: 1.02, x: 2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab('support')}
                className={`flex-shrink-0 lg:w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                  activeTab === 'support' 
                    ? 'bg-gradient-to-r from-blue-500/20 to-indigo-500/15 backdrop-blur-md text-white border border-blue-400/30 shadow-[0_4px_15px_rgba(59,130,246,0.25)]' 
                    : 'text-neutral-400 hover:bg-white/[0.03] hover:text-white border border-transparent'
                }`}
              >
                <MessageSquare className="h-4 w-4" />
                <span>Admin Support Chat</span>
              </motion.button>

              {/* Quick Stats Widget */}
              <div className="hidden lg:block pt-6 border-t border-white/[0.08] mt-6 px-3">
                <h4 className="text-[10px] font-bold text-neutral-450 uppercase tracking-widest mb-3 opacity-60">Complaint Pipeline</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-neutral-400">
                    <span>Reported (Pending)</span>
                    <span className="font-mono font-bold text-amber-400">{pendingCount}</span>
                  </div>
                  <div className="flex justify-between text-xs text-neutral-400">
                    <span>Assigned to Staff</span>
                    <span className="font-mono font-bold text-blue-400">{assignedCount}</span>
                  </div>
                  <div className="flex justify-between text-xs text-neutral-400">
                    <span>Under Repair</span>
                    <span className="font-mono font-bold text-purple-400">{repairCount}</span>
                  </div>
                  <div className="flex justify-between text-xs text-neutral-400">
                    <span>Resolved</span>
                    <span className="font-mono font-bold text-emerald-400">{resolvedCount}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </motion.aside>

        {/* Dashboard Panels */}
        <main className="flex-1 p-6 overflow-y-auto max-w-7xl mx-auto w-full">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="space-y-6"
            >
              {activeTab === 'home' && (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <span>Assigned Workstation Location:</span> 
                    <span className="text-indigo-400 font-mono">{currentUser.floorNumber} - {currentUser.roomNumber}</span>
                  </h2>
                  <p className="text-sm text-slate-400">All registered devices in your workspace are tracked below. You can scan their QR badge or click them directly to file a priority maintenance ticket.</p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setShowScanner(true)}
                    className="flex items-center gap-2 bg-violet-600 hover:bg-violet-500 text-white px-5 py-2.5 rounded-lg text-sm font-bold shadow-lg shadow-violet-500/20 cursor-pointer"
                  >
                    <Scan className="h-4 w-4" />
                    Scan Asset QR
                  </button>
                </div>
              </div>

              {/* Scan QR Modal simulation */}
              {showScanner && (
                <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                  <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
                    <div className="flex justify-between items-center">
                      <h3 className="font-bold text-white flex items-center gap-2">
                        <Scan className="h-5 w-5 text-violet-400" />
                        Scan / Type Device ID
                      </h3>
                      <button 
                        onClick={() => { setShowScanner(false); setScannerError(''); }}
                        className="text-slate-400 hover:text-slate-200 cursor-pointer"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    <div className="bg-slate-950 border border-slate-800/80 rounded-lg p-6 flex flex-col items-center justify-center space-y-3 relative overflow-hidden">
                      <div className="w-full h-48 border-2 border-violet-500 rounded-xl flex items-center justify-center relative bg-slate-900 overflow-hidden">
                        {webcamStream ? (
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Smartphone className="h-16 w-16 text-slate-700 animate-pulse" />
                        )}
                        {/* Interactive scan red laser line */}
                        <div className="absolute inset-x-0 h-0.5 bg-red-500 top-1/2 shadow-md animate-bounce z-10"></div>
                      </div>
                      <p className="text-[10px] text-slate-400 text-center uppercase tracking-wider font-semibold font-mono">
                        {webcamStream ? "🔴 LIVE WEB CAMERA INTERACTION ACTIVE" : "Simulated Camera Scanner Feed Active"}
                      </p>
                    </div>

                    <form onSubmit={handleScanSubmit} className="space-y-3">
                      <div>
                        <label className="text-xs text-slate-400 block mb-1">Enter Device ID or QR Code String</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={scannedAssetId}
                            onChange={e => setScannedAssetId(e.target.value)}
                            placeholder="e.g. AC-015, Printer-02, Computer-05"
                            className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500 uppercase font-mono"
                            required
                          />
                          <button
                            type="submit"
                            className="bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs px-4 rounded-lg cursor-pointer"
                          >
                            Scan
                          </button>
                        </div>
                        {scannerError && (
                          <p className="text-red-400 text-[11px] mt-1 leading-relaxed">{scannerError}</p>
                        )}
                        {scannerSuccess && (
                          <p className="text-emerald-400 text-xs mt-1 flex items-center gap-1 font-bold">
                            <Check className="h-4 w-4" /> Device Linked! Redirecting...
                          </p>
                        )}
                      </div>
                    </form>

                    <div className="bg-slate-950 border border-slate-850 p-3 rounded-lg">
                      <p className="text-[10px] text-slate-400 block mb-1 font-semibold uppercase tracking-wider">Your Assigned Assets:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {currentUser.roomAssets?.map(a => (
                          <button
                            key={a.id}
                            onClick={() => { setScannedAssetId(a.id); }}
                            className="bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-slate-300 px-2 py-1 rounded text-[10px] font-mono cursor-pointer"
                          >
                            {a.id}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Asset grid in employee's room */}
              {!currentUser.roomAssets || currentUser.roomAssets.length === 0 ? (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-12 text-center">
                  <Layers className="mx-auto h-12 w-12 text-slate-600 mb-3" />
                  <p className="text-slate-400 font-medium">No assets recorded in your room profile.</p>
                  <p className="text-xs text-slate-500 mt-1">Contact your Company Admin to register assets for your room.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {currentUser.roomAssets.map(asset => {
                    // Check if there is an active/open issue reported for this asset
                    const activeIssue = employeeIssues.find(
                      issue => issue.assetId === asset.id && issue.status !== 'Resolved'
                    );

                    return (
                      <div 
                        key={asset.id} 
                        className="bg-slate-950 border border-slate-800 hover:border-violet-500/40 rounded-xl p-5 transition-all flex flex-col justify-between group"
                      >
                        <div className="space-y-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="text-[10px] uppercase font-bold text-slate-500 font-mono tracking-wider">{asset.category}</span>
                              <h3 className="font-bold text-white text-base group-hover:text-violet-400 transition-colors mt-0.5">{asset.name}</h3>
                            </div>
                            <span className="bg-slate-900 border border-slate-800 text-slate-400 font-mono text-[11px] font-bold px-2 py-0.5 rounded">
                              {asset.id}
                            </span>
                          </div>

                          <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-850/60 flex items-center justify-between">
                            <div className="space-y-1">
                              <span className="text-[10px] text-slate-500 block">QR Badge code</span>
                              <span className="text-xs text-slate-300 font-mono font-semibold">{asset.qrCode}</span>
                            </div>
                            <div className="h-8 w-8 bg-white p-1 rounded border border-slate-800 flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity">
                              <div className="w-full h-full bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-900 flex items-center justify-center">
                                <span className="text-[6px] font-bold text-slate-400">QR</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-5 pt-3 border-t border-slate-900 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-slate-500 block">Operational State</span>
                            {activeIssue ? (
                              <span className="text-xs text-amber-400 font-bold flex items-center gap-1 animate-pulse">
                                <AlertTriangle className="h-3 w-3" /> Issue reported
                              </span>
                            ) : (
                              <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                                <CheckCircle className="h-3 w-3" /> Ready
                              </span>
                            )}
                          </div>

                          <button
                            onClick={() => {
                              setSelectedAsset(asset);
                              setActiveTab('report');
                            }}
                            className="bg-slate-900 hover:bg-violet-600 border border-slate-800 hover:border-violet-500 hover:text-white text-slate-300 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
                          >
                            Report Issue
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'report' && (
            <div className="space-y-6 max-w-2xl mx-auto">
              <div className="flex flex-col gap-1">
                <h2 className="text-xl font-bold text-white">Report New Room Issue</h2>
                <p className="text-sm text-slate-400">File a professional service maintenance ticket. Type your issue in simple Urdu/Hindi or English and our smart model will formulate a clean structure.</p>
              </div>

              <form onSubmit={handleComplaintSubmit} className="bg-slate-950 border border-slate-800 rounded-xl p-6 space-y-5">
                {/* Selected Asset indicator */}
                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-2">Select Affected Asset</label>
                  {!currentUser.roomAssets || currentUser.roomAssets.length === 0 ? (
                    <div className="text-xs text-red-400 border border-red-950/50 bg-red-950/20 p-3 rounded-lg">
                      No assets are registered in your room to select. Please register assets first.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {currentUser.roomAssets.map(asset => {
                        const isSelected = selectedAsset?.id === asset.id;
                        return (
                          <button
                            key={asset.id}
                            type="button"
                            onClick={() => {
                              setSelectedAsset(asset);
                              setIsAiGenerated(false); // Reset AI suggestion if selected asset changes
                            }}
                            className={`p-3 rounded-lg border text-left text-xs transition-all cursor-pointer ${
                              isSelected 
                                ? 'bg-violet-600/10 border-violet-500 text-white font-bold shadow-lg shadow-violet-500/10' 
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                            }`}
                          >
                            <span className="block text-[10px] text-slate-500 font-mono">{asset.id}</span>
                            <span className="block mt-0.5 truncate">{asset.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {selectedAsset && (
                  <>
                    {/* Raw complaint field */}
                    <div>
                      <label className="text-xs font-semibold text-slate-400 block mb-1">What is the problem? (Raw Urdu/Hindi or English)</label>
                      <textarea
                        value={rawText}
                        onChange={e => {
                          setRawText(e.target.value);
                          setIsAiGenerated(false);
                        }}
                        placeholder="e.g., AC cooling nahi kar raha ha or shor aa rha ha compressor sa"
                        rows={3}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500 resize-none"
                        required
                      />
                      <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">Type naturally. For best results, click the AI Suggestion generator below to format a professional request.</p>
                    </div>

                    {/* Date select option + Morning Night option */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-semibold text-slate-400 block mb-1">When did the issue start?</label>
                        <div className="relative">
                          <input
                            type="date"
                            value={issueDate}
                            onChange={e => setIssueDate(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-400 block mb-1">Time of Day</label>
                        <select
                          value={timeOfDay}
                          onChange={e => setTimeOfDay(e.target.value as any)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
                        >
                          <option value="Morning">Morning (06:00 AM - 12:00 PM)</option>
                          <option value="Day">Day (12:00 PM - 06:00 PM)</option>
                          <option value="Night">Night (06:00 PM - 11:00 PM)</option>
                          <option value="Late Night">Late Night (11:00 PM - 06:00 AM)</option>
                        </select>
                      </div>
                    </div>

                    {/* Generate Professional AI Suggestion */}
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={triggerAiRefinement}
                        disabled={!rawText || isGenerating}
                        className="flex items-center justify-center gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold px-4 py-2 rounded-lg text-xs transition-all w-full disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Sparkles className={`h-4 w-4 ${isGenerating ? 'animate-spin' : ''}`} />
                        {isGenerating ? 'Analyzing complaint and translation...' : 'Generate Smart AI Suggestion'}
                      </button>
                    </div>

                    {/* Processed AI Output edit area */}
                    {isAiGenerated && (
                      <div className="bg-slate-900 border border-violet-500/20 rounded-lg p-4 space-y-3 animate-fadeIn">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] text-violet-400 font-bold uppercase tracking-wider flex items-center gap-1">
                            <Cpu className="h-3.5 w-3.5" /> Model Output Proposal
                          </span>
                          <span className="text-[10px] text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded font-mono font-semibold">Processed Successfully</span>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <label className="text-[10px] text-slate-500 block mb-0.5 uppercase tracking-wider font-semibold">Refined Ticket Title (Problem)</label>
                            <input
                              type="text"
                              value={aiProposedTitle}
                              onChange={e => setAiProposedTitle(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500 font-medium"
                              required
                            />
                          </div>

                          <div>
                            <label className="text-[10px] text-slate-500 block mb-1 uppercase tracking-wider font-semibold">Assigned Incident Priority</label>
                            <div className="flex gap-1.5">
                              {(['Low', 'Medium', 'High', 'Urgent'] as const).map(p => {
                                const isSelected = aiProposedPriority === p;
                                return (
                                  <button
                                    key={p}
                                    type="button"
                                    onClick={() => setAiProposedPriority(p)}
                                    className={`flex-1 py-1 rounded text-[10px] font-bold border transition-all cursor-pointer ${
                                      isSelected 
                                        ? 'bg-violet-950 border-violet-500 text-violet-300' 
                                        : 'bg-slate-950 border-slate-800 text-slate-500'
                                    }`}
                                  >
                                    {p}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-850/80 flex items-center gap-2">
                          <Info className="h-3 w-3 text-slate-500" />
                          <p className="text-[10px] text-slate-500">You can edit these suggested details freely before hitting the main Submit button.</p>
                        </div>
                      </div>
                    )}

                    {/* Submit ticket */}
                    <div className="pt-3 border-t border-slate-850 flex justify-end">
                      <button
                        type="submit"
                        className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold px-6 py-2.5 rounded-lg text-xs shadow-lg shadow-emerald-600/15 cursor-pointer"
                      >
                        Submit Ticket (Reported)
                      </button>
                    </div>
                  </>
                )}

                {!selectedAsset && (
                  <div className="bg-slate-900 border border-slate-850/60 p-6 rounded-lg text-center space-y-2">
                    <Smartphone className="mx-auto h-8 w-8 text-slate-600 animate-bounce" />
                    <p className="text-xs text-slate-400 font-medium">Please select or scan an asset first from above to proceed.</p>
                  </div>
                )}
              </form>
            </div>
          )}

          {activeTab === 'my-issues' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-xl font-bold text-white">Your Incident Log</h2>
                  <p className="text-sm text-slate-400 font-medium">Track progress of problems you reported in your Room.</p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Search tickets..."
                      value={issueSearch}
                      onChange={e => setIssueSearch(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-violet-500 w-full sm:w-48"
                    />
                  </div>

                  <select
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-violet-500"
                  >
                    <option value="all">All States</option>
                    <option value="Reported">Reported</option>
                    <option value="Assigned">Assigned</option>
                    <option value="Under Repair">Under Repair</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
              </div>

              {filteredIssues.length === 0 ? (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-12 text-center">
                  <ClipboardList className="mx-auto h-12 w-12 text-slate-600 mb-3" />
                  <p className="text-slate-400 font-medium">No complaints matching filter criteria.</p>
                  <p className="text-xs text-slate-500 mt-1">Submit new complaints using the "Report Room Problem" tab.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredIssues.map(issue => (
                    <div 
                      key={issue.id} 
                      className="bg-slate-950 border border-slate-800 rounded-xl p-5 hover:border-violet-500/20 transition-all space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-900">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-400">{issue.id}</span>
                            <span className="text-slate-600">•</span>
                            <span className="text-xs text-indigo-400 font-mono font-bold uppercase">{issue.assetId}</span>
                          </div>
                          <h3 className="font-bold text-white text-base">{issue.problem}</h3>
                        </div>

                        <div className="flex items-center gap-2 self-start sm:self-center">
                          {getPriorityBadge(issue.priority)}
                          {getStatusBadge(issue.status)}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                        <div className="space-y-1 bg-slate-900/60 p-3 rounded-lg border border-slate-850/40">
                          <span className="text-slate-500 uppercase text-[9px] font-bold block">Asset Specifications</span>
                          <span className="text-slate-200 font-medium block">{issue.assetName}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{issue.assetId}</span>
                        </div>

                        <div className="space-y-1 bg-slate-900/60 p-3 rounded-lg border border-slate-850/40">
                          <span className="text-slate-500 uppercase text-[9px] font-bold block">Incident Occurrence</span>
                          <span className="text-slate-200 block font-medium">Started: {issue.issueStartDate}</span>
                          <span className="text-[10px] text-violet-400 block font-semibold">{issue.timeOfDay} Period</span>
                        </div>

                        <div className="space-y-1 bg-slate-900/60 p-3 rounded-lg border border-slate-850/40">
                          <span className="text-slate-500 uppercase text-[9px] font-bold block">Assigned Technician</span>
                          <span className="text-slate-200 font-medium block">
                            {issue.assignedToStaffName || <span className="text-slate-500 italic">Waiting for Admin to Assign...</span>}
                          </span>
                          {issue.adminMessage && (
                            <span className="text-[10px] text-amber-400 block italic">"{issue.adminMessage}"</span>
                          )}
                        </div>
                      </div>

                      {/* Premium Horizontal High-Tech Progress Pipeline */}
                      <div className="bg-slate-950/40 border border-white/[0.04] rounded-2xl p-4 sm:p-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Incident Progression Matrix</span>
                          <span className="text-[10px] font-bold text-violet-400 font-mono">
                            {issue.status === 'Reported' && 'Phase 1/4: Holding & Desk Verification'}
                            {issue.status === 'Assigned' && 'Phase 2/4: Transferred to Staff / In Dispatch'}
                            {issue.status === 'Under Repair' && 'Phase 3/4: Under Active Repair / Maintenance'}
                            {issue.status === 'Resolved' && 'Phase 4/4: Fully Resolved & Certified'}
                          </span>
                        </div>

                        <div className="relative pt-2 pb-1">
                          {/* Background Track Line */}
                          <div className="absolute top-1/2 left-0 right-0 h-1 bg-slate-900 -translate-y-1/2 z-0 rounded-full" />
                          
                          {/* Active filled line based on progress */}
                          <div 
                            className="absolute top-1/2 left-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500 -translate-y-1/2 z-0 rounded-full transition-all duration-700"
                            style={{
                              width: 
                                issue.status === 'Reported' ? '12.5%' :
                                issue.status === 'Assigned' ? '50%' :
                                issue.status === 'Under Repair' ? '87.5%' :
                                '100%'
                            }}
                          />

                          {/* Steps container */}
                          <div className="relative z-10 flex justify-between items-center text-center">
                            {/* LEVEL 1: CHECKING */}
                            <div className="flex flex-col items-center">
                              <div className={`h-8 w-8 rounded-full border flex items-center justify-center font-mono text-xs font-black transition-all duration-300 ${
                                issue.status === 'Reported'
                                  ? 'bg-amber-950 border-amber-500 text-amber-400 ring-4 ring-amber-500/10 shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                                  : 'bg-emerald-950 border-emerald-500 text-emerald-400'
                              }`}>
                                {issue.status === 'Reported' ? (
                                  <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                                  </span>
                                ) : '01'}
                              </div>
                              <span className="text-[9px] font-black uppercase tracking-wider mt-2 text-neutral-200">Checking</span>
                              <span className="text-[8px] font-medium text-amber-500 font-mono mt-0.5">
                                {issue.status === 'Reported' ? 'Holding / Review' : 'Verified'}
                              </span>
                            </div>

                            {/* LEVEL 2: DISPATCHED */}
                            <div className="flex flex-col items-center">
                              <div className={`h-8 w-8 rounded-full border flex items-center justify-center font-mono text-xs font-black transition-all duration-300 ${
                                issue.status === 'Reported'
                                  ? 'bg-slate-900 border-slate-800 text-slate-500'
                                  : issue.status === 'Assigned'
                                    ? 'bg-blue-950 border-blue-500 text-blue-400 ring-4 ring-blue-500/10 shadow-[0_0_15px_rgba(59,130,246,0.3)]'
                                    : 'bg-emerald-950 border-emerald-500 text-emerald-400'
                              }`}>
                                {issue.status === 'Assigned' ? (
                                  <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                                  </span>
                                ) : '02'}
                              </div>
                              <span className="text-[9px] font-black uppercase tracking-wider mt-2 text-neutral-200">Processing</span>
                              <span className="text-[8px] font-medium text-slate-400 font-mono mt-0.5">
                                {issue.status === 'Reported' ? 'Pending Assign' : 
                                 issue.status === 'Assigned' ? 'Passed to Staff' : 'Staff Dispatched'}
                              </span>
                            </div>

                            {/* LEVEL 3: WORKING */}
                            <div className="flex flex-col items-center">
                              <div className={`h-8 w-8 rounded-full border flex items-center justify-center font-mono text-xs font-black transition-all duration-300 ${
                                issue.status === 'Reported' || issue.status === 'Assigned'
                                  ? 'bg-slate-900 border-slate-800 text-slate-500'
                                  : issue.status === 'Under Repair'
                                    ? 'bg-purple-950 border-purple-500 text-purple-400 ring-4 ring-purple-500/10 shadow-[0_0_15px_rgba(168,85,247,0.3)] animate-pulse'
                                    : 'bg-emerald-950 border-emerald-500 text-emerald-400'
                              }`}>
                                {issue.status === 'Under Repair' ? (
                                  <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
                                  </span>
                                ) : '03'}
                              </div>
                              <span className="text-[9px] font-black uppercase tracking-wider mt-2 text-neutral-200">Working</span>
                              <span className="text-[8px] font-medium text-slate-400 font-mono mt-0.5">
                                {issue.status === 'Reported' || issue.status === 'Assigned' ? 'Awaiting Turn' :
                                 issue.status === 'Under Repair' ? 'Active Repair' : 'Repair Done'}
                              </span>
                            </div>

                            {/* LEVEL 4: COMPLETE */}
                            <div className="flex flex-col items-center">
                              <div className={`h-8 w-8 rounded-full border flex items-center justify-center font-mono text-xs font-black transition-all duration-300 ${
                                issue.status !== 'Resolved'
                                  ? 'bg-slate-900 border-slate-800 text-slate-500'
                                  : 'bg-emerald-950 border-emerald-500 text-emerald-400 ring-4 ring-emerald-500/10 shadow-[0_0_15px_rgba(16,185,129,0.3)]'
                              }`}>
                                {issue.status === 'Resolved' ? (
                                  <Check className="h-4 w-4 text-emerald-400" />
                                ) : '04'}
                              </div>
                              <span className="text-[9px] font-black uppercase tracking-wider mt-2 text-neutral-200">Complete</span>
                              <span className="text-[8px] font-medium text-slate-400 font-mono mt-0.5">
                                {issue.status === 'Resolved' ? 'Fully Restored' : 'Pending Fix'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Interactive dynamic message summary */}
                        <div className="bg-white/[0.02] border border-white/[0.05] p-3 rounded-xl flex items-start gap-2 text-[11px] leading-relaxed text-slate-300">
                          <Info className="h-3.5 w-3.5 text-violet-400 flex-shrink-0 mt-0.5" />
                          <div>
                            {issue.status === 'Reported' && (
                              <p>
                                <strong>System Status:</strong> Your service request has been logged successfully and is currently <strong className="text-amber-400 font-bold uppercase">holding on the Admin desk</strong>. Once the admin assigns it to a technician, the progression matrix will advance to Level 2.
                              </p>
                            )}
                            {issue.status === 'Assigned' && (
                              <p>
                                <strong>System Status:</strong> The Company Admin has reviewed your complaint and <strong className="text-blue-400 font-bold uppercase">passed the ticket to staff technician ({issue.assignedToStaffName})</strong>. The technician has been dispatched with active diagnostic details.
                              </p>
                            )}
                            {issue.status === 'Under Repair' && (
                              <p>
                                <strong>System Status:</strong> The technician <strong className="text-purple-400 font-bold uppercase">is on-site and actively working</strong> to resolve the maintenance error at your workstation.
                              </p>
                            )}
                            {issue.status === 'Resolved' && (
                              <p>
                                <strong>System Status:</strong> Maintenance complete! Technician has verified and <strong className="text-emerald-400 font-bold uppercase">certified this hardware asset as fully operational</strong>.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Technician Service Notes if resolved */}
                      {issue.status === 'Resolved' && (
                        <div className="bg-emerald-950/20 border border-emerald-900/40 rounded-lg p-4 space-y-2">
                          <p className="text-xs text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                            <CheckCircle className="h-4 w-4" /> Service Completion Summary
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                            <div>
                              <span className="text-slate-500 block">Inspection Notes</span>
                              <p className="text-slate-200 font-medium">{issue.inspectionNotes || 'Checked & Fixed'}</p>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Parts Used</span>
                              <p className="text-slate-200 font-medium">{issue.partsUsed || 'None'}</p>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Repair Cost</span>
                              <p className="text-slate-200 font-bold font-mono">PKR {issue.repairCost?.toLocaleString() || 0}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Visual Timeline of history */}
                      <div className="pt-2">
                        <details className="cursor-pointer group">
                          <summary className="text-[11px] text-slate-500 group-hover:text-slate-300 font-semibold uppercase tracking-wider select-none outline-none">
                            View Ticket History Timeline ({issue.history.length})
                          </summary>
                          <div className="mt-3 pl-3 border-l border-slate-850 space-y-3 pt-1 animate-fadeIn">
                            {issue.history.map((hist, hIdx) => (
                              <div key={hIdx} className="text-xs relative">
                                <span className="absolute -left-[17px] top-1 h-1.5 w-1.5 rounded-full bg-violet-500 ring-4 ring-slate-900"></span>
                                <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono">
                                  <span>{hist.date} {hist.time}</span>
                                  <span>•</span>
                                  <span className="font-bold text-slate-400">{hist.user}</span>
                                </div>
                                <p className="text-slate-300 mt-0.5">{hist.action}</p>
                              </div>
                            ))}
                          </div>
                        </details>
                      </div>

                      {/* Ticket Chat Section */}
                      <div className="pt-3 border-t border-slate-900 mt-2">
                        {activeChatTicketId === issue.id ? (
                          <div className="space-y-3 bg-slate-900/60 p-4 rounded-xl border border-slate-850/60">
                            <div className="flex justify-between items-center pb-1.5 border-b border-slate-800">
                              <span className="text-[10px] font-bold text-violet-400 uppercase tracking-wider flex items-center gap-1">
                                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                Live Chat with Admin/Technician
                              </span>
                              <button 
                                type="button"
                                onClick={() => setActiveChatTicketId(null)}
                                className="text-slate-400 hover:text-white text-xs font-semibold"
                              >
                                Minimize [X]
                              </button>
                            </div>

                            {/* Messages area */}
                            <div className="max-h-48 overflow-y-auto space-y-2 pr-1 text-[11px] flex flex-col">
                              {chatMessages.filter(msg => msg.ticketId === issue.id).length === 0 ? (
                                <p className="text-slate-500 italic py-2 text-center">No messages yet. Ask admin/staff about progress or schedule here!</p>
                              ) : (
                                chatMessages.filter(msg => msg.ticketId === issue.id).map((msg) => {
                                  const isMe = msg.senderId === currentUser.id;
                                  return (
                                    <div 
                                      key={msg.id} 
                                      className={`p-2 rounded-lg max-w-[85%] ${
                                        isMe 
                                          ? 'bg-violet-600 text-white self-end text-right' 
                                          : 'bg-slate-850 text-slate-200 self-start text-left'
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
                                placeholder="Type a message..."
                                value={chatInputText}
                                onChange={(e) => setChatInputText(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && chatInputText.trim() && onSendChatMessage) {
                                    onSendChatMessage(issue.id, chatInputText);
                                    setChatInputText('');
                                  }
                                }}
                                className="flex-1 bg-black border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (chatInputText.trim() && onSendChatMessage) {
                                    onSendChatMessage(issue.id, chatInputText);
                                    setChatInputText('');
                                  }
                                }}
                                className="bg-violet-600 hover:bg-violet-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold"
                              >
                                Send
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveChatTicketId(issue.id);
                              setChatInputText('');
                            }}
                            className="bg-slate-900 hover:bg-slate-850 text-slate-300 font-bold px-3 py-1.5 rounded-lg text-[10px] uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>💬 Ticket Chat ({chatMessages.filter(msg => msg.ticketId === issue.id).length})</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'support' && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-indigo-400 animate-pulse" />
                  <span>Direct Helpdesk Support Chat</span>
                </h2>
                <p className="text-sm text-slate-400">
                  Connect instantly with the Company Admin to query asset issues, request urgent relocation, or coordinate workstation updates.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Panel: Asset Selector */}
                <div className="lg:col-span-4 bg-slate-900/40 border border-white/[0.08] backdrop-blur-xl p-5 rounded-2xl space-y-4">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Select Related Asset</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    To help the administrator quickly locate your workstation issue, select one of your registered room assets below to tag onto the chat session.
                  </p>
                  <div className="space-y-2">
                    {currentUser.roomAssets && currentUser.roomAssets.length > 0 ? (
                      currentUser.roomAssets.map((asset) => (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={() => {
                            setSupportAssetId(asset.id);
                            setSupportChatText(prev => prev ? prev : `Regarding my assigned asset ${asset.name} (${asset.id}): `);
                          }}
                          className={`w-full p-3 rounded-xl border text-left transition-all duration-300 cursor-pointer ${
                            supportAssetId === asset.id
                              ? 'bg-indigo-600/10 border-indigo-500/50 shadow-[0_0_15px_rgba(99,102,241,0.15)] text-white'
                              : 'bg-black/30 border-white/[0.05] text-neutral-400 hover:bg-white/[0.02] hover:text-white'
                          }`}
                        >
                          <div className="font-bold text-xs">{asset.name}</div>
                          <div className="text-[10px] font-mono text-neutral-500 mt-0.5">{asset.id} • {asset.location}</div>
                        </button>
                      ))
                    ) : (
                      <div className="text-xs text-neutral-500 italic p-3 border border-white/[0.05] rounded-xl text-center">
                        No assets assigned to your room.
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Panel: Chat Stream */}
                <div className="lg:col-span-8 bg-slate-900/40 border border-white/[0.08] backdrop-blur-xl p-6 rounded-2xl flex flex-col h-[500px]">
                  <div className="pb-3 border-b border-white/[0.08] flex items-center justify-between">
                    <div>
                      <div className="text-xs font-black text-white uppercase tracking-wider">Admin Support Messenger</div>
                      <span className="text-[10px] text-green-400 flex items-center gap-1 mt-0.5 font-bold">
                        <span className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse inline-block"></span>
                        ADMINISTRATOR SUPPORT HUB ONLINE
                      </span>
                    </div>
                    {supportAssetId && (
                      <div className="bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 text-[10px] px-2.5 py-1 rounded-lg font-mono font-bold">
                        TAGGED: {supportAssetId}
                      </div>
                    )}
                  </div>

                  {/* Chat Logs Area */}
                  <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1 text-xs flex flex-col min-h-0">
                    {chatMessages.filter(msg => msg.ticketId === `support_${currentUser.id}`).length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center space-y-2 opacity-60">
                        <MessageSquare className="h-8 w-8 text-neutral-500 animate-pulse" />
                        <p className="text-xs text-neutral-400 font-bold max-w-sm">No prior support logs. Type a message below to connect with your corporate IT administrator.</p>
                      </div>
                    ) : (
                      chatMessages.filter(msg => msg.ticketId === `support_${currentUser.id}`).map((msg) => {
                        const isMe = msg.senderId === currentUser.id;
                        return (
                          <div
                            key={msg.id}
                            className={`p-3 rounded-2xl max-w-[75%] border text-left transition-all duration-300 ${
                              isMe
                                ? 'bg-indigo-600/10 border-indigo-500/25 text-white self-end shadow-[0_4px_12px_rgba(99,102,241,0.1)]'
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

                  {/* Message inputs */}
                  <div className="pt-4 border-t border-white/[0.08] flex gap-2">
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
                      className="flex-1 bg-black/45 border border-white/[0.08] hover:border-white/[0.15] focus:border-indigo-500 text-white rounded-xl px-4 py-3 text-xs focus:outline-none transition-all duration-300"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (supportChatText.trim() && onSendChatMessage) {
                          onSendChatMessage(`support_${currentUser.id}`, supportChatText);
                          setSupportChatText('');
                        }
                      }}
                      className="bg-indigo-600 hover:bg-indigo-500 hover:shadow-[0_0_15px_rgba(99,102,241,0.35)] text-white font-black px-6 rounded-xl text-xs transition-all duration-300 uppercase tracking-widest cursor-pointer"
                    >
                      Send
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
