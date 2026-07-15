import { UserAccount, Announcement, RoomAsset, Issue } from '../types';

// Helper to generate a random asset ID
export function generateAssetId(prefix: string): string {
  const num = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${num}`;
}

export const DEFAULT_ROOM_ITEMS = (location: string): RoomAsset[] => [
  {
    id: generateAssetId('AC'),
    name: 'Office Air Conditioner',
    category: 'Cooling',
    qrCode: `QR-AC-${Math.floor(10000 + Math.random() * 90000)}`,
    status: 'Operational',
    location,
    addedDate: '2026-06-01'
  },
  {
    id: generateAssetId('COMP'),
    name: 'Workstation Computer',
    category: 'Computing',
    qrCode: `QR-COMP-${Math.floor(10000 + Math.random() * 90000)}`,
    status: 'Operational',
    location,
    addedDate: '2026-06-01'
  },
  {
    id: generateAssetId('MON'),
    name: 'UltraWide Monitor Display',
    category: 'Displays',
    qrCode: `QR-MON-${Math.floor(10000 + Math.random() * 90000)}`,
    status: 'Operational',
    location,
    addedDate: '2026-06-01'
  },
  {
    id: generateAssetId('PRNT'),
    name: 'High-Speed Desk Printer',
    category: 'Electronics',
    qrCode: `QR-PRNT-${Math.floor(10000 + Math.random() * 90000)}`,
    status: 'Operational',
    location,
    addedDate: '2026-06-15'
  }
];

export const DEFAULT_ACCOUNTS: UserAccount[] = [
  {
    id: "user-owner",
    name: "Rayyan",
    email: "rxyyanhere@gmail.com",
    username: "rxyyanhere",
    password: "ss11SS112323",
    role: "owner",
    status: "approved"
  },
  {
    id: "user-co1",
    name: "Bilal Raza",
    email: "bilal.raza@fixflow.ai",
    username: "bilalraza",
    password: "password123",
    role: "company_admin",
    status: "approved",
    companyName: "FixFlow AI Tech",
    companyWebsite: "https://fixflow.ai",
    companyCode: "FF-8924"
  },
  {
    id: "user-staff1",
    name: "Bilal Raza (Technician)",
    email: "bilal.raza@fixflow.ai",
    username: "sirbilal",
    password: "password123",
    role: "staff",
    status: "approved",
    associatedCompanyCode: "FF-8924",
    designation: "Lead Systems Technician",
    salary: 95000,
    dateJoined: "2026-02-10"
  },
  {
    id: "user-staff2",
    name: "Hamza Abbasi",
    email: "hamza@fixflow.ai",
    username: "hamza",
    password: "password123",
    role: "staff",
    status: "approved",
    associatedCompanyCode: "FF-8924",
    designation: "Junior Systems Technician",
    salary: 65000,
    dateJoined: "2026-05-15"
  },
  {
    id: "user-emp1",
    name: "Syeda Fatima",
    email: "fatima.s@fixflow.ai",
    username: "fatima",
    password: "password123",
    role: "employee",
    status: "approved",
    associatedCompanyCode: "FF-8924",
    floorNumber: "Floor 2",
    roomNumber: "Room 205",
    designation: "Senior AI Engineer",
    salary: 140000,
    dateJoined: "2026-06-01",
    roomAssets: [
      {
        id: "AC-015",
        name: "Office Air Conditioner",
        category: "Cooling",
        qrCode: "QR-AC-015",
        status: "Operational",
        location: "Floor 2, Room 205",
        addedDate: "2026-06-01"
      },
      {
        id: "Computer-05",
        name: "Workstation Computer",
        category: "Computing",
        qrCode: "QR-COMP-05",
        status: "Operational",
        location: "Floor 2, Room 205",
        addedDate: "2026-06-01"
      },
      {
        id: "Printer-02",
        name: "High-Speed Desk Printer",
        category: "Electronics",
        qrCode: "QR-PRNT-02",
        status: "Operational",
        location: "Floor 2, Room 205",
        addedDate: "2026-06-15"
      }
    ]
  },
  {
    id: "user-emp2",
    name: "Muhammad Ali Khan",
    email: "ali.khan@fixflow.ai",
    username: "alikhan",
    password: "password123",
    role: "employee",
    status: "approved",
    associatedCompanyCode: "FF-8924",
    floorNumber: "Floor 1",
    roomNumber: "Room 102",
    designation: "Full Stack Engineer",
    salary: 110000,
    dateJoined: "2026-05-12",
    roomAssets: [
      {
        id: "AC-018",
        name: "Office Air Conditioner",
        category: "Cooling",
        qrCode: "QR-AC-018",
        status: "Operational",
        location: "Floor 1, Room 102",
        addedDate: "2026-05-12"
      },
      {
        id: "Computer-08",
        name: "Workstation Computer",
        category: "Computing",
        qrCode: "QR-COMP-08",
        status: "Operational",
        location: "Floor 1, Room 102",
        addedDate: "2026-05-12"
      }
    ]
  }
];

export const DEFAULT_ISSUES: Issue[] = [
  {
    id: "Issue #001",
    companyCode: "FF-8924",
    assetId: "AC-015",
    assetName: "Office Air Conditioner",
    problem: "Cooling nahi aa rahi",
    rawComplaint: "ac cooling ni rha ha please check bht garmi ha",
    status: "Reported",
    priority: "High",
    reportedByUserId: "user-emp1",
    reportedByUserName: "Syeda Fatima",
    issueStartDate: "2026-07-10",
    timeOfDay: "Day",
    createdAt: "2026-07-10T14:30:00Z",
    history: [
      {
        time: "02:30 PM",
        date: "2026-07-10",
        user: "Syeda Fatima",
        action: "Issue reported manually: cooling nahi aa rahi"
      }
    ]
  },
  {
    id: "Issue #002",
    companyCode: "FF-8924",
    assetId: "Printer-02",
    assetName: "High-Speed Desk Printer",
    problem: "Paper Jam & Red Light Blinking",
    rawComplaint: "printer paper jam hogya ha print ni nikal rha",
    status: "Assigned",
    priority: "Medium",
    reportedByUserId: "user-emp1",
    reportedByUserName: "Syeda Fatima",
    assignedToStaffId: "user-staff1",
    assignedToStaffName: "Bilal Raza (Technician)",
    adminMessage: "Please check this urgently, marketing prints are blocked.",
    issueStartDate: "2026-07-11",
    timeOfDay: "Morning",
    createdAt: "2026-07-11T09:15:00Z",
    history: [
      {
        time: "09:15 AM",
        date: "2026-07-11",
        user: "Syeda Fatima",
        action: "Issue reported: Printer paper jam"
      },
      {
        time: "10:00 AM",
        date: "2026-07-11",
        user: "Bilal Raza (Admin)",
        action: "Assigned job to Bilal Raza (Technician)"
      }
    ]
  }
];

export const DEFAULT_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "ann-1",
    companyCode: "all",
    title: "System Migration to FixFlow V2",
    content: "All registered companies should note that server maintenance is scheduled for Sunday. Portals will remain fully accessible offline via service storage caches.",
    date: "2026-07-11",
    author: "Rayyan (System Owner)"
  },
  {
    id: "ann-2",
    companyCode: "FF-8924",
    title: "Q3 Project Review Cycle",
    content: "Team leads will review the task backlogs this Friday. Please submit your active codes to your supervisors via the dashboard.",
    date: "2026-07-10",
    author: "Bilal Raza"
  }
];

// Helper to refine natural language Urdu complaints into a highly professional structure
export function generateProfessionalSummary(raw: string, assetName: string): { problem: string; priority: 'Low' | 'Medium' | 'High' | 'Urgent' } {
  const input = raw.toLowerCase();
  
  let problem = "Hardware fault detected";
  let priority: 'Low' | 'Medium' | 'High' | 'Urgent' = 'Medium';

  if (assetName.includes('AC') || assetName.includes('Conditioner')) {
    if (input.includes('cool') || input.includes('garam') || input.includes('garmi')) {
      problem = "Cooling nahi aa rahi";
      priority = "High";
    } else if (input.includes('sound') || input.includes('shor') || input.includes('noise')) {
      problem = "Abnormal compressor noise / vibration";
      priority = "Medium";
    } else if (input.includes('leak') || input.includes('pani') || input.includes('water')) {
      problem = "Water leakage from indoor unit";
      priority = "High";
    } else if (input.includes('on') || input.includes('power') || input.includes('chalu')) {
      problem = "Power failure / AC not turning on";
      priority = "Urgent";
    } else {
      problem = "Air conditioner performance issue";
    }
  } else if (assetName.includes('Computer') || assetName.includes('PC') || assetName.includes('Workstation')) {
    if (input.includes('on') || input.includes('power') || input.includes('start') || input.includes('dead')) {
      problem = "System dead / no power response";
      priority = "Urgent";
    } else if (input.includes('hang') || input.includes('slow') || input.includes('lag')) {
      problem = "OS freeze / intense slowdown";
      priority = "Low";
    } else if (input.includes('screen') || input.includes('display') || input.includes('blue') || input.includes('bsod')) {
      problem = "Display failure / Blue Screen of Death";
      priority = "High";
    } else if (input.includes('internet') || input.includes('wifi') || input.includes('net')) {
      problem = "Network connectivity issue";
      priority = "High";
    } else {
      problem = "Workstation OS / Hardware fault";
    }
  } else if (assetName.includes('Monitor') || assetName.includes('Display')) {
    if (input.includes('line') || input.includes('screen') || input.includes('color')) {
      problem = "Horizontal lines on panel / Color distortion";
      priority = "Medium";
    } else if (input.includes('no') || input.includes('blank') || input.includes('power') || input.includes('on')) {
      problem = "Blank display / No signal / Power issue";
      priority = "High";
    } else {
      problem = "Display flickering issue";
    }
  } else if (assetName.includes('Printer')) {
    if (input.includes('jam') || input.includes('paper') || input.includes('phasa')) {
      problem = "Paper Jam / Feed mechanism failure";
      priority = "Medium";
    } else if (input.includes('ink') || input.includes('print') || input.includes('light') || input.includes('fade')) {
      problem = "Faded print / Low toner alert / Drum issue";
      priority = "Low";
    } else {
      problem = "Printer offline / Driver mismatch";
      priority = "Medium";
    }
  } else {
    // Generic fallback
    if (input.length > 5) {
      problem = raw.charAt(0).toUpperCase() + raw.slice(1);
    }
  }

  return { problem, priority };
}
