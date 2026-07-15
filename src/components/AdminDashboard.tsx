import React, { useState } from 'react';
import { 
  Building2, 
  Users, 
  Wrench, 
  AlertTriangle, 
  CheckCircle, 
  Plus, 
  Trash2, 
  ShieldAlert, 
  Clock, 
  Search, 
  ArrowRight, 
  Check, 
  X, 
  Megaphone,
  QrCode,
  Layers,
  ChevronRight,
  TrendingUp,
  BarChart2,
  Settings,
  PlusCircle,
  HelpCircle,
  Info,
  Sliders,
  DollarSign,
  UserCheck,
  UserX,
  FileText,
  History,
  LogOut
} from 'lucide-react';
import { UserAccount, Issue, RoomAsset, ChatMessage } from '../types';
import { generateAssetId, DEFAULT_ROOM_ITEMS } from '../data/presets';
import { THEME_MAP } from '../theme';
import { motion, AnimatePresence } from 'motion/react';

// Deterministic Procedural QR Code generator
export function ProceduralQRCode({ value, size = 44 }: { value: string; size?: number }) {
  const getGrid = (val: string) => {
    let hash = 0;
    for (let i = 0; i < val.length; i++) {
      hash = val.charCodeAt(i) + ((hash << 5) - hash);
    }
    const grid: boolean[][] = [];
    for (let r = 0; r < 12; r++) {
      grid[r] = [];
      for (let c = 0; c < 12; c++) {
        const isCorner = 
          (r < 3 && c < 3) || 
          (r < 3 && c >= 9) || 
          (r >= 9 && c < 3);
        if (isCorner) {
          const isInner = (r === 1 && c === 1) || (r === 1 && c === 10) || (r === 10 && c === 1);
          grid[r][c] = !isInner;
        } else {
          const bit = (Math.abs(hash) >> (r * c)) & 1;
          grid[r][c] = bit === 1;
        }
      }
    }
    return grid;
  };

  const grid = getGrid(value);

  return (
    <div className="relative group/qr flex items-center justify-center bg-white p-1 rounded-lg border border-white/[0.1] shadow-inner cursor-pointer" style={{ width: size, height: size }}>
      <svg width="100%" height="100%" viewBox="0 0 12 12" className="shape-rendering-crispedges">
        {grid.map((row, r) => 
          row.map((active, c) => (
            active ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#000000" /> : null
          ))
        )}
      </svg>
      {/* Glow laser sweep line inside the QR code */}
      <motion.div
        initial={{ y: 2 }}
        animate={{ y: [2, size - 6, 2] }}
        transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
        className="absolute left-1 right-1 h-0.5 bg-cyan-400 shadow-[0_0_6px_#22d3ee] pointer-events-none"
      />
    </div>
  );
}

interface AdminDashboardProps {
  currentUser: UserAccount;
  accounts: UserAccount[];
  issues: Issue[];
  onApproveEmployee: (id: string, floor: string, room: string, defaultAssets: RoomAsset[], customProfile?: UserAccount) => void;
  onApproveStaff: (staffData: UserAccount) => void;
  onRejectAccount: (id: string) => void;
  onUpdateUserStatus: (id: string, status: 'approved' | 'rejected' | 'pending') => void;
  onDeleteUser: (id: string) => void;
  onAssignIssue: (issueId: string, staffId: string, staffName: string, adminMsg: string) => void;
  onUpdateIssuePriority: (issueId: string, priority: Issue['priority']) => void;
  onUpdateIssueStatus: (issueId: string, status: Issue['status']) => void;
  onAddCustomRoomAsset: (employeeId: string, asset: RoomAsset) => void;
  onRemoveCustomRoomAsset: (employeeId: string, assetId: string) => void;
  onAddManualIssueByAdmin: (issue: Issue) => void;
  onLogout: () => void;
  logo?: string;
  themeColor?: string;
  onLogoChange?: (base64OrUrl: string) => void;
  onThemeColorChange?: (color: string) => void;
  chatMessages?: ChatMessage[];
  onSendChatMessage?: (ticketId: string, message: string) => void;
  onDeleteIssue?: (issueId: string) => void;
}

export default function AdminDashboard({
  currentUser,
  accounts,
  issues,
  onApproveEmployee,
  onApproveStaff,
  onRejectAccount,
  onUpdateUserStatus,
  onDeleteUser,
  onAssignIssue,
  onUpdateIssuePriority,
  onUpdateIssueStatus,
  onAddCustomRoomAsset,
  onRemoveCustomRoomAsset,
  onAddManualIssueByAdmin,
  onLogout,
  logo,
  themeColor = 'emerald',
  onLogoChange,
  onThemeColorChange,
  chatMessages = [],
  onSendChatMessage,
  onDeleteIssue
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'issues' | 'staff' | 'employees' | 'analytics' | 'settings'>('overview');
  const themeConfig = THEME_MAP[themeColor] || THEME_MAP.emerald;
  const [activeChatTicketId, setActiveChatTicketId] = useState<string | null>(null);
  const [chatInputText, setChatInputText] = useState('');
  
  // Selection states for modal / overlays
  const [selectedIssueToAssign, setSelectedIssueToAssign] = useState<Issue | null>(null);
  const [assignStaffId, setAssignStaffId] = useState('');
  const [assignMessage, setAssignMessage] = useState('');

  // Approve Employee Modal/Wizard states
  const [pendingEmpToApprove, setPendingEmpToApprove] = useState<UserAccount | null>(null);
  const [floorInput, setFloorInput] = useState('Floor 1');
  const [roomInput, setRoomInput] = useState('');
  const [approvalError, setApprovalError] = useState('');

  // Manage employee room items states
  const [selectedEmpForRoom, setSelectedEmpForRoom] = useState<UserAccount | null>(null);
  const [newRoomItemName, setNewRoomItemName] = useState('');
  const [newRoomItemCategory, setNewRoomItemCategory] = useState('Cooling');

  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  } | null>(null);

  // Search & Filter state for Issues
  const [issueSearch, setIssueSearch] = useState('');
  const [issueStatusFilter, setIssueStatusFilter] = useState('all');
  const [issuePriorityFilter, setIssuePriorityFilter] = useState('all');
  const [issueSortBy, setIssueSortBy] = useState('newest');

  // New staff registration form state
  const [showAddStaffForm, setShowAddStaffForm] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffUsername, setNewStaffUsername] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');
  const [newStaffDesignation, setNewStaffDesignation] = useState('Technician');
  const [newStaffSalary, setNewStaffSalary] = useState(60000);
  const [expandedStaffHistoryId, setExpandedStaffHistoryId] = useState<string | null>(null);

  // New employee registration form state
  const [showAddEmpForm, setShowAddEmpForm] = useState(false);
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpEmail, setNewEmpEmail] = useState('');
  const [newEmpUsername, setNewEmpUsername] = useState('');
  const [newEmpPassword, setNewEmpPassword] = useState('');
  const [newEmpDesignation, setNewEmpDesignation] = useState('Associate');
  const [newEmpSalary, setNewEmpSalary] = useState(50000);

  const companyCode = currentUser.companyCode || '';

  // Filter accounts belonging to this company code (case-insensitive for robustness)
  const companyEmployees = accounts.filter(acc => acc.associatedCompanyCode?.toUpperCase() === companyCode.toUpperCase() && acc.role === 'employee');
  const companyStaff = accounts.filter(acc => acc.associatedCompanyCode?.toUpperCase() === companyCode.toUpperCase() && acc.role === 'staff');
  const companyIssues = issues.filter(issue => issue.companyCode?.toUpperCase() === companyCode.toUpperCase());

  // Registration requests for this company code (case-insensitive for robustness)
  const pendingRequests = accounts.filter(acc => 
    acc.status === 'pending' && 
    acc.associatedCompanyCode?.toUpperCase() === companyCode.toUpperCase()
  );

  // Get total count of assets linked to employees in this company
  const allCompanyAssets: RoomAsset[] = companyEmployees.reduce((accList: RoomAsset[], emp) => {
    if (emp.roomAssets) {
      return [...accList, ...emp.roomAssets];
    }
    return accList;
  }, []);

  // Stats calculation
  const totalAssetsCount = allCompanyAssets.length;
  const totalEmployeesCount = companyEmployees.filter(e => e.status === 'approved').length;
  const totalStaffCount = companyStaff.filter(s => s.status === 'approved').length;
  const openIssuesCount = companyIssues.filter(i => i.status !== 'Resolved').length;
  const resolvedIssuesCount = companyIssues.filter(i => i.status === 'Resolved').length;
  const pendingRegistrationsCount = pendingRequests.length;
  const maintenanceCount = companyIssues.filter(i => i.status === 'Under Repair').length;

  const handleApproveEmployeeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setApprovalError('');

    if (!roomInput.trim()) {
      setApprovalError('Room number is required!');
      return;
    }

    if (!pendingEmpToApprove) return;

    // Validation: Uniqueness constraint: Room Number and Floor Number combination cannot already exist for this company!
    const roomExists = companyEmployees.some(emp => 
      emp.status === 'approved' &&
      emp.floorNumber?.toLowerCase() === floorInput.toLowerCase() &&
      emp.roomNumber?.toLowerCase() === roomInput.trim().toLowerCase()
    );

    if (roomExists) {
      setApprovalError(`Validation Error: ${floorInput} - ${roomInput.trim()} is already allocated to another active employee!`);
      return;
    }

    // Auto-generate defaults for their room
    const defaultAssets = DEFAULT_ROOM_ITEMS(`${floorInput}, ${roomInput.trim()}`);

    onApproveEmployee(pendingEmpToApprove.id, floorInput, roomInput.trim(), defaultAssets);
    
    // Reset wizard
    setPendingEmpToApprove(null);
    setRoomInput('');
    setApprovalError('');
  };

  const handleAddRoomItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomItemName.trim() || !selectedEmpForRoom) return;

    const assetId = generateAssetId(newRoomItemCategory.slice(0, 4).toUpperCase());
    const asset: RoomAsset = {
      id: assetId,
      name: newRoomItemName.trim(),
      category: newRoomItemCategory,
      qrCode: `QR-${newRoomItemCategory.toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`,
      status: 'Operational',
      location: `${selectedEmpForRoom.floorNumber}, ${selectedEmpForRoom.roomNumber}`,
      addedDate: new Date().toISOString().split('T')[0]
    };

    onAddCustomRoomAsset(selectedEmpForRoom.id, asset);
    
    // Update selected employee in UI view
    setSelectedEmpForRoom(prev => {
      if (!prev) return null;
      return {
        ...prev,
        roomAssets: prev.roomAssets ? [...prev.roomAssets, asset] : [asset]
      };
    });

    setNewRoomItemName('');
  };

  const handleRemoveRoomItem = (assetId: string) => {
    if (!selectedEmpForRoom) return;
    onRemoveCustomRoomAsset(selectedEmpForRoom.id, assetId);

    // Update selected employee in UI view
    setSelectedEmpForRoom(prev => {
      if (!prev) return null;
      return {
        ...prev,
        roomAssets: prev.roomAssets ? prev.roomAssets.filter(item => item.id !== assetId) : []
      };
    });
  };

  const handleAssignIssueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssueToAssign || !assignStaffId) return;

    const selectedStaffObj = companyStaff.find(s => s.id === assignStaffId);
    if (!selectedStaffObj) return;

    onAssignIssue(selectedIssueToAssign.id, assignStaffId, selectedStaffObj.name, assignMessage);
    
    // Close modal
    setSelectedIssueToAssign(null);
    setAssignStaffId('');
    setAssignMessage('');
  };

  // Filter Issues
  const filteredIssues = companyIssues.filter(issue => {
    const matchesSearch = issue.problem.toLowerCase().includes(issueSearch.toLowerCase()) || 
                          issue.assetName.toLowerCase().includes(issueSearch.toLowerCase()) ||
                          issue.id.toLowerCase().includes(issueSearch.toLowerCase()) ||
                          issue.reportedByUserName.toLowerCase().includes(issueSearch.toLowerCase());
    
    const matchesStatus = issueStatusFilter === 'all' ? true : issue.status === issueStatusFilter;
    const matchesPriority = issuePriorityFilter === 'all' ? true : issue.priority === issuePriorityFilter;

    return matchesSearch && matchesStatus && matchesPriority;
  }).sort((a, b) => {
    if (issueSortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (issueSortBy === 'priority-high') {
      const priorityWeights = { 'Urgent': 4, 'High': 3, 'Medium': 2, 'Low': 1 };
      return priorityWeights[b.priority] - priorityWeights[a.priority];
    }
    return 0;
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
          <source src="/dashboardL.mp4" type="video/mp4" />
        </video>
        {/* Deep translucent watery glass overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/85 via-slate-950/75 to-black/85 backdrop-blur-[0.5px]"></div>
      </div>

      {/* Top Header */}
      <header className="bg-white/[0.02] border-b border-white/[0.08] backdrop-blur-xl px-6 py-4 flex items-center justify-between shadow-[0_4px_30px_rgba(0,0,0,0.5)] relative z-20 transition-all duration-300 hover:border-blue-500/25">
        <div className="flex items-center gap-3">
          <div className={`h-10 w-10 rounded-xl ${logo ? 'bg-black/40' : themeConfig.primaryBg} flex items-center justify-center overflow-hidden shadow-[0_0_15px_rgba(59,130,246,0.15)] border border-white/[0.08]`}>
            {logo ? (
              <img src={logo} alt="Logo" className="h-full w-full object-contain" referrerPolicy="no-referrer" />
            ) : (
              <Building2 className="h-5 w-5 text-white" />
            )}
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
              {currentUser.companyName || 'FixFlow Enterprise'} <span className="text-[10px] bg-white/[0.04] text-neutral-300 px-2 py-0.5 rounded-full border border-white/[0.08] font-mono font-bold uppercase">{companyCode}</span>
            </h1>
            <p className="text-[11px] text-neutral-400">FixFlow MMS • Company Administrator Portal</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden md:block">
            <div className="text-xs font-bold text-neutral-200">{currentUser.name}</div>
            <div className="text-[10px] text-neutral-400 font-semibold uppercase tracking-wider">Company Owner</div>
          </div>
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

      {/* Grid Layout of Navigation Sidebar and Content */}
      <div className="flex flex-1 flex-col lg:flex-row relative z-10">
        {/* Navigation Sidebar */}
        <aside className="w-full lg:w-64 bg-white/[0.01] border-b lg:border-r lg:border-b-0 border-white/[0.06] p-4 flex flex-row overflow-x-auto lg:flex-col gap-2 lg:gap-1.5 flex-shrink-0 scrollbar-none backdrop-blur-lg">
          <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest px-3 mb-3 hidden lg:block opacity-60">Enterprise Controls</div>
          
          <motion.button
            whileHover={{ scale: 1.02, x: 2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveTab('overview')}
            className={`flex-shrink-0 lg:w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
              activeTab === 'overview' 
                ? 'bg-gradient-to-r from-blue-500/20 to-indigo-500/15 backdrop-blur-md text-white border border-blue-400/30 shadow-[0_4px_15px_rgba(59,130,246,0.25)]' 
                : 'text-neutral-400 hover:bg-white/[0.03] hover:text-white border border-transparent'
            }`}
          >
            <BarChart2 className="h-4 w-4" />
            <span>Dashboard Overview</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02, x: 2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveTab('issues')}
            className={`flex-shrink-0 lg:w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
              activeTab === 'issues' 
                ? 'bg-gradient-to-r from-blue-500/20 to-indigo-500/15 backdrop-blur-md text-white border border-blue-400/30 shadow-[0_4px_15px_rgba(59,130,246,0.25)]' 
                : 'text-neutral-400 hover:bg-white/[0.03] hover:text-white border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-4 w-4" />
              <span>Issue Backlog</span>
            </div>
            {openIssuesCount > 0 && (
              <span className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[10px] px-2 py-0.5 rounded-full font-black shadow-[0_0_10px_rgba(59,130,246,0.4)]">
                {openIssuesCount}
              </span>
            )}
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02, x: 2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveTab('staff')}
            className={`flex-shrink-0 lg:w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
              activeTab === 'staff' 
                ? 'bg-gradient-to-r from-blue-500/20 to-indigo-500/15 backdrop-blur-md text-white border border-blue-400/30 shadow-[0_4px_15px_rgba(59,130,246,0.25)]' 
                : 'text-neutral-400 hover:bg-white/[0.03] hover:text-white border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3">
              <Wrench className="h-4 w-4" />
              <span>Technicians</span>
            </div>
            <span className="ml-2 lg:ml-auto bg-white/[0.05] text-neutral-300 text-[10px] px-2 py-0.5 rounded-md border border-white/[0.08] font-mono font-bold">
              {totalStaffCount}
            </span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02, x: 2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveTab('employees')}
            className={`flex-shrink-0 lg:w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
              activeTab === 'employees' 
                ? 'bg-gradient-to-r from-blue-500/20 to-indigo-500/15 backdrop-blur-md text-white border border-blue-400/30 shadow-[0_4px_15px_rgba(59,130,246,0.25)]' 
                : 'text-neutral-400 hover:bg-white/[0.03] hover:text-white border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3">
              <Users className="h-4 w-4" />
              <span>Employees & Rooms</span>
            </div>
            <span className="ml-2 lg:ml-auto bg-white/[0.05] text-neutral-300 text-[10px] px-2 py-0.5 rounded-md border border-white/[0.08] font-mono font-bold">
              {totalEmployeesCount}
            </span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02, x: 2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveTab('analytics')}
            className={`flex-shrink-0 lg:w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
              activeTab === 'analytics' 
                ? 'bg-gradient-to-r from-blue-500/20 to-indigo-500/15 backdrop-blur-md text-white border border-blue-400/30 shadow-[0_4px_15px_rgba(59,130,246,0.25)]' 
                : 'text-neutral-400 hover:bg-white/[0.03] hover:text-white border border-transparent'
            }`}
          >
            <TrendingUp className="h-4 w-4" />
            <span>Diagnostics & Reports</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02, x: 2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveTab('settings')}
            className={`flex-shrink-0 lg:w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
              activeTab === 'settings' 
                ? 'bg-gradient-to-r from-blue-500/20 to-indigo-500/15 backdrop-blur-md text-white border border-blue-400/30 shadow-[0_4px_15px_rgba(59,130,246,0.25)]' 
                : 'text-neutral-400 hover:bg-white/[0.03] hover:text-white border border-transparent'
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>Company Settings</span>
          </motion.button>

          {/* Quick Registration Queue Widget */}
          {pendingRegistrationsCount > 0 && (
            <div className="hidden lg:block pt-6 border-t border-white/[0.08] mt-6 px-3 space-y-2">
              <h4 className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest opacity-60">Join Requests</h4>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab('employees')}
                className="w-full bg-gradient-to-r from-blue-600/40 to-indigo-600/30 hover:from-blue-600/50 hover:to-indigo-600/40 text-white font-bold px-3 py-2 rounded-xl text-[10px] uppercase tracking-wider flex items-center justify-between border border-blue-400/30 shadow-lg shadow-blue-950/20 cursor-pointer"
              >
                <span>{pendingRegistrationsCount} Requests</span>
                <ChevronRight className="h-3.5 w-3.5 animate-pulse" />
              </motion.button>
            </div>
          )}
        </aside>

        {/* Core Content Area */}
        <main className="flex-1 p-6 overflow-y-auto max-w-7xl mx-auto w-full space-y-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="space-y-6"
            >
              {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-extrabold text-white">Command Dashboard</h2>
                  <p className="text-xs text-slate-400">Enterprise operational parameters and assets breakdown.</p>
                </div>
                <div className="text-right text-xs text-slate-500 font-mono">
                  Operational Company Code: {companyCode}
                </div>
              </div>

              {/* Stats Counters */}
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                <div className="bg-white/[0.02] border border-white/[0.08] p-4 rounded-2xl backdrop-blur-md shadow-[0_4px_20px_rgba(0,0,0,0.3)] transition-all duration-300 hover:border-blue-400/30 hover:bg-white/[0.04] space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Room Assets</span>
                  <div className="text-2xl font-black text-white font-mono">{totalAssetsCount}</div>
                </div>

                <div className="bg-white/[0.02] border border-white/[0.08] p-4 rounded-2xl backdrop-blur-md shadow-[0_4px_20px_rgba(0,0,0,0.3)] transition-all duration-300 hover:border-rose-400/30 hover:bg-white/[0.04] space-y-1">
                  <span className="text-[10px] text-rose-400 uppercase font-bold block">Open Tickets</span>
                  <div className="text-2xl font-black text-rose-400 font-mono">{openIssuesCount}</div>
                </div>

                <div className="bg-white/[0.02] border border-white/[0.08] p-4 rounded-2xl backdrop-blur-md shadow-[0_4px_20px_rgba(0,0,0,0.3)] transition-all duration-300 hover:border-emerald-400/30 hover:bg-white/[0.04] space-y-1">
                  <span className="text-[10px] text-emerald-400 uppercase font-bold block">Resolved Issues</span>
                  <div className="text-2xl font-black text-emerald-400 font-mono">{resolvedIssuesCount}</div>
                </div>

                <div className="bg-white/[0.02] border border-white/[0.08] p-4 rounded-2xl backdrop-blur-md shadow-[0_4px_20px_rgba(0,0,0,0.3)] transition-all duration-300 hover:border-indigo-400/30 hover:bg-white/[0.04] space-y-1">
                  <span className="text-[10px] text-indigo-400 uppercase font-bold block">Technicians</span>
                  <div className="text-2xl font-black text-indigo-400 font-mono">{totalStaffCount}</div>
                </div>

                <div className="bg-white/[0.02] border border-white/[0.08] p-4 rounded-2xl backdrop-blur-md shadow-[0_4px_20px_rgba(0,0,0,0.3)] transition-all duration-300 hover:border-violet-400/30 hover:bg-white/[0.04] space-y-1 col-span-2 md:col-span-1">
                  <span className="text-[10px] text-violet-400 uppercase font-bold block">Employees</span>
                  <div className="text-2xl font-black text-violet-400 font-mono">{totalEmployeesCount}</div>
                </div>
              </div>

              {/* Sub-layout: Recent Complaints + Quick Actions */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Recent Complaints */}
                <div className="lg:col-span-7 space-y-3 bg-white/[0.02] border border-white/[0.08] p-5 rounded-2xl backdrop-blur-md shadow-[0_4px_25px_rgba(0,0,0,0.4)]">
                  <div className="flex justify-between items-center pb-2 border-b border-white/[0.08]">
                    <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">Recent Complaints</h3>
                    <button onClick={() => setActiveTab('issues')} className="text-xs text-blue-400 hover:underline">View All</button>
                  </div>

                  {companyIssues.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-6">No reported room issues registered.</p>
                  ) : (
                    <div className="space-y-3">
                      {companyIssues.slice(0, 5).map(issue => (
                        <div 
                          key={issue.id} 
                          onClick={() => { setActiveTab('issues'); setSelectedIssueToAssign(issue); }}
                          className="bg-white/[0.01] border border-white/[0.05] rounded-xl p-3 hover:border-blue-500/30 hover:bg-white/[0.03] transition-all flex items-center justify-between cursor-pointer"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono text-slate-450 font-bold">{issue.id}</span>
                              <span className="text-slate-600 text-[9px]">•</span>
                              <span className="text-[10px] text-slate-500 font-mono uppercase">{issue.assetId}</span>
                            </div>
                            <h4 className="text-xs font-bold text-slate-200">{issue.problem}</h4>
                            <p className="text-[10px] text-slate-500">Reporter: {issue.reportedByUserName}</p>
                          </div>

                          <div className="flex items-center gap-2">
                            {issue.status === 'Reported' && <span className="text-[9px] bg-amber-950/40 text-amber-400 border border-amber-900/40 px-2 py-0.5 rounded font-bold uppercase">Reported</span>}
                            {issue.status === 'Assigned' && <span className="text-[9px] bg-blue-950/40 text-blue-400 border border-blue-900/40 px-2 py-0.5 rounded font-bold uppercase">Assigned</span>}
                            {issue.status === 'Under Repair' && <span className="text-[9px] bg-purple-950/40 text-purple-400 border border-purple-900/40 px-2 py-0.5 rounded font-bold uppercase">Under Repair</span>}
                            {issue.status === 'Resolved' && <span className="text-[9px] bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 px-2 py-0.5 rounded font-bold uppercase">Resolved</span>}
                            <ChevronRight className="h-4 w-4 text-slate-650" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Operations quick summary */}
                <div className="lg:col-span-5 bg-white/[0.02] border border-white/[0.08] p-5 rounded-2xl backdrop-blur-md shadow-[0_4px_25px_rgba(0,0,0,0.4)] space-y-4">
                  <h3 className="text-sm font-extrabold text-white uppercase tracking-wider pb-2 border-b border-white/[0.08]">Quick Operations Guide</h3>
                  
                  <div className="space-y-3 text-xs">
                    <div className="flex gap-3">
                      <div className="h-6 w-6 rounded-full bg-blue-950 text-blue-400 flex items-center justify-center font-bold font-mono border border-blue-900/30">1</div>
                      <div>
                        <h4 className="font-bold text-slate-300">Register Employees</h4>
                        <p className="text-slate-500 text-[11px] mt-0.5">Go to "Employees" tab and approve pending registration requests. Must assign a unique Room & Floor code.</p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <div className="h-6 w-6 rounded-full bg-blue-950 text-blue-400 flex items-center justify-center font-bold font-mono border border-blue-900/30">2</div>
                      <div>
                        <h4 className="font-bold text-slate-300">Dispatch Jobs to Staff</h4>
                        <p className="text-slate-500 text-[11px] mt-0.5">Under "Issue Backlog", select any Reported complaint, click Assign and hand off the task to a system technician.</p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <div className="h-6 w-6 rounded-full bg-blue-950 text-blue-400 flex items-center justify-center font-bold font-mono border border-blue-900/30">3</div>
                      <div>
                        <h4 className="font-bold text-slate-300">Custom Room Inventory</h4>
                        <p className="text-slate-500 text-[11px] mt-0.5">Select any active employee in the directory to modify their room asset log and instantly fetch individual asset codes & QR graphics.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'issues' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <h2 className="text-xl font-extrabold text-white">Enterprise Incident Backlog</h2>
                  <p className="text-xs text-slate-400">Search, triage, and dispatch room service complaints.</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Search tickets, assets, reporters..."
                      value={issueSearch}
                      onChange={e => setIssueSearch(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 w-full sm:w-48 font-medium"
                    />
                  </div>

                  <select
                    value={issueStatusFilter}
                    onChange={e => setIssueStatusFilter(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="all">All States</option>
                    <option value="Reported">Reported</option>
                    <option value="Assigned">Assigned</option>
                    <option value="Under Repair">Under Repair</option>
                    <option value="Resolved">Resolved</option>
                  </select>

                  <select
                    value={issuePriorityFilter}
                    onChange={e => setIssuePriorityFilter(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="all">All Priorities</option>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>

                  <select
                    value={issueSortBy}
                    onChange={e => setIssueSortBy(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500 font-mono"
                  >
                    <option value="newest">Sort: Newest</option>
                    <option value="priority-high">Sort: Priority</option>
                  </select>
                </div>
              </div>

              {filteredIssues.length === 0 ? (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-12 text-center text-slate-500 text-xs">
                  No issues recorded matching active parameters.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredIssues.map(issue => (
                    <div 
                      key={issue.id} 
                      className="bg-slate-950 border border-slate-800 rounded-xl p-5 hover:border-indigo-500/20 transition-all space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-900">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-indigo-400">{issue.id}</span>
                            <span className="text-slate-600">•</span>
                            <span className="text-xs text-slate-400 font-mono">Asset ID: {issue.assetId}</span>
                          </div>
                          <h3 className="font-extrabold text-white text-base">{issue.problem}</h3>
                          <div className="text-[11px] text-slate-500">
                            Reported by <strong className="text-slate-300">{issue.reportedByUserName}</strong> on {issue.issueStartDate} ({issue.timeOfDay} Period)
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-start sm:self-center">
                          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                            issue.priority === 'Urgent' ? 'bg-red-950 text-red-400' :
                            issue.priority === 'High' ? 'bg-amber-950 text-amber-400' :
                            issue.priority === 'Medium' ? 'bg-blue-950 text-blue-400' :
                            'bg-slate-800 text-slate-300'
                          }`}>
                            {issue.priority} Priority
                          </span>

                          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                            issue.status === 'Resolved' ? 'bg-emerald-950 text-emerald-400' :
                            issue.status === 'Under Repair' ? 'bg-purple-950 text-purple-400 animate-pulse' :
                            issue.status === 'Assigned' ? 'bg-blue-950 text-blue-400' :
                            'bg-amber-950 text-amber-400'
                          }`}>
                            {issue.status}
                          </span>
                        </div>
                      </div>

                      {/* Display original complaint text */}
                      <div className="bg-slate-900 p-3.5 rounded-lg text-xs border border-slate-850/60 font-mono text-slate-300">
                        <span className="text-slate-500 uppercase block font-bold text-[9px] tracking-wider mb-1 font-sans">Raw Urdu/Hindi Message from Employee</span>
                        "{issue.rawComplaint}"
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1 text-xs">
                        {/* Assignment Details */}
                        <div>
                          {issue.assignedToStaffName ? (
                            <p className="text-slate-400">
                              Assigned Staff: <strong className="text-indigo-400">{issue.assignedToStaffName}</strong>
                              {issue.adminMessage && <span className="block text-[11px] text-slate-500 italic mt-0.5">Instruction: "{issue.adminMessage}"</span>}
                            </p>
                          ) : (
                            <p className="text-amber-400 font-medium flex items-center gap-1.5 animate-pulse">
                              <AlertTriangle className="h-4 w-4" /> Waiting to be assigned to a technician
                            </p>
                          )}
                        </div>

                        {/* Action buttons */}
                        <div className="flex gap-2">
                          {/* Assignment flow */}
                          {!issue.assignedToStaffId && issue.status !== 'Resolved' && (
                            <button
                              onClick={() => setSelectedIssueToAssign(issue)}
                              className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-lg text-xs cursor-pointer shadow-lg shadow-indigo-600/10"
                            >
                              [ Transfer Work to Staff / Assign ]
                            </button>
                          )}

                          {/* Quick Priority Toggle */}
                          {issue.status !== 'Resolved' && (
                            <select
                              value={issue.priority}
                              onChange={e => onUpdateIssuePriority(issue.id, e.target.value as any)}
                              className="bg-slate-900 border border-slate-800 text-slate-300 rounded-lg text-xs px-2.5 py-2 focus:outline-none focus:border-indigo-500"
                            >
                              <option value="Low">Low</option>
                              <option value="Medium">Medium</option>
                              <option value="High">High</option>
                              <option value="Urgent">Urgent</option>
                            </select>
                          )}

                          {/* Delete Option */}
                          {onDeleteIssue && (
                            <button
                              onClick={() => {
                                if (confirm(`Are you absolutely sure you want to permanently delete ticket ${issue.id}?`)) {
                                  onDeleteIssue(issue.id);
                                }
                              }}
                              className="p-2 bg-slate-900 hover:bg-red-950/40 text-slate-500 hover:text-red-400 border border-slate-800 hover:border-red-900/40 rounded-lg cursor-pointer transition-colors"
                              title="Delete Ticket"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Resolve Service Details summary */}
                      {issue.status === 'Resolved' && (
                        <div className="bg-emerald-950/20 border border-emerald-900/40 p-4 rounded-lg text-xs space-y-2">
                          <p className="text-emerald-400 font-bold uppercase tracking-wider block">Service Completion Notes by {issue.assignedToStaffName}</p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-slate-300">
                            <div>
                              <span className="text-slate-500 block">Inspection Findings</span>
                              <span className="font-medium text-slate-200">{issue.inspectionNotes}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Parts Used/Replaced</span>
                              <span className="font-medium text-slate-200">{issue.partsUsed || 'None recorded'}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Audit cost</span>
                              <span className="font-bold text-emerald-400 font-mono">PKR {issue.repairCost?.toLocaleString() || 0}</span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Log History timeline details */}
                      <div>
                        <details className="cursor-pointer group">
                          <summary className="text-[10px] text-slate-500 group-hover:text-slate-300 font-semibold uppercase tracking-wider select-none">
                            View Ticket Audit Logs ({issue.history.length})
                          </summary>
                          <div className="mt-3 pl-3 border-l border-slate-850 space-y-2.5 pt-1">
                            {issue.history.map((hist, hIdx) => (
                              <div key={hIdx} className="text-xs relative">
                                <span className="absolute -left-[17px] top-1 h-1.5 w-1.5 rounded-full bg-slate-700 ring-4 ring-slate-950"></span>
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
                              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1">
                                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                Live Ticket Chatroom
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
                                <p className="text-slate-500 italic py-2 text-center">No messages yet. Start the conversation with the employee/technician!</p>
                              ) : (
                                chatMessages.filter(msg => msg.ticketId === issue.id).map((msg) => {
                                  const isMe = msg.senderId === currentUser.id;
                                  return (
                                    <div 
                                      key={msg.id} 
                                      className={`p-2 rounded-lg max-w-[85%] ${
                                        isMe 
                                          ? 'bg-indigo-600 text-white self-end text-right' 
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
                                className="flex-1 bg-black border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (chatInputText.trim() && onSendChatMessage) {
                                    onSendChatMessage(issue.id, chatInputText);
                                    setChatInputText('');
                                  }
                                }}
                                className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold"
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

              {/* Assignment modal/overlay dialog */}
              {selectedIssueToAssign && (
                <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                  <form onSubmit={handleAssignIssueSubmit} className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl text-left">
                    <div className="flex justify-between items-center">
                      <h3 className="font-bold text-white flex items-center gap-2">
                        <Wrench className="h-5 w-5 text-indigo-400" />
                        Dispatch Job to Staff
                      </h3>
                      <button 
                        type="button"
                        onClick={() => setSelectedIssueToAssign(null)}
                        className="text-slate-400 hover:text-slate-200 cursor-pointer"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-lg text-xs space-y-1">
                      <p className="text-slate-400">Ticket ID: <span className="text-indigo-400 font-mono font-bold">{selectedIssueToAssign.id}</span></p>
                      <p className="font-bold text-slate-200">{selectedIssueToAssign.problem}</p>
                      <p className="text-slate-500">Asset: {selectedIssueToAssign.assetName} ({selectedIssueToAssign.assetId})</p>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-400 block mb-1">Select Technician (Staff)</label>
                      <select
                        value={assignStaffId}
                        onChange={e => setAssignStaffId(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 font-semibold"
                        required
                      >
                        <option value="">-- Choose Staff Technician --</option>
                        {companyStaff.filter(s => s.status === 'approved').map(staff => (
                          <option key={staff.id} value={staff.id}>
                            {staff.name} ({staff.designation || 'Technician'})
                          </option>
                        ))}
                      </select>
                      {companyStaff.filter(s => s.status === 'approved').length === 0 && (
                        <p className="text-rose-400 text-[11px] mt-1">Warning: No approved technicians are registered. Go to "Technicians" tab to approve or add staff.</p>
                      )}
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-400 block mb-1">Optional Message / Instruction for Technician</label>
                      <textarea
                        value={assignMessage}
                        onChange={e => setAssignMessage(e.target.value)}
                        placeholder="e.g. Please check the ventilation fan compressor. This has priority."
                        rows={3}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 resize-none font-medium"
                      />
                    </div>

                    <div className="pt-2 border-t border-slate-850 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedIssueToAssign(null)}
                        className="bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold px-4 py-2 rounded-lg text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={!assignStaffId}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-5 py-2 rounded-lg text-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        Dispatch Job
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {activeTab === 'staff' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <h2 className="text-xl font-extrabold text-white">Technicians Register (Staff)</h2>
                  <p className="text-xs text-slate-400">View, suspend, or activate company service engineers.</p>
                </div>

                <button
                  onClick={() => setShowAddStaffForm(!showAddStaffForm)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-lg text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Add New Technician
                </button>
              </div>

              {/* Staff/Technician Access Requests Waiting Approval */}
              {pendingRequests.filter(r => r.role === 'staff').length > 0 && (
                <div className="space-y-3 bg-amber-950/20 border border-amber-900/40 rounded-xl p-5 animate-pulse-once">
                  <h3 className="text-sm font-extrabold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Clock className="h-4 w-4" /> Technician Access Requests Waiting Approval ({pendingRequests.filter(r => r.role === 'staff').length})
                  </h3>
                  <p className="text-xs text-slate-400">The following technicians registered using your company's unique invitation code. Approve their request to activate their dispatch dashboard.</p>
                  
                  <div className="space-y-3 pt-2">
                    {pendingRequests.filter(r => r.role === 'staff').map(req => (
                      <div key={req.id} className="bg-slate-950 border border-slate-850 p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-0.5">
                          <h4 className="font-extrabold text-white text-sm">{req.name}</h4>
                          <p className="text-xs text-slate-500">{req.email} • ID: {req.id}</p>
                          <p className="text-[11px] text-amber-400 font-semibold">{req.designation || 'Field Technician'}</p>
                        </div>

                        <div className="flex gap-2 items-center">
                          <button
                            onClick={() => onUpdateUserStatus(req.id, 'approved')}
                            className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-extrabold px-4 py-2 rounded-lg text-xs cursor-pointer shadow-lg shadow-emerald-500/10"
                          >
                            Approve Access
                          </button>
                          <button
                            onClick={() => onRejectAccount(req.id)}
                            className="bg-red-950 hover:bg-red-900/40 text-red-400 border border-red-900/50 px-4 py-2 rounded-lg text-xs cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Add staff manually form */}
              {showAddStaffForm && (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
                  <h3 className="font-extrabold text-white text-sm">Register Staff Member</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1 font-semibold uppercase">Full Name</label>
                      <input type="text" value={newStaffName} onChange={e=>setNewStaffName(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white" placeholder="Muhammad Rizwan" />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1 font-semibold uppercase">Email Address</label>
                      <input type="email" value={newStaffEmail} onChange={e=>setNewStaffEmail(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white" placeholder="rizwan@fixflow.ai" />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1 font-semibold uppercase">Username</label>
                      <input type="text" value={newStaffUsername} onChange={e=>setNewStaffUsername(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white" placeholder="rizwan" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1 font-semibold uppercase">Password</label>
                      <input type="text" value={newStaffPassword} onChange={e=>setNewStaffPassword(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white" placeholder="password123" />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1 font-semibold uppercase">Designation</label>
                      <input type="text" value={newStaffDesignation} onChange={e=>setNewStaffDesignation(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white" />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1 font-semibold uppercase">Salary (PKR)</label>
                      <input type="number" value={newStaffSalary} onChange={e=>setNewStaffSalary(Number(e.target.value))} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono" />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-900">
                    <button type="button" onClick={()=>setShowAddStaffForm(false)} className="bg-slate-800 text-slate-300 px-4 py-1.5 rounded-lg text-xs">Cancel</button>
                    <button 
                      type="button" 
                      onClick={() => {
                        if (!newStaffName || !newStaffEmail || !newStaffUsername || !newStaffPassword) return;
                        onApproveStaff({
                          id: 'staff-' + Math.floor(1000 + Math.random()*9000),
                          name: newStaffName,
                          email: newStaffEmail,
                          username: newStaffUsername,
                          password: newStaffPassword,
                          role: 'staff',
                          status: 'approved',
                          associatedCompanyCode: companyCode,
                          designation: newStaffDesignation,
                          salary: newStaffSalary,
                          dateJoined: new Date().toISOString().split('T')[0]
                        } as any);
                        setShowAddStaffForm(false);
                        setNewStaffName('');
                        setNewStaffEmail('');
                        setNewStaffUsername('');
                        setNewStaffPassword('');
                      }} 
                      className="bg-indigo-600 text-white px-5 py-1.5 rounded-lg text-xs font-bold"
                    >
                      Save Staff Member
                    </button>
                  </div>
                </div>
              )}

              {/* Staff table list */}
              <div className="bg-slate-950 border border-slate-850 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 uppercase text-[10px] font-bold">
                    <tr>
                      <th className="p-4">Name / ID</th>
                      <th className="p-4">Role Designation</th>
                      <th className="p-4">Staff Contact</th>
                      <th className="p-4">Audit State</th>
                      <th className="p-4 text-right">Operational Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900">
                    {companyStaff.map(staff => {
                      const isExpanded = expandedStaffHistoryId === staff.id;
                      const resolvedRepairs = companyIssues.filter(
                        issue => issue.assignedToStaffId === staff.id && issue.status === 'Resolved'
                      );
                      return (
                        <React.Fragment key={staff.id}>
                          <tr className="hover:bg-slate-900/40">
                            <td className="p-4">
                              <div>
                                <span className="font-extrabold text-slate-200 text-sm block">{staff.name}</span>
                                <span className="text-[10px] text-slate-500 font-mono">ID: {staff.id}</span>
                              </div>
                            </td>
                            <td className="p-4 font-mono">{staff.designation || 'Technician'}</td>
                            <td className="p-4">
                              <div>
                                <span className="block">{staff.email}</span>
                                <span className="text-[10px] text-slate-500 block font-mono">@{staff.username}</span>
                              </div>
                            </td>
                            <td className="p-4">
                              {staff.status === 'approved' ? (
                                <span className="text-emerald-400 font-bold flex items-center gap-1"><CheckCircle className="h-3.5 w-3.5" /> Active</span>
                              ) : staff.status === 'pending' ? (
                                <span className="text-amber-400 font-bold flex items-center gap-1 animate-pulse"><Clock className="h-3.5 w-3.5" /> Pending Approval</span>
                              ) : (
                                <span className="text-red-400 font-bold flex items-center gap-1"><X className="h-3.5 w-3.5" /> Suspended</span>
                              )}
                            </td>
                            <td className="p-4 text-right">
                              <div className="flex justify-end items-center gap-2">
                                {staff.status === 'approved' && (
                                  <button
                                    onClick={() => setExpandedStaffHistoryId(isExpanded ? null : staff.id)}
                                    className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer flex items-center gap-1 transition-all ${
                                      isExpanded 
                                        ? 'bg-white text-black' 
                                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                    }`}
                                  >
                                    <History className="h-3 w-3" />
                                    {isExpanded ? 'Close Log' : `View Log (${resolvedRepairs.length})`}
                                  </button>
                                )}

                                {staff.status === 'pending' && (
                                  <button
                                    onClick={() => onUpdateUserStatus(staff.id, 'approved')}
                                    className="bg-emerald-600 text-slate-950 font-bold px-2 py-1 rounded text-[10px] hover:bg-emerald-500 cursor-pointer"
                                  >
                                    Approve
                                  </button>
                                )}

                                {staff.status === 'approved' && (
                                  <button
                                    onClick={() => onUpdateUserStatus(staff.id, 'rejected')}
                                    className="bg-amber-950 text-amber-400 border border-amber-900/60 font-medium px-2 py-1 rounded text-[10px] hover:bg-amber-900/40 cursor-pointer"
                                  >
                                    Suspend
                                  </button>
                                )}

                                {staff.status === 'rejected' && (
                                  <button
                                    onClick={() => onUpdateUserStatus(staff.id, 'approved')}
                                    className="bg-emerald-950 text-emerald-400 border border-emerald-900/60 font-medium px-2 py-1 rounded text-[10px] hover:bg-emerald-900/40 cursor-pointer"
                                  >
                                    Activate
                                  </button>
                                )}

                                <button
                                  onClick={() => {
                                    setDeleteConfirm({
                                      isOpen: true,
                                      title: "Confirm Technician Purge",
                                      description: `Are you absolutely sure you want to permanently delete the technician account for "${staff.name}"? This will terminate their workspace access.`,
                                      onConfirm: () => onDeleteUser(staff.id)
                                    });
                                  }}
                                  className="text-red-400 hover:text-red-300 p-1 cursor-pointer"
                                  title="Remove Technician"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>

                          {/* Expanded History Row */}
                          {isExpanded && (
                            <tr className="bg-slate-950/60">
                              <td colSpan={5} className="p-4 border-l-2 border-white">
                                <div className="space-y-3">
                                  <div className="flex justify-between items-center">
                                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                                      <History className="h-3.5 w-3.5 text-yellow-500" />
                                      {staff.name}'s Repair & Service History Logs
                                    </h4>
                                    <span className="text-[10px] text-slate-400 font-mono">
                                      Resolved Tickets: {resolvedRepairs.length}
                                    </span>
                                  </div>

                                  {resolvedRepairs.length === 0 ? (
                                    <p className="text-xs text-slate-500 italic p-3 bg-slate-900/50 rounded-lg border border-slate-900">
                                      No resolved repairs recorded under this technician account yet.
                                    </p>
                                  ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
                                      {resolvedRepairs.map(rep => {
                                        // Find reporting employee to show who was helped
                                        const empUser = accounts.find(a => a.username === rep.reportedByUserName);
                                        return (
                                          <div key={rep.id} className="bg-slate-900 border border-slate-850 p-3 rounded-lg space-y-2">
                                            <div className="flex justify-between text-[10px] font-mono">
                                              <span className="text-yellow-500 font-bold">{rep.id}</span>
                                              <span className="text-slate-400">{rep.history[rep.history.length - 1]?.date || 'Resolved Date'}</span>
                                            </div>

                                            <div className="space-y-0.5">
                                              <span className="text-[9px] uppercase font-bold text-slate-500 block">Complaining Employee</span>
                                              <span className="text-xs font-semibold text-slate-200">
                                                {rep.reportedByUserName} {empUser ? `(Room ${empUser.roomNumber || 'N/A'}, Floor ${empUser.floorNumber || 'N/A'})` : ''}
                                              </span>
                                            </div>

                                            <div className="space-y-0.5">
                                              <span className="text-[9px] uppercase font-bold text-slate-500 block">Fixed Asset & Problem</span>
                                              <span className="text-xs font-extrabold text-white block">{rep.assetName}</span>
                                              <p className="text-xs text-slate-400 line-clamp-1 italic">"{rep.problem}"</p>
                                            </div>

                                            <div className="bg-slate-950 p-2 rounded border border-slate-850 space-y-1">
                                              <span className="text-[9px] uppercase font-bold text-yellow-500 block">Maintenance Inspection Notes</span>
                                              <p className="text-xs text-slate-300 leading-relaxed">"{rep.inspectionNotes || 'No notes left'}"</p>
                                            </div>

                                            <div className="flex justify-between text-[10px] font-mono bg-slate-950 p-1.5 rounded border border-slate-900">
                                              <span className="text-slate-400">Parts: <strong className="text-slate-200">{rep.partsUsed || 'None'}</strong></span>
                                              <span className="text-emerald-400 font-bold">Cost: PKR {rep.repairCost?.toLocaleString()}</span>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}

                    {companyStaff.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-500">
                          No technicians registered under this organization code yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'employees' && (
            <div className="space-y-6">
              {/* Employee Join Request Review Queue */}
              {pendingRequests.filter(r => r.role === 'employee').length > 0 && (
                <div className="space-y-3 bg-amber-950/20 border border-amber-900/40 rounded-xl p-5">
                  <h3 className="text-sm font-extrabold text-amber-400 uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
                    <Clock className="h-4 w-4" /> Employee Access Requests Waiting Approval ({pendingRequests.filter(r => r.role === 'employee').length})
                  </h3>
                  <p className="text-xs text-slate-400">All joining employees must be assigned to an office floor and unique Room code. Default workstation items will populate their room automatically.</p>
                  
                  <div className="space-y-3 pt-2">
                    {pendingRequests.filter(r => r.role === 'employee').map(req => (
                      <div key={req.id} className="bg-slate-950 border border-slate-850 p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-0.5">
                          <h4 className="font-extrabold text-white text-sm">{req.name}</h4>
                          <p className="text-xs text-slate-500">{req.email} • ID: {req.id}</p>
                          <p className="text-[11px] text-indigo-400 font-semibold">{req.designation || 'Staff Associate'}</p>
                        </div>

                        <div className="flex gap-2 items-center">
                          <button
                            onClick={() => { setPendingEmpToApprove(req); setFloorInput('Floor 1'); setRoomInput(''); setApprovalError(''); }}
                            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs cursor-pointer shadow-lg shadow-amber-500/10"
                          >
                            Configure Room & Approve
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Wizard Modal overlay for approving employee */}
              {pendingEmpToApprove && (
                <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
                  <form onSubmit={handleApproveEmployeeSubmit} className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl text-left">
                    <div className="flex justify-between items-center">
                      <h3 className="font-bold text-white flex items-center gap-1.5">
                        <Layers className="h-5 w-5 text-amber-400 animate-bounce" />
                        Room and Floor Configuration
                      </h3>
                      <button 
                        type="button"
                        onClick={() => setPendingEmpToApprove(null)}
                        className="text-slate-400 hover:text-slate-200 cursor-pointer"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-lg text-xs">
                      <span className="text-slate-500 block uppercase font-bold text-[9px] tracking-wider mb-0.5">Employee Profile</span>
                      <p className="font-bold text-white text-sm">{pendingEmpToApprove.name}</p>
                      <p className="text-slate-400">{pendingEmpToApprove.email}</p>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-400 block mb-1">Select Floor Code</label>
                      <select
                        value={floorInput}
                        onChange={e => setFloorInput(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                        required
                      >
                        <option value="Floor 1">Floor 1 (Ground Core)</option>
                        <option value="Floor 2">Floor 2 (Tech Wing)</option>
                        <option value="Floor 3">Floor 3 (Operations Hub)</option>
                        <option value="Floor 4">Floor 4 (Executive Suite)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-400 block mb-1">Assign Room Number</label>
                      <input
                        type="text"
                        value={roomInput}
                        onChange={e => { setRoomInput(e.target.value); setApprovalError(''); }}
                        placeholder="e.g. Room 102, Room 304"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 font-semibold"
                        required
                      />
                      <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                        Important: Room numbers **MUST be unique**. No two approved employees in the system can be allocated to the same Room number on the same floor.
                      </p>
                    </div>

                    {approvalError && (
                      <p className="text-rose-400 text-xs font-bold bg-rose-950/20 border border-rose-900/40 p-2.5 rounded-lg leading-relaxed">{approvalError}</p>
                    )}

                    <div className="pt-2 border-t border-slate-850 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingEmpToApprove(null)}
                        className="bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold px-4 py-2 rounded-lg text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-extrabold px-5 py-2 rounded-lg text-xs cursor-pointer shadow-lg shadow-emerald-500/10"
                      >
                        Allocate Room & Approve
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* List of active employees */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <h3 className="text-base font-bold text-white">Active Employee Registry</h3>
                  <p className="text-xs text-slate-400">Click any employee below to view or manage their specific room physical assets inventory.</p>
                </div>

                <button
                  onClick={() => setShowAddEmpForm(!showAddEmpForm)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-lg text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Add New Employee
                </button>
              </div>

              {/* Add employee manually form */}
              {showAddEmpForm && (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
                  <h3 className="font-extrabold text-white text-sm">Register Employee</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1 font-semibold uppercase">Full Name</label>
                      <input type="text" value={newEmpName} onChange={e=>setNewEmpName(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white" placeholder="Siddique Ali" />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1 font-semibold uppercase">Email Address</label>
                      <input type="email" value={newEmpEmail} onChange={e=>setNewEmpEmail(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white" placeholder="siddique@fixflow.ai" />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1 font-semibold uppercase">Username</label>
                      <input type="text" value={newEmpUsername} onChange={e=>setNewEmpUsername(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white" placeholder="siddique" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1 font-semibold uppercase">Password</label>
                      <input type="text" value={newEmpPassword} onChange={e=>setNewEmpPassword(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white" placeholder="password123" />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1 font-semibold uppercase">Designation</label>
                      <input type="text" value={newEmpDesignation} onChange={e=>setNewEmpDesignation(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white" />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1 font-semibold uppercase">Salary (PKR)</label>
                      <input type="number" value={newEmpSalary} onChange={e=>setNewEmpSalary(Number(e.target.value))} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono" />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-900">
                    <button type="button" onClick={()=>setShowAddEmpForm(false)} className="bg-slate-800 text-slate-300 px-4 py-1.5 rounded-lg text-xs">Cancel</button>
                    <button 
                      type="button" 
                      onClick={() => {
                        if (!newEmpName || !newEmpEmail || !newEmpUsername || !newEmpPassword) return;
                        // For manually added employee, we must show wizard or give a mock room
                        // Let's seed a unique room number automatically e.g. Room 501
                        const mockRoomNum = 'Room-' + Math.floor(500 + Math.random()*400);
                        const defaultAssets = DEFAULT_ROOM_ITEMS(`Floor 1, ${mockRoomNum}`);

                        onApproveEmployee(
                          'emp-' + Math.floor(1000 + Math.random()*9000),
                          'Floor 1',
                          mockRoomNum,
                          defaultAssets,
                          {
                            name: newEmpName,
                            email: newEmpEmail,
                            username: newEmpUsername,
                            password: newEmpPassword,
                            role: 'employee',
                            status: 'approved',
                            associatedCompanyCode: companyCode,
                            designation: newEmpDesignation,
                            salary: newEmpSalary,
                            dateJoined: new Date().toISOString().split('T')[0]
                          } as any
                        );
                        setShowAddEmpForm(false);
                        setNewEmpName('');
                        setNewEmpEmail('');
                        setNewEmpUsername('');
                        setNewEmpPassword('');
                      }} 
                      className="bg-indigo-600 text-white px-5 py-1.5 rounded-lg text-xs font-bold"
                    >
                      Save Employee
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-slate-950 border border-slate-850 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 uppercase text-[10px] font-bold">
                    <tr>
                      <th className="p-4">Name / ID</th>
                      <th className="p-4">Location & Room No</th>
                      <th className="p-4">Staff Contact</th>
                      <th className="p-4">Room Assets Count</th>
                      <th className="p-4 text-right">Physical Inventory & Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900">
                    {companyEmployees.map(emp => (
                      <tr key={emp.id} className="hover:bg-slate-900/40">
                        <td className="p-4">
                          <div>
                            <span className="font-extrabold text-slate-200 text-sm block">{emp.name}</span>
                            <span className="text-[10px] text-indigo-400 font-mono font-bold">{emp.designation || 'Staff Associate'}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          {emp.status === 'approved' ? (
                            <span className="text-slate-200 font-mono font-semibold">{emp.floorNumber} • {emp.roomNumber}</span>
                          ) : (
                            <span className="text-slate-500 italic">Unconfigured</span>
                          )}
                        </td>
                        <td className="p-4">
                          <div>
                            <span className="block">{emp.email}</span>
                            <span className="text-[10px] text-slate-500 block font-mono">@{emp.username}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="bg-indigo-950 text-indigo-400 px-2.5 py-0.5 rounded border border-indigo-900 font-mono font-bold">
                            {emp.roomAssets ? emp.roomAssets.length : 0} items
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex justify-end gap-2 items-center">
                            {emp.status === 'approved' && (
                              <button
                                onClick={() => setSelectedEmpForRoom(emp)}
                                className="bg-indigo-600/10 text-indigo-400 hover:bg-indigo-600 hover:text-white border border-indigo-500/20 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
                              >
                                [ Manage Room Items ]
                              </button>
                            )}

                            {emp.status === 'approved' && (
                              <button
                                onClick={() => onUpdateUserStatus(emp.id, 'rejected')}
                                className="bg-amber-950 text-amber-400 border border-amber-900/60 font-medium px-2 py-1 rounded text-[10px] hover:bg-amber-900/40 cursor-pointer"
                              >
                                Suspend
                              </button>
                            )}

                            {emp.status === 'rejected' && (
                              <button
                                onClick={() => onUpdateUserStatus(emp.id, 'approved')}
                                className="bg-emerald-950 text-emerald-400 border border-emerald-900/60 font-medium px-2 py-1 rounded text-[10px] hover:bg-emerald-900/40 cursor-pointer"
                              >
                                Activate
                              </button>
                            )}

                            <button
                              onClick={() => {
                                setDeleteConfirm({
                                  isOpen: true,
                                  title: "Confirm Employee Removal",
                                  description: `Are you absolutely sure you want to permanently delete the employee account for "${emp.name}"? This action is absolute and cannot be reversed.`,
                                  onConfirm: () => onDeleteUser(emp.id)
                                });
                              }}
                              className="text-red-400 hover:text-red-300 p-1 cursor-pointer"
                              title="Remove Employee"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {companyEmployees.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-500">
                          No employees registered under this organization code yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
                   {/* Manage Employee's Room Items overlay modal with elegant transparent styling & animations */}
              <AnimatePresence>
                {selectedEmpForRoom && (
                  <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9, y: 30 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, y: 30 }}
                      transition={{ type: "spring", stiffness: 350, damping: 25 }}
                      className="bg-slate-950/25 border border-white/[0.08] backdrop-blur-3xl rounded-3xl max-w-2xl w-full p-8 space-y-6 shadow-[0_0_50px_rgba(99,102,241,0.35)] text-left flex flex-col max-h-[85vh] relative overflow-hidden"
                    >
                      {/* High-Tech Transparent Animated Water Bubbles & Crack Effects in background */}
                      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-40 z-0">
                        {/* Shivering Crack lines / background tech mesh */}
                        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:16px_16px]" />
                        
                        {/* Bubble 1 */}
                        <motion.div
                          animate={{
                            y: [0, -120, 0],
                            x: [0, 40, -40, 0],
                            scale: [1, 1.15, 0.9, 1],
                            rotate: [0, 180, 360],
                          }}
                          transition={{
                            duration: 12,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                          className="absolute bottom-10 left-10 w-24 h-24 rounded-full border border-white/[0.1] bg-gradient-to-tr from-indigo-500/10 via-transparent to-white/5 shadow-[inset_0_0_15px_rgba(255,255,255,0.1),0_0_10px_rgba(99,102,241,0.1)]"
                        />
                        {/* Bubble 2 */}
                        <motion.div
                          animate={{
                            y: [0, -180, 0],
                            x: [0, -30, 30, 0],
                            scale: [1, 0.85, 1.1, 1],
                            rotate: [360, 180, 0],
                          }}
                          transition={{
                            duration: 15,
                            repeat: Infinity,
                            ease: "easeInOut",
                            delay: 2,
                          }}
                          className="absolute -bottom-10 right-20 w-32 h-32 rounded-full border border-white/[0.08] bg-gradient-to-tr from-violet-500/10 via-transparent to-white/5 shadow-[inset_0_0_20px_rgba(255,255,255,0.08),0_0_15px_rgba(139,92,246,0.1)]"
                        />
                        {/* Bubble 3 */}
                        <motion.div
                          animate={{
                            y: [0, -90, 0],
                            x: [0, 20, -20, 0],
                            scale: [1, 1.1, 0.95, 1],
                          }}
                          transition={{
                            duration: 9,
                            repeat: Infinity,
                            ease: "easeInOut",
                            delay: 4,
                          }}
                          className="absolute top-20 right-10 w-16 h-16 rounded-full border border-white/[0.12] bg-gradient-to-br from-cyan-500/10 via-transparent to-white/10 shadow-[inset_0_0_12px_rgba(255,255,255,0.12)]"
                        />
                        {/* Bubble 4 (Small hyper fast) */}
                        <motion.div
                          animate={{
                            y: [0, -150, 0],
                            x: [0, -15, 15, 0],
                          }}
                          transition={{
                            duration: 6,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                          className="absolute bottom-1/3 left-1/3 w-8 h-8 rounded-full border border-white/[0.15] bg-gradient-to-tr from-white/5 to-white/20 shadow-[inset_0_0_6px_rgba(255,255,255,0.2)]"
                        />
                      </div>

                      {/* Laser sweep scanner background accent */}
                      <motion.div
                        initial={{ y: 0 }}
                        animate={{ y: [0, 480, 0] }}
                        transition={{ repeat: Infinity, duration: 5, ease: "linear" }}
                        className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-indigo-500 to-transparent opacity-20 pointer-events-none"
                      />

                      <div className="flex justify-between items-center pb-4 border-b border-white/[0.06] flex-shrink-0 relative z-10">
                        <div>
                          <h3 className="font-black text-white text-lg tracking-wider uppercase flex items-center gap-2">
                            <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-ping"></span>
                            Room Asset Registry
                          </h3>
                          <p className="text-xs text-slate-400 mt-1">
                            Managing assets for: <strong className="text-indigo-400 font-extrabold">{selectedEmpForRoom.name}</strong> • Floor {selectedEmpForRoom.floorNumber} • Room {selectedEmpForRoom.roomNumber}
                          </p>
                        </div>
                        <button 
                          type="button"
                          onClick={() => setSelectedEmpForRoom(null)}
                          className="text-slate-400 hover:text-white hover:bg-white/10 p-2 rounded-xl transition-all cursor-pointer"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 overflow-y-auto pr-1 flex-1 relative z-10">
                        {/* Left side form: Add item */}
                        <motion.form 
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.15 }}
                          onSubmit={handleAddRoomItemSubmit} 
                          className="md:col-span-2 bg-white/[0.02] border border-white/[0.06] backdrop-blur-md p-5 rounded-2xl space-y-4 h-fit"
                        >
                          <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest border-b border-white/[0.04] pb-2">Register Asset</h4>
                          
                          <div className="space-y-1">
                            <label className="text-[9px] text-slate-400 block font-bold uppercase tracking-wider">Item Name</label>
                            <input
                              type="text"
                              value={newRoomItemName}
                              onChange={e => setNewRoomItemName(e.target.value)}
                              placeholder="e.g. Ergonomic Chair"
                              className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:bg-black/60 transition-all font-semibold"
                              required
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[9px] text-slate-400 block font-bold uppercase tracking-wider">Category</label>
                            <select
                              value={newRoomItemCategory}
                              onChange={e => setNewRoomItemCategory(e.target.value)}
                              className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 focus:bg-black/60 transition-all font-semibold"
                            >
                              <option value="Cooling">Cooling</option>
                              <option value="Computing">Computing</option>
                              <option value="Displays">Displays</option>
                              <option value="Electronics">Electronics</option>
                              <option value="Furniture">Furniture</option>
                              <option value="Networking">Networking</option>
                            </select>
                          </div>

                          <button
                            type="submit"
                            className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-[0_0_15px_rgba(99,102,241,0.2)] text-white font-black py-2.5 rounded-xl text-xs uppercase tracking-widest transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                          >
                            Add Asset
                          </button>
                        </motion.form>

                        {/* Right side list: Inventory items with QR code */}
                        <motion.div 
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.2 }}
                          className="md:col-span-3 space-y-3"
                        >
                          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-white/[0.04] pb-2">Active Room Assets ({selectedEmpForRoom.roomAssets?.length || 0})</h4>
                          
                          <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1">
                            {selectedEmpForRoom.roomAssets?.map((item, index) => (
                              <motion.div 
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.1 + index * 0.05 }}
                                key={item.id} 
                                className="bg-white/[0.02] border border-white/[0.04] p-3.5 rounded-2xl flex items-center justify-between group/item hover:border-indigo-500/30 hover:bg-white/[0.04] transition-all duration-300"
                              >
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-[10px] font-black text-indigo-400 tracking-wider uppercase">{item.id}</span>
                                    <span className="bg-indigo-950/40 text-indigo-300 text-[9px] font-bold px-2 py-0.5 rounded-md border border-indigo-900/30 uppercase tracking-wider">{item.category}</span>
                                  </div>
                                  <h5 className="text-xs font-black text-slate-200">{item.name}</h5>
                                  <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1.5 font-bold">
                                    <span>Code: {item.qrCode}</span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-3">
                                  {/* Beautiful customized QR generator component */}
                                  <ProceduralQRCode value={item.qrCode || item.id} size={40} />

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeleteConfirm({
                                        isOpen: true,
                                        title: "Confirm Asset Purge",
                                        description: `Are you absolutely sure you want to remove the physical asset "${item.name}" (${item.id}) from this room's active workspace inventory?`,
                                        onConfirm: () => handleRemoveRoomItem(item.id)
                                      });
                                    }}
                                    className="text-slate-500 hover:text-red-400 hover:bg-red-500/10 p-2 rounded-xl transition-all cursor-pointer"
                                    title="Remove item"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </motion.div>
                            ))}

                            {(!selectedEmpForRoom.roomAssets || selectedEmpForRoom.roomAssets.length === 0) && (
                              <div className="text-center py-12 bg-white/[0.01] border border-dashed border-white/[0.06] rounded-2xl">
                                <QrCode className="mx-auto h-8 w-8 text-slate-600 mb-2 animate-pulse" />
                                <p className="text-xs text-slate-500 font-bold">No assets registered to this room workspace yet.</p>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      </div>

                      <div className="pt-4 border-t border-white/[0.06] flex justify-end flex-shrink-0 relative z-10">
                        <button
                          type="button"
                          onClick={() => setSelectedEmpForRoom(null)}
                          className="bg-gradient-to-r from-indigo-600/45 to-violet-600/45 hover:from-indigo-600 hover:to-violet-600 text-indigo-100 hover:text-white font-black px-6 py-2.5 rounded-xl text-xs uppercase tracking-widest cursor-pointer shadow-lg shadow-indigo-600/10 border border-indigo-500/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
                        >
                          Commit & Save Changes
                        </button>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="flex flex-col gap-1">
                <h2 className="text-xl font-extrabold text-white">Diagnostics & Repairs Report</h2>
                <p className="text-xs text-slate-400">Monthly breakdown and technician performance stats.</p>
              </div>

              {/* Grid of Diagnostics cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-950 border border-slate-850 p-5 rounded-xl space-y-4">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">System Repair Ratios</h3>
                  
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-xs text-slate-400 mb-1">
                        <span>Resolved Tickets</span>
                        <span className="font-mono">{resolvedIssuesCount} / {companyIssues.length}</span>
                      </div>
                      <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-emerald-500" 
                          style={{ width: `${companyIssues.length > 0 ? (resolvedIssuesCount / companyIssues.length) * 100 : 0}%` }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs text-slate-400 mb-1">
                        <span>Pending Repairs</span>
                        <span className="font-mono">{openIssuesCount} / {companyIssues.length}</span>
                      </div>
                      <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-amber-500" 
                          style={{ width: `${companyIssues.length > 0 ? (openIssuesCount / companyIssues.length) * 100 : 0}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-950 border border-slate-850 p-5 rounded-xl space-y-3">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Top Performing Staff</h3>
                  
                  {companyStaff.filter(s => s.status === 'approved').length === 0 ? (
                    <p className="text-xs text-slate-500">No active staff registered.</p>
                  ) : (
                    <div className="space-y-3 text-xs">
                      {companyStaff.filter(s => s.status === 'approved').slice(0, 3).map((staff, idx) => {
                        const resolvedCount = companyIssues.filter(i => i.assignedToStaffId === staff.id && i.status === 'Resolved').length;
                        return (
                          <div key={staff.id} className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-500">{idx+1}.</span>
                              <span className="text-slate-200 font-bold">{staff.name}</span>
                            </div>
                            <span className="bg-emerald-950 text-emerald-400 font-mono font-bold px-2 py-0.5 rounded text-[11px]">
                              {resolvedCount} Resolved
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="bg-slate-950 border border-slate-850 p-5 rounded-xl space-y-3">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Assets Under Maintenance</h3>
                  <div className="text-2xl font-black font-mono text-amber-400">{maintenanceCount} devices</div>
                  <p className="text-[11px] text-slate-500">Number of room assets actively undergoing physical maintenance or parts replacement right now.</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6 bg-slate-950 border border-slate-850 rounded-xl p-6">
              <div className="space-y-1 pb-4 border-b border-slate-850">
                <h2 className="text-lg font-bold text-white">Company Profile Settings</h2>
                <p className="text-xs text-slate-400">Manage organizational codes and authentication parameters.</p>
              </div>

              <div className="space-y-4 max-w-xl text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-slate-500 block mb-0.5">Admin Name</span>
                    <p className="text-slate-200 font-bold text-sm">{currentUser.name}</p>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-0.5">Username</span>
                    <p className="text-indigo-400 font-mono text-sm">@{currentUser.username}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-slate-500 block mb-0.5">Company Name</span>
                    <p className="text-slate-200 font-bold text-sm">{currentUser.companyName || 'Not Set'}</p>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-0.5">Website Link</span>
                    <p className="text-indigo-400 hover:underline">{currentUser.companyWebsite || 'Not Set'}</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-850 space-y-2">
                  <span className="text-slate-400 block font-bold uppercase text-[10px] tracking-wider">Your Organization Joining Code</span>
                  <div className="bg-slate-900 border border-indigo-500/30 p-4 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="text-xs text-slate-400">Provide this secret code to employees or staff during sign up:</p>
                      <span className="text-xl font-black text-indigo-400 font-mono tracking-widest mt-1 block uppercase">{companyCode}</span>
                    </div>
                    <div className="h-12 w-12 bg-indigo-600/10 text-indigo-400 flex items-center justify-center rounded-xl border border-indigo-500/30 font-bold text-xs uppercase font-mono">
                      CODE
                    </div>
                  </div>
                </div>

                {/* Custom Branding & Theme Selector */}
                <div className="pt-4 border-t border-slate-850 space-y-4">
                  <div>
                    <span className="text-slate-400 block font-bold uppercase text-[10px] tracking-wider mb-2">Custom Brand Logo</span>
                    <div className="flex items-center gap-4 bg-slate-900 p-4 rounded-xl border border-slate-800">
                      <div className="h-16 w-16 bg-black/50 rounded-xl border border-slate-800 p-2 flex items-center justify-center overflow-hidden flex-shrink-0">
                        {logo ? (
                          <img src={logo} alt="Custom Logo" className="h-full w-full object-contain" referrerPolicy="no-referrer" />
                        ) : (
                          <span className="text-slate-500 font-bold text-xs uppercase">Logo</span>
                        )}
                      </div>
                      <div className="space-y-1">
                        <label className="inline-block bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3 py-1.5 rounded-lg text-xs cursor-pointer transition-all">
                          Upload Custom Logo
                          <input 
                            type="file" 
                            accept="image/*" 
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file && onLogoChange) {
                                const reader = new FileReader();
                                reader.onloadend = () => {
                                  if (typeof reader.result === 'string') {
                                    onLogoChange(reader.result);
                                  }
                                };
                                reader.readAsDataURL(file);
                              }
                            }} 
                            className="hidden" 
                          />
                        </label>
                        <p className="text-[10px] text-slate-500">Supports PNG, JPG, SVG. Recommended square or landscape proportion.</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-400 block font-bold uppercase text-[10px] tracking-wider mb-2">Website Theme Accent Color</span>
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                      {Object.keys(THEME_MAP).map((colorKey) => {
                        const isSelected = themeColor === colorKey;
                        const label = colorKey.toUpperCase();
                        let bgClass = '';
                        switch (colorKey) {
                          case 'emerald': bgClass = 'bg-emerald-500'; break;
                          case 'teal': bgClass = 'bg-teal-500'; break;
                          case 'violet': bgClass = 'bg-violet-500'; break;
                          case 'amber': bgClass = 'bg-amber-500'; break;
                          case 'rose': bgClass = 'bg-rose-500'; break;
                          case 'blue': bgClass = 'bg-blue-500'; break;
                        }

                        return (
                          <button
                            key={colorKey}
                            type="button"
                            onClick={() => onThemeColorChange && onThemeColorChange(colorKey)}
                            className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all cursor-pointer ${
                              isSelected 
                                ? 'bg-slate-900 border-indigo-500 text-white font-black' 
                                : 'bg-slate-950/40 border-slate-850 text-slate-400 hover:border-slate-700'
                            }`}
                          >
                            <span className={`h-4 w-4 rounded-full ${bgClass} mb-1.5 shadow-lg`}></span>
                            <span className="text-[9px] font-bold tracking-tight">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* High-Tech Glassmorphic Custom Deletion Confirmation Modal */}
        <AnimatePresence>
          {deleteConfirm?.isOpen && (
            <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                transition={{ type: "spring", stiffness: 350, damping: 28 }}
                className="w-full max-w-sm bg-slate-950/45 border border-red-500/25 backdrop-blur-2xl rounded-3xl p-8 text-center space-y-6 shadow-[0_0_50px_rgba(239,68,68,0.25)] relative overflow-hidden"
              >
                {/* Dynamic red scanning laser sweep line */}
                <motion.div
                  initial={{ y: 0 }}
                  animate={{ y: [0, 220, 0] }}
                  transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
                  className="absolute left-0 right-0 h-0.5 bg-red-500 shadow-[0_0_8px_rgba(239,68,68,1)] pointer-events-none opacity-40"
                />

                <div className="relative mx-auto h-16 w-16 bg-gradient-to-tr from-red-500/10 to-transparent text-red-400 rounded-2xl flex items-center justify-center border border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.15)] animate-pulse">
                  <AlertTriangle className="h-8 w-8 text-red-500 animate-bounce" />
                </div>

                <div className="space-y-2 relative z-10">
                  <h3 className="text-lg font-black text-white uppercase tracking-widest font-mono">
                    {deleteConfirm.title}
                  </h3>
                  <p className="text-xs text-slate-350 leading-relaxed font-sans font-medium text-center">
                    {deleteConfirm.description}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 relative z-10">
                  <button
                    onClick={() => setDeleteConfirm(null)}
                    className="bg-white/[0.02] border border-white/[0.1] hover:bg-white/[0.06] hover:border-white/[0.2] hover:shadow-[0_0_15px_rgba(255,255,255,0.05)] text-slate-300 rounded-xl py-3 text-xs uppercase font-bold tracking-widest transition-all duration-300 cursor-pointer font-sans"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      deleteConfirm.onConfirm();
                      setDeleteConfirm(null);
                    }}
                    className="bg-gradient-to-r from-red-600/40 via-rose-500/30 to-red-600/40 border border-red-500/40 hover:border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.25)] hover:shadow-[0_0_25px_rgba(239,68,68,0.55)] text-white font-black rounded-xl py-3 text-xs uppercase tracking-widest cursor-pointer transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] font-sans"
                  >
                    Confirm
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
