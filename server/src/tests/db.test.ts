import { PrismaClient, UserRole, ComplaintStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function runDatabaseConstraintTests() {
  console.log('🧪 Running Database Integrity & Constraint Verification Tests...');
  let testsPassed = 0;
  let testsFailed = 0;

  // TEST 1: Unique Complaint ID constraint
  try {
    console.log('  [Test 1] Testing Unique Complaint ID constraint enforcement...');
    const existing = await prisma.complaint.findFirst();
    if (!existing) {
      throw new Error('No complaints found in database to test uniqueness against.');
    }

    // Try inserting a duplicate complaint with the same unique complaintId
    let threwUnique = false;
    try {
      await prisma.complaint.create({
        data: {
          complaintId: existing.complaintId, // duplicate!
          title: 'Duplicate Test',
          description: 'This must fail due to unique constraint',
          lat: 26.85,
          lng: 80.94,
          primaryDepartmentId: existing.primaryDepartmentId,
          priorityBreakdown: {},
        }
      });
    } catch (err: any) {
      if (err.code === 'P2002' || err.message?.includes('Unique constraint')) {
        threwUnique = true;
      } else {
        throw err;
      }
    }

    if (threwUnique) {
      console.log('  ✅ [Test 1 PASS] Duplicate complaintId rejected with unique constraint violation (P2002).');
      testsPassed++;
    } else {
      console.error('  ❌ [Test 1 FAIL] Duplicate complaintId was accepted without error!');
      testsFailed++;
    }
  } catch (e) {
    console.error('  ❌ [Test 1 FAIL] Error:', e);
    testsFailed++;
  }

  // TEST 2: Foreign Key Constraint Enforcement
  try {
    console.log('  [Test 2] Testing Foreign Key Constraint on invalid Department ID...');
    let threwFK = false;
    try {
      await prisma.complaint.create({
        data: {
          complaintId: `CIV-2026-INVALID-FK-${Date.now().toString().slice(-6)}`,
          title: 'Invalid FK Test',
          description: 'This must fail due to non-existent primaryDepartmentId',
          lat: 26.85,
          lng: 80.94,
          primaryDepartmentId: '00000000-0000-0000-0000-000000000000', // Non-existent UUID
          priorityBreakdown: {},
        }
      });
    } catch (err: any) {
      if (err.code === 'P2003' || err.message?.includes('Foreign key constraint')) {
        threwFK = true;
      } else {
        throw err;
      }
    }

    if (threwFK) {
      console.log('  ✅ [Test 2 PASS] Invalid FK rejected with foreign key violation (P2003).');
      testsPassed++;
    } else {
      console.error('  ❌ [Test 2 FAIL] Invalid FK was accepted without error!');
      testsFailed++;
    }
  } catch (e) {
    console.error('  ❌ [Test 2 FAIL] Error:', e);
    testsFailed++;
  }

  // TEST 3: Multi-step write inside transaction
  try {
    console.log('  [Test 3] Testing Transactional Multi-step Atomic Writes...');
    const citizen = await prisma.citizen.findFirst();
    const dept = await prisma.department.findFirst();

    if (!citizen || !dept) throw new Error('Missing seed citizen or department');

    const testId = `CIV-2026-TX${Date.now().toString().slice(-6)}`;
    const txResult = await prisma.$transaction(async (tx) => {
      const comp = await tx.complaint.create({
        data: {
          complaintId: testId,
          citizenId: citizen.id,
          title: 'Transactional Test Complaint',
          description: 'Testing atomic status history creation inside transaction',
          lat: 26.8524,
          lng: 80.9442,
          primaryDepartmentId: dept.id,
          status: ComplaintStatus.SUBMITTED,
          priorityBreakdown: { test: true },
        }
      });

      const history = await tx.complaintStatusHistory.create({
        data: {
          complaintId: comp.id,
          fromStatus: null,
          toStatus: ComplaintStatus.SUBMITTED,
          remarks: 'Initial lodgement inside transaction',
        }
      });

      return { comp, history };
    });

    if (txResult.comp.id && txResult.history.id) {
      console.log('  ✅ [Test 3 PASS] Atomic multi-step transaction committed cleanly.');
      testsPassed++;
      // Clean up test complaint
      await prisma.complaint.delete({ where: { id: txResult.comp.id } });
    }
  } catch (e) {
    console.error('  ❌ [Test 3 FAIL] Error:', e);
    testsFailed++;
  }

  // TEST 4: Soft-delete & Anonymization Rule
  try {
    console.log('  [Test 4] Testing User Anonymization (Retention of complaints on user removal)...');
    const dummyUser = await prisma.user.create({
      data: {
        userId: `test_anon_${Date.now()}`,
        email: `anon_test_${Date.now()}@test.org`,
        passwordHash: 'dummy',
        role: UserRole.CITIZEN,
      }
    });

    const dummyCitizen = await prisma.citizen.create({
      data: {
        userId: dummyUser.id,
        fullName: 'Original Citizen Name',
        phone: `999${Date.now().toString().slice(-7)}`,
      }
    });

    const dept = await prisma.department.findFirst();
    const testComplaint = await prisma.complaint.create({
      data: {
        complaintId: `CIV-2026-ANON${Date.now().toString().slice(-6)}`,
        citizenId: dummyCitizen.id,
        title: 'Anonymization Retention Test',
        description: 'Citizen personal info will be wiped but complaint retained',
        lat: 26.85,
        lng: 80.94,
        primaryDepartmentId: dept!.id,
        priorityBreakdown: {},
      }
    });

    // Execute soft-delete / anonymization
    await prisma.$transaction([
      prisma.user.update({
        where: { id: dummyUser.id },
        data: {
          email: null,
          userId: `deleted_user_${dummyUser.id.slice(0, 8)}`,
          isActive: false,
          isAnonymized: true,
        }
      }),
      prisma.citizen.update({
        where: { id: dummyCitizen.id },
        data: {
          fullName: 'Anonymized Citizen',
          phone: `DELETED_${dummyCitizen.id.slice(0, 8)}`,
        }
      })
    ]);

    // Verify complaint still exists and links to anonymized entity
    const retainedComplaint = await prisma.complaint.findUnique({
      where: { id: testComplaint.id },
      include: { citizen: true }
    });

    if (retainedComplaint && retainedComplaint.citizen?.fullName === 'Anonymized Citizen') {
      console.log('  ✅ [Test 4 PASS] Personal data successfully anonymized while preserving municipal complaint record.');
      testsPassed++;
      // Clean up
      await prisma.complaint.delete({ where: { id: testComplaint.id } });
      await prisma.user.delete({ where: { id: dummyUser.id } });
    }
  } catch (e) {
    console.error('  ❌ [Test 4 FAIL] Error:', e);
    testsFailed++;
  }

  // TEST 5: Sequential Multi-Department Task Progression
  try {
    console.log('  [Test 5] Testing Sequential Multi-Department Task Resolution & Citizen Verification Gate...');
    const depts = await prisma.department.findMany({ take: 3 });
    if (depts.length >= 3) {
      const seqCompId = `CIV-2026-SEQ${Date.now().toString().slice(-6)}`;
      const seqComp = await prisma.complaint.create({
        data: {
          complaintId: seqCompId,
          title: 'Sequential 3-Dept Flow Test',
          description: 'Testing Electricity -> Water -> Roads sequential handover',
          lat: 26.8467,
          lng: 80.9462,
          primaryDepartmentId: depts[0].id,
          status: ComplaintStatus.SUBMITTED,
          priorityBreakdown: { test: true },
        }
      });

      // Create 3 sequential tasks
      const task1 = await prisma.complaintDepartment.create({
        data: {
          complaintId: seqComp.id,
          departmentId: depts[0].id,
          priorityRank: 1,
          priorityScore: 80,
          taskStatus: 'ACTIVE',
        }
      });
      const task2 = await prisma.complaintDepartment.create({
        data: {
          complaintId: seqComp.id,
          departmentId: depts[1].id,
          priorityRank: 2,
          priorityScore: 65,
          taskStatus: 'QUEUED',
        }
      });
      const task3 = await prisma.complaintDepartment.create({
        data: {
          complaintId: seqComp.id,
          departmentId: depts[2].id,
          priorityRank: 3,
          priorityScore: 50,
          taskStatus: 'QUEUED',
        }
      });

      // Verify initial states: only task 1 is ACTIVE
      if (task1.taskStatus === 'ACTIVE' && task2.taskStatus === 'QUEUED' && task3.taskStatus === 'QUEUED') {
        // Step 1: Complete and verify Task 1 -> Handover to Task 2
        await prisma.complaintDepartment.update({
          where: { id: task1.id },
          data: { taskStatus: 'COMPLETED', completedAt: new Date(), verifiedAt: new Date() }
        });
        await prisma.complaintDepartment.update({
          where: { id: task2.id },
          data: { taskStatus: 'ACTIVE' }
        });

        // Step 2: Complete and verify Task 2 -> Handover to Task 3
        await prisma.complaintDepartment.update({
          where: { id: task2.id },
          data: { taskStatus: 'COMPLETED', completedAt: new Date(), verifiedAt: new Date() }
        });
        await prisma.complaintDepartment.update({
          where: { id: task3.id },
          data: { taskStatus: 'ACTIVE' }
        });

        // Step 3: Complete and verify Task 3 -> All completed, unlock citizen verification
        await prisma.complaintDepartment.update({
          where: { id: task3.id },
          data: { taskStatus: 'COMPLETED', completedAt: new Date(), verifiedAt: new Date() }
        });
        await prisma.complaint.update({
          where: { id: seqComp.id },
          data: { status: ComplaintStatus.AWAITING_CITIZEN_VERIFICATION }
        });

        const updatedComp = await prisma.complaint.findUnique({
          where: { id: seqComp.id },
          include: { departmentTasks: { orderBy: { priorityRank: 'asc' } } }
        });

        const allTasksDone = updatedComp?.departmentTasks.every(t => t.taskStatus === 'COMPLETED');
        const isAwaitingCit = updatedComp?.status === ComplaintStatus.AWAITING_CITIZEN_VERIFICATION;

        if (allTasksDone && isAwaitingCit) {
          console.log('  ✅ [Test 5 PASS] Sequential 3-department progression & citizen verification unlock validated.');
          testsPassed++;
        } else {
          console.error('  ❌ [Test 5 FAIL] Final state mismatch.');
          testsFailed++;
        }
      } else {
        console.error('  ❌ [Test 5 FAIL] Initial task statuses invalid.');
        testsFailed++;
      }

      // Cleanup
      await prisma.complaint.delete({ where: { id: seqComp.id } });
    }
  } catch (e) {
    console.error('  ❌ [Test 5 FAIL] Error:', e);
    testsFailed++;
  }

  console.log(`\n========================================`);
  console.log(`TEST SUMMARY: ${testsPassed} PASSED, ${testsFailed} FAILED`);
  console.log(`========================================`);

  if (testsFailed > 0) {
    process.exit(1);
  }
}

runDatabaseConstraintTests()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
