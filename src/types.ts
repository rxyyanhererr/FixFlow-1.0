export interface RoomAsset {
  id: string; // Ticket ID e.g. AC-015, COMP-08
  name: string; // Name of item e.g. Office AC, Computer
  category: string; // e.g. Cooling, Computing, Displays, Networking
  qrCode: string; // Simulated QR Code data string
  status: 'Operational' | 'Under Maintenance' | 'Requires Repair';
  location: string; // Location string like Floor 2, Room 304
  addedDate: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  username: string;
  password?: string;
  role: 'owner' | 'company_admin' | 'staff' | 'employee';
  status: 'pending' | 'approved' | 'rejected';
  
  // Company Admin specific
  companyName?: string;
  companyWebsite?: string;
  companyCode?: string; // Generated on approval (e.g., COMP-1284)
  
  // Staff / Employee specific
  associatedCompanyCode?: string; // Entered during registration
  
  // Employee Room Details
  floorNumber?: string;
  roomNumber?: string;
  roomAssets?: RoomAsset[];
  
  // Employee / Staff professional details
  designation?: string;
  salary?: number;
  dateJoined?: string;
}

export interface Issue {
  id: string; // e.g. Issue #001, #002
  companyCode: string; // Which company this issue belongs to
  assetId: string; // e.g. AC-015
  assetName: string;
  problem: string; // Automatically polished professional problem title e.g. "Cooling nahi aa rahi"
  rawComplaint: string; // The original input e.g. "ac cooling ni rha ha"
  status: 'Reported' | 'Assigned' | 'Under Repair' | 'Resolved';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  reportedByUserId: string;
  reportedByUserName: string;
  assignedToStaffId?: string;
  assignedToStaffName?: string;
  adminMessage?: string;
  
  // Occurrence time selection
  issueStartDate: string;
  timeOfDay: 'Morning' | 'Day' | 'Night' | 'Late Night';
  
  // Technician inputs
  inspectionNotes?: string;
  partsUsed?: string;
  repairCost?: number;
  completionDate?: string;
  
  createdAt: string;
  history: {
    time: string;
    date: string;
    user: string;
    action: string;
  }[];
}

export interface Announcement {
  id: string;
  companyCode: string; // 'all' for system-wide, or specific company code
  title: string;
  content: string;
  date: string;
  author: string;
}

export interface ChatMessage {
  id: string;
  ticketId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  message: string;
  timestamp: string; // ISO string
}

export interface AppSettings {
  id: string;
  logoUrl: string;
  themeColor: 'emerald' | 'teal' | 'indigo' | 'violet' | 'amber' | 'rose' | 'blue';
  logoBase64?: string;
}

