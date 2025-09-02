import React, { useState, useEffect } from 'react';
import { 
  useTeachers, 
  useClasses, 
  assignTeacherToClass, 
  removeTeacherFromClass 
} from '../../firebase/hooks';
import { useLanguage } from '../../contexts/LanguageContext';

function TeacherManagement({ initialClassId }) {
  const { teachers, loading: teachersLoading } = useTeachers();
  const { classes, loading: classesLoading } = useClasses();
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [notification, setNotification] = useState(null);
  const { t } = useLanguage();
  const [searchAssigned, setSearchAssigned] = useState('');
  const [searchClass, setSearchClass] = useState('');
  const [searchAvailable, setSearchAvailable] = useState('');

  // Auto-select class if initialClassId is provided
  useEffect(() => {
    if (initialClassId && classes.length > 0 && !selectedClass) {
      const initialClass = classes.find(cls => cls.id === initialClassId);
      if (initialClass) {
        setSelectedClass(initialClass);
      }
    }
  }, [initialClassId, classes, selectedClass]);

  const handleAssignTeacher = async (e) => {
    e.preventDefault();
    if (!selectedClass || !selectedTeacher) return;

    const teacher = teachers.find(t => t.id === selectedTeacher);
    if (!teacher) return;

    setAssigning(true);
    try {
      await assignTeacherToClass(selectedClass.id, teacher.id);
      setSelectedTeacher('');
      showNotification(
        `✅ ${teacher.displayName || teacher.email} ${t('assignTeacher')}`, 
        'success'
      );
    } catch (error) {
      console.error('Error assigning teacher:', error);
      showNotification('❌ ' + t('attendanceUpdateError'), 'error');
    } finally {
      setAssigning(false);
    }
  };

  const handleRemoveTeacher = async (teacherId, teacherName) => {
    if (!confirm(`${t('removeTeacher')} ${teacherName}?`)) return;

    try {
      await removeTeacherFromClass(selectedClass.id, teacherId);
      showNotification(`✅ ${teacherName} ${t('removeTeacher')}`, 'success');
    } catch (error) {
      console.error('Error removing teacher:', error);
      showNotification('❌ ' + t('attendanceUpdateError'), 'error');
    }
  };

  const getAssignedTeachers = (cls) => {
    if (!cls.teacherIds || cls.teacherIds.length === 0) return [];
    return cls.teacherIds.map(id => teachers.find(t => t.id === id)).filter(Boolean);
  };

  const getAvailableTeachers = () => {
    if (!selectedClass) return teachers;
    const assignedTeacherIds = new Set(selectedClass.teacherIds || []);
    return teachers.filter(t => !assignedTeacherIds.has(t.id));
  };

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  if (teachersLoading || classesLoading) {
    return <div className="card">{t('loading')}...</div>;
  }

  return (
    <div className="card">
      <div style={{ textAlign: 'left' }}>
        {/* Header */}
        <div className="flex justify-between items-start mb-6 flex-col-mobile gap-4">
          <div>
            <h2 style={{ margin: '0 0 8px 0', fontSize: '1.75rem', fontWeight: '600' }}>
              👨‍🏫 {t('manageTeachers')}
            </h2>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
              {teachers.length} {teachers.length === 1 ? t('teacher') : t('teachers')} {t('available')}
            </p>
          </div>
        </div>

        {/* Notification */}
        {notification && (
          <div 
            className={`alert ${notification.type === 'success' ? 'alert-success' : 'alert-error'}`}
            style={{ marginBottom: '1.5rem' }}
          >
            {notification.message}
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
          <div className="card" style={{ 
            background: 'linear-gradient(135deg, #e0f2fe 0%, #b3e5fc 100%)', 
            border: '1px solid #81d4fa',
            padding: '1.5rem',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '2rem', fontWeight: '700', color: '#0277bd', marginBottom: '8px' }}>
              {teachers.length}
            </div>
            <div className="text-muted" style={{ fontSize: '0.875rem', fontWeight: '500' }}>
              {t('teachers')}
            </div>
          </div>
          <div className="card" style={{ 
            background: 'linear-gradient(135deg, #f3e5f5 0%, #e1bee7 100%)', 
            border: '1px solid #ce93d8',
            padding: '1.5rem',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '2rem', fontWeight: '700', color: '#7b1fa2', marginBottom: '8px' }}>
              {classes.length}
            </div>
            <div className="text-muted" style={{ fontSize: '0.875rem', fontWeight: '500' }}>
              {t('classes')}
            </div>
          </div>
        </div>

        {/* Class Selection - only show if no initial class specified */}
        {!initialClassId && (
          <div className="card" style={{ marginBottom: '2rem', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-content-center">
                <span style={{ fontSize: '1.2rem' }}>🏫</span>
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '600' }}>
                  {t('selectClass')}
                </h3>
                <p className="text-muted" style={{ margin: '4px 0 0 0', fontSize: '0.875rem' }}>
                  {t('chooseClassToManage')}
                </p>
              </div>
            </div>
            <input
              className="input mb-2"
              placeholder={t('search') || 'Search classes...'}
              value={searchClass}
              onChange={(e) => setSearchClass(e.target.value)}
            />
            <select
              value={selectedClass?.id || ''}
              onChange={(e) => {
                const cls = classes.find(c => c.id === e.target.value);
                setSelectedClass(cls);
                setSelectedTeacher('');
              }}
              className="select"
              style={{ fontSize: '0.95rem' }}
            >
              <option value="">{t('selectClass')}...</option>
              {classes
                .filter(cls => !searchClass.trim() || (cls.name || '').toLowerCase().includes(searchClass.trim().toLowerCase()))
                .map(cls => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} • {(cls.teacherIds || []).length} {t('teachers')} assigned
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Show selected class name when using initialClassId */}
        {initialClassId && selectedClass && (
          <div className="card" style={{ 
            marginBottom: '2rem', 
            background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
            border: '1px solid #bae6fd',
            padding: '1.5rem'
          }}>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-content-center">
                <span style={{ fontSize: '1.4rem' }}>🏫</span>
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '600', color: '#0369a1' }}>
                  {selectedClass.name}
                </h3>
                <p className="text-muted" style={{ margin: '4px 0 0 0', fontSize: '0.875rem' }}>
                  Managing teachers for this class
                </p>
              </div>
            </div>
          </div>
        )}

        {selectedClass && (
          <>
            {/* Current Assignments */}
            <div className="card" style={{ marginBottom: '2rem', border: '1px solid #e5e7eb' }}>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-content-center">
                  <span style={{ fontSize: '1.2rem' }}>👥</span>
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '600' }}>
                    Assigned {t('teachers')}
                  </h3>
                  <p className="text-muted" style={{ margin: '4px 0 0 0', fontSize: '0.875rem' }}>
                    {(() => {
                      const count = getAssignedTeachers(selectedClass).length;
                      return count === 0 ? 'No teachers assigned yet' : `${count} ${count === 1 ? 'teacher' : 'teachers'} assigned to "${selectedClass.name}"`;
                    })()}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 mb-4 flex-col-mobile">
                <input
                  className="input"
                  placeholder={t('search') || 'Search assigned teachers...'}
                  value={searchAssigned}
                  onChange={(e) => setSearchAssigned(e.target.value)}
                />
              </div>
              {(() => {
                const assignedTeachers = getAssignedTeachers(selectedClass);
                const filteredAssigned = assignedTeachers.filter(tch =>
                  !searchAssigned.trim() || (tch.displayName || tch.email || '').toLowerCase().includes(searchAssigned.trim().toLowerCase())
                );
                return filteredAssigned.length === 0 ? (
                  <div className="text-center py-8" style={{ background: '#f9fafb', borderRadius: '8px', border: '2px dashed #d1d5db' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '12px' }}>👨‍🏫</div>
                    <p className="text-muted" style={{ margin: 0, fontSize: '0.95rem' }}>
                      {t('noTeachersAssignedYet')}
                    </p>
                    <p className="text-muted" style={{ margin: '4px 0 0 0', fontSize: '0.85rem' }}>
                      {t('useFormBelowAssign')}
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {filteredAssigned.map(teacher => (
                      <div
                        key={teacher.id}
                        className="bg-white border rounded-lg p-4 flex justify-between items-center card-hover flex-col-mobile"
                        style={{ border: '1px solid #e5e7eb' }}
                      >
                        <div className="flex items-center gap-3 text-center-mobile mb-2">
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-content-center flex-shrink-0">
                            <span style={{ fontSize: '1.1rem' }}>👨‍🏫</span>
                          </div>
                          <div>
                            <div className="font-semibold title-tight" style={{ fontSize: '1rem' }}>
                              {teacher.displayName || teacher.email.split('@')[0]}
                            </div>
                            <div className="text-muted subtitle">
                              {teacher.email}
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => handleRemoveTeacher(
                            teacher.id, 
                            teacher.displayName || teacher.email
                          )}
                          className="btn-soft-error btn-pill btn-sm w-full-mobile"
                          style={{ minWidth: '120px' }}
                        >
                          🗑️ {t('removeTeacher')}
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* Add Teacher Form */}
            {getAvailableTeachers().length > 0 && (
              <div className="card" style={{ 
                marginBottom: '2rem', 
                background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                border: '1px solid #bbf7d0'
              }}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-content-center">
                    <span style={{ fontSize: '1.2rem' }}>➕</span>
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '600', color: '#166534' }}>
                      {t('assignTeacher')}
                    </h3>
                    <p className="text-muted" style={{ margin: '4px 0 0 0', fontSize: '0.875rem' }}>
                      Add a teacher to "{selectedClass.name}"
                    </p>
                  </div>
                </div>
                <form onSubmit={handleAssignTeacher} className="space-y-4">
                  <div>
                    <label style={{ 
                      display: 'block', 
                      marginBottom: '8px', 
                      fontSize: '0.9rem', 
                      fontWeight: '500',
                      color: '#374151'
                    }}>
                      Select {t('teacher')}
                    </label>
                    <input
                      className="input mb-2"
                      placeholder={t('search') || 'Search teachers...'}
                      value={searchAvailable}
                      onChange={(e) => setSearchAvailable(e.target.value)}
                    />
                    <select
                      value={selectedTeacher}
                      onChange={(e) => setSelectedTeacher(e.target.value)}
                      required
                      className="select"
                      style={{ fontSize: '0.95rem' }}
                    >
                      <option value="">Choose a teacher...</option>
                      {getAvailableTeachers()
                        .filter(tch => !searchAvailable.trim() || (tch.displayName || tch.email || '')
                          .toLowerCase().includes(searchAvailable.trim().toLowerCase()))
                        .map(teacher => (
                          <option key={teacher.id} value={teacher.id}>
                            {teacher.displayName || teacher.email.split('@')[0]} ({teacher.email})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="flex gap-3 stack-mobile">
                    <button
                      type="submit"
                      disabled={assigning || !selectedTeacher}
                      className={`${selectedTeacher ? 'btn-soft-success' : 'btn-secondary'} btn-pill w-full-mobile`}
                      style={{ minWidth: '140px' }}
                    >
                      {assigning ? (
                        <>⏳ {t('saving')}...</>
                      ) : (
                        <>✅ {t('assignTeacher')}</>
                      )}
                    </button>
                    {selectedTeacher && (
                      <button
                        type="button"
                        onClick={() => setSelectedTeacher('')}
                        className="btn-secondary btn-pill w-full-mobile"
                      >
                        🔄 Clear
                      </button>
                    )}
                  </div>
                </form>
              </div>
            )}

            {getAvailableTeachers().length === 0 && getAssignedTeachers(selectedClass).length > 0 && (
              <div className="card text-center" style={{ 
                background: '#fefce8', 
                border: '1px solid #fde047',
                padding: '2rem'
              }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>✨</div>
                <h4 style={{ margin: '0 0 8px 0', color: '#ca8a04' }}>{t('allTeachersAssignedTitle')}</h4>
                <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
                  All available teachers have been assigned to "{selectedClass.name}"
                </p>
              </div>
            )}
          </>
        )}

        {/* Empty States */}
        {teachers.length === 0 && (
          <div className="card text-center" style={{ 
            background: '#fef2f2', 
            border: '1px solid #fca5a5',
            padding: '3rem 2rem'
          }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>👨‍🏫</div>
            <h3 style={{ margin: '0 0 12px 0', color: '#dc2626' }}>No Teachers Found</h3>
            <p className="text-muted" style={{ margin: '0 0 16px 0', fontSize: '0.95rem' }}>
              No teachers have been registered in the system yet.
            </p>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.85rem' }}>
              Teachers will appear here once they sign up and select the "Teacher" role.
            </p>
          </div>
        )}

        {classes.length === 0 && teachers.length > 0 && (
          <div className="card text-center" style={{ 
            background: '#fef3c7', 
            border: '1px solid #fcd34d',
            padding: '3rem 2rem'
          }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🏫</div>
            <h3 style={{ margin: '0 0 12px 0', color: '#d97706' }}>No Classes Available</h3>
            <p className="text-muted" style={{ margin: '0 0 16px 0', fontSize: '0.95rem' }}>
              Create classes first before assigning teachers.
            </p>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.85rem' }}>
              Go to "Manage Classes" to create your first class.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default TeacherManagement;
