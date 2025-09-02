import React, { useMemo, useState } from 'react';
import { useStudents, useAttendance, toggleAttendance, getTodayId, formatDateId, createStudent } from '../../firebase/hooks';
import { useLanguage } from '../../contexts/LanguageContext';

function ThisWeekPage({ classId, className }) {
  const todayId = getTodayId();
  const { students, loading: studentsLoading } = useStudents(classId);
  const { attendance: presentSet, loading: attendanceLoading } = useAttendance(classId, todayId);
  const [saving, setSaving] = useState(null);
  const [error, setError] = useState(null);
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');
  const [addingStudent, setAddingStudent] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all | present | absent
  const { t } = useLanguage();

  const toggle = async (studentId, present) => {
    setSaving(studentId);
    setError(null);
    
    const student = students.find(s => s.id === studentId);
    const studentName = student?.name || 'student';
    
    try {
      await toggleAttendance(classId, studentId, todayId, present);
      
    } catch (error) {
      console.error('Error toggling attendance:', error);
      setError(t('attendanceUpdateError'));
    } finally {
      setSaving(null);
    }
  };

  const markAllPresent = async () => {
    const absentStudents = students.filter(s => !filteredPresentSet.has(s.id));
    setError(null);
    
    if (absentStudents.length === 0) return;
    
    for (const student of absentStudents) {
      try {
        await toggleAttendance(classId, student.id, todayId, true);
      } catch (error) {
        console.error('Error marking all present:', error);
        setError(t('attendanceUpdateError'));
        break;
      }
    }
    
    if (!error) {
      // no-op: removed transient success banner
    }
  };

  // Removed last action undo UI/logic per request

  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;
    
    setAddingStudent(true);
    setError(null);
    
    try {
      await createStudent(newStudentName.trim(), classId);
      // Clear form
      setNewStudentName('');
      setShowAddStudent(false);
      
    } catch (error) {
      console.error('Error adding student:', error);
      setError(t('attendanceUpdateError'));
    } finally {
      setAddingStudent(false);
    }
  };

  // Filter presentSet to only include students that actually exist
  const validStudentIds = new Set(students.map(s => s.id));
  const filteredPresentSet = new Set([...presentSet].filter(id => validStudentIds.has(id)));
  
  const presentCount = filteredPresentSet.size;
  const totalCount = students.length;

  // Filter + sort students for UI
  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = students.filter(s => {
      const matchesText = term ? (s.name || '').toLowerCase().includes(term) : true;
      const isPresent = filteredPresentSet.has(s.id);
      const matchesStatus = statusFilter === 'all' ? true : statusFilter === 'present' ? isPresent : !isPresent;
      return matchesText && matchesStatus;
    });
    return list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [students, search, statusFilter, filteredPresentSet]);

  // Loading state (after all hooks to keep hooks order consistent)
  if (studentsLoading || attendanceLoading) {
    return <div className="card">{t('loading')}...</div>;
  }

  return (
    <div className="card">
      <div style={{ textAlign: 'left' }}>
        {/* Sticky header with summary */}
        <div className="sticky-header" style={{ margin: '-16px -16px 16px -16px', padding: '12px 16px', borderTopLeftRadius: '12px', borderTopRightRadius: '12px' }}>
          <div className="flex justify-between items-start flex-col-mobile gap-2">
            <div>
              <h2 className="title-tight" style={{ margin: 0 }}>{className}</h2>
              <div className="subtitle" style={{ marginTop: '8px' }}>
                <span className="badge badge-soft-primary" style={{ marginRight: '8px' }}>{formatDateId(todayId)}</span>
                <span className="badge badge-soft-success">{presentCount}/{totalCount} {t('present')}</span>
              </div>
            </div>
            <div className="flex gap-2 stack-mobile w-full-mobile" style={{ justifyContent: 'flex-end' }}>
              <input
                className="input w-full-mobile"
                placeholder={t('search') + '...'}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label={t('search')}
              />
              <button
                type="button"
                className={`${statusFilter === 'all' ? 'btn-secondary' : 'btn-outline'} btn-pill btn-sm`}
                onClick={() => setStatusFilter('all')}
              >
                {t('students')}
              </button>
              <button
                type="button"
                className={`${statusFilter === 'present' ? 'btn-soft-success' : 'btn-outline'} btn-pill btn-sm`}
                onClick={() => setStatusFilter('present')}
              >
                {t('present')}
              </button>
              <button
                type="button"
                className={`${statusFilter === 'absent' ? 'btn-soft-error' : 'btn-outline'} btn-pill btn-sm`}
                onClick={() => setStatusFilter('absent')}
              >
                {t('absent')}
              </button>
            </div>
          </div>
        </div>
        
        {/* Error message */}
        {error && (
          <div className="alert alert-error">
            {error}
          </div>
        )}
        
        {/* Removed transient last-action banner */}
        
        <div className="flex gap-2 mb-4 stack-mobile">
          <button 
            onClick={markAllPresent}
            disabled={presentCount === totalCount}
            className={presentCount === totalCount ? 'btn-secondary btn-pill' : 'btn-soft-success btn-pill'}
          >
            {t('markAllPresent')}
          </button>
          
          <button
            onClick={() => {
              if (confirm(t('clearAllConfirm'))) {
                students.forEach(async (student) => {
                  if (filteredPresentSet.has(student.id)) {
                    await toggle(student.id, false);
                  }
                });
              }
            }}
            disabled={presentCount === 0}
            className={presentCount === 0 ? 'btn-secondary btn-pill' : 'btn-soft-error btn-pill'}
          >
            {t('clearAll')} {presentCount > 0 ? `(${presentCount})` : ''}
          </button>
          
          <button
            onClick={() => setShowAddStudent(!showAddStudent)}
            className="btn-soft-primary btn-pill"
          >
            + {t('addNewStudent')}
          </button>
        </div>

        {/* Add Student Form */}
        {showAddStudent && (
          <div className="card" style={{ marginTop: '1rem', marginBottom: '1rem' }}>
            <h4>{t('addNewStudent')}</h4>
            <form onSubmit={handleAddStudent}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  {t('studentName')}:
                </label>
                <input
                  type="text"
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  placeholder={t('studentName')}
                  required
                  disabled={addingStudent}
                  className="input"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={addingStudent || !newStudentName.trim()}
                  className="btn-soft-success btn-pill"
                >
                  {addingStudent ? t('saving') : t('addStudent')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddStudent(false);
                    setNewStudentName('');
                  }}
                  disabled={addingStudent}
                  className="btn-secondary btn-pill"
                >
                  {t('cancel')}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="grid gap-2 mt-4">
          {filteredStudents.map(student => {
            const isPresent = filteredPresentSet.has(student.id);
            const isSaving = saving === student.id;
            
            return (
              <label 
                key={student.id}
                className={`border rounded p-3 flex items-center gap-3 ${isPresent ? 'bg-white' : 'bg-white'}`}
                style={{ 
                  cursor: isSaving ? 'wait' : 'pointer',
                  minHeight: '60px',
                  padding: '0.75rem 1.25rem' // ensure comfortable left/right spacing
                }}
              >
                <input
                  type="checkbox"
                  checked={isPresent}
                  disabled={isSaving}
                  onChange={e => toggle(student.id, e.target.checked)}
                  style={{ minWidth: '20px', minHeight: '20px' }}
                />
                <span 
                  className={isPresent ? 'font-semibold text-success flex-1' : 'flex-1'} 
                  style={{ 
                    opacity: isSaving ? 0.5 : 1,
                    fontSize: '0.95rem',
                    wordBreak: 'break-word'
                  }}
                >
                  {student.name}
                </span>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {isSaving && (
                    <span className="text-muted hidden-mobile" style={{ fontSize: '0.8em', fontStyle: 'italic' }}>
                      {t('saving')}
                    </span>
                  )}
                  {isPresent && !isSaving && (
                    <span className="text-success" style={{ fontSize: '0.8em' }}>
                      ✓ <span className="hidden-mobile">{t('present')}</span>
                    </span>
                  )}
                </div>
              </label>
            );
          })}
        </div>

        {students.length === 0 && (
          <p className="text-muted">{t('noStudents')}</p>
        )}
      </div>
    </div>
  );
}

export default ThisWeekPage;
