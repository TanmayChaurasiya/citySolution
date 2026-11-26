import { PrismaClient, UserRole, ComplaintStatus, DepartmentRole, DepartmentTaskStatus, AssignmentStatus, ImageType, PriorityBand } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// ============================================================================
// LUCKNOW PILOT CITY: APPROXIMATE ADMINISTRATIVE WARDS & CENTROIDS
// Note: Polygon coordinates are realistic approximations for spatial queries
// and bounding-box calculations for pilot city demonstration.
// Format can be used for any Indian municipality.
// ============================================================================
export const LUCKNOW_AREAS = [
  {
    name: 'Hazratganj',
    city: 'Lucknow',
    centroidLat: 26.8524,
    centroidLng: 80.9442,
    boundaryJson: {
      type: 'Polygon',
      coordinates: [[
        [80.9380, 26.8480],
        [80.9500, 26.8480],
        [80.9520, 26.8580],
        [80.9400, 26.8590],
        [80.9380, 26.8480],
      ]]
    }
  },
  {
    name: 'Gomti Nagar',
    city: 'Lucknow',
    centroidLat: 26.8550,
    centroidLng: 81.0000,
    boundaryJson: {
      type: 'Polygon',
      coordinates: [[
        [80.9850, 26.8450],
        [81.0150, 26.8450],
        [81.0200, 26.8680],
        [80.9880, 26.8690],
        [80.9850, 26.8450],
      ]]
    }
  },
  {
    name: 'Alambagh',
    city: 'Lucknow',
    centroidLat: 26.8150,
    centroidLng: 80.9050,
    boundaryJson: {
      type: 'Polygon',
      coordinates: [[
        [80.8950, 26.8050],
        [80.9200, 26.8080],
        [80.9180, 26.8280],
        [80.8920, 26.8250],
        [80.8950, 26.8050],
      ]]
    }
  },
  {
    name: 'Chowk',
    city: 'Lucknow',
    centroidLat: 26.8700,
    centroidLng: 80.9100,
    boundaryJson: {
      type: 'Polygon',
      coordinates: [[
        [80.8980, 26.8600],
        [80.9250, 26.8620],
        [80.9220, 26.8820],
        [80.8950, 26.8790],
        [80.8980, 26.8600],
      ]]
    }
  },
  {
    name: 'Indiranagar',
    city: 'Lucknow',
    centroidLat: 26.8850,
    centroidLng: 80.9900,
    boundaryJson: {
      type: 'Polygon',
      coordinates: [[
        [80.9750, 26.8750],
        [81.0050, 26.8750],
        [81.0080, 26.8980],
        [80.9760, 26.8970],
        [80.9750, 26.8750],
      ]]
    }
  },
  {
    name: 'Mahanagar',
    city: 'Lucknow',
    centroidLat: 26.8750,
    centroidLng: 80.9550,
    boundaryJson: {
      type: 'Polygon',
      coordinates: [[
        [80.9420, 26.8650],
        [80.9680, 26.8660],
        [80.9690, 26.8870],
        [80.9410, 26.8850],
        [80.9420, 26.8650],
      ]]
    }
  },
  {
    name: 'Aminabad',
    city: 'Lucknow',
    centroidLat: 26.8420,
    centroidLng: 80.9280,
    boundaryJson: {
      type: 'Polygon',
      coordinates: [[
        [80.9200, 26.8350],
        [80.9380, 26.8360],
        [80.9390, 26.8490],
        [80.9190, 26.8480],
        [80.9200, 26.8350],
      ]]
    }
  },
  {
    name: 'Charbagh',
    city: 'Lucknow',
    centroidLat: 26.8280,
    centroidLng: 80.9200,
    boundaryJson: {
      type: 'Polygon',
      coordinates: [[
        [80.9100, 26.8200],
        [80.9300, 26.8210],
        [80.9290, 26.8370],
        [80.9080, 26.8350],
        [80.9100, 26.8200],
      ]]
    }
  }
];

export const MUNICIPAL_DEPARTMENTS = [
  { name: 'roads', label: 'Roads & Potholes', color: 'var(--chart-2)', description: 'Municipal road maintenance, potholes, footpaths and resurfacing' },
  { name: 'water', label: 'Water Supply', color: 'var(--chart-1)', description: 'Potable water pipeline, leakages, pressure issues and supply' },
  { name: 'garbage', label: 'Garbage & Sanitation', color: 'var(--chart-3)', description: 'Waste management, overflowing dumpsters, street sweeping' },
  { name: 'electricity', label: 'Electricity & Streetlights', color: 'var(--chart-4)', description: 'Public illumination, transformer sparks and dangling wires' },
  { name: 'drainage', label: 'Drainage & Sewage', color: 'var(--chart-5)', description: 'Stormwater drains, clogged culverts and sewage overflow' },
];

export const PRIORITY_RULES = [
  { category: 'water_leak', baseScore: 40, modifiers: { nearbyMultiplier: 5, maxNearby: 20, agePerDay: 2, maxAge: 20, safetyBonus: 20 } },
  { category: 'exposed_wire', baseScore: 40, modifiers: { nearbyMultiplier: 5, maxNearby: 20, agePerDay: 2, maxAge: 20, safetyBonus: 20 } },
  { category: 'open_manhole', baseScore: 40, modifiers: { nearbyMultiplier: 5, maxNearby: 20, agePerDay: 2, maxAge: 20, safetyBonus: 20 } },
  { category: 'road_damage', baseScore: 30, modifiers: { nearbyMultiplier: 5, maxNearby: 20, agePerDay: 2, maxAge: 20, safetyBonus: 20 } },
  { category: 'garbage_overflow', baseScore: 20, modifiers: { nearbyMultiplier: 5, maxNearby: 20, agePerDay: 2, maxAge: 20, safetyBonus: 20 } },
  { category: 'streetlight_out', baseScore: 20, modifiers: { nearbyMultiplier: 5, maxNearby: 20, agePerDay: 2, maxAge: 20, safetyBonus: 20 } },
  { category: 'drainage_choke', baseScore: 30, modifiers: { nearbyMultiplier: 5, maxNearby: 20, agePerDay: 2, maxAge: 20, safetyBonus: 20 } },
  { category: 'other', baseScore: 10, modifiers: { nearbyMultiplier: 5, maxNearby: 20, agePerDay: 2, maxAge: 20, safetyBonus: 20 } },
];

export const CATEGORY_MAPPINGS = [
  { category: 'pothole', label: 'Road Pothole', deptName: 'roads', baseScore: 30 },
  { category: 'road_damage', label: 'Cratered Road Surface', deptName: 'roads', baseScore: 30 },
  { category: 'water_leak', label: 'Burst Water Pipe', deptName: 'water', baseScore: 40 },
  { category: 'water_shortage', label: 'Zero Water Pressure', deptName: 'water', baseScore: 35 },
  { category: 'garbage_overflow', label: 'Overflowing Waste Bin', deptName: 'garbage', baseScore: 20 },
  { category: 'illegal_dumping', label: 'Illegal Roadside Dumping', deptName: 'garbage', baseScore: 25 },
  { category: 'streetlight_out', label: 'Streetlights Dark', deptName: 'electricity', baseScore: 20 },
  { category: 'exposed_wire', label: 'Sparking / Exposed Wire', deptName: 'electricity', baseScore: 40 },
  { category: 'open_manhole', label: 'Uncovered Open Manhole', deptName: 'drainage', baseScore: 40 },
  { category: 'drainage_choke', label: 'Blocked Monsoon Drain', deptName: 'drainage', baseScore: 30 },
];

async function main() {
  console.log('🌱 Starting Database Seed for Civic·Ops ITTS (Lucknow)...');

  const defaultPasswordHash = await bcrypt.hash('Demo@1234', 10);

  // 1. Clean existing records in reverse dependency order
  console.log('  -> Cleaning existing records...');
  await prisma.auditLog.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.citizenFeedback.deleteMany({});
  await prisma.workerLocationHistory.deleteMany({});
  await prisma.workerProgressReport.deleteMany({});
  await prisma.complaintStatusHistory.deleteMany({});
  await prisma.complaintAssignment.deleteMany({});
  await prisma.complaintDepartment.deleteMany({});
  await prisma.complaintImage.deleteMany({});
  await prisma.departmentCommunication.deleteMany({});
  await prisma.complaint.deleteMany({});
  await prisma.categoryDepartmentMap.deleteMany({});
  await prisma.priorityRule.deleteMany({});
  await prisma.worker.deleteMany({});
  await prisma.departmentHead.deleteMany({});
  await prisma.citizen.deleteMany({});
  await prisma.refreshToken.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.area.deleteMany({});
  await prisma.department.deleteMany({});

  // 2. Seed Areas
  console.log('  -> Seeding Lucknow Wards & Areas...');
  const areaMap = new Map<string, string>();
  for (const a of LUCKNOW_AREAS) {
    const created = await prisma.area.create({ data: a });
    areaMap.set(a.name, created.id);
  }

  // 3. Seed Departments
  console.log('  -> Seeding Municipal Departments...');
  const deptMap = new Map<string, string>();
  for (const d of MUNICIPAL_DEPARTMENTS) {
    const created = await prisma.department.create({ data: d });
    deptMap.set(d.name, created.id);
  }

  // 4. Seed Category Mappings
  console.log('  -> Seeding Category-to-Department Mappings...');
  for (const c of CATEGORY_MAPPINGS) {
    await prisma.categoryDepartmentMap.create({
      data: {
        category: c.category,
        label: c.label,
        defaultDepartmentId: deptMap.get(c.deptName)!,
        basePriorityScore: c.baseScore,
      }
    });
  }

  // 5. Seed Priority Rules
  console.log('  -> Seeding Priority Rules...');
  for (const p of PRIORITY_RULES) {
    await prisma.priorityRule.create({ data: p });
  }

  // 6. Seed Super Admin
  console.log('  -> Seeding Super Admin...');
  const superAdminUser = await prisma.user.create({
    data: {
      userId: 'admin',
      email: 'admin@civicops.lucknow.gov.in',
      passwordHash: defaultPasswordHash,
      role: UserRole.SUPER_ADMIN,
    }
  });

  // 7. Seed Department Heads
  console.log('  -> Seeding Department Heads...');
  const headUsers: { deptName: string; user: any; head: any }[] = [];
  for (const d of MUNICIPAL_DEPARTMENTS) {
    const u = await prisma.user.create({
      data: {
        userId: `H-${d.name}`,
        email: `head.${d.name}@lucknow.gov.in`,
        passwordHash: defaultPasswordHash,
        role: UserRole.DEPARTMENT_HEAD,
      }
    });
    const h = await prisma.departmentHead.create({
      data: {
        userId: u.id,
        departmentId: deptMap.get(d.name)!,
      }
    });
    headUsers.push({ deptName: d.name, user: u, head: h });
  }

  // 8. Seed Field Workers
  console.log('  -> Seeding Field Workers across areas...');
  const WORKER_SPECS = [
    { id: 'W-204', name: 'Anil Pal', dept: 'roads', area: 'Hazratganj' },
    { id: 'W-205', name: 'Vikram Singh', dept: 'roads', area: 'Gomti Nagar' },
    { id: 'W-206', name: 'Ramesh Verma', dept: 'roads', area: 'Alambagh' },
    { id: 'W-118', name: 'Suresh Kumar', dept: 'garbage', area: 'Gomti Nagar' },
    { id: 'W-119', name: 'Santosh Yadav', dept: 'garbage', area: 'Chowk' },
    { id: 'W-302', name: 'Deepa Nagar', dept: 'water', area: 'Alambagh' },
    { id: 'W-303', name: 'Mahesh Sharma', dept: 'water', area: 'Mahanagar' },
    { id: 'W-411', name: 'Rakesh Verma', dept: 'electricity', area: 'Chowk' },
    { id: 'W-412', name: 'Satish Tiwari', dept: 'electricity', area: 'Aminabad' },
    { id: 'W-512', name: 'Joseph Anthony', dept: 'drainage', area: 'Indiranagar' },
    { id: 'W-513', name: 'Gopal Krishna', dept: 'drainage', area: 'Charbagh' },
  ];

  const workersList: any[] = [];
  for (const w of WORKER_SPECS) {
    const u = await prisma.user.create({
      data: {
        userId: w.id,
        email: `${w.id.toLowerCase()}@lucknow.gov.in`,
        passwordHash: defaultPasswordHash,
        role: UserRole.WORKER,
      }
    });
    const createdWorker = await prisma.worker.create({
      data: {
        userId: u.id,
        workerId: w.id,
        fullName: w.name,
        departmentId: deptMap.get(w.dept)!,
        areaId: areaMap.get(w.area)!,
        isAvailable: true,
      }
    });
    workersList.push({ ...createdWorker, deptName: w.dept, areaName: w.area, user: u });
  }

  // 9. Seed Citizens
  console.log('  -> Seeding Citizens...');
  const CITIZENS_DATA = [
    { name: 'Aarav Sharma', phone: '9876543210', area: 'Hazratganj' },
    { name: 'Priya Kulkarni', phone: '9876543211', area: 'Gomti Nagar' },
    { name: 'Rahul Mishra', phone: '9876543212', area: 'Alambagh' },
    { name: 'Meera Jha', phone: '9876543213', area: 'Chowk' },
    { name: 'Vikram Rastogi', phone: '9876543214', area: 'Indiranagar' },
    { name: 'Sana Tarannum', phone: '9876543215', area: 'Mahanagar' },
    { name: 'Deepak Shukla', phone: '9876543216', area: 'Aminabad' },
    { name: 'Neha Gupta', phone: '9876543217', area: 'Charbagh' },
  ];

  const citizensList: any[] = [];
  for (const c of CITIZENS_DATA) {
    const u = await prisma.user.create({
      data: {
        userId: c.phone,
        email: `${c.phone}@citizen.civicops.org`,
        passwordHash: defaultPasswordHash,
        role: UserRole.CITIZEN,
      }
    });
    const cit = await prisma.citizen.create({
      data: {
        userId: u.id,
        fullName: c.name,
        phone: c.phone,
        areaId: areaMap.get(c.area)!,
        isPhoneVerified: true,
      }
    });
    citizensList.push({ ...cit, user: u });
  }

  // 10. Seed ~200 Realistic Demo Complaints
  console.log('  -> Seeding 200 realistic complaints across Lucknow with status histories...');
  const statuses = [
    ComplaintStatus.SUBMITTED,
    ComplaintStatus.RECEIVED,
    ComplaintStatus.ACCEPTED,
    ComplaintStatus.ASSIGNED,
    ComplaintStatus.IN_PROGRESS,
    ComplaintStatus.WORK_COMPLETED,
    ComplaintStatus.EVIDENCE_UPLOADED,
    ComplaintStatus.AWAITING_CITIZEN_VERIFICATION,
    ComplaintStatus.CLOSED,
    ComplaintStatus.REOPENED,
  ];

  const complaintTitles: Record<string, string[]> = {
    roads: [
      'Deep pothole near crossing', 'Severe cratered tarmac causing skidding',
      'Broken road shoulder after heavy rainfall', 'Uneven trench left after cabling work',
      'Damaged road patch causing traffic bottleneck'
    ],
    water: [
      'Burst mainline leaking drinking water onto road', 'Low pressure pipeline leakage',
      'Contaminated water flowing from municipal tap', 'Damaged valve overflowing into market',
      'No water supply reported for 48 hours'
    ],
    garbage: [
      'Overflowing garbage bin attracting stray animals', 'Illegal roadside trash dump accumulating',
      'Waste not collected from local dumpster for 4 days', 'Hazardous construction waste left on sidewalk',
      'Rotting organic refuse near residential gate'
    ],
    electricity: [
      'Streetlight pole flickering and going dark', 'Transformer sparking in rain shower',
      'Exposed live wire dangling dangerously low', 'Entire block streetlights out for 3 days',
      'Junction box lid broken with open wires'
    ],
    drainage: [
      'Clogged open stormwater drain overflowing onto street', 'Missing manhole cover on main pedestrian route',
      'Sewage backup entering residential lane', 'Stagnant wastewater pooling due to silt blockage',
      'Culvert collapsed causing street waterlogging'
    ]
  };

  const areaNames = LUCKNOW_AREAS.map(a => a.name);
  const deptNames = MUNICIPAL_DEPARTMENTS.map(d => d.name);

  for (let i = 1; i <= 200; i++) {
    const seq = String(i).padStart(6, '0');
    const complaintId = `CIV-2026-${seq}`;
    const deptName = deptNames[(i - 1) % deptNames.length];
    const deptId = deptMap.get(deptName)!;
    const areaName = areaNames[(i - 1) % areaNames.length];
    const areaId = areaMap.get(areaName)!;
    const areaObj = LUCKNOW_AREAS.find(a => a.name === areaName)!;

    // Slight spatial jitter within the area
    const lat = areaObj.centroidLat + (Math.sin(i * 1.7) * 0.007);
    const lng = areaObj.centroidLng + (Math.cos(i * 1.7) * 0.008);

    const titles = complaintTitles[deptName];
    const title = `${titles[i % titles.length]} #${i}`;
    const citizen = citizensList[i % citizensList.length];

    // Distribute statuses across lifecycle
    const status = statuses[i % statuses.length];
    const isMultiDept = (i % 7 === 0); // ~15% multi-department

    // Priority computation
    const baseScore = deptName === 'water' || deptName === 'electricity' || deptName === 'drainage' ? 40 : 30;
    const nearbyCount = (i % 4);
    const agePoints = Math.min(20, (i % 10) * 2);
    const safetyBonus = (i % 5 === 0) ? 20 : 0;
    const totalScore = Math.min(100, baseScore + (nearbyCount * 5) + agePoints + safetyBonus);
    const band: PriorityBand = totalScore >= 70 ? PriorityBand.CRITICAL : totalScore >= 50 ? PriorityBand.HIGH : totalScore >= 30 ? PriorityBand.MEDIUM : PriorityBand.LOW;

    const daysAgo = (i % 14);
    const createdAt = new Date(Date.now() - (daysAgo * 86400000) - (i * 120000));

    const complaint = await prisma.complaint.create({
      data: {
        complaintId,
        citizenId: citizen.id,
        title,
        description: `Civic defect reported in ${areaName}. Immediate municipal intervention requested.`,
        lat,
        lng,
        areaId,
        primaryDepartmentId: deptId,
        status,
        priorityBand: band,
        priorityScore: totalScore,
        priorityBreakdown: {
          base: baseScore,
          nearbyCount,
          nearbyPoints: nearbyCount * 5,
          agePoints,
          safetyBonus,
          total: totalScore,
        },
        aiCategory: deptName,
        aiConfidence: 0.85 + (Math.sin(i) * 0.1),
        isSafetyHazard: safetyBonus > 0,
        reopenCount: status === ComplaintStatus.REOPENED ? 1 : 0,
        createdAt,
        acceptedAt: status !== ComplaintStatus.SUBMITTED && status !== ComplaintStatus.RECEIVED ? new Date(createdAt.getTime() + 3600000) : null,
        closedAt: status === ComplaintStatus.CLOSED ? new Date() : null,
      }
    });

    // Complaint image (before photo)
    await prisma.complaintImage.create({
      data: {
        complaintId: complaint.id,
        url: `/uploads/demo/before_${(i % 5) + 1}.jpg`,
        type: ImageType.BEFORE,
        uploadedById: citizen.userId,
        createdAt,
      }
    });

    // If resolved/closed/awaiting verification, add after photo
    if (([ComplaintStatus.WORK_COMPLETED, ComplaintStatus.EVIDENCE_UPLOADED, ComplaintStatus.AWAITING_CITIZEN_VERIFICATION, ComplaintStatus.CLOSED] as ComplaintStatus[]).includes(status)) {
      await prisma.complaintImage.create({
        data: {
          complaintId: complaint.id,
          url: `/uploads/demo/after_${(i % 5) + 1}.jpg`,
          type: ImageType.AFTER,
          uploadedById: superAdminUser.id,
          createdAt: new Date(createdAt.getTime() + 86400000),
        }
      });
    }

    // Primary department link
    await prisma.complaintDepartment.create({
      data: {
        complaintId: complaint.id,
        departmentId: deptId,
        role: DepartmentRole.PRIMARY,
        taskStatus: status === ComplaintStatus.CLOSED ? DepartmentTaskStatus.COMPLETED : DepartmentTaskStatus.ACTIVE,
        priorityRank: 1,
        priorityScore: totalScore,
        sequenceOrder: 1,
      }
    });

    // If multi-department, link supporting department (e.g., roads + water)
    if (isMultiDept) {
      const supportingDeptName = deptName === 'water' ? 'roads' : deptName === 'roads' ? 'drainage' : 'electricity';
      const supportingDeptId = deptMap.get(supportingDeptName)!;
      await prisma.complaintDepartment.create({
        data: {
          complaintId: complaint.id,
          departmentId: supportingDeptId,
          role: DepartmentRole.SUPPORTING,
          taskStatus: status === ComplaintStatus.CLOSED ? DepartmentTaskStatus.COMPLETED : DepartmentTaskStatus.QUEUED,
          priorityRank: 2,
          priorityScore: Math.max(20, totalScore - 15),
          sequenceOrder: 2,
        }
      });
    }

    // Status history entry
    await prisma.complaintStatusHistory.create({
      data: {
        complaintId: complaint.id,
        fromStatus: null,
        toStatus: ComplaintStatus.SUBMITTED,
        actorId: citizen.userId,
        remarks: 'Complaint lodged by citizen via mobile app',
        createdAt,
      }
    });

    if (status !== ComplaintStatus.SUBMITTED) {
      await prisma.complaintStatusHistory.create({
        data: {
          complaintId: complaint.id,
          fromStatus: ComplaintStatus.SUBMITTED,
          toStatus: status,
          actorId: superAdminUser.id,
          remarks: `Transitioned to ${status} in municipal operations backlog`,
          createdAt: new Date(createdAt.getTime() + 7200000),
        }
      });
    }

    // Assignment if status requires worker
    if (([ComplaintStatus.ASSIGNED, ComplaintStatus.IN_PROGRESS, ComplaintStatus.WORK_COMPLETED, ComplaintStatus.EVIDENCE_UPLOADED, ComplaintStatus.AWAITING_CITIZEN_VERIFICATION, ComplaintStatus.CLOSED] as ComplaintStatus[]).includes(status)) {
      const assignedWorker = workersList.find(w => w.deptName === deptName) || workersList[0];
      await prisma.complaintAssignment.create({
        data: {
          complaintId: complaint.id,
          departmentId: deptId,
          workerId: assignedWorker.id,
          assignedById: superAdminUser.id,
          status: status === ComplaintStatus.CLOSED ? AssignmentStatus.COMPLETED : AssignmentStatus.IN_PROGRESS,
          remarks: 'Assigned for immediate on-site inspection and remedial action',
          assignedAt: new Date(createdAt.getTime() + 7200000),
          completedAt: status === ComplaintStatus.CLOSED ? new Date() : null,
        }
      });
    }

    // Citizen Feedback if closed
    if (status === ComplaintStatus.CLOSED) {
      await prisma.citizenFeedback.create({
        data: {
          complaintId: complaint.id,
          citizenId: citizen.id,
          isResolved: true,
          rating: 4 + (i % 2),
          comment: 'Issue resolved satisfactorily with before and after photo proof.',
        }
      });
    }
  }

  console.log('✅ Seed completed successfully:');
  console.log(`   - ${LUCKNOW_AREAS.length} Lucknow Areas/Wards`);
  console.log(`   - ${MUNICIPAL_DEPARTMENTS.length} Municipal Departments`);
  console.log(`   - ${CATEGORY_MAPPINGS.length} Category Mappings`);
  console.log(`   - ${PRIORITY_RULES.length} Priority Rules`);
  console.log(`   - 1 Super Admin (admin / Demo@1234)`);
  console.log(`   - ${headUsers.length} Department Heads (e.g. H-roads / Demo@1234)`);
  console.log(`   - ${workersList.length} Field Workers (e.g. W-204 / Demo@1234)`);
  console.log(`   - ${citizensList.length} Citizens (e.g. 9876543210 / Demo@1234)`);
  console.log(`   - 200 Complaints with full history, priority scores, and images.`);
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
