import React, { createContext, useContext, useState, useEffect } from 'react';

// Translation data
const translations = {
  ko: {
    // Common
    loading: '로딩 중...',
    error: '오류',
    success: '성공',
    save: '저장',
    cancel: '취소',
    delete: '삭제',
    edit: '편집',
    add: '추가',
    search: '검색',
    back: '뒤로',
    next: '다음',
    previous: '이전',
    today: '오늘',
    yesterday: '어제',
    date: '날짜',
    name: '이름',
    email: '이메일',
    yes: '예',
    no: '아니오',
    
    // Authentication
    signIn: '로그인',
    signOut: '로그아웃',
    welcome: '환영합니다!',
    selectRole: '역할을 선택해주세요:',
    teacher: '선생님',
    admin: '관리자',
    teacherDesc: '반 출석을 체크합니다',
    adminDesc: '보고서 확인, 데이터 내보내기, 반 관리',
    continue: '계속',
    settingUp: '설정 중...',
    roleSelectError: '역할을 선택해주세요',
    
    // Navigation
    dashboard: '대시보드',
    manageClasses: '반 관리',
    manageTeachers: '선생님 관리',
    manageStudents: '학생 관리',
    teacherView: '선생님 화면',
    classes: '반',
    sortBy: '정렬',
    sortNameAZ: '정렬: 이름 A→Z',
    sortAttendanceHighLow: '정렬: 출석률 높은 순',
    sortAttendanceLowHigh: '정렬: 출석률 낮은 순',
    sortSizeStudents: '정렬: 학생 수',
    show: '보기',
    presentOnly: '출석만',
    absentOnly: '결석만',
    all: '전체',
    searchClasses: '반 검색',
    noStudentsMatchFilter: '이 필터에 해당하는 학생이 없습니다.',
    
    // Dashboard
    dailyDashboard: '일일 대시보드',
    selectDate: '날짜 선택',
    previousDay: '이전 날',
    nextDay: '다음 날',
    goToToday: '오늘로 이동',
    overallAttendance: '전체 출석률',
    classBreakdown: '반별 현황',
    students: '학생',
    present: '출석',
    absent: '결석',
    noData: '출석 데이터가 없습니다. 출석을 체크하면 통계가 표시됩니다.',
    noDataForDate: '이 날짜의 출석 데이터가 없습니다. 다른 날짜를 선택해보세요.',
    selectFromRecent: '또는 최근 날짜에서 선택:',
    close: '닫기',
    
    // Teacher Interface
    selectClass: '반 선택',
    selectYourClass: '담당 반을 선택하세요',
    noClassesAssigned: '배정된 반이 없습니다. 관리자에게 문의하세요.',
    noClassesFound: '반이 없습니다. 먼저 반을 만들어주세요.',
    backToClasses: '반 목록으로',
    backToDashboard: '대시보드로',
    markAllPresent: '모두 출석',
    clearAll: '모두 지우기',
    clearAllConfirm: '오늘의 모든 출석을 지우시겠습니까? 이 작업은 되돌릴 수 없습니다.',
    marked: '표시함',
    undo: '되돌리기',
    saving: '저장 중...',
    bulkUndoError: '일괄 작업은 되돌릴 수 없습니다. 수동으로 출석을 조정해주세요.',
    undoError: '작업을 되돌리는데 실패했습니다. 다시 시도해주세요.',
    noStudents: '이 반에 학생이 없습니다. 먼저 학생을 추가해주세요.',
    activeStudents: '활성 학생',
    inactiveStudents: '비활성 학생',
    enterOneNamePerLine: '한 줄에 한 명씩 입력하세요:',
    addAll: '모두 추가',
    adding: '추가 중...',
    activate: '활성화',
    deactivate: '비활성화',
    
    // Class Management
    className: '반 이름',
    teachers: '선생님',
    students: '학생',
    student: '학생',
    createClass: '반 만들기',
    editClass: '반 편집',
    deleteClass: '반 삭제',
    classNameRequired: '반 이름을 입력해주세요',
    deleteClassConfirm: '이 반을 삭제하시겠습니까?',
    
    // Student Management
    studentName: '학생 이름',
    addStudent: '학생 추가',
    editStudent: '학생 편집',
    deleteStudent: '학생 삭제',
    studentNameRequired: '학생 이름을 입력해주세요',
    deleteStudentConfirm: '이 학생을 삭제하시겠습니까?',
    noStudents: '이 반에 학생이 없습니다. 먼저 학생을 추가해주세요.',
    addNewStudent: '새 학생 추가',
    studentAdded: '학생이 추가되었습니다',
    bulkAddStudents: '일괄 학생 추가',
    
    // Teacher Management
    teacherEmail: '선생님 이메일',
    teacherName: '선생님 이름',
    assignTeacher: '선생님 배정',
    removeTeacher: '선생님 제거',
    assignedClasses: '배정된 반',
    noTeachers: '등록된 선생님이 없습니다.',
    unknown: '알 수 없음',
    available: ' ',
    chooseClassToManage: '선생님을 관리할 반을 선택하세요',
    allTeachersAssignedTitle: '모든 선생님이 배정되었습니다!',
    noTeachersAssignedYet: '이 반에 배정된 선생님이 없습니다',
    useFormBelowAssign: '아래 폼을 사용하여 선생님을 배정하세요',
    yourName: '이름',
    enterYourName: '성명을 입력하세요',
    nameWillBeDisplayed: '이 이름은 학생들과 관리자에게 표시됩니다',
    pleaseEnterName: '이름을 입력해주세요',
  
    
    // Messages
    mustBeSignedIn: '로그인이 필요합니다',
    attendanceUpdateError: '출석 업데이트에 실패했습니다. 다시 시도해주세요.',
    
    // Settings
    language: '언어',
    korean: '한국어',
    english: 'English'
  },
  
  en: {
    // Common
    loading: 'Loading...',
    error: 'Error',
    success: 'Success',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    add: 'Add',
    search: 'Search',
    back: 'Back',
    next: 'Next',
    previous: 'Previous',
    today: 'Today',
    yesterday: 'Yesterday',
    date: 'Date',
    name: 'Name',
    email: 'Email',
    yes: 'Yes',
    no: 'No',
    
    // Authentication
    signIn: 'Sign In',
    signOut: 'Sign Out',
    welcome: 'Welcome!',
    selectRole: 'Please select your role to continue:',
    teacher: 'Teacher',
    admin: 'Admin',
    teacherDesc: 'Mark attendance for your classes',
    adminDesc: 'View reports, export data, manage classes',
    continue: 'Continue',
    settingUp: 'Setting up...',
    roleSelectError: 'Please select a role',
    
    // Navigation
    dashboard: 'Dashboard',
    manageClasses: 'Manage Classes',
    manageTeachers: 'Manage Teachers',
    manageStudents: 'Manage Students',
    teacherView: 'Teacher View',
    classes: 'Classes',
    sortBy: 'Sort',
    sortNameAZ: 'Sort: Name A→Z',
    sortAttendanceHighLow: 'Sort: Attendance High→Low',
    sortAttendanceLowHigh: 'Sort: Attendance Low→High',
    sortSizeStudents: 'Sort: Size (Students)',
    show: 'Show',
    presentOnly: 'Present only',
    absentOnly: 'Absent only',
    all: 'All',
    searchClasses: 'Search classes',
    noStudentsMatchFilter: 'No students match this filter.',
    
    // Dashboard
    dailyDashboard: 'Daily Dashboard',
    selectDate: 'Select Date',
    previousDay: 'Previous Day',
    nextDay: 'Next Day',
    goToToday: 'Go to Today',
    overallAttendance: 'Overall Attendance',
    classBreakdown: 'Class Breakdown',
    students: 'Students',
    present: 'Present',
    absent: 'Absent',
    noData: 'No attendance data found. Mark some attendance to see statistics.',
    noDataForDate: 'No attendance data for this date. Try selecting a different date.',
    selectFromRecent: 'or select from recent dates:',
    close: 'Close',
    
    // Teacher Interface
    selectClass: 'Select Class',
    selectYourClass: 'Select Your Class',
    noClassesAssigned: 'No classes assigned. Contact admin to assign classes.',
    noClassesFound: 'No classes found. Create classes first.',
    backToClasses: 'Back to Classes',
    backToDashboard: 'Back to Dashboard',
    markAllPresent: 'Mark All Present',
    clearAll: 'Clear All',
    clearAllConfirm: 'Clear all attendance for today? This cannot be undone.',
    marked: 'marked',
    undo: 'Undo',
    saving: 'Saving...',
    bulkUndoError: 'Bulk actions cannot be undone. Please manually adjust attendance.',
    undoError: 'Failed to undo action. Please try again.',
    noStudents: 'No students found in this class. Add students first.',
    activeStudents: 'Active Students',
    inactiveStudents: 'Inactive Students',
    enterOneNamePerLine: 'Enter one name per line:',
    addAll: 'Add All',
    adding: 'Adding...',
    activate: 'Activate',
    deactivate: 'Deactivate',
    
    // Class Management
    className: 'Class Name',
    teachers: 'Teachers',
    students: 'Students',
    student: 'Student',
    createClass: 'Create Class',
    editClass: 'Edit Class',
    deleteClass: 'Delete Class',
    classNameRequired: 'Class name is required',
    deleteClassConfirm: 'Are you sure you want to delete this class?',
    
    // Student Management
    studentName: 'Student Name',
    addStudent: 'Add Student',
    editStudent: 'Edit Student',
    deleteStudent: 'Delete Student',
    studentNameRequired: 'Student name is required',
    deleteStudentConfirm: 'Are you sure you want to delete this student?',
    addNewStudent: 'Add New Student',
    studentAdded: 'Student has been added',
    bulkAddStudents: 'Bulk Add Students',
    
    // Teacher Management
    teacherEmail: 'Teacher Email',
    teacherName: 'Teacher Name',
    assignTeacher: 'Assign Teacher',
    removeTeacher: 'Remove Teacher',
    assignedClasses: 'Assigned Classes',
    noTeachers: 'No teachers found.',
    unknown: 'Unknown',
    available: 'available',
    chooseClassToManage: 'Choose a class to manage its teachers',
    allTeachersAssignedTitle: 'All Teachers Assigned!',
    noTeachersAssignedYet: 'No teachers assigned to this class yet',
    useFormBelowAssign: 'Use the form below to assign teachers',
    yourName: 'Your Name',
    enterYourName: 'Enter your full name',
    nameWillBeDisplayed: 'This name will be displayed to students and administrators',
    pleaseEnterName: 'Please enter your name',
    
    // Messages
    mustBeSignedIn: 'Must be signed in',
    attendanceUpdateError: 'Failed to update attendance. Please try again.',
    
    // Settings
    language: 'Language',
    korean: '한국어',
    english: 'English'
  }
};

// Language Context
const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export const LanguageProvider = ({ children }) => {
  // Default to Korean
  const [language, setLanguage] = useState(() => {
    const saved = localStorage.getItem('attendance-app-language');
    return saved || 'ko';
  });

  useEffect(() => {
    localStorage.setItem('attendance-app-language', language);
  }, [language]);

  const t = (key) => {
    return translations[language][key] || key;
  };

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'ko' ? 'en' : 'ko');
  };

  const value = {
    language,
    setLanguage,
    toggleLanguage,
    t,
    isKorean: language === 'ko',
    isEnglish: language === 'en'
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};
