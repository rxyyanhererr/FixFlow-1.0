import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  User, 
  Mail, 
  Lock, 
  Globe, 
  Hash, 
  Plus, 
  Check, 
  X, 
  LogOut, 
  CheckCircle2, 
  AlertCircle, 
  Megaphone, 
  Calendar, 
  DollarSign, 
  Briefcase, 
  ClipboardList, 
  UserCheck, 
  Users, 
  Search, 
  Printer, 
  ChevronRight, 
  ArrowLeft,
  KeyRound,
  FileText,
  Clock,
  ExternalLink,
  ShieldAlert,
  Fingerprint,
  Smartphone,
  Wrench,
  Sparkles,
  Bell
} from 'lucide-react';

import { UserAccount, Announcement, Issue, RoomAsset, ChatMessage } from './types';
import { motion, AnimatePresence } from 'motion/react';
import { DEFAULT_ACCOUNTS, DEFAULT_ISSUES, DEFAULT_ANNOUNCEMENTS } from './data/presets';
import { db, COLLECTIONS, seedDatabaseIfEmpty, handleFirestoreError, OperationType } from './lib/firebase';
import { 
  collection, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot,
  getDocFromServer
} from 'firebase/firestore';

// Modular Dashboards Import
import OwnerDashboard from './components/OwnerDashboard';
import AdminDashboard from './components/AdminDashboard';
import EmployeeDashboard from './components/EmployeeDashboard';
import TechnicianDashboard from './components/TechnicianDashboard';

function playSynthesizedSound(type: 'ticket' | 'message') {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    
    const ctx = new AudioContextClass();
    
    if (type === 'ticket') {
      // Pleasant double chime: 523.25Hz (C5) then 659.25Hz (E5)
      const playTone = (frequency: number, startTime: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(frequency, startTime);
        
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(0.12, startTime + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(startTime);
        osc.stop(startTime + duration);
      };
      
      const now = ctx.currentTime;
      playTone(523.25, now, 0.4);       // C5
      playTone(659.25, now + 0.12, 0.5); // E5
    } else {
      // Pleasant high chirp/ding: 587.33Hz (D5) then 880Hz (A5)
      const playTone = (frequency: number, startTime: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(frequency, startTime);
        
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(0.10, startTime + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(startTime);
        osc.stop(startTime + duration);
      };
      
      const now = ctx.currentTime;
      playTone(587.33, now, 0.3);       // D5
      playTone(880.00, now + 0.1, 0.4);  // A5
    }
  } catch (e) {
    console.warn('Web Audio synthesis failed/blocked:', e);
  }
}

export default function App() {
  // Database States loaded from Firestore
  const [accounts, setAccounts] = useState<UserAccount[]>(DEFAULT_ACCOUNTS);
  const [issues, setIssues] = useState<Issue[]>(DEFAULT_ISSUES);
  const [announcements, setAnnouncements] = useState<Announcement[]>(DEFAULT_ANNOUNCEMENTS);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // Toast / System notification banner state (5-second auto-close with countdown)
  const [toasts, setToasts] = useState<Array<{ id: string; type: 'success' | 'error' | 'info'; message: string; countdown: number }>>([]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts(prev => [...prev, { id, type, message, countdown: 5 }]);
  };

  // Deprecated single toast state reference for compatibility
  const toast = toasts[0] || null;

  // Inspect Blocker & Developer Tools Security states
  const [devToolsDetected, setDevToolsDetected] = useState(false);
  const [securityCountdown, setSecurityCountdown] = useState(3);

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    const saved = localStorage.getItem('fixflow_current_user');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { return null; }
    }
    return null;
  });

  const [impersonatingAdmin, setImpersonatingAdmin] = useState<UserAccount | null>(null);

  // App logo and theme dynamic states loaded from Firestore Settings
  const [logo, setLogo] = useState<string>('https://chatgpt.com/backend-api/estuary/content?id=file_00000000ecf871fa82b2e38f4d3746a1&ts=495499&p=fs&cid=1&sig=28de1d38bf314aeb84f1fa1d5028325e277731ddc45e7bdabc667026c78e1f5f&v=0');
  const [themeColor, setThemeColor] = useState<string>('emerald');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState<boolean>(false);
  
  // Real-time login intelligence alert state
  const [initialAlert, setInitialAlert] = useState<{
    show: boolean;
    title: string;
    description: string;
    pendingCount: number;
    openTicketsCount: number;
  } | null>(null);

  // Verify connection to Firestore & fetch real-time data
  useEffect(() => {
    // 1. Validate connection
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();

    // 2. Seed database helper
    seedDatabaseIfEmpty(DEFAULT_ACCOUNTS, DEFAULT_ISSUES, DEFAULT_ANNOUNCEMENTS);

    // 3. Realtime Listener for Accounts with Live Notification on new request
    let isInitialAccountsLoaded = false;
    const unsubscribeAccounts = onSnapshot(collection(db, COLLECTIONS.ACCOUNTS), (snapshot) => {
      const list: UserAccount[] = [];
      snapshot.forEach(docSnap => {
        list.push(docSnap.data() as UserAccount);
      });

      if (isInitialAccountsLoaded && currentUser) {
        snapshot.docChanges().forEach(change => {
          if (change.type === 'added') {
            const newUser = change.doc.data() as UserAccount;
            if (newUser.status === 'pending') {
              // 1. Notify company admin if the user belongs to their company
              if (currentUser.role === 'company_admin' && newUser.associatedCompanyCode?.toUpperCase() === currentUser.companyCode?.toUpperCase()) {
                showToast(`🔔 New Access Request! ${newUser.name} registered as ${newUser.role === 'staff' ? 'Technician' : 'Employee'}.`, 'info');
                playSynthesizedSound('ticket');
              }
              // 2. Notify system owner (rxyyanhere) if a company registered
              else if (currentUser.role === 'owner' && newUser.role === 'company_admin') {
                showToast(`🔔 New Company Registered! ${newUser.name} requested code for "${newUser.companyName}".`, 'info');
                playSynthesizedSound('ticket');
              }
            }
          }
        });
      }

      setAccounts(list);
      isInitialAccountsLoaded = true;
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, COLLECTIONS.ACCOUNTS);
    });

    // 4. Realtime Listener for Issues with Live Notification on new ticket
    let isInitialIssuesLoaded = false;
    const unsubscribeIssues = onSnapshot(collection(db, COLLECTIONS.ISSUES), (snapshot) => {
      const list: Issue[] = [];
      snapshot.forEach(docSnap => {
        list.push(docSnap.data() as Issue);
      });
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      if (isInitialIssuesLoaded) {
        snapshot.docChanges().forEach(change => {
          if (change.type === 'added') {
            const newIssue = change.doc.data() as Issue;
            // Only notify if reported by someone else (not the current user)
            if (newIssue.reportedByUserId !== currentUser?.id) {
              showToast(`🆕 Ticket Created! ${newIssue.reportedByUserName} reported: "${newIssue.problem}"`, 'info');
              playSynthesizedSound('ticket');
            }
          }
        });
      }
      setIssues(list);
      isInitialIssuesLoaded = true;
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, COLLECTIONS.ISSUES);
    });

    // 5. Realtime Listener for Announcements
    const unsubscribeAnnouncements = onSnapshot(collection(db, COLLECTIONS.ANNOUNCEMENTS), (snapshot) => {
      const list: Announcement[] = [];
      snapshot.forEach(docSnap => {
        list.push(docSnap.data() as Announcement);
      });
      setAnnouncements(list);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, COLLECTIONS.ANNOUNCEMENTS);
    });

    // 6. Realtime Listener for App Settings (Logo, Theme Color)
    const unsubscribeSettings = onSnapshot(doc(db, COLLECTIONS.APP_SETTINGS, 'global'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.logoBase64) {
          setLogo(data.logoBase64);
        } else if (data.logoUrl) {
          setLogo(data.logoUrl);
        }
        if (data.themeColor) {
          setThemeColor(data.themeColor);
        }
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `${COLLECTIONS.APP_SETTINGS}/global`);
    });

    // 7. Realtime Chat Messages listener for live ambient alerts & chat UI
    let isInitialChatsLoaded = false;
    const unsubscribeChats = onSnapshot(collection(db, COLLECTIONS.CHAT_MESSAGES), (snapshot) => {
      const list: ChatMessage[] = [];
      snapshot.forEach(docSnap => {
        list.push(docSnap.data() as ChatMessage);
      });
      // Sort messages chronologically
      list.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      setChatMessages(list);

      if (isInitialChatsLoaded) {
        snapshot.docChanges().forEach(change => {
          if (change.type === 'added') {
            const newMsg = change.doc.data() as ChatMessage;
            if (newMsg.senderId !== currentUser?.id) {
              showToast(`💬 Message from ${newMsg.senderName} on Ticket ${newMsg.ticketId}: "${newMsg.message}"`, 'success');
              playSynthesizedSound('message');
            }
          }
        });
      }
      isInitialChatsLoaded = true;
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, COLLECTIONS.CHAT_MESSAGES);
    });

    return () => {
      unsubscribeAccounts();
      unsubscribeIssues();
      unsubscribeAnnouncements();
      unsubscribeSettings();
      unsubscribeChats();
    };
  }, [currentUser?.id]);

  // Live website load intelligence notifications (triggers exactly once per session load)
  useEffect(() => {
    if (!currentUser) return;
    
    const hasShown = sessionStorage.getItem('fixflow_initial_alert_shown');
    if (hasShown) return;

    // Check if we have loaded actual list data
    if (accounts.length > 0 && issues.length > 0) {
      const pendingAccounts = accounts.filter(a => a.status === 'pending');
      const openIssues = issues.filter(i => i.status !== 'Resolved');
      
      let pendingCount = 0;
      let openTicketsCount = 0;
      let title = "System Overview";
      let description = "";

      if (currentUser.role === 'owner') {
        pendingCount = pendingAccounts.length;
        openTicketsCount = openIssues.length;
        title = "🛡️ SUPER ADMIN ROOT INTELLIGENCE REPORT";
        description = `There are currently ${pendingCount} organizational registration requests and ${openTicketsCount} active unresolved maintenance tickets pending review across all corporate tenants.`;
      } else if (currentUser.role === 'company_admin') {
        pendingCount = pendingAccounts.filter(a => a.associatedCompanyCode?.toUpperCase() === currentUser.associatedCompanyCode?.toUpperCase()).length;
        openTicketsCount = openIssues.filter(i => i.companyCode?.toUpperCase() === currentUser.associatedCompanyCode?.toUpperCase()).length;
        title = "🏢 ENTERPRISE OPERATIONS REPORT";
        description = `You have ${pendingCount} staff/employee registrations waiting for verification and ${openTicketsCount} active complaint tickets undergoing repair in your company workspace.`;
      } else if (currentUser.role === 'staff') {
        openTicketsCount = openIssues.filter(i => i.assignedToStaffId === currentUser.id).length;
        title = "🔧 FIELD REPAIR BACKLOG REPORT";
        description = `Greeting, Technician! You have ${openTicketsCount} assigned room maintenance orders requiring physical inspection and resolution.`;
      } else if (currentUser.role === 'employee') {
        openTicketsCount = openIssues.filter(i => i.reportedByUserId === currentUser.id && i.status !== 'Resolved').length;
        title = "✨ DIGITAL WORKSPACE ASSISTANCE";
        description = `Your registered complaints are actively being routed. You have ${openTicketsCount} pending tickets undergoing technician assignment or repair.`;
      }

      // Display floating intelligence card after a 2.5s delay
      const timer = setTimeout(() => {
        playSynthesizedSound('ticket');
        setInitialAlert({
          show: true,
          title,
          description,
          pendingCount,
          openTicketsCount
        });
        sessionStorage.setItem('fixflow_initial_alert_shown', 'true');
      }, 2500);

      return () => clearTimeout(timer);
    }
  }, [accounts.length, issues.length, currentUser?.id]);

  // Session-load notifications for pending requests and unread chats
  useEffect(() => {
    if (!currentUser) return;
    
    const hasAlerted = sessionStorage.getItem('fixflow_session_notif_alerted');
    if (hasAlerted) return;

    // Wait until Firestore has loaded accounts and issues and messages
    if (accounts.length > 0) {
      let triggered = false;

      // 1. Check for registration requests
      if (currentUser.role === 'owner') {
        const pending = accounts.filter(a => a.status === 'pending' && a.role === 'company_admin');
        if (pending.length > 0) {
          showToast(`🔔 Queue Alert: ${pending.length} new company registration requests are awaiting approval!`, 'info');
          playSynthesizedSound('ticket');
          triggered = true;
        }
      } else if (currentUser.role === 'company_admin') {
        const pending = accounts.filter(a => a.status === 'pending' && a.associatedCompanyCode?.toUpperCase() === currentUser.companyCode?.toUpperCase());
        if (pending.length > 0) {
          showToast(`🔔 Queue Alert: ${pending.length} new staff/employee access requests are awaiting approval!`, 'info');
          playSynthesizedSound('ticket');
          triggered = true;
        }
      }

      // 2. Check for chat messages regarding active support or tickets
      const myTicketIds = new Set<string>();
      if (currentUser.role === 'employee') {
        issues.filter(i => i.reportedByUserId === currentUser.id && i.status !== 'Resolved').forEach(i => myTicketIds.add(i.id));
        myTicketIds.add(`support_${currentUser.id}`);
      } else if (currentUser.role === 'staff') {
        issues.filter(i => i.assignedToStaffId === currentUser.id && i.status !== 'Resolved').forEach(i => myTicketIds.add(i.id));
        myTicketIds.add(`support_${currentUser.id}`);
      } else if (currentUser.role === 'company_admin') {
        issues.filter(i => i.companyCode?.toUpperCase() === currentUser.companyCode?.toUpperCase() && i.status !== 'Resolved').forEach(i => myTicketIds.add(i.id));
        // All support chats for this company
        accounts.filter(a => a.associatedCompanyCode?.toUpperCase() === currentUser.companyCode?.toUpperCase()).forEach(a => myTicketIds.add(`support_${a.id}`));
      }

      if (myTicketIds.size > 0 && chatMessages.length > 0) {
        const otherMessages = chatMessages.filter(msg => myTicketIds.has(msg.ticketId) && msg.senderId !== currentUser.id);
        if (otherMessages.length > 0) {
          showToast(`💬 Unread Messages: You have ${otherMessages.length} support/ticket chat communications in this workspace.`, 'success');
          playSynthesizedSound('message');
          triggered = true;
        }
      }

      if (triggered || accounts.length > 0) {
        sessionStorage.setItem('fixflow_session_notif_alerted', 'true');
      }
    }
  }, [currentUser, accounts, issues, chatMessages]);

  // Sync current user to local storage for persistent session
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('fixflow_current_user', JSON.stringify(currentUser));
      // Keep currentUser state in sync with real-time updates of their own account record in Firestore!
      const matchedSelf = accounts.find(a => a.id === currentUser.id);
      if (matchedSelf && JSON.stringify(matchedSelf) !== JSON.stringify(currentUser)) {
        setCurrentUser(matchedSelf);
      }
    } else {
      localStorage.removeItem('fixflow_current_user');
    }
  }, [currentUser, accounts]);

  // 1. Toast Countdown Timer Tick
  useEffect(() => {
    if (toasts.length === 0) return;
    const interval = setInterval(() => {
      setToasts(prev => 
        prev
          .map(t => ({ ...t, countdown: t.countdown - 1 }))
          .filter(t => t.countdown > 0)
      );
    }, 1000);
    return () => clearInterval(interval);
  }, [toasts.length]);

  // DevTools detection disabled to prevent preview iframe reload loops
  useEffect(() => {
    // Disabled in sandboxed/iframe preview environments
  }, []);

  const compressImage = (base64Str: string, maxWidth = 250, maxHeight = 250, quality = 0.6): Promise<string> => {
    return new Promise((resolve) => {
      if (!base64Str || !base64Str.startsWith('data:image/')) {
        resolve(base64Str);
        return;
      }
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(base64Str);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => {
        resolve(base64Str);
      };
    });
  };

  const handleLogoChange = async (base64OrUrl: string) => {
    try {
      let finalLogo = base64OrUrl;
      if (base64OrUrl.startsWith('data:image/')) {
        finalLogo = await compressImage(base64OrUrl);
      }
      await setDoc(doc(db, COLLECTIONS.APP_SETTINGS, 'global'), {
        logoBase64: finalLogo,
        themeColor: themeColor
      }, { merge: true });
      showToast('Brand logo updated successfully!', 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to update brand logo.', 'error');
    }
  };

  const handleThemeColorChange = async (color: string) => {
    try {
      await setDoc(doc(db, COLLECTIONS.APP_SETTINGS, 'global'), {
        themeColor: color
      }, { merge: true });
      showToast(`Accent color updated to: ${color.toUpperCase()}`, 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to update theme color.', 'error');
    }
  };

  const handleSendChatMessage = async (ticketId: string, messageText: string) => {
    if (!currentUser) return;
    try {
      const newMsg: ChatMessage = {
        id: `MSG-${Date.now()}`,
        ticketId,
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderRole: currentUser.role,
        message: messageText.trim(),
        timestamp: new Date().toISOString()
      };
      await setDoc(doc(db, COLLECTIONS.CHAT_MESSAGES, newMsg.id), newMsg);
    } catch (e) {
      console.error(e);
      showToast('Failed to send message.', 'error');
    }
  };

  // Auth Gateway States
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [registerRole, setRegisterRole] = useState<'company_admin' | 'staff' | 'employee'>('company_admin');
  const [showDevInfo, setShowDevInfo] = useState(false);
  const [loginPortal, setLoginPortal] = useState<'admin' | 'staff_employee'>('admin');

  // Login inputs
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Sign up inputs
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  
  // Company Admin specific signup inputs
  const [regCompanyName, setRegCompanyName] = useState('');
  const [regCompanyWebsite, setRegCompanyWebsite] = useState('');
  
  // Staff & Employee specific signup inputs
  const [regCompanyCode, setRegCompanyCode] = useState('');
  const [regDesignation, setRegDesignation] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginUsername || !loginPassword) {
      showToast('Please enter both your username and password.', 'error');
      return;
    }

    const matched = accounts.find(
      acc => (acc.username.toLowerCase() === loginUsername.toLowerCase() || 
              acc.email.toLowerCase() === loginUsername.toLowerCase()) && 
             acc.password === loginPassword
    );

    if (!matched) {
      showToast('Incorrect password or account does not exist. Please check your credentials.', 'error');
      return;
    }

    // Strict validation for Master Owner account - only allow rxyyanhere
    if (matched.role === 'owner') {
      if (matched.username.toLowerCase() !== 'rxyyanhere' || matched.email !== 'rxyyanhere@gmail.com') {
        showToast('Unauthorized owner access! There is only one master owner allowed on this platform.', 'error');
        return;
      }
    }

    // Verify role matches the selected login portal
    if (loginPortal === 'admin') {
      if (matched.role !== 'owner' && matched.role !== 'company_admin') {
        showToast('This account is registered under the Staff or Employee role. Please use the Staff & Employee Portal.', 'error');
        return;
      }
    } else {
      if (matched.role === 'owner' || matched.role === 'company_admin') {
        showToast('This account is registered under the Administrator role. Please use the Admin Portal.', 'error');
        return;
      }
    }

    if (matched.status !== 'approved' && matched.role !== 'owner') {
      showToast('Your registration is pending approval from the company admin or system owner!', 'info');
      return;
    }

    setCurrentUser(matched);
    showToast(`Welcome back, ${matched.name}!`, 'success');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName || !regEmail || !regUsername || !regPassword) {
      showToast('Please fill out all required fields.', 'error');
      return;
    }

    // Uniqueness checks
    const usernameTaken = accounts.some(acc => acc.username.toLowerCase() === regUsername.toLowerCase());
    if (usernameTaken) {
      showToast('Username already taken. Please select another.', 'error');
      return;
    }

    let newUser: UserAccount = {
      id: `user-${Math.floor(100000 + Math.random() * 900000)}`,
      name: regName,
      email: regEmail,
      username: regUsername,
      password: regPassword,
      role: registerRole,
      status: 'pending' // Pending approval by default
    };

    if (registerRole === 'company_admin') {
      if (!regCompanyName) {
        showToast('Please enter your Company Name.', 'error');
        return;
      }
      newUser.companyName = regCompanyName;
      newUser.companyWebsite = regCompanyWebsite;
      // Auto-generate a secure Company Code for them e.g. FF-4829
      newUser.companyCode = `COMP-${Math.floor(1000 + Math.random() * 9000)}`;
    } else {
      if (!regCompanyCode) {
        showToast('Please enter your organizational Company Code.', 'error');
        return;
      }
      
      // Match if the company code exists
      const companyExists = accounts.some(acc => acc.companyCode?.toUpperCase() === regCompanyCode.toUpperCase());
      if (!companyExists) {
        showToast('Invalid Company Code! Please verify with your Company Admin.', 'error');
        return;
      }

      newUser.associatedCompanyCode = regCompanyCode.toUpperCase();
      newUser.designation = regDesignation || (registerRole === 'staff' ? 'Systems Technician' : 'Staff Associate');
      newUser.salary = registerRole === 'staff' ? 70000 : 50000;
      newUser.dateJoined = new Date().toISOString().split('T')[0];
    }

    try {
      await setDoc(doc(db, COLLECTIONS.ACCOUNTS, newUser.id), newUser);
      showToast('Registration submitted! Please wait for approval.', 'success');
      
      // Reset form & transition back to login
      setAuthMode('login');
      setLoginUsername(regUsername);
      setLoginPassword(regPassword);
      
      // Clear registration fields
      setRegName('');
      setRegEmail('');
      setRegUsername('');
      setRegPassword('');
      setRegCompanyName('');
      setRegCompanyWebsite('');
      setRegCompanyCode('');
      setRegDesignation('');
    } catch (error) {
      console.error(error);
      showToast('Registration failed. Please try again.', 'error');
    }
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmAndLogout = () => {
    setCurrentUser(null);
    setImpersonatingAdmin(null);
    setShowLogoutConfirm(false);
    showToast('Logged out successfully.', 'info');
  };

  // ----------------------------------------------------
  // SYSTEM OWNER ACTIONS (Rayyan)
  // ----------------------------------------------------
  const handleApproveAccount = async (id: string) => {
    try {
      await updateDoc(doc(db, COLLECTIONS.ACCOUNTS, id), { status: 'approved' });
      showToast('Account registration approved!', 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to approve account.', 'error');
    }
  };

  const handleRejectAccount = async (id: string) => {
    try {
      await updateDoc(doc(db, COLLECTIONS.ACCOUNTS, id), { status: 'rejected' });
      showToast('Account registration rejected/suspended.', 'info');
    } catch (e) {
      console.error(e);
      showToast('Failed to reject account.', 'error');
    }
  };

  const handleAddAnnouncement = async (title: string, content: string) => {
    const newAnn: Announcement = {
      id: `ann-${Math.floor(1000 + Math.random() * 9000)}`,
      companyCode: 'all',
      title,
      content,
      date: new Date().toISOString().split('T')[0],
      author: currentUser?.name || 'System Owner'
    };
    try {
      await setDoc(doc(db, COLLECTIONS.ANNOUNCEMENTS, newAnn.id), newAnn);
      showToast('Broadcast notice added!', 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to post announcement.', 'error');
    }
  };

  // ----------------------------------------------------
  // COMPANY ADMIN ACTIONS
  // ----------------------------------------------------
  const handleApproveEmployee = async (id: string, floor: string, room: string, defaultAssets: RoomAsset[], customProfile?: UserAccount) => {
    try {
      if (customProfile) {
        // Used when admin creates employee from dashboard directly
        const newEmp = {
          ...customProfile,
          floorNumber: floor,
          roomNumber: room,
          roomAssets: defaultAssets,
          status: 'approved' as const
        };
        await setDoc(doc(db, COLLECTIONS.ACCOUNTS, newEmp.id), newEmp);
      } else {
        await updateDoc(doc(db, COLLECTIONS.ACCOUNTS, id), { 
          status: 'approved',
          floorNumber: floor,
          roomNumber: room,
          roomAssets: defaultAssets
        });
      }
      showToast('Employee approved & default room items registered!', 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to approve employee.', 'error');
    }
  };

  const handleApproveStaff = async (staffData: UserAccount) => {
    try {
      await setDoc(doc(db, COLLECTIONS.ACCOUNTS, staffData.id), staffData);
      showToast('Staff registered and activated!', 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to register staff.', 'error');
    }
  };

  const handleUpdateUserStatus = async (id: string, status: 'approved' | 'rejected' | 'pending') => {
    try {
      await updateDoc(doc(db, COLLECTIONS.ACCOUNTS, id), { status });
      showToast(`Account status updated to: ${status}`, 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to update status.', 'error');
    }
  };

  const handleDeleteUser = async (id: string) => {
    try {
      await deleteDoc(doc(db, COLLECTIONS.ACCOUNTS, id));
      showToast('Account removed from directory.', 'info');
    } catch (e) {
      console.error(e);
      showToast('Failed to delete account.', 'error');
    }
  };

  const handleAssignIssue = async (issueId: string, staffId: string, staffName: string, adminMsg: string) => {
    const issue = issues.find(i => i.id === issueId);
    if (!issue) return;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const date = new Date().toISOString().split('T')[0];

    const updatedHistory = [
      ...issue.history,
      {
        time,
        date,
        user: `${currentUser?.name || 'Admin'}`,
        action: `Assigned job to ${staffName} with message: "${adminMsg || 'None'}"`
      }
    ];

    try {
      await updateDoc(doc(db, COLLECTIONS.ISSUES, issueId), {
        status: 'Assigned',
        assignedToStaffId: staffId,
        assignedToStaffName: staffName,
        adminMessage: adminMsg,
        history: updatedHistory
      });
      showToast(`Job assigned to ${staffName}!`, 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to assign job.', 'error');
    }
  };

  const handleUpdateIssuePriority = async (issueId: string, priority: Issue['priority']) => {
    const issue = issues.find(i => i.id === issueId);
    if (!issue) return;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const date = new Date().toISOString().split('T')[0];

    const updatedHistory = [
      ...issue.history,
      {
        time,
        date,
        user: `${currentUser?.name || 'Admin'}`,
        action: `Changed ticket priority to: ${priority}`
      }
    ];

    try {
      await updateDoc(doc(db, COLLECTIONS.ISSUES, issueId), {
        priority,
        history: updatedHistory
      });
      showToast('Issue priority updated.', 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to update priority.', 'error');
    }
  };

  const handleUpdateIssueStatus = async (issueId: string, status: Issue['status']) => {
    const issue = issues.find(i => i.id === issueId);
    if (!issue) return;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const date = new Date().toISOString().split('T')[0];

    const updatedHistory = [
      ...issue.history,
      {
        time,
        date,
        user: `${currentUser?.name || 'Admin'}`,
        action: `Manually changed issue status to: ${status}`
      }
    ];

    try {
      await updateDoc(doc(db, COLLECTIONS.ISSUES, issueId), {
        status,
        history: updatedHistory
      });
      showToast(`Issue status changed to ${status}.`, 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to update status.', 'error');
    }
  };

  const handleAddCustomRoomAsset = async (employeeId: string, asset: RoomAsset) => {
    const emp = accounts.find(a => a.id === employeeId);
    if (!emp) return;

    const updatedAssets = emp.roomAssets ? [...emp.roomAssets, asset] : [asset];
    try {
      await updateDoc(doc(db, COLLECTIONS.ACCOUNTS, employeeId), {
        roomAssets: updatedAssets
      });
      showToast(`Added ${asset.name} inside employee room inventory!`, 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to add asset.', 'error');
    }
  };

  const handleRemoveCustomRoomAsset = async (employeeId: string, assetId: string) => {
    const emp = accounts.find(a => a.id === employeeId);
    if (!emp) return;

    const updatedAssets = emp.roomAssets ? emp.roomAssets.filter(item => item.id !== assetId) : [];
    try {
      await updateDoc(doc(db, COLLECTIONS.ACCOUNTS, employeeId), {
        roomAssets: updatedAssets
      });
      showToast('Removed item from employee room inventory.', 'info');
    } catch (e) {
      console.error(e);
      showToast('Failed to remove asset.', 'error');
    }
  };

  const handleAddManualIssueByAdmin = async (issue: Issue) => {
    try {
      await setDoc(doc(db, COLLECTIONS.ISSUES, issue.id), issue);
      showToast('Service issue created manually.', 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to create ticket.', 'error');
    }
  };

  const handleDeleteIssue = async (issueId: string) => {
    try {
      await deleteDoc(doc(db, COLLECTIONS.ISSUES, issueId));
      showToast('Complaint ticket permanently deleted.', 'info');
    } catch (e) {
      console.error(e);
      showToast('Failed to delete complaint ticket.', 'error');
    }
  };


  // ----------------------------------------------------
  // EMPLOYEE ACTIONS
  // ----------------------------------------------------
  const handleReportIssue = async (issueData: Omit<Issue, 'id' | 'companyCode' | 'reportedByUserId' | 'reportedByUserName' | 'createdAt' | 'status' | 'history'>) => {
    const nextIssueNum = issues.length + 1;
    const padNum = String(nextIssueNum).padStart(3, '0');
    const issueId = `Issue #${padNum}`;
    
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const date = new Date().toISOString().split('T')[0];

    const newIssue: Issue = {
      ...issueData,
      id: issueId,
      companyCode: currentUser?.associatedCompanyCode || 'FF-8924',
      reportedByUserId: currentUser?.id || '',
      reportedByUserName: currentUser?.name || 'Employee',
      createdAt: new Date().toISOString(),
      status: 'Reported',
      history: [
        {
          time,
          date,
          user: currentUser?.name || 'Employee',
          action: `Complaint reported: "${issueData.problem}" (Time period: ${issueData.timeOfDay})`
        }
      ]
    };

    try {
      await setDoc(doc(db, COLLECTIONS.ISSUES, newIssue.id), newIssue);
      showToast('Ticket reported successfully!', 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to report issue.', 'error');
    }
  };

  // ----------------------------------------------------
  // STAFF (TECHNICIAN) ACTIONS
  // ----------------------------------------------------
  const handleStartJob = async (id: string) => {
    const issue = issues.find(i => i.id === id);
    if (!issue) return;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const date = new Date().toISOString().split('T')[0];

    const updatedHistory = [
      ...issue.history,
      {
        time,
        date,
        user: currentUser?.name || 'Technician',
        action: 'Technician started physical inspection and maintenance repair.'
      }
    ];

    try {
      await updateDoc(doc(db, COLLECTIONS.ISSUES, id), {
        status: 'Under Repair',
        history: updatedHistory
      });
      showToast('Maintenance work started!', 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to start job.', 'error');
    }
  };

  const handleResolveJob = async (id: string, notes: string, parts: string, cost: number) => {
    const issue = issues.find(i => i.id === id);
    if (!issue) return;

    const affectedAssetId = issue.assetId;
    const affectedEmployeeUserId = issue.reportedByUserId;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const date = new Date().toISOString().split('T')[0];

    const updatedHistory = [
      ...issue.history,
      {
        time,
        date,
        user: currentUser?.name || 'Technician',
        action: `Completed repair. Notes: "${notes}" | Parts used: "${parts || 'None'}" | Cost: PKR ${cost}`
      }
    ];

    try {
      await updateDoc(doc(db, COLLECTIONS.ISSUES, id), {
        status: 'Resolved',
        inspectionNotes: notes,
        partsUsed: parts,
        repairCost: cost,
        completionDate: date,
        history: updatedHistory
      });

      // AUTOMATION: Automatically update the employee's room asset status back to Operational
      if (affectedEmployeeUserId && affectedAssetId) {
        const emp = accounts.find(a => a.id === affectedEmployeeUserId);
        if (emp && emp.roomAssets) {
          const updatedAssets = emp.roomAssets.map(asset => {
            if (asset.id === affectedAssetId) {
              return { ...asset, status: 'Operational' as const };
            }
            return asset;
          });
          await updateDoc(doc(db, COLLECTIONS.ACCOUNTS, affectedEmployeeUserId), {
            roomAssets: updatedAssets
          });
        }
      }

      showToast('Issue marked Resolved and Asset set back to Operational!', 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to resolve job.', 'error');
    }
  };

  // ----------------------------------------------------
  // ORCHESTRATOR RENDERER
  // ----------------------------------------------------
  if (currentUser) {
    const renderDashboard = () => {
      if (currentUser.role === 'owner') {
        if (impersonatingAdmin) {
          // Find latest version of impersonated account
          const latestAdmin = accounts.find(a => a.id === impersonatingAdmin.id) || impersonatingAdmin;
          return (
            <div className="min-h-screen bg-slate-900 flex flex-col font-sans">
              <div className="bg-indigo-950 border-b border-indigo-900 px-6 py-2 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-indigo-300 gap-2 z-30">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-indigo-400 animate-pulse flex-shrink-0" />
                  <span>Super Admin Mode: Currently Impersonating <strong>{latestAdmin.companyName}</strong> (Code: <strong className="text-white font-mono">{latestAdmin.companyCode}</strong>)</span>
                </div>
                <button
                  onClick={() => setImpersonatingAdmin(null)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1 rounded font-bold cursor-pointer transition-colors text-center w-fit"
                >
                  Exit Impersonation
                </button>
              </div>
              <AdminDashboard 
                currentUser={latestAdmin}
                accounts={accounts}
                issues={issues}
                onApproveEmployee={handleApproveEmployee}
                onApproveStaff={handleApproveStaff}
                onRejectAccount={handleRejectAccount}
                onUpdateUserStatus={handleUpdateUserStatus}
                onDeleteUser={handleDeleteUser}
                onAssignIssue={handleAssignIssue}
                onUpdateIssuePriority={handleUpdateIssuePriority}
                onUpdateIssueStatus={handleUpdateIssueStatus}
                onAddCustomRoomAsset={handleAddCustomRoomAsset}
                onRemoveCustomRoomAsset={handleRemoveCustomRoomAsset}
                onAddManualIssueByAdmin={handleAddManualIssueByAdmin}
                onDeleteIssue={handleDeleteIssue}
                onLogout={handleLogout}
                logo={logo}
                themeColor={themeColor}
                onLogoChange={handleLogoChange}
                onThemeColorChange={handleThemeColorChange}
                chatMessages={chatMessages}
                onSendChatMessage={handleSendChatMessage}
              />
            </div>
          );
        }

        return (
          <OwnerDashboard 
            currentUser={currentUser}
            accounts={accounts}
            issues={issues}
            announcements={announcements}
            onApproveAccount={handleApproveAccount}
            onRejectAccount={handleRejectAccount}
            onAddAnnouncement={handleAddAnnouncement}
            onLogout={handleLogout}
            onImpersonate={(admin) => setImpersonatingAdmin(admin)}
            onDeleteUser={handleDeleteUser}
            onUpdateUserStatus={handleUpdateUserStatus}
            logo={logo}
            themeColor={themeColor}
            onLogoChange={handleLogoChange}
            onThemeColorChange={handleThemeColorChange}
            onDeleteIssue={handleDeleteIssue}
          />
        );
      }
      
      if (currentUser.role === 'company_admin') {
        return (
          <AdminDashboard 
            currentUser={currentUser}
            accounts={accounts}
            issues={issues}
            onApproveEmployee={handleApproveEmployee}
            onApproveStaff={handleApproveStaff}
            onRejectAccount={handleRejectAccount}
            onUpdateUserStatus={handleUpdateUserStatus}
            onDeleteUser={handleDeleteUser}
            onAssignIssue={handleAssignIssue}
            onUpdateIssuePriority={handleUpdateIssuePriority}
            onUpdateIssueStatus={handleUpdateIssueStatus}
            onAddCustomRoomAsset={handleAddCustomRoomAsset}
            onRemoveCustomRoomAsset={handleRemoveCustomRoomAsset}
            onAddManualIssueByAdmin={handleAddManualIssueByAdmin}
            onDeleteIssue={handleDeleteIssue}
            onLogout={handleLogout}
            logo={logo}
            themeColor={themeColor}
            onLogoChange={handleLogoChange}
            onThemeColorChange={handleThemeColorChange}
            chatMessages={chatMessages}
            onSendChatMessage={handleSendChatMessage}
          />
        );
      }

      if (currentUser.role === 'employee') {
        // Fetch latest employee data to ensure live room changes reflect
        const latestEmpData = accounts.find(a => a.id === currentUser.id) || currentUser;
        return (
          <EmployeeDashboard 
            currentUser={latestEmpData}
            issues={issues}
            onReportIssue={handleReportIssue}
            onLogout={handleLogout}
            logo={logo}
            themeColor={themeColor}
            chatMessages={chatMessages}
            onSendChatMessage={handleSendChatMessage}
          />
        );
      }

      if (currentUser.role === 'staff') {
        return (
          <TechnicianDashboard 
            currentUser={currentUser}
            issues={issues}
            onStartJob={handleStartJob}
            onResolveJob={handleResolveJob}
            onLogout={handleLogout}
            logo={logo}
            themeColor={themeColor}
            chatMessages={chatMessages}
            onSendChatMessage={handleSendChatMessage}
          />
        );
      }
      return null;
    };

    return (
      <div className="relative min-h-screen bg-black">
        {renderDashboard()}

        {/* Real-time Session Intel Alert (One-time load greeting card) */}
        <AnimatePresence>
          {initialAlert?.show && (
            <div className="fixed bottom-5 right-5 z-[999] max-w-sm w-[90vw] overflow-hidden">
              <motion.div
                initial={{ opacity: 0, x: 100, y: 50, scale: 0.9 }}
                animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 100, scale: 0.9 }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                className="relative bg-slate-950/75 border border-cyan-500/30 backdrop-blur-2xl rounded-2xl p-5 shadow-[0_0_30px_rgba(34,211,238,0.2)] overflow-hidden space-y-4 text-left"
              >
                {/* Neon scanning laser sweep */}
                <motion.div
                  initial={{ y: 0 }}
                  animate={{ y: [0, 160, 0] }}
                  transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
                  className="absolute left-0 right-0 h-0.5 bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,1)] pointer-events-none opacity-40"
                />

                <div className="flex items-start justify-between gap-3 relative z-10">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-shrink-0">
                      <div className="absolute inset-0 bg-cyan-500/20 rounded-full animate-ping font-sans"></div>
                      <div className="h-8 w-8 bg-cyan-950/60 border border-cyan-500/40 rounded-full flex items-center justify-center text-cyan-400 font-sans">
                        <Bell className="h-4 w-4" />
                      </div>
                    </div>
                    <div>
                      <h4 className="text-[10px] tracking-widest uppercase font-black text-cyan-400 font-mono">
                        {initialAlert.title}
                      </h4>
                      <p className="text-[11px] text-slate-400 font-semibold font-sans">
                        Live System Diagnostic Logged
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setInitialAlert(prev => prev ? { ...prev, show: false } : null)}
                    className="text-slate-500 hover:text-slate-300 transition-colors p-1 rounded-md hover:bg-white/5 cursor-pointer flex-shrink-0 font-sans"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-xs text-slate-200 leading-relaxed font-sans relative z-10 font-medium">
                  {initialAlert.description}
                </p>

                <div className="flex items-center gap-2 pt-2 border-t border-white/[0.06] relative z-10 text-[10px] font-mono">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                  <span className="text-emerald-400 font-bold uppercase tracking-wider">
                    Website Synchronized Live with Firestore
                  </span>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Multi-Toast Bubble Overlay in Top-Right Column */}
        <div className="fixed top-6 right-6 z-[9999] flex flex-col gap-3 max-w-sm w-full pointer-events-none select-none">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, x: 80, scale: 0.9, y: -10 }}
                animate={{ opacity: 1, x: 0, scale: 1, y: 0 }}
                exit={{ opacity: 0, x: 100, scale: 0.85, transition: { duration: 0.2 } }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
                className={`relative overflow-hidden p-4 rounded-2xl border text-xs shadow-[0_10px_35px_rgba(0,0,0,0.6)] backdrop-blur-xl flex items-center justify-between gap-3 select-none pointer-events-auto w-full transition-all duration-300 ${
                  t.type === 'error' ? 'bg-red-950/20 text-red-400 border-red-500/25 shadow-[0_0_20px_rgba(239,68,68,0.15)]' :
                  t.type === 'info' ? 'bg-indigo-950/20 text-indigo-400 border-indigo-500/25 shadow-[0_0_20px_rgba(99,102,241,0.15)]' :
                  'bg-emerald-950/20 text-emerald-400 border-emerald-500/25 shadow-[0_0_20px_rgba(16,185,129,0.15)]'
                }`}
              >
                {/* Embedded Glass Bubble Effects (Crack bubbles floating in the background) */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
                  {[...Array(5)].map((_, i) => (
                    <motion.div
                      key={i}
                      className="absolute rounded-full filter blur-[1px]"
                      style={{
                        width: Math.random() * 12 + 6,
                        height: Math.random() * 12 + 6,
                        left: `${Math.random() * 95}%`,
                        bottom: `-${Math.random() * 20}%`,
                        backgroundColor: t.type === 'error' ? 'rgba(239,68,68,0.1)' : t.type === 'info' ? 'rgba(99,102,241,0.1)' : 'rgba(16,185,129,0.1)'
                      }}
                      animate={{
                        y: [-10, -60],
                        x: [0, (Math.random() - 0.5) * 20],
                        opacity: [0, 0.6, 0]
                      }}
                      transition={{
                        duration: Math.random() * 2.5 + 2,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: Math.random() * 1.5
                      }}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-3 relative z-10 w-full pr-14">
                  {t.type === 'error' ? (
                    <div className="h-6 w-6 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/30 text-red-400 flex-shrink-0 animate-pulse">
                      <AlertCircle className="h-3.5 w-3.5" />
                    </div>
                  ) : (
                    <div className="h-6 w-6 rounded-full bg-emerald-500/10 flex items-center justify-center border border-emerald-500/30 text-emerald-400 flex-shrink-0">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </div>
                  )}
                  <span className="font-extrabold tracking-tight text-neutral-100">{t.message}</span>
                </div>

                {/* Visible digital countdown tracker */}
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 z-20 flex items-center gap-1 text-[9px] font-mono font-black uppercase text-neutral-400 border border-white/[0.08] px-2 py-1 rounded-lg bg-black/45">
                  <Clock className="h-2.5 w-2.5 text-neutral-500" />
                  <span>{t.countdown}s</span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* High-Tech Security DevTools Locked Alert Overlay */}
        <AnimatePresence>
          {devToolsDetected && (
            <div className="fixed inset-0 z-[10000] flex flex-col items-center justify-center bg-black/95 backdrop-blur-2xl text-center p-6 select-none">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                transition={{ type: "spring", stiffness: 350, damping: 28 }}
                className="max-w-md w-full bg-slate-950/65 border border-red-500/30 rounded-3xl p-8 space-y-6 shadow-[0_0_60px_rgba(239,68,68,0.35)] relative overflow-hidden"
              >
                {/* Dynamic red scanning sweep laser */}
                <motion.div
                  initial={{ y: 0 }}
                  animate={{ y: [0, 260, 0] }}
                  transition={{ repeat: Infinity, duration: 2.5, ease: "linear" }}
                  className="absolute left-0 right-0 h-0.5 bg-red-500 shadow-[0_0_10px_rgba(239,68,68,1)] pointer-events-none opacity-50"
                />

                <div className="mx-auto h-20 w-20 bg-red-950/45 border border-red-500/35 rounded-3xl flex items-center justify-center text-red-500 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.2)]">
                  <ShieldAlert className="h-10 w-10 text-red-500" />
                </div>

                <div className="space-y-2">
                  <h2 className="text-xl font-black text-white uppercase tracking-widest font-mono text-red-500">
                    Security Exception
                  </h2>
                  <p className="text-sm font-extrabold text-neutral-200">
                    Developer Console Inspection Triggered!
                  </p>
                  <p className="text-xs text-neutral-400 leading-relaxed font-sans font-medium">
                    This platform operates under a secure environment. Inspect Element actions, shortcut commands, and reverse engineering checks are strictly blocked.
                  </p>
                </div>

                <div className="bg-red-950/20 border border-red-500/20 py-3 px-4 rounded-xl">
                  <p className="text-xs font-mono font-bold text-red-400">
                    Protecting variables. Page reloading in <span className="text-base font-black text-white">{securityCountdown}s</span>...
                  </p>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Beautiful Logout Confirmation Modal with elegant blur & design */}
        <AnimatePresence>
          {showLogoutConfirm && (
            <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                transition={{ type: "spring", stiffness: 350, damping: 28 }}
                className="w-full max-w-sm bg-slate-950/40 border border-red-500/25 backdrop-blur-2xl rounded-3xl p-8 text-center space-y-6 shadow-[0_0_50px_rgba(239,68,68,0.25)] relative overflow-hidden"
              >
                {/* Futuristic high-tech red scanning sweep */}
                <motion.div
                  initial={{ y: 0 }}
                  animate={{ y: [0, 220, 0] }}
                  transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
                  className="absolute left-0 right-0 h-0.5 bg-red-500 shadow-[0_0_8px_rgba(239,68,68,1)] pointer-events-none opacity-40"
                />

                <div className="relative mx-auto h-16 w-16 bg-gradient-to-tr from-red-500/10 to-transparent text-red-400 rounded-2xl flex items-center justify-center border border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.15)] animate-pulse">
                  <LogOut className="h-8 w-8 text-red-500" />
                </div>
                <div className="space-y-2 relative z-10">
                  <h3 className="text-lg font-black text-white uppercase tracking-widest font-sans">
                    Confirm Log Out
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed font-sans font-medium">
                    Are you absolutely sure you want to end your secure session?
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2 relative z-10">
                  <button
                    onClick={() => setShowLogoutConfirm(false)}
                    className="bg-white/[0.02] border border-white/[0.1] hover:bg-white/[0.06] hover:border-white/[0.2] hover:shadow-[0_0_15px_rgba(255,255,255,0.05)] text-slate-300 rounded-xl py-3 text-xs uppercase font-bold tracking-widest transition-all duration-300 cursor-pointer font-sans"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmAndLogout}
                    className="bg-gradient-to-r from-red-600/40 via-rose-500/30 to-red-600/40 border border-red-500/40 hover:border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.25)] hover:shadow-[0_0_25px_rgba(239,68,68,0.55)] text-white font-black rounded-xl py-3 text-xs uppercase tracking-widest cursor-pointer transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] font-sans"
                  >
                    Disconnect
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Auth Gateway Page View
  return (
    <div className="min-h-screen bg-[#070708] text-white flex flex-col justify-center items-center font-sans p-4 relative overflow-hidden">
      
      {/* Autoplaying background video */}
      <div className="absolute inset-0 w-full h-full overflow-hidden z-0">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover opacity-85 scale-[1.01]"
        >
          <source src="/backgroundL.mp4" type="video/mp4" />
        </video>
        {/* Transparent glassy backdrop for video allowing maximum visibility with clean readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/35 backdrop-blur-[0.5px]"></div>
      </div>

      {/* Subtle overlay accent */}
      <div className="absolute top-0 inset-x-0 h-80 bg-gradient-to-b from-[#0a0a0c]/65 to-transparent pointer-events-none z-10"></div>

      {/* Global Toast Alert */}
      {toast && (
        <div className={`fixed top-5 z-50 px-5 py-3.5 rounded-xl border backdrop-blur-md flex items-center gap-3 text-xs shadow-2xl transition-all duration-300 ${
          toast.type === 'error' ? 'bg-red-950/75 text-red-350 border-red-500/30' :
          toast.type === 'info' ? 'bg-neutral-900/75 text-neutral-200 border-neutral-700/30' :
          'bg-emerald-950/75 text-emerald-350 border-emerald-500/30'
        }`}>
          {toast.type === 'error' ? <AlertCircle className="h-4 w-4 text-red-400" /> : <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
          <span className="font-semibold">{toast.message}</span>
        </div>
      )}

      <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -15 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="w-full max-w-md bg-white/[0.02] border border-white/[0.08] backdrop-blur-md rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.85)] hover:border-blue-400/20 transition-all duration-500 overflow-hidden p-6 sm:p-8 space-y-6 relative z-10"
      >
        
        {/* Upper Brand Info with Image Logo */}
        <div className="text-center space-y-3">
          <div className="bg-white/[0.02] backdrop-blur-sm p-3 sm:p-4 rounded-xl sm:rounded-2xl inline-block border border-white/[0.06] shadow-inner transition-all duration-350 hover:bg-white/[0.06]">
            <img 
              src={logo}
              alt="FixFlow Logo" 
              className="h-12 sm:h-16 w-auto mx-auto object-contain transition-transform duration-300 hover:scale-105"
              referrerPolicy="no-referrer"
              onError={(e) => {
                // fallback if URL fails to load in isolated environment
                e.currentTarget.src = "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=100&auto=format&fit=crop&q=60";
              }}
            />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white font-sans drop-shadow-md">
              FixFlow Portal
            </h1>
            <p className="text-[11px] text-indigo-300 uppercase tracking-widest font-extrabold font-mono drop-shadow-sm">Maintenance & Service Desk</p>
          </div>
        </div>

        {/* Auth Mode Toggle Tabs (Translucent Water style) */}
        <div className="grid grid-cols-2 gap-1 bg-white/[0.03] backdrop-blur-md p-1.5 rounded-2xl border border-white/[0.08] shadow-inner">
          <button
            onClick={() => setAuthMode('login')}
            className={`py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 cursor-pointer ${
              authMode === 'login' 
                ? 'bg-gradient-to-r from-blue-500/20 via-cyan-500/15 to-blue-500/20 backdrop-blur-lg text-white shadow-[0_0_15px_rgba(14,165,233,0.3)] border border-blue-400/30' 
                : 'text-neutral-400 hover:text-white hover:bg-white/[0.02]'
            }`}
          >
            LOGIN
          </button>
          <button
            onClick={() => setAuthMode('register')}
            className={`py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 cursor-pointer ${
              authMode === 'register' 
                ? 'bg-gradient-to-r from-blue-500/20 via-cyan-500/15 to-blue-500/20 backdrop-blur-lg text-white shadow-[0_0_15px_rgba(14,165,233,0.3)] border border-blue-400/30' 
                : 'text-neutral-400 hover:text-white hover:bg-white/[0.02]'
            }`}
          >
            CREATE ACCOUNT
          </button>
        </div>

        {authMode === 'login' ? (
          /* Login Form */
          <div className="space-y-4">
            
            {/* Unified Portal Selector */}
            <div className="space-y-1.5">
              <label className="text-[10px] text-neutral-300 block font-bold uppercase tracking-widest opacity-85">Select Portal Mode</label>
              <div className="grid grid-cols-2 gap-1 bg-white/[0.03] backdrop-blur-md p-1.5 rounded-2xl border border-white/[0.08] shadow-inner">
                <button
                  type="button"
                  onClick={() => setLoginPortal('admin')}
                  className={`py-2 rounded-xl text-[10px] font-extrabold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                    loginPortal === 'admin' 
                      ? 'bg-gradient-to-r from-blue-500/15 to-cyan-500/10 backdrop-blur-md text-white border border-blue-400/20 shadow-[0_0_10px_rgba(14,165,233,0.15)]' 
                      : 'text-neutral-400 hover:text-white hover:bg-white/[0.01]'
                  }`}
                >
                  Admin / Owner
                </button>
                <button
                  type="button"
                  onClick={() => setLoginPortal('staff_employee')}
                  className={`py-2 rounded-xl text-[10px] font-extrabold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                    loginPortal === 'staff_employee' 
                      ? 'bg-gradient-to-r from-blue-500/15 to-cyan-500/10 backdrop-blur-md text-white border border-blue-400/20 shadow-[0_0_10px_rgba(14,165,233,0.15)]' 
                      : 'text-neutral-400 hover:text-white hover:bg-white/[0.01]'
                  }`}
                >
                  Staff & Employee
                </button>
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-4 pt-1">
              <div>
                <label className="text-xs text-neutral-200 block mb-1.5 font-bold">Username *</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 h-4 w-4 text-neutral-300" />
                  <input
                    type="text"
                    value={loginUsername}
                    onChange={e => setLoginUsername(e.target.value)}
                    placeholder="Enter your username"
                    className="w-full bg-white/[0.02] backdrop-blur-md border border-white/[0.12] rounded-xl pl-10 pr-3 py-3 text-xs text-neutral-100 placeholder-neutral-450 focus:outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 font-bold transition-all duration-350 hover:bg-white/[0.05] hover:border-white/[0.22]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-neutral-200 block mb-1.5 font-bold">Password *</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-neutral-300" />
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={e => setLoginPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-white/[0.02] backdrop-blur-md border border-white/[0.12] rounded-xl pl-10 pr-3 py-3 text-xs text-neutral-100 placeholder-neutral-450 focus:outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 font-bold transition-all duration-350 hover:bg-white/[0.05] hover:border-white/[0.22]"
                    required
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3.5 bg-gradient-to-r from-blue-500/30 via-cyan-500/25 to-blue-500/30 hover:from-blue-500/45 hover:via-cyan-500/40 hover:to-blue-500/45 hover:scale-[1.01] active:scale-[0.98] border border-blue-300/30 backdrop-blur-xl text-white font-black rounded-xl text-xs uppercase tracking-widest cursor-pointer transition-all duration-500 shadow-[0_4px_20px_rgba(56,189,248,0.2)] hover:shadow-[0_8px_30px_rgba(56,189,248,0.4)] text-center block"
                >
                  LOGIN
                </button>
              </div>
            </form>

            <p className="text-[10px] text-center text-neutral-400 leading-relaxed pt-1">
              {loginPortal === 'admin' 
                ? "Kindly provide the administrator or master owner account credentials."
                : "Kindly provide the technician or employee login username and password."}
            </p>
          </div>
        ) : (
          /* Registration Form */
          <form onSubmit={handleRegister} className="space-y-4">
            
            {/* Registration Role select tabs */}
            <div>
              <label className="text-[10px] text-neutral-300 block mb-1.5 font-bold uppercase tracking-wider opacity-85">Select Registration Role</label>
              <div className="grid grid-cols-3 gap-1 bg-white/[0.03] backdrop-blur-md p-1 rounded-xl border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setRegisterRole('company_admin')}
                  className={`py-1.5 rounded-lg text-[10px] font-bold transition-all duration-300 cursor-pointer ${
                    registerRole === 'company_admin' 
                      ? 'bg-gradient-to-r from-blue-500/20 to-teal-500/10 backdrop-blur-sm text-white border border-blue-400/30' 
                      : 'text-neutral-400 hover:text-white hover:bg-white/[0.02]'
                  }`}
                >
                  Company Admin
                </button>
                <button
                  type="button"
                  onClick={() => setRegisterRole('staff')}
                  className={`py-1.5 rounded-lg text-[10px] font-bold transition-all duration-300 cursor-pointer ${
                    registerRole === 'staff' 
                      ? 'bg-gradient-to-r from-blue-500/20 to-teal-500/10 backdrop-blur-sm text-white border border-blue-400/30' 
                      : 'text-neutral-400 hover:text-white hover:bg-white/[0.02]'
                  }`}
                >
                  Technician
                </button>
                <button
                  type="button"
                  onClick={() => setRegisterRole('employee')}
                  className={`py-1.5 rounded-lg text-[10px] font-bold transition-all duration-300 cursor-pointer ${
                    registerRole === 'employee' 
                      ? 'bg-gradient-to-r from-blue-500/20 to-teal-500/10 backdrop-blur-sm text-white border border-blue-400/30' 
                      : 'text-neutral-400 hover:text-white hover:bg-white/[0.02]'
                  }`}
                >
                  Employee
                </button>
              </div>
            </div>

            {/* Core User Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-neutral-300 block mb-1 font-bold uppercase tracking-wider opacity-80">Full Name *</label>
                <input
                  type="text"
                  value={regName}
                  onChange={e => setRegName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full bg-white/[0.02] backdrop-blur-md border border-white/[0.12] rounded-xl px-4 py-3 text-xs text-neutral-100 placeholder-neutral-450 focus:outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 font-bold transition-all duration-350 hover:bg-white/[0.05] hover:border-white/[0.22]"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] text-neutral-300 block mb-1 font-bold uppercase tracking-wider opacity-80">Email Address *</label>
                <input
                  type="email"
                  value={regEmail}
                  onChange={e => setRegEmail(e.target.value)}
                  placeholder="Enter email address"
                  className="w-full bg-white/[0.02] backdrop-blur-md border border-white/[0.12] rounded-xl px-4 py-3 text-xs text-neutral-100 placeholder-neutral-450 focus:outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 font-bold transition-all duration-350 hover:bg-white/[0.05] hover:border-white/[0.22]"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-neutral-300 block mb-1 font-bold uppercase tracking-wider opacity-80">Username *</label>
                <input
                  type="text"
                  value={regUsername}
                  onChange={e => setRegUsername(e.target.value)}
                  placeholder="Choose username"
                  className="w-full bg-white/[0.02] backdrop-blur-md border border-white/[0.12] rounded-xl px-4 py-3 text-xs text-neutral-100 placeholder-neutral-450 focus:outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 font-bold transition-all duration-350 hover:bg-white/[0.05] hover:border-white/[0.22]"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] text-neutral-300 block mb-1 font-bold uppercase tracking-wider opacity-80">Password *</label>
                <input
                  type="password"
                  value={regPassword}
                  onChange={e => setRegPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-white/[0.02] backdrop-blur-md border border-white/[0.12] rounded-xl px-4 py-3 text-xs text-neutral-100 placeholder-neutral-450 focus:outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 font-bold transition-all duration-350 hover:bg-white/[0.05] hover:border-white/[0.22]"
                  required
                />
              </div>
            </div>

            {/* Company Admin specific fields */}
            {registerRole === 'company_admin' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-white/10 pt-3">
                <div>
                  <label className="text-[10px] text-neutral-300 block mb-1 font-bold uppercase tracking-wider opacity-80">Company Name *</label>
                  <input
                    type="text"
                    value={regCompanyName}
                    onChange={e => setRegCompanyName(e.target.value)}
                    placeholder="Enter company name"
                    className="w-full bg-white/[0.02] backdrop-blur-md border border-white/[0.12] rounded-xl px-4 py-3 text-xs text-neutral-100 placeholder-neutral-450 focus:outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 font-bold transition-all duration-350 hover:bg-white/[0.05] hover:border-white/[0.22]"
                    required
                  />
                </div>

                <div>
                  <label className="text-[10px] text-neutral-300 block mb-1 font-bold uppercase tracking-wider opacity-80">Company Website</label>
                  <input
                    type="url"
                    value={regCompanyWebsite}
                    onChange={e => setRegCompanyWebsite(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full bg-white/[0.02] backdrop-blur-md border border-white/[0.12] rounded-xl px-4 py-3 text-xs text-neutral-100 placeholder-neutral-450 focus:outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 font-bold transition-all duration-350 hover:bg-white/[0.05] hover:border-white/[0.22]"
                  />
                </div>
              </div>
            )}

            {/* Staff & Employee specific fields */}
            {registerRole !== 'company_admin' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-white/10 pt-3">
                <div>
                  <label className="text-[10px] text-neutral-300 block mb-1 font-bold uppercase tracking-wider opacity-80">Company Code *</label>
                  <input
                    type="text"
                    value={regCompanyCode}
                    onChange={e => setRegCompanyCode(e.target.value)}
                    placeholder="e.g. COMP-1234"
                    className="w-full bg-white/[0.02] backdrop-blur-md border border-white/[0.12] rounded-xl px-4 py-3 text-xs text-neutral-100 placeholder-neutral-450 focus:outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 font-bold transition-all duration-350 uppercase font-mono hover:bg-white/[0.05] hover:border-white/[0.22]"
                    required
                  />
                </div>

                <div>
                  <label className="text-[10px] text-neutral-300 block mb-1 font-bold uppercase tracking-wider opacity-80">Designation / Role</label>
                  <input
                    type="text"
                    value={regDesignation}
                    onChange={e => setRegDesignation(e.target.value)}
                    placeholder={registerRole === 'staff' ? 'Technician Designation' : 'Employee Designation'}
                    className="w-full bg-white/[0.02] backdrop-blur-md border border-white/[0.12] rounded-xl px-4 py-3 text-xs text-neutral-100 placeholder-neutral-450 focus:outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 font-bold transition-all duration-350 hover:bg-white/[0.05] hover:border-white/[0.22]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3.5 bg-gradient-to-r from-blue-500/30 via-cyan-500/25 to-blue-500/30 hover:from-blue-500/45 hover:via-cyan-500/40 hover:to-blue-500/45 hover:scale-[1.01] active:scale-[0.98] border border-blue-300/30 backdrop-blur-xl text-white font-black rounded-xl text-xs uppercase tracking-widest cursor-pointer transition-all duration-500 shadow-[0_4px_20px_rgba(56,189,248,0.2)] hover:shadow-[0_8px_30px_rgba(56,189,248,0.4)] text-center block mt-2"
            >
              Submit Registration
            </button>
          </form>
        )}
      </motion.div>

      {/* Discrete Developer Sandbox drawer at the absolute bottom of login page */}
      <div className="mt-8 text-center z-10">
        <button 
          onClick={() => setShowDevInfo(!showDevInfo)}
          className="text-[11px] text-neutral-600 hover:text-neutral-450 font-mono transition-colors focus:outline-none cursor-pointer"
        >
          {showDevInfo ? '[ Hide Sandbox Credentials ]' : '[ Show Sandbox Credentials ]'}
        </button>
        {showDevInfo && (
          <div className="mt-3 max-w-sm mx-auto bg-[#121214] border border-neutral-800 rounded-xl p-4 text-left text-[11px] text-neutral-400 space-y-2 animate-fadeIn shadow-2xl">
            <p className="font-bold text-neutral-300 border-b border-neutral-800 pb-1.5 uppercase tracking-wider text-[10px]">Evaluation Guide</p>
            <div className="space-y-1 text-neutral-400">
              <div className="flex justify-between font-mono">
                <span>Super Owner:</span> 
                <span className="text-white font-bold">rxyyanhere</span>
              </div>
              <div className="flex justify-between font-mono">
                <span>Company Admin:</span> 
                <span className="text-neutral-300 font-bold">bilalraza</span>
              </div>
              <div className="flex justify-between font-mono">
                <span>Technician:</span> 
                <span className="text-neutral-300 font-bold">sirbilal</span>
              </div>
              <div className="flex justify-between font-mono">
                <span>Employee (Fatima):</span> 
                <span className="text-neutral-300 font-bold">fatima</span>
              </div>
              <div className="flex justify-between font-mono border-t border-neutral-800 pt-1">
                <span>Preloaded Code:</span> 
                <span className="text-emerald-400 font-bold">FF-8924</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
