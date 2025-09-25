import { useState, useEffect } from 'react';
import { 
  collection, 
  doc, 
  query, 
  where, 
  onSnapshot, 
  setDoc, 
  deleteDoc, 
  serverTimestamp,
  getDocs,
  getDoc,
  writeBatch
} from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from './config';

// Auth hook
export function useAuth() {
  const [user, loading, error] = useAuthState(auth);
  return { user, loading, error };
}

// Get user profile
export function useUserProfile(userId) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setProfile(null);
      setLoading(false);
      return;
    }

    if (import.meta.env.DEV) console.log('Loading user profile for:', userId);

    const unsubscribe = onSnapshot(doc(db, 'users', userId), (doc) => {
      if (doc.exists()) {
        const userData = { id: doc.id, ...doc.data() };
        if (import.meta.env.DEV) console.log('User profile loaded:', userData);
        setProfile(userData);
      } else {
        if (import.meta.env.DEV) console.log('User profile not found, creating default');
        setProfile(null);
      }
      setLoading(false);
    }, (error) => {
      console.error('Error in user profile listener:', error);
      console.error('User ID:', userId);
      setProfile(null);
      setLoading(false);
    });

    return unsubscribe;
  }, [userId]);

  return { profile, loading };
}

// Get all classes
export function useClasses() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'classes'), where('active', '==', true));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const classList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setClasses(classList);
      setLoading(false);
    }, (error) => {
      console.error('Error in classes listener:', error);
      setClasses([]);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  return { classes, loading };
}

// Get classes for a specific teacher
export function useTeacherClasses(teacherId) {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!teacherId) {
      setClasses([]);
      setLoading(false);
      return;
    }

    if (import.meta.env.DEV) console.log('Loading teacher classes for:', teacherId);

    const q = query(
      collection(db, 'classes'),
      where('active', '==', true),
      where('teacherIds', 'array-contains', teacherId)
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const classList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      if (import.meta.env.DEV) console.log('Teacher classes loaded:', classList);
      setClasses(classList);
      setLoading(false);
    }, (error) => {
      console.error('Error in teacher classes listener:', error);
      console.error('Teacher ID:', teacherId);
      setClasses([]);
      setLoading(false);
    });

    return unsubscribe;
  }, [teacherId]);

  return { classes, loading };
}

// Get all teachers (users with teacher role)
export function useTeachers() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'users'),
      where('role', '==', 'teacher'),
      where('active', '==', true)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const teacherList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setTeachers(teacherList);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  return { teachers, loading };
}

// Get students for a specific class
export function useStudents(classId) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!classId) {
      setStudents([]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'students'),
      where('classId', '==', classId),
      where('active', '==', true)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const studentList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setStudents(studentList);
      setLoading(false);
    }, (error) => {
      console.error('Error in students listener:', error);
      setStudents([]);
      setLoading(false);
    });

    return unsubscribe;
  }, [classId]);

  return { students, loading };
}

// Get attendance for a specific class and date
export function useAttendance(classId, dateId) {
  const [attendance, setAttendance] = useState(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!classId || !dateId) {
      setAttendance(new Set());
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'attendance'),
      where('classId', '==', classId),
      where('dateId', '==', dateId),
      where('present', '==', true)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const presentStudents = new Set(
        snapshot.docs.map(doc => doc.data().studentId)
      );
      setAttendance(presentStudents);
      setLoading(false);
    }, (error) => {
      console.error('Error in attendance listener:', error);
      setAttendance(new Set());
      setLoading(false);
    });

    return unsubscribe;
  }, [classId, dateId]);

  return { attendance, loading };
}

// Toggle attendance for a student
export async function toggleAttendance(classId, studentId, dateId, present) {
  const attendanceId = `${classId}-${dateId}-${studentId}`;
  const attendanceRef = doc(db, 'attendance', attendanceId);
  
  if (present) {
    await setDoc(attendanceRef, {
      classId,
      studentId,
      dateId,
      present: true,
      markedBy: auth.currentUser?.uid,
      markedAt: serverTimestamp()
    });
  } else {
    await deleteDoc(attendanceRef);
  }
}

// Create a new class
export async function createClass(name, teacherIds = []) {
  const classId = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  const classRef = doc(db, 'classes', classId);
  
  await setDoc(classRef, {
    name,
    teacherIds,
    active: true,
    createdAt: serverTimestamp()
  });
  
  return classId;
}

// Update a class
export async function updateClass(classId, updates) {
  const classRef = doc(db, 'classes', classId);
  await setDoc(classRef, {
    ...updates,
    updatedAt: serverTimestamp()
  }, { merge: true });
}

// Create a new student
export async function createStudent(name, classId) {
  const studentRef = doc(collection(db, 'students'));
  
  await setDoc(studentRef, {
    name,
    classId,
    active: true,
    createdAt: serverTimestamp()
  });
  
  return studentRef.id;
}

// Update a student
export async function updateStudent(studentId, updates) {
  const studentRef = doc(db, 'students', studentId);
  await setDoc(studentRef, {
    ...updates,
    updatedAt: serverTimestamp()
  }, { merge: true });
}

// Assign teacher to class
export async function assignTeacherToClass(classId, teacherId) {
  const classRef = doc(db, 'classes', classId);
  const classDoc = await getDoc(classRef);
  
  if (classDoc.exists()) {
    const currentTeacherIds = classDoc.data().teacherIds || [];
    if (!currentTeacherIds.includes(teacherId)) {
      await updateClass(classId, {
        teacherIds: [...currentTeacherIds, teacherId]
      });
    }
  }
}

// Remove teacher from class
export async function removeTeacherFromClass(classId, teacherId) {
  const classRef = doc(db, 'classes', classId);
  const classDoc = await getDoc(classRef);
  
  if (classDoc.exists()) {
    const currentTeacherIds = classDoc.data().teacherIds || [];
    const updatedTeacherIds = currentTeacherIds.filter(id => id !== teacherId);
    await updateClass(classId, {
      teacherIds: updatedTeacherIds
    });
  }
}


// Get detailed daily attendance with student names grouped by class
export async function getDailyDetailedAttendance(dateId) {
  const classesSnapshot = await getDocs(
    query(collection(db, 'classes'), where('active', '==', true))
  );
  
  const detailedData = [];
  
  for (const classDoc of classesSnapshot.docs) {
    const classId = classDoc.id;
    const className = classDoc.data().name;
    
    // Get all students in this class
    const studentsSnapshot = await getDocs(
      query(
        collection(db, 'students'),
        where('classId', '==', classId),
        where('active', '==', true)
      )
    );
    
    // Get attendance records for this class and date
    const attendanceSnapshot = await getDocs(
      query(
        collection(db, 'attendance'),
        where('classId', '==', classId),
        where('dateId', '==', dateId),
        where('present', '==', true)
      )
    );
    
    // Create a set of present student IDs
    const presentStudentIds = new Set(
      attendanceSnapshot.docs.map(doc => doc.data().studentId)
    );
    
    // Create student attendance list
    const students = studentsSnapshot.docs.map(doc => {
      const studentData = doc.data();
      return {
        id: doc.id,
        name: studentData.name,
        isPresent: presentStudentIds.has(doc.id)
      };
    }).sort((a, b) => a.name.localeCompare(b.name)); // Sort by name
    
    const presentCount = students.filter(s => s.isPresent).length;
    const totalCount = students.length;
    
    if (totalCount > 0) { // Only include classes with students
      detailedData.push({
        classId,
        className,
        students,
        presentCount,
        totalCount,
        percentage: Math.round((presentCount / totalCount) * 100)
      });
    }
  }
  
  return detailedData.sort((a, b) => a.className.localeCompare(b.className));
}

// Get available dates with attendance data
export async function getAvailableDates() {
  try {
    const attendanceSnapshot = await getDocs(collection(db, 'attendance'));
    const dates = new Set();
    
    attendanceSnapshot.docs.forEach(doc => {
      const dateId = doc.data().dateId;
      if (dateId) {
        dates.add(dateId);
      }
    });
    
    // Convert to sorted array (most recent first)
    return Array.from(dates).sort((a, b) => b.localeCompare(a));
  } catch (error) {
    console.error('Error getting available dates:', error);
    return [];
  }
}

// Parse a YYYY-MM-DD string into a local Date (no timezone shift)
function parseDateIdToLocal(dateId) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateId);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  return new Date(y, mo, d, 0, 0, 0, 0); // local midnight
}

// Helper function to format dateId to readable date (stable across timezones)
export function formatDateId(dateId) {
  try {
    const date = parseDateIdToLocal(dateId);
    if (!date) return dateId;

    const today = new Date();
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);

    // Localize Today/Yesterday based on saved language
    const savedLang = typeof window !== 'undefined' ? localStorage.getItem('attendance-app-language') : 'ko';
    const isKorean = savedLang === 'ko';

    if (dateId === formatDateToId(today)) {
      return isKorean ? '오늘' : 'Today';
    } else if (dateId === formatDateToId(yesterday)) {
      return isKorean ? '어제' : 'Yesterday';
    }

    const options = {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
    };
    const locale = isKorean ? 'ko-KR' : 'en-US';
    return date.toLocaleDateString(locale, options);
  } catch (error) {
    return dateId;
  }
}

// Convert Date object to dateId string (YYYY-MM-DD)
export function formatDateToId(date) {
  const d = new Date(date);
  return d.getFullYear() + '-' + 
         String(d.getMonth() + 1).padStart(2, '0') + '-' + 
         String(d.getDate()).padStart(2, '0');
}

// Get today's date ID
export function getTodayId() {
  return formatDateToId(new Date());
}

// Clean up attendance records for deleted students
export async function cleanupStudentAttendance(studentId) {
  try {
    const attendanceSnapshot = await getDocs(
      query(collection(db, 'attendance'), where('studentId', '==', studentId))
    );
    
    const batch = writeBatch(db);
    attendanceSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });
    
    await batch.commit();
    if (import.meta.env.DEV) console.log(`Cleaned up ${attendanceSnapshot.size} attendance records for student ${studentId}`);
  } catch (error) {
    console.error('Error cleaning up student attendance:', error);
  }
}

// Delete student and cleanup attendance records
export async function deleteStudentWithCleanup(studentId) {
  try {
    // First clean up attendance records
    await cleanupStudentAttendance(studentId);
    
    // Then delete the student
    await deleteDoc(doc(db, 'students', studentId));
    
    if (import.meta.env.DEV) console.log(`Successfully deleted student ${studentId} and cleaned up attendance`);
  } catch (error) {
    console.error('Error deleting student:', error);
    throw error;
  }
}

// Clean up all orphaned attendance records (for existing data)
export async function cleanupOrphanedAttendance() {
  try {
    // Get all active students
    const studentsSnapshot = await getDocs(
      query(collection(db, 'students'), where('active', '==', true))
    );
    const validStudentIds = new Set(studentsSnapshot.docs.map(doc => doc.id));
    
    // Get all attendance records
    const attendanceSnapshot = await getDocs(collection(db, 'attendance'));
    
    const batch = writeBatch(db);
    let orphanedCount = 0;
    
    attendanceSnapshot.docs.forEach(doc => {
      const studentId = doc.data().studentId;
      if (!validStudentIds.has(studentId)) {
        batch.delete(doc.ref);
        orphanedCount++;
      }
    });
    
    if (orphanedCount > 0) {
      await batch.commit();
      if (import.meta.env.DEV) console.log(`Cleaned up ${orphanedCount} orphaned attendance records`);
    } else {
      if (import.meta.env.DEV) console.log('No orphaned attendance records found');
    }
    
    return orphanedCount;
  } catch (error) {
    console.error('Error cleaning up orphaned attendance:', error);
    throw error;
  }
}
