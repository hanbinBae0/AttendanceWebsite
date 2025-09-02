import React, { useState } from 'react';
import { signOut } from 'firebase/auth';
import { useAuth, useUserProfile, useClasses, useTeacherClasses } from './firebase/hooks';
import { auth } from './firebase/config';
import { useLanguage } from './contexts/LanguageContext';
import SignInPage from './features/auth/SignInPage';
import RoleSelection from './features/auth/RoleSelection';
import ThisWeekPage from './features/teacher/ThisWeekPage';
import DailyDashboard from './features/admin/DailyDashboard';
import ClassManagement from './features/admin/ClassManagement';
import StudentManagement from './features/admin/StudentManagement';
import TeacherManagement from './features/admin/TeacherManagement';

function App() {
  const { user, loading: authLoading } = useAuth();
  const { profile, loading: profileLoading } = useUserProfile(user?.uid);
  const { t, toggleLanguage, isKorean } = useLanguage();
  const [selectedClass, setSelectedClass] = useState(null);
  const [adminView, setAdminView] = useState('dashboard'); // 'dashboard' | 'classes' | 'students' | 'teachers' | 'demo'
  const [managingClass, setManagingClass] = useState(null);
  
  const { classes, loading: classesLoading } = useClasses();
  const { classes: teacherClasses, loading: teacherClassesLoading } = useTeacherClasses(user?.uid);

  // Filter classes based on user role
  const userClasses = profile?.role === 'admin' ? classes : teacherClasses;

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setSelectedClass(null);
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleRoleSelected = (role) => {
    // Role has been set in Firestore, the profile hook will update automatically
    console.log('Role selected:', role);
  };


  if (authLoading) {
    return <div className="card">{t('loading')}</div>;
  }

  if (!user) {
    return <SignInPage />;
  }

  if (profileLoading) {
    return <div className="card">{t('loading')}...</div>;
  }

  if (!profile) {
    return <RoleSelection user={user} onRoleSelected={handleRoleSelected} />;
  }

  if (classesLoading || (profile?.role === 'teacher' && teacherClassesLoading)) {
    return <div className="card">{t('loading')}...</div>;
  }

  const isAdmin = profile.role === 'admin';
  const isTeacher = profile.role === 'teacher';

  return (
    <div>
      {/* Header with user info and sign out */}
      <header className="toolbar mb-4">
        <div>
          <h3 className="mb-2 font-semibold">
            {profile.displayName || 'User'} 
            <span className={`ml-2 badge ${isAdmin ? 'badge-success' : 'badge-primary'}`}>
              {t(profile.role)}
            </span>
          </h3>
          <p className="text-muted text-sm mb-0">
            {user.email}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={toggleLanguage}
            className="btn-ghost text-sm"
            title={t('language')}
          >
            {isKorean ? 'EN' : '한국어'}
          </button>
          <button 
            onClick={handleSignOut}
            className="btn-error"
          >
            {t('signOut')}
          </button>
        </div>
      </header>

      {/* Admin navigation */}
      {isAdmin && (
        <nav className="flex gap-2 mb-4 justify-center flex-wrap">
          <button 
            onClick={() => {
              setAdminView('dashboard');
              setManagingClass(null);
            }}
            className={adminView === 'dashboard' && !selectedClass ? 'btn-primary' : 'btn-outline'}
          >
            📊 {t('dashboard')}
          </button>
          <button 
            onClick={() => {
              setAdminView('classes');
              setManagingClass(null);
            }}
            className={adminView === 'classes' ? 'btn-success' : 'btn-outline'}
          >
            🏫 {t('manageClasses')}
          </button>
          <button 
            onClick={() => {
              setAdminView('teachers');
              setManagingClass(null);
            }}
            className={adminView === 'teachers' ? 'btn-warning' : 'btn-outline'}
          >
            👨‍🏫 {t('manageTeachers')}
          </button>
        </nav>
      )}

      {/* Teacher view or admin acting as teacher */}
      {(isTeacher || (isAdmin && selectedClass)) && (
        <div>
          {!selectedClass ? (
            <div className="card">
              <h2>
                {isAdmin ? t('selectClass') + ' (' + t('teacherView') + ')' : t('selectYourClass')}
              </h2>
              <div className="grid gap-2 mt-4">
                {userClasses.map(cls => (
                  <button
                    key={cls.id}
                    onClick={() => setSelectedClass(cls)}
                    className="p-4 text-left bg-white border rounded-lg card-hover"
                  >
                    <div className="font-semibold">{cls.name}</div>
                    <div className="text-muted text-sm">
                      {cls.teacherIds?.length > 0 ? `${cls.teacherIds.length} ${t('teachers')}` : t('noTeachers')}
                    </div>
                  </button>
                ))}
              </div>
              {userClasses.length === 0 && (
                <p>
                  {isTeacher 
                    ? t('noClassesAssigned') 
                    : t('noClassesFound')
                  }
                </p>
              )}
            </div>
          ) : (
            <div>
              <button 
                onClick={() => setSelectedClass(null)}
                className="btn-secondary btn-pill mb-4"
              >
                ← {t('back')} {isAdmin ? t('dashboard') : t('manageClasses')}
              </button>
              <ThisWeekPage 
                classId={selectedClass.id}
                className={selectedClass.name}
              />
            </div>
          )}
        </div>
      )}

      {/* Admin views */}
      {isAdmin && !selectedClass && (
        <>
          {adminView === 'dashboard' && (
            <DailyDashboard />
          )}
          
          {adminView === 'classes' && !managingClass && (
            <ClassManagement 
              onManageStudents={(cls) => {
                setManagingClass(cls);
                setAdminView('students');
              }}
              onManageTeachers={(cls) => {
                setManagingClass(cls);
                setAdminView('teachers');
              }}
            />
          )}
          
          {adminView === 'students' && managingClass && (
            <StudentManagement
              classId={managingClass.id}
              className={managingClass.name}
              onBack={() => {
                setManagingClass(null);
                setAdminView('classes');
              }}
            />
          )}

          {adminView === 'teachers' && !managingClass && (
            <TeacherManagement />
          )}

          {adminView === 'teachers' && managingClass && (
            <div>
              <button 
                onClick={() => {
                  setManagingClass(null);
                  setAdminView('classes');
                }}
                className="btn-secondary btn-pill mb-4"
              >
                ← {t('backToClasses')}
              </button>
              <div className="card">
                <h2>Manage Teachers for "{managingClass.name}"</h2>
                <TeacherManagement 
                  initialClassId={managingClass.id}
                />
              </div>
            </div>
          )}

        </>
      )}
    </div>
  );
}

export default App;
