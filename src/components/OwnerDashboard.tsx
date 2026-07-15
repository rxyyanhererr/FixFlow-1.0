import React, { useState } from 'react';
import { 
  Building2, 
  Users, 
  ShieldAlert, 
  CheckCircle, 
  XCircle, 
  Send, 
  Clock, 
  LogOut,
  Sparkles,
  ClipboardList,
  Search,
  Trash2,
  ExternalLink,
  AlertTriangle,
  UserCheck,
  UserX,
  Sliders,
  Filter,
  Eye,
  Activity,
  User,
  Upload,
  Image
} from 'lucide-react';
import { UserAccount, Announcement, Issue } from '../types';
import { THEME_MAP } from '../theme';
import { motion, AnimatePresence } from 'motion/react';

interface OwnerDashboardProps {
  currentUser: UserAccount;
  accounts: UserAccount[];
  issues: Issue[];
  announcements: Announcement[];
  onApproveAccount: (id: string) => void;
  onRejectAccount: (id: string) => void;
  onAddAnnouncement: (title: string, content: string) => void;
  onLogout: () => void;
  onImpersonate: (admin: UserAccount) => void;
  onDeleteUser: (id: string) => void;
  onUpdateUserStatus: (id: string, status: 'approved' | 'rejected' | 'pending') => void;
  logo?: string;
  themeColor?: string;
  onLogoChange?: (base64OrUrl: string) => void;
  onThemeColorChange?: (color: string) => void;
  onDeleteIssue?: (issueId: string) => void;
}

export default function OwnerDashboard({
  currentUser,
  accounts,
  issues,
  announcements,
  onApproveAccount,
  onRejectAccount,
  onAddAnnouncement,
  onLogout,
  onImpersonate,
  onDeleteUser,
  onUpdateUserStatus,
  logo,
  themeColor = 'emerald',
  onLogoChange,
  onThemeColorChange,
  onDeleteIssue
}: OwnerDashboardProps) {
  const [activeTab, setActiveTab] = useState<'companies' | 'queues' | 'all-tickets' | 'all-users' | 'announcements' | 'branding'>('companies');
  const themeConfig = THEME_MAP[themeColor] || THEME_MAP.emerald;
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Logo upload and drag states
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [customLogoFile, setCustomLogoFile] = useState<string | null>(null);

  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  } | null>(null);

  const handleFileRead = (file: File) => {
    if (file.size > 3 * 1024 * 1024) {
      alert("Please upload an image smaller than 3MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setCustomLogoFile(base64);
      if (onLogoChange) {
        onLogoChange(base64);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileRead(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileRead(e.target.files[0]);
    }
  };

  // Filtering states for tickets
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketCompanyFilter, setTicketCompanyFilter] = useState('all');
  const [ticketStatusFilter, setTicketStatusFilter] = useState('all');
  const [ticketPriorityFilter, setTicketPriorityFilter] = useState('all');
  const [selectedTicket, setSelectedTicket] = useState<Issue | null>(null);

  // Filtering states for users
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userCompanyFilter, setUserCompanyFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');

  // Corporate registrations (company admins)
  const companyAdmins = accounts.filter(acc => acc.role === 'company_admin');
  const pendingRequests = accounts.filter(acc => acc.status === 'pending');

  // List of unique active company codes
  const companyCodesList = Array.from(new Set(accounts.map(acc => acc.companyCode || acc.associatedCompanyCode).filter(Boolean))) as string[];

  const handlePostAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle || !annContent) return;
    onAddAnnouncement(annTitle, annContent);
    setAnnTitle('');
    setAnnContent('');
    setSuccessMsg('System-wide notice posted successfully!');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  // Helper to find company name by company code
  const getCompanyNameByCode = (code?: string) => {
    if (!code) return 'N/A';
    const admin = accounts.find(acc => acc.companyCode?.toUpperCase() === code.toUpperCase() && acc.role === 'company_admin');
    return admin?.companyName || `Company (${code})`;
  };

  // Filtered tickets list for Super Admin
  const filteredTickets = issues.filter(ticket => {
    const matchesSearch = 
      ticket.id.toLowerCase().includes(ticketSearch.toLowerCase()) ||
      ticket.problem.toLowerCase().includes(ticketSearch.toLowerCase()) ||
      ticket.reportedByUserName.toLowerCase().includes(ticketSearch.toLowerCase()) ||
      ticket.assetName.toLowerCase().includes(ticketSearch.toLowerCase());

    const matchesCompany = ticketCompanyFilter === 'all' || ticket.companyCode.toUpperCase() === ticketCompanyFilter.toUpperCase();
    const matchesStatus = ticketStatusFilter === 'all' || ticket.status === ticketStatusFilter;
    const matchesPriority = ticketPriorityFilter === 'all' || ticket.priority === ticketPriorityFilter;

    return matchesSearch && matchesCompany && matchesStatus && matchesPriority;
  });

  // Filtered users directory for Super Admin
  const filteredUsers = accounts.filter(acc => {
    // Exclude the system owner themselves to prevent deleting or changing status of own self
    if (acc.role === 'owner') return false;

    const matchesSearch = 
      acc.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      acc.username.toLowerCase().includes(userSearch.toLowerCase()) ||
      acc.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      (acc.designation && acc.designation.toLowerCase().includes(userSearch.toLowerCase()));

    const userCompany = acc.companyCode || acc.associatedCompanyCode || '';
    const matchesCompany = userCompanyFilter === 'all' || userCompany.toUpperCase() === userCompanyFilter.toUpperCase();
    const matchesRole = userRoleFilter === 'all' || acc.role === userRoleFilter;
    const matchesStatus = userStatusFilter === 'all' || acc.status === userStatusFilter;

    return matchesSearch && matchesCompany && matchesRole && matchesStatus;
  });

  const getPriorityBadge = (priority: Issue['priority']) => {
    switch (priority) {
      case 'Low': return 'bg-slate-800 text-slate-300';
      case 'Medium': return 'bg-blue-950 text-blue-400 border border-blue-900/40';
      case 'High': return 'bg-amber-950 text-amber-400 border border-amber-900/40';
      case 'Urgent': return 'bg-red-950 text-red-400 border border-red-900 animate-pulse';
    }
  };

  const getStatusBadge = (status: Issue['status']) => {
    switch (status) {
      case 'Reported': return 'bg-yellow-950 text-yellow-400 border border-yellow-900/50';
      case 'Assigned': return 'bg-sky-950 text-sky-400 border border-sky-900/50';
      case 'Under Repair': return 'bg-purple-950 text-purple-400 border border-purple-900/50';
      case 'Resolved': return 'bg-emerald-950 text-emerald-400 border border-emerald-900/50';
    }
  };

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
        {/* Glass overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/85 via-slate-950/75 to-black/85 backdrop-blur-[0.5px]"></div>
      </div>

      {/* Top Banner */}
      <header className="bg-white/[0.02] border-b border-white/[0.08] backdrop-blur-xl px-6 py-4 flex items-center justify-between shadow-[0_4px_30px_rgba(0,0,0,0.5)] relative z-20 transition-all duration-300 hover:border-blue-500/25">
        <div className="flex items-center gap-3">
          <div className={`h-10 w-10 rounded-xl ${logo ? 'bg-black/40' : themeConfig.primaryBg} flex items-center justify-center overflow-hidden shadow-[0_0_15px_rgba(59,130,246,0.15)] border border-white/[0.08]`}>
            {logo ? (
              <img src={logo} alt="Logo" className="h-full w-full object-contain" referrerPolicy="no-referrer" />
            ) : (
              <Sparkles className="h-5 w-5 text-white" />
            )}
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight text-white flex flex-col sm:flex-row sm:items-center gap-2">
              FixFlow AI 
              <span className="text-[10px] bg-gradient-to-r from-red-500/20 via-orange-500/15 to-yellow-500/20 text-yellow-300 px-3 py-1 rounded-full border border-yellow-500/35 font-black uppercase tracking-wider animate-pulse shadow-[0_0_15px_rgba(234,179,8,0.25)]">
                👑 Super Admin Root Session
              </span>
            </h1>
            <p className="text-[11px] text-neutral-400 font-medium">Supreme Control Console • Welcome back, {currentUser.name}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="text-right hidden md:block">
            <div className="text-xs font-black text-yellow-400 font-mono">@rxyyanhere (Root)</div>
            <div className="text-[10px] text-slate-400 font-mono">Global Super Administrator</div>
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

      <div className="flex flex-1 flex-col lg:flex-row relative z-10">
        {/* Sidebar Nav */}
        <aside className="w-full lg:w-64 bg-white/[0.01] border-b lg:border-r lg:border-b-0 border-white/[0.06] p-4 flex flex-row overflow-x-auto lg:flex-col gap-2 lg:gap-1.5 flex-shrink-0 scrollbar-none backdrop-blur-lg">
          <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest px-3 mb-3 hidden lg:block opacity-60">System Controls</div>
          
          <motion.button
            whileHover={{ scale: 1.02, x: 2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveTab('companies')}
            className={`flex-shrink-0 lg:w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
              activeTab === 'companies' 
                ? 'bg-gradient-to-r from-blue-500/20 to-indigo-500/15 backdrop-blur-md text-white border border-blue-400/30 shadow-[0_4px_15px_rgba(59,130,246,0.25)]' 
                : 'text-neutral-400 hover:bg-white/[0.03] hover:text-white border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3">
              <Building2 className="h-4 w-4" />
              <span>Company Directory</span>
            </div>
            <span className="ml-2 lg:ml-auto bg-white/[0.05] text-neutral-300 text-[10px] px-2 py-0.5 rounded-md border border-white/[0.08] font-mono font-bold">
              {companyAdmins.length}
            </span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02, x: 2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveTab('queues')}
            className={`flex-shrink-0 lg:w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
              activeTab === 'queues' 
                ? 'bg-gradient-to-r from-blue-500/20 to-indigo-500/15 backdrop-blur-md text-white border border-blue-400/30 shadow-[0_4px_15px_rgba(59,130,246,0.25)]' 
                : 'text-neutral-400 hover:bg-white/[0.03] hover:text-white border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3">
              <Clock className="h-4 w-4" />
              <span>Registration Queue</span>
            </div>
            {pendingRequests.length > 0 ? (
              <span className="ml-2 lg:ml-auto bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[10px] px-2 py-0.5 rounded-full font-bold animate-pulse shadow-[0_0_10px_rgba(59,130,246,0.4)]">
                {pendingRequests.length}
              </span>
            ) : null}
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02, x: 2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveTab('all-tickets')}
            className={`flex-shrink-0 lg:w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
              activeTab === 'all-tickets' 
                ? 'bg-gradient-to-r from-blue-500/20 to-indigo-500/15 backdrop-blur-md text-white border border-blue-400/30 shadow-[0_4px_15px_rgba(59,130,246,0.25)]' 
                : 'text-neutral-400 hover:bg-white/[0.03] hover:text-white border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3">
              <Activity className="h-4 w-4" />
              <span>All Tickets</span>
            </div>
            <span className="ml-2 lg:ml-auto bg-white/[0.05] text-neutral-300 text-[10px] px-2 py-0.5 rounded-md border border-white/[0.08] font-mono font-bold">
              {issues.length}
            </span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02, x: 2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveTab('all-users')}
            className={`flex-shrink-0 lg:w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
              activeTab === 'all-users' 
                ? 'bg-gradient-to-r from-blue-500/20 to-indigo-500/15 backdrop-blur-md text-white border border-blue-400/30 shadow-[0_4px_15px_rgba(59,130,246,0.25)]' 
                : 'text-neutral-400 hover:bg-white/[0.03] hover:text-white border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3">
              <Users className="h-4 w-4" />
              <span>Users Directory</span>
            </div>
            <span className="ml-2 lg:ml-auto bg-white/[0.05] text-neutral-300 text-[10px] px-2 py-0.5 rounded-md border border-white/[0.08] font-mono font-bold">
              {accounts.filter(a => a.role !== 'owner').length}
            </span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02, x: 2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveTab('announcements')}
            className={`flex-shrink-0 lg:w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
              activeTab === 'announcements' 
                ? 'bg-gradient-to-r from-blue-500/20 to-indigo-500/15 backdrop-blur-md text-white border border-blue-400/30 shadow-[0_4px_15px_rgba(59,130,246,0.25)]' 
                : 'text-neutral-400 hover:bg-white/[0.03] hover:text-white border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3">
              <ClipboardList className="h-4 w-4" />
              <span>Broadcasts</span>
            </div>
            <span className="ml-2 lg:ml-auto bg-white/[0.05] text-neutral-300 text-[10px] px-2 py-0.5 rounded-md border border-white/[0.08] font-mono font-bold">
              {announcements.length}
            </span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02, x: 2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveTab('branding')}
            className={`flex-shrink-0 lg:w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
              activeTab === 'branding' 
                ? 'bg-gradient-to-r from-blue-500/20 to-indigo-500/15 backdrop-blur-md text-white border border-blue-400/30 shadow-[0_4px_15px_rgba(59,130,246,0.25)]' 
                : 'text-neutral-400 hover:bg-white/[0.03] hover:text-white border border-transparent'
            }`}
          >
            <Sliders className="h-4 w-4" />
            <span>Branding & Settings</span>
          </motion.button>
        </aside>

        {/* Dashboard Content */}
        <main className="flex-1 p-6 overflow-y-auto w-full space-y-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="space-y-6"
            >
              {/* Active Tab: Companies Directory */}
              {activeTab === 'companies' && (
            <div className="space-y-6">
              <div className="flex flex-col gap-1">
                <h2 className="text-xl font-bold text-white">Registered Organizations</h2>
                <p className="text-sm text-slate-400">Manage all tenant organizations and launch their admin workspace with 100% full access.</p>
              </div>

              {companyAdmins.length === 0 ? (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-12 text-center">
                  <Building2 className="mx-auto h-12 w-12 text-slate-600 mb-3" />
                  <p className="text-slate-400 font-medium">No companies registered yet.</p>
                  <p className="text-xs text-slate-500 mt-1">New companies registering via the sign-up portal will show up in the Approvals Queue.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {companyAdmins.map(company => {
                    const totalEmp = accounts.filter(acc => acc.associatedCompanyCode?.toUpperCase() === company.companyCode?.toUpperCase() && acc.role === 'employee').length;
                    const totalStaff = accounts.filter(acc => acc.associatedCompanyCode?.toUpperCase() === company.companyCode?.toUpperCase() && acc.role === 'staff').length;
                    const totalTickets = issues.filter(iss => iss.companyCode?.toUpperCase() === company.companyCode?.toUpperCase()).length;

                    return (
                      <div 
                        key={company.id} 
                        className="bg-slate-950 border border-slate-800 rounded-xl p-5 hover:border-indigo-500/40 transition-all flex flex-col justify-between space-y-4"
                      >
                        <div className="space-y-3">
                          <div className="flex justify-between items-start">
                            <div className="space-y-1">
                              <h3 className="font-bold text-white text-lg">{company.companyName}</h3>
                              <a 
                                href={company.companyWebsite} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="text-xs text-indigo-400 hover:underline flex items-center gap-1 font-mono"
                              >
                                {company.companyWebsite || 'No website registered'}
                              </a>
                            </div>
                            <span className="bg-indigo-950 text-indigo-400 border border-indigo-900 px-3 py-1 rounded-lg text-xs font-mono font-bold uppercase">
                              {company.companyCode}
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-2 bg-slate-900/50 p-3 rounded-lg border border-slate-800 text-center">
                            <div>
                              <span className="text-[10px] text-slate-500 block uppercase font-bold">Employees</span>
                              <span className="text-sm font-bold text-white font-mono">{totalEmp}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-500 block uppercase font-bold">Technicians</span>
                              <span className="text-sm font-bold text-white font-mono">{totalStaff}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-500 block uppercase font-bold">Complaints</span>
                              <span className="text-sm font-bold text-white font-mono">{totalTickets}</span>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-900 grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <span className="text-slate-500 block">Company Owner / Admin</span>
                              <span className="text-slate-300 font-medium">{company.name}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Contact Email</span>
                              <span className="text-slate-300 truncate block">{company.email}</span>
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-900 flex items-center justify-between text-xs">
                          {company.status === 'approved' ? (
                            <span className="text-emerald-400 font-medium flex items-center gap-1.5">
                              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                              Approved & Active
                            </span>
                          ) : company.status === 'pending' ? (
                            <span className="text-amber-400 font-medium flex items-center gap-1.5 animate-pulse">
                              <span className="w-2 h-2 bg-amber-500 rounded-full"></span>
                              Pending Approval
                            </span>
                          ) : (
                            <span className="text-red-400 font-medium flex items-center gap-1.5">
                              <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                              Suspended
                            </span>
                          )}

                          <button
                            onClick={() => onImpersonate(company)}
                            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-md shadow-indigo-600/10"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Launch Company Dashboard
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Active Tab: Approvals Queue */}
          {activeTab === 'queues' && (
            <div className="space-y-6">
              <div className="flex flex-col gap-1">
                <h2 className="text-xl font-bold text-white">Registration Queue</h2>
                <p className="text-sm text-slate-400">Review pending registrations for both new companies and organizational associates.</p>
              </div>

              {pendingRequests.length === 0 ? (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-12 text-center">
                  <CheckCircle className="mx-auto h-12 w-12 text-emerald-500 mb-3 animate-pulse" />
                  <p className="text-slate-300 font-medium">All caught up!</p>
                  <p className="text-xs text-slate-500 mt-1">There are no pending registrations requiring review at the moment.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingRequests.map(request => (
                    <div 
                      key={request.id} 
                      className="bg-slate-950 border border-slate-800 rounded-xl p-5 hover:border-amber-500/30 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            request.role === 'company_admin' ? 'bg-indigo-950 text-indigo-400 border border-indigo-900/50' :
                            request.role === 'staff' ? 'bg-amber-950 text-amber-400 border border-amber-900/50' :
                            'bg-violet-950 text-violet-400 border border-violet-900/50'
                          }`}>
                            {request.role === 'company_admin' ? 'Company Admin' : request.role === 'staff' ? 'Technician' : 'Employee'}
                          </span>
                          <span className="text-slate-500 text-xs font-mono">ID: {request.id}</span>
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-100 text-base">{request.name}</h3>
                          <p className="text-xs text-slate-400">{request.email} | <span className="text-indigo-400 font-mono">@{request.username}</span></p>
                        </div>
                        {request.role === 'company_admin' && (
                          <div className="pt-2 border-t border-slate-900">
                            <p className="text-xs text-slate-300">
                              Proposed Company: <strong className="text-white">{request.companyName}</strong> 
                              {request.companyWebsite && (
                                <>
                                  <span className="mx-2 text-slate-700">|</span> 
                                  Website: <a href={request.companyWebsite} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">{request.companyWebsite}</a>
                                </>
                              )}
                            </p>
                          </div>
                        )}
                        {(request.role === 'staff' || request.role === 'employee') && (
                          <div className="pt-2 border-t border-slate-900">
                            <p className="text-xs text-slate-300">
                              Applying to Company Code: <strong className="text-indigo-400 font-mono">{request.associatedCompanyCode}</strong> 
                              <span className="text-slate-500 ml-1">({getCompanyNameByCode(request.associatedCompanyCode)})</span>
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onRejectAccount(request.id)}
                          className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-red-950/40 hover:text-red-400 text-slate-400 border border-slate-800 hover:border-red-900/50 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                        >
                          <XCircle className="h-4 w-4" />
                          Reject
                        </button>
                        <button
                          onClick={() => onApproveAccount(request.id)}
                          className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold rounded-lg text-xs transition-all cursor-pointer"
                        >
                          <CheckCircle className="h-4 w-4" />
                          Approve Account
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Active Tab: Consolidated All Complaints */}
          {activeTab === 'all-tickets' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-xl font-bold text-white">Enterprise Complaint Board</h2>
                  <p className="text-sm text-slate-400">View and inspect active maintenance logs and reported problems from all companies.</p>
                </div>
              </div>

              {/* Filter controls */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search ID, problem, employee..."
                    value={ticketSearch}
                    onChange={e => setTicketSearch(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <select
                    value={ticketCompanyFilter}
                    onChange={e => setTicketCompanyFilter(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="all">All Companies</option>
                    {companyCodesList.map(code => (
                      <option key={code} value={code}>{code} - {getCompanyNameByCode(code)}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    value={ticketStatusFilter}
                    onChange={e => setTicketStatusFilter(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="all">All Statuses</option>
                    <option value="Reported">Reported</option>
                    <option value="Assigned">Assigned</option>
                    <option value="Under Repair">Under Repair</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>

                <div>
                  <select
                    value={ticketPriorityFilter}
                    onChange={e => setTicketPriorityFilter(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="all">All Priorities</option>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-3">
                  {filteredTickets.length === 0 ? (
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-12 text-center text-slate-500">
                      <AlertTriangle className="mx-auto h-8 w-8 text-slate-700 mb-2" />
                      No complaints matched the criteria.
                    </div>
                  ) : (
                    filteredTickets.map(ticket => (
                      <div 
                        key={ticket.id} 
                        onClick={() => setSelectedTicket(ticket)}
                        className={`bg-slate-950 border rounded-xl p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 group relative overflow-hidden ${
                          selectedTicket?.id === ticket.id ? 'border-indigo-500 bg-indigo-950/5' : 'border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-mono text-xs font-bold text-indigo-400">{ticket.id}</span>
                              <span className="text-slate-600 font-mono text-[10px]">•</span>
                              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">{getCompanyNameByCode(ticket.companyCode)} ({ticket.companyCode})</span>
                            </div>
                            <h4 className="font-bold text-white text-sm">{ticket.problem}</h4>
                            <p className="text-xs text-slate-400 mt-1">Device: <strong className="text-slate-300">{ticket.assetName}</strong> ({ticket.assetId})</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex flex-col items-end gap-1.5">
                              <span className={`text-[9px] font-bold px-2 py-0.5 rounded font-mono ${getPriorityBadge(ticket.priority)}`}>
                                {ticket.priority}
                              </span>
                              <span className={`text-[9px] font-bold px-2 py-0.5 rounded font-mono ${getStatusBadge(ticket.status)}`}>
                                {ticket.status}
                              </span>
                            </div>
                             {onDeleteIssue && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeleteConfirm({
                                    isOpen: true,
                                    title: "Confirm Ticket Deletion",
                                    description: `Are you absolutely sure you want to permanently delete ticket "${ticket.id}" reported by ${ticket.reportedByUserName}? This will completely purge the record from the Firestore database.`,
                                    onConfirm: () => {
                                      onDeleteIssue(ticket.id);
                                      if (selectedTicket?.id === ticket.id) {
                                        setSelectedTicket(null);
                                      }
                                    }
                                  });
                                }}
                                className="text-slate-600 hover:text-red-400 p-1.5 hover:bg-red-500/10 rounded-lg transition-all duration-200 cursor-pointer sm:opacity-0 group-hover:opacity-100"
                                title="Quick Delete Ticket"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-900 pt-2.5">
                          <span>Reported by: <strong className="text-slate-400">{ticket.reportedByUserName}</strong></span>
                          <span>{ticket.issueStartDate}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Right Side: Ticket Details Inspector */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 h-fit space-y-4">
                  <h3 className="font-bold text-white text-sm flex items-center gap-1.5 border-b border-slate-900 pb-3">
                    <Eye className="h-4 w-4 text-indigo-400" />
                    Complaint Inspector
                  </h3>

                  {selectedTicket ? (
                    <div className="space-y-4 text-xs">
                      <div className="space-y-1 bg-slate-900 p-3 rounded-lg border border-slate-800">
                        <span className="text-[10px] text-slate-500 block uppercase font-bold">Complaint Title</span>
                        <span className="text-sm font-bold text-white">{selectedTicket.problem}</span>
                        <span className="text-[10px] text-slate-500 block pt-1.5 font-bold uppercase">Raw Input Complaint (Urdu/English)</span>
                        <span className="text-xs text-slate-300 italic block">"{selectedTicket.rawComplaint || 'No raw text input'}"</span>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <span className="text-slate-500 block">Status</span>
                          <span className={`inline-block text-[10px] font-mono font-bold rounded px-2 mt-0.5 ${getStatusBadge(selectedTicket.status)}`}>
                            {selectedTicket.status}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Priority</span>
                          <span className={`inline-block text-[10px] font-mono font-bold rounded px-2 mt-0.5 ${getPriorityBadge(selectedTicket.priority)}`}>
                            {selectedTicket.priority}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 border-t border-slate-900 pt-3">
                        <span className="text-[10px] text-slate-500 block uppercase font-bold">Technician Assignment</span>
                        {selectedTicket.assignedToStaffName ? (
                          <div className="bg-slate-900 p-2.5 rounded border border-slate-800 flex items-center justify-between">
                            <div>
                              <p className="font-bold text-slate-200">{selectedTicket.assignedToStaffName}</p>
                              <p className="text-[10px] text-slate-500">ID: {selectedTicket.assignedToStaffId}</p>
                            </div>
                          </div>
                        ) : (
                          <p className="text-amber-400 font-medium italic">Unassigned (Pending company admin action)</p>
                        )}
                        {selectedTicket.adminMessage && (
                          <div className="bg-slate-900/60 p-2 rounded text-slate-400 border border-slate-800/50 mt-1">
                            <span className="text-[9px] text-slate-500 block font-bold uppercase">Admin Note:</span>
                            "{selectedTicket.adminMessage}"
                          </div>
                        )}
                      </div>

                      {/* Technical maintenance details if resolved */}
                      {selectedTicket.status === 'Resolved' && (
                        <div className="space-y-2 border-t border-slate-900 pt-3 bg-emerald-950/10 p-3 rounded-lg border border-emerald-900/30">
                          <span className="text-[10px] text-emerald-400 block uppercase font-bold">Repair Maintenance Report</span>
                          <div className="space-y-1.5 text-slate-300">
                            <p><strong>Date:</strong> {selectedTicket.completionDate}</p>
                            <p><strong>Parts:</strong> {selectedTicket.partsUsed || 'None'}</p>
                            <p><strong>Cost:</strong> PKR {selectedTicket.repairCost || 0}</p>
                            <p className="border-t border-emerald-900/40 pt-1.5 text-[11px] text-slate-400 italic">"{selectedTicket.inspectionNotes}"</p>
                          </div>
                        </div>
                      )}

                      {/* Ticket History log */}
                      <div className="space-y-2 border-t border-slate-900 pt-3">
                        <span className="text-[10px] text-slate-500 block uppercase font-bold">Audit History Log</span>
                        <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                          {selectedTicket.history.map((hist, index) => (
                            <div key={index} className="bg-slate-900 p-2 rounded text-[11px] border border-slate-850 space-y-0.5">
                              <div className="flex justify-between text-slate-500 text-[10px]">
                                <span>{hist.date} at {hist.time}</span>
                                <span className="font-bold text-slate-400">{hist.user}</span>
                              </div>
                              <p className="text-slate-300 leading-relaxed">{hist.action}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {onDeleteIssue && (
                        <div className="pt-4 border-t border-slate-900">
                          <button
                            onClick={() => {
                              setDeleteConfirm({
                                isOpen: true,
                                title: "Confirm Ticket Deletion",
                                description: `Are you absolutely sure you want to permanently delete ticket "${selectedTicket.id}"? This action is absolute, permanent, and cannot be undone.`,
                                onConfirm: () => {
                                  onDeleteIssue(selectedTicket.id);
                                  setSelectedTicket(null);
                                }
                              });
                            }}
                            className="w-full flex items-center justify-center gap-2 bg-red-950/40 hover:bg-red-900/40 text-red-400 hover:text-red-300 border border-red-900/50 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete Complaint Ticket
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center p-8 text-slate-500 text-xs">
                      Click any complaint ticket card to load full diagnostics, parts records, and audit history log.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Active Tab: All Users Directory */}
          {activeTab === 'all-users' && (
            <div className="space-y-6">
              <div className="flex flex-col gap-1">
                <h2 className="text-xl font-bold text-white">Associate & Staff Directory</h2>
                <p className="text-sm text-slate-400">View and update user credentials, status, or delete accounts across all tenant companies.</p>
              </div>

              {/* Filtering */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="relative col-span-1">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search name, username, email..."
                    value={userSearch}
                    onChange={e => setUserSearch(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <select
                    value={userRoleFilter}
                    onChange={e => setUserRoleFilter(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="all">All Roles</option>
                    <option value="company_admin">Company Admin</option>
                    <option value="staff">Technician Staff</option>
                    <option value="employee">Employee</option>
                  </select>
                </div>

                <div>
                  <select
                    value={userCompanyFilter}
                    onChange={e => setUserCompanyFilter(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="all">All Companies</option>
                    {companyCodesList.map(code => (
                      <option key={code} value={code}>{code} - {getCompanyNameByCode(code)}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    value={userStatusFilter}
                    onChange={e => setUserStatusFilter(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="all">All Statuses</option>
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected / Suspended</option>
                  </select>
                </div>
              </div>

              {/* Users list table */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-slate-400 font-bold border-b border-slate-800">
                        <th className="p-4">Name / Username</th>
                        <th className="p-4">Role</th>
                        <th className="p-4">Company Association</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-slate-500">
                            No users match the filtering parameters.
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map(user => {
                          const userCompany = user.companyCode || user.associatedCompanyCode || 'N/A';
                          return (
                            <tr key={user.id} className="hover:bg-slate-900/40 text-slate-300">
                              <td className="p-4">
                                <div className="font-bold text-white text-sm">{user.name}</div>
                                <div className="text-slate-400 text-xs flex items-center gap-2">
                                  <span>@{user.username}</span>
                                  <span>•</span>
                                  <span className="font-mono text-slate-500">{user.email}</span>
                                </div>
                              </td>
                              <td className="p-4">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  user.role === 'company_admin' ? 'bg-indigo-950 text-indigo-400 border border-indigo-900/50' :
                                  user.role === 'staff' ? 'bg-amber-950 text-amber-400 border border-amber-900/50' :
                                  'bg-violet-950 text-violet-400 border border-violet-900/50'
                                }`}>
                                  {user.role === 'company_admin' ? 'Admin' : user.role === 'staff' ? 'Technician' : 'Employee'}
                                </span>
                              </td>
                              <td className="p-4">
                                <div className="font-mono text-xs text-white">{userCompany}</div>
                                <div className="text-[10px] text-slate-500 truncate max-w-xs">{getCompanyNameByCode(userCompany)}</div>
                              </td>
                              <td className="p-4">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                  user.status === 'approved' ? 'bg-emerald-950 text-emerald-400 border border-emerald-900/50' :
                                  user.status === 'pending' ? 'bg-amber-950 text-amber-400 border border-amber-900/50' :
                                  'bg-red-950 text-red-400 border border-red-900/50'
                                }`}>
                                  {user.status === 'approved' ? 'Approved' : user.status === 'pending' ? 'Pending' : 'Suspended'}
                                </span>
                              </td>
                              <td className="p-4 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  {user.status !== 'approved' ? (
                                    <button
                                      onClick={() => onUpdateUserStatus(user.id, 'approved')}
                                      className="p-1.5 bg-emerald-950/50 hover:bg-emerald-900/40 text-emerald-400 border border-emerald-900/40 rounded-lg cursor-pointer transition-all"
                                      title="Approve User"
                                    >
                                      <UserCheck className="h-4 w-4" />
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => onUpdateUserStatus(user.id, 'rejected')}
                                      className="p-1.5 bg-slate-900 hover:bg-slate-850 text-amber-500 border border-slate-800 rounded-lg cursor-pointer transition-all"
                                      title="Suspend Account"
                                    >
                                      <UserX className="h-4 w-4" />
                                    </button>
                                  )}
                                  
                                  <button
                                    onClick={() => {
                                      setDeleteConfirm({
                                        isOpen: true,
                                        title: "Confirm Account Purge",
                                        description: `Are you absolutely sure you want to permanently delete user "${user.name}" (@${user.username}) from the system database? This action cannot be reversed.`,
                                        onConfirm: () => {
                                          onDeleteUser(user.id);
                                        }
                                      });
                                    }}
                                    className="p-1.5 bg-slate-900 hover:bg-red-950/40 text-slate-400 hover:text-red-400 border border-slate-800 hover:border-red-900/50 rounded-lg cursor-pointer transition-all"
                                    title="Delete User Account"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Active Tab: System Broadcasts */}
          {activeTab === 'announcements' && (
            <div className="space-y-6">
              <div className="flex flex-col gap-1">
                <h2 className="text-xl font-bold text-white">System Broadcast Noticeboard</h2>
                <p className="text-sm text-slate-400">Post system-wide announcement letters visible to all companies, employees, and technicians.</p>
              </div>

              {successMsg && (
                <div className="bg-emerald-950 border border-emerald-800 text-emerald-400 px-4 py-3 rounded-lg text-xs flex items-center gap-2">
                  <CheckCircle className="h-4 w-4" />
                  {successMsg}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Announcement History</h3>
                  {announcements.length === 0 ? (
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 text-center text-slate-500 text-xs">
                      No announcements posted yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {announcements.map(ann => (
                        <div key={ann.id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="bg-indigo-950/50 text-indigo-400 border border-indigo-900/30 px-2.5 py-0.5 rounded-full text-[10px] font-mono">
                              Recipient: {ann.companyCode === 'all' ? 'All Registered Companies' : ann.companyCode}
                            </span>
                            <span className="text-slate-500 text-[10px]">{ann.date}</span>
                          </div>
                          <h4 className="font-bold text-slate-200 text-sm">{ann.title}</h4>
                          <p className="text-xs text-slate-400 leading-relaxed">{ann.content}</p>
                          <div className="text-[10px] text-slate-500 text-right">Author Signature: {ann.author}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4 h-fit">
                  <h3 className="text-sm font-bold text-white">Create New Broadcast</h3>
                  <form onSubmit={handlePostAnnouncement} className="space-y-3">
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Notice Topic / Title</label>
                      <input
                        type="text"
                        value={annTitle}
                        onChange={e => setAnnTitle(e.target.value)}
                        placeholder="e.g., FixFlow System Upgrades"
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Content Message</label>
                      <textarea
                        value={annContent}
                        onChange={e => setAnnContent(e.target.value)}
                        placeholder="Type system announcement body..."
                        rows={4}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 resize-none"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2 rounded-lg text-xs transition-all cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Broadcast Announcement
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* Active Tab: Branding & Settings */}
          {activeTab === 'branding' && (
            <div className="space-y-6">
              <div className="flex flex-col gap-1">
                <h2 className="text-xl font-bold text-white">App Settings & Branding</h2>
                <p className="text-sm text-slate-400">Change the application's global logo image and brand identity color theme.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Logo Customization Card */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-900">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">Platform Brand Logo</h3>
                    <span className="text-[10px] bg-indigo-950 text-indigo-300 px-2 py-0.5 rounded border border-indigo-900 font-bold uppercase font-mono">
                      Admin: rxyyanhere
                    </span>
                  </div>
                  
                  <div className="space-y-4">
                    {currentUser.username === 'rxyyanhere' && (
                      <div className="bg-indigo-950/30 border border-indigo-900/40 p-3 rounded-lg flex items-start gap-2.5">
                        <ShieldAlert className="h-4 w-4 text-indigo-400 mt-0.5 flex-shrink-0" />
                        <div className="space-y-0.5">
                          <p className="text-[11px] font-bold text-indigo-200">Verified System Master: rxyyanhere</p>
                          <p className="text-[10px] text-indigo-400 leading-relaxed">
                            Upload a fresh image below. It will automatically update the login screen, signup card, and headers system-wide.
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                      <div className="space-y-1 text-center bg-slate-900 p-3 rounded-xl border border-slate-800 flex flex-col justify-center items-center h-32">
                        <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider mb-1">Current Portal Logo</span>
                        <img 
                          src={logo || "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=100&auto=format&fit=crop&q=60"} 
                          alt="Current Logo" 
                          className="h-16 w-auto object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>

                      {/* Drag & Drop File Upload Zone */}
                      <div 
                        onDragEnter={handleDrag} 
                        onDragOver={handleDrag} 
                        onDragLeave={handleDrag} 
                        onDrop={handleDrop}
                        className={`border border-dashed rounded-xl p-4 text-center h-32 flex flex-col justify-center items-center transition-all duration-200 relative cursor-pointer ${
                          dragActive 
                            ? 'border-indigo-500 bg-indigo-950/20' 
                            : 'border-slate-800 bg-slate-900/30 hover:border-slate-700'
                        }`}
                      >
                        <input 
                          type="file" 
                          id="logo-upload-input" 
                          accept="image/*" 
                          onChange={handleFileChange}
                          className="hidden" 
                        />
                        <label htmlFor="logo-upload-input" className="cursor-pointer space-y-1 block w-full">
                          <Upload className="h-5 w-5 text-slate-400 mx-auto" />
                          <p className="text-[11px] font-bold text-slate-200">Upload Image File</p>
                          <p className="text-[9px] text-slate-500">Drag here or click to browse</p>
                        </label>
                      </div>
                    </div>

                    {customLogoFile && (
                      <div className="bg-indigo-950/10 border border-indigo-900/20 p-2.5 rounded-lg flex items-center justify-between animate-pulse">
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-8 rounded bg-black/40 flex items-center justify-center p-1 border border-slate-800">
                            <img src={customLogoFile} alt="Preview" className="h-full w-full object-contain" />
                          </div>
                          <div>
                            <p className="text-[10px] font-bold text-slate-300">New logo ready to save</p>
                            <p className="text-[9px] text-slate-500">Base64 encoded payload</p>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            if (onLogoChange) {
                              onLogoChange(customLogoFile);
                              setCustomLogoFile(null);
                            }
                          }}
                          className="bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold px-3 py-1.5 rounded-lg text-[10px] uppercase cursor-pointer transition-colors"
                        >
                          Save Brand Logo
                        </button>
                      </div>
                    )}

                    <div className="space-y-1.5 pt-2 border-t border-slate-900">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">Alternative URL Link Fallback</label>
                      <div className="flex gap-2 font-sans">
                        <input
                          type="text"
                          placeholder="https://example.com/logo.png"
                          defaultValue={logo}
                          id="logo-input-field"
                          className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-mono"
                        />
                        <button
                          onClick={() => {
                            const val = (document.getElementById('logo-input-field') as HTMLInputElement)?.value;
                            if (val && onLogoChange) {
                              onLogoChange(val.trim());
                            }
                          }}
                          className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3 py-2 rounded-lg text-xs cursor-pointer transition-colors"
                        >
                          Apply Link
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Theme Customization Card */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider pb-2 border-b border-slate-900">Brand Color Accent</h3>
                  <div className="space-y-3">
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Select a brand color preset to change the accent coloring on system-wide admin control centers and dashboard layouts.
                    </p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                      {[
                        { name: 'Emerald Green', color: 'emerald', class: 'bg-emerald-500' },
                        { name: 'Corporate Indigo', color: 'indigo', class: 'bg-indigo-500' },
                        { name: 'Amber Glow', color: 'amber', class: 'bg-amber-500' },
                        { name: 'Sky Blue', color: 'sky', class: 'bg-sky-500' }
                      ].map(t => (
                        <button
                          key={t.color}
                          onClick={() => onThemeColorChange && onThemeColorChange(t.color)}
                          className={`p-3 rounded-lg border text-left flex flex-col justify-between gap-3 transition-all cursor-pointer ${
                            themeColor === t.color ? 'border-white bg-slate-900 ring-1 ring-white/10' : 'border-slate-800 bg-slate-900/40 hover:border-slate-700'
                          }`}
                        >
                          <span className={`h-4 w-4 rounded-full ${t.class}`}></span>
                          <span className="text-[10px] font-bold text-slate-300 block">{t.name}</span>
                        </button>
                      ))}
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
            <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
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
