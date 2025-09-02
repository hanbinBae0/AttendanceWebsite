import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

admin.initializeApp();
const db = admin.firestore();

// Ensure a session exists for this week
export const ensureSession = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be authenticated');
  }

  // Only admins may initialize sessions in production
  const userSnap = await db.doc(`users/${context.auth.uid}`).get();
  if (!userSnap.exists || userSnap.data()?.role !== 'admin') {
    throw new functions.https.HttpsError('permission-denied', 'Admin access required');
  }

  const { churchId, classId, weekId, dateISO } = data;

  if (!churchId || !classId || !weekId || !dateISO) {
    throw new functions.https.HttpsError('invalid-argument', 'Missing required parameters');
  }

  const sessionRef = db.doc(`churches/${churchId}/classes/${classId}/sessions/${weekId}`);

  await db.runTransaction(async (transaction) => {
    const sessionSnap = await transaction.get(sessionRef);
    
    if (sessionSnap.exists) {
      return; // Session already exists
    }

    // Count active members
    const membersRef = db.collection(`churches/${churchId}/classes/${classId}/members`);
    const activeMembers = await membersRef.where('active', '==', true).get();
    const totalCount = activeMembers.size;

    // Create new session
    transaction.set(sessionRef, {
      date: dateISO,
      createdBy: context.auth?.uid,
      locked: false,
      presentCount: 0,
      totalCount: totalCount,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // Update class activeCount for quick reference
    const classRef = db.doc(`churches/${churchId}/classes/${classId}`);
    transaction.update(classRef, { activeCount: totalCount });
  });

  return { success: true };
});

// Roll up attendance count when attendance docs are created/deleted
export const rollupAttendance = functions.firestore
  .document('churches/{churchId}/classes/{classId}/sessions/{weekId}/attendance/{userId}')
  .onWrite(async (change, context) => {
    const { churchId, classId, weekId } = context.params;
    const sessionRef = db.doc(`churches/${churchId}/classes/${classId}/sessions/${weekId}`);

    // Calculate delta
    const wasPresent = change.before.exists;
    const isPresent = change.after.exists;
    
    let delta = 0;
    if (!wasPresent && isPresent) delta = 1;   // Added
    if (wasPresent && !isPresent) delta = -1;  // Removed
    
    if (delta === 0) return; // No change

    await db.runTransaction(async (transaction) => {
      const sessionSnap = await transaction.get(sessionRef);
      
      if (!sessionSnap.exists) {
        functions.logger.warn(`Session ${weekId} does not exist for class ${classId}`);
        return;
      }

      const currentCount = sessionSnap.data()?.presentCount || 0;
      const newCount = Math.max(0, currentCount + delta);

      transaction.update(sessionRef, {
        presentCount: newCount,
        lastUpdated: admin.firestore.FieldValue.serverTimestamp()
      });
    });

    functions.logger.info(`Updated presentCount for ${weekId}: delta=${delta}`);
  });

// Lock/unlock a session (admin only)
export const lockSession = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be authenticated');
  }

  // Check if user is admin
  const userDoc = await db.doc(`users/${context.auth?.uid}`).get();
  if (!userDoc.exists || userDoc.data()?.role !== 'admin') {
    throw new functions.https.HttpsError('permission-denied', 'Admin access required');
  }

  const { churchId, classId, weekId, locked } = data;

  if (!churchId || !classId || !weekId || typeof locked !== 'boolean') {
    throw new functions.https.HttpsError('invalid-argument', 'Missing required parameters');
  }

  await db.doc(`churches/${churchId}/classes/${classId}/sessions/${weekId}`).update({
    locked: locked,
    lockedBy: context.auth?.uid,
    lockedAt: admin.firestore.FieldValue.serverTimestamp()
  });

  return { success: true, locked };
});

// Initialize demo data (for development)
export const initDemoData = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be authenticated');
  }

  // Restrict to admin users (and recommend disabling in production)
  const caller = await db.doc(`users/${context.auth.uid}`).get();
  if (!caller.exists || caller.data()?.role !== 'admin') {
    throw new functions.https.HttpsError('permission-denied', 'Admin access required');
  }

  const churchId = 'demo-church';

  try {
    // Create demo users with different roles
    const demoUsers = [
      {
        email: 'teacher@demo.com',
        password: 'password',
        role: 'teacher',
        displayName: 'Demo Teacher'
      },
      {
        email: 'admin@demo.com', 
        password: 'password',
        role: 'admin',
        displayName: 'Demo Admin'
      }
    ];

    const createdUsers = [];
    
    for (const userData of demoUsers) {
      try {
        // Try to create user account
        const userRecord = await admin.auth().createUser({
          email: userData.email,
          password: userData.password,
          displayName: userData.displayName
        });

        createdUsers.push(userRecord.uid);

        // Create user profile in Firestore
        await db.doc(`users/${userRecord.uid}`).set({
          email: userData.email,
          displayName: userData.displayName,
          role: userData.role,
          churchId: churchId,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          active: true
        });

      } catch (authError: any) {
        if (authError.code === 'auth/email-already-exists') {
          // User already exists, get their UID and update profile
          const existingUser = await admin.auth().getUserByEmail(userData.email);
          await db.doc(`users/${existingUser.uid}`).set({
            email: userData.email,
            displayName: userData.displayName,
            role: userData.role,
            churchId: churchId,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            active: true
          }, { merge: true });
          createdUsers.push(existingUser.uid);
        } else {
          functions.logger.error(`Error creating user ${userData.email}:`, authError);
        }
      }
    }

    // Create sample classes
    const classes = [
      { 
        id: 'sunday-school', 
        name: 'Sunday School', 
        teacherName: 'Demo Teacher', 
        activeCount: 8,
        members: [
          '허용빈', '김민수', '박지원', '이서현', 
          '정우진', '최은영', '장도혁', '윤서아'
        ]
      },
      { 
        id: 'youth-group', 
        name: 'Youth Group', 
        teacherName: 'Demo Teacher', 
        activeCount: 6,
        members: [
          '송하늘', '김태연', '박준호', 
          '이아린', '정민기', '홍수빈'
        ]
      },
      { 
        id: 'adult-bible-study', 
        name: 'Adult Bible Study', 
        teacherName: 'John Smith', 
        activeCount: 5,
        members: [
          'John Smith', 'Mary Johnson', 'David Kim', 
          'Sarah Lee', 'Michael Park'
        ]
      }
    ];

    const batch = db.batch();

    // Add church
    batch.set(db.doc(`churches/${churchId}`), {
      name: 'Demo Church',
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // Add classes
    for (const cls of classes) {
      const classRef = db.doc(`churches/${churchId}/classes/${cls.id}`);
      batch.set(classRef, {
        name: cls.name,
        teacherName: cls.teacherName,
        activeCount: cls.activeCount,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });

      // Add specific members
      for (let i = 0; i < cls.members.length; i++) {
        const memberRef = db.doc(`churches/${churchId}/classes/${cls.id}/members/member-${cls.id}-${i + 1}`);
        batch.set(memberRef, {
          displayName: cls.members[i],
          active: true,
          joinedAt: admin.firestore.FieldValue.serverTimestamp()
        });
      }
    }

    await batch.commit();

    return { 
      success: true, 
      message: 'Demo data created successfully',
      users: demoUsers.map(u => ({ email: u.email, role: u.role }))
    };

  } catch (error) {
    functions.logger.error('Error creating demo data:', error);
    throw new functions.https.HttpsError('internal', 'Failed to create demo data');
  }
});
