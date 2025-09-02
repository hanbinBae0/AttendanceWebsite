import React, { useState } from 'react';
import { collection, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useStudents, createStudent, updateStudent, deleteStudentWithCleanup } from '../../firebase/hooks';
import { useLanguage } from '../../contexts/LanguageContext';

function StudentManagement({ classId, className, onBack }) {
  const { students, loading } = useStudents(classId);
  const { t } = useLanguage();
  const [showForm, setShowForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    active: true
  });
  const [saving, setSaving] = useState(false);
  const [bulkInput, setBulkInput] = useState('');
  const [showBulkAdd, setShowBulkAdd] = useState(false);
  const [search, setSearch] = useState('');

  const resetForm = () => {
    setFormData({ name: '', active: true });
    setEditingStudent(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setSaving(true);
    try {
      if (editingStudent) {
        await updateStudent(editingStudent.id, {
          name: formData.name,
          active: formData.active
        });
      } else {
        await createStudent(formData.name, classId);
      }

      resetForm();
    } catch (error) {
      console.error('Error saving student:', error);
      alert('Error saving student: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (student) => {
    setFormData({
      name: student.name,
      active: student.active
    });
    setEditingStudent(student);
    setShowForm(true);
  };

  const handleDelete = async (studentId, studentName) => {
    if (!confirm(`Are you sure you want to delete "${studentName}"?`)) {
      return;
    }

    try {
      await deleteStudentWithCleanup(studentId);
    } catch (error) {
      console.error('Error deleting student:', error);
      alert('Error deleting student: ' + error.message);
    }
  };

  const handleToggleActive = async (student) => {
    try {
      await updateStudent(student.id, { active: !student.active });
    } catch (error) {
      console.error('Error updating student:', error);
      alert('Error updating student: ' + error.message);
    }
  };

  const handleBulkAdd = async () => {
    if (!bulkInput.trim()) return;

    setSaving(true);
    try {
      const names = bulkInput.split('\n').map(name => name.trim()).filter(name => name);
      
      for (const name of names) {
        await createStudent(name, classId);
      }

      setBulkInput('');
      setShowBulkAdd(false);
      alert(`Added ${names.length} students successfully!`);
    } catch (error) {
      console.error('Error bulk adding students:', error);
      alert('Error adding students: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="card">{t('loading')}...</div>;
  }

  const normalized = search.trim().toLowerCase();
  const filterBySearch = (arr) => normalized ? arr.filter(s => (s.name || '').toLowerCase().includes(normalized)) : arr;
  const activeStudents = filterBySearch(students.filter(s => s.active));
  const inactiveStudents = filterBySearch(students.filter(s => !s.active));

  return (
    <div className="card">
      <div style={{ textAlign: 'left' }}>
        <button onClick={onBack} className="btn-secondary btn-pill mb-4">
          ← {t('backToClasses')}
        </button>

        <div className="flex justify-between items-center mb-4 flex-col-mobile sticky-header" style={{ margin: '-16px -16px 16px -16px', padding: '12px 16px', borderTopLeftRadius: '12px', borderTopRightRadius: '12px' }}>
          <div className="text-center-mobile mb-2">
            <h2>Students in "{className}"</h2>
            <p className="text-muted" style={{ margin: '0.5rem 0' }}>
              {activeStudents.length} active • {inactiveStudents.length} inactive
            </p>
          </div>
          <div className="flex gap-2 stack-mobile w-full-mobile">
            <input
              className="input w-full-mobile"
              placeholder="Search students..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              onClick={() => setShowBulkAdd(!showBulkAdd)}
              className="btn-soft-warning btn-pill w-full-mobile"
            >
              📝 {t('bulkAddStudents')}
            </button>
            <button
              onClick={() => setShowForm(true)}
              className="btn-soft-success btn-pill w-full-mobile"
            >
              + {t('addStudent')}
            </button>
          </div>
        </div>

        {showBulkAdd && (
          <div className="card" style={{ marginBottom: '1rem' }}>
            <h3>{t('addStudent')} (Bulk)</h3>
              <p className="text-muted" style={{ fontSize: '0.9em', marginBottom: '0.5rem' }}>
              {t('enterOneNamePerLine')}
            </p>
            <textarea
              value={bulkInput}
              onChange={(e) => setBulkInput(e.target.value)}
              placeholder="허용빈&#10;김민수&#10;박지원&#10;이서현"
              rows={6}
              className="textarea"
            />
            <div className="flex gap-2 mt-2 stack-mobile">
              <button
                onClick={handleBulkAdd}
                disabled={saving || !bulkInput.trim()}
                className="btn-soft-success btn-pill w-full-mobile"
              >
                {saving ? t('adding') : t('addAll')}
              </button>
              <button
                onClick={() => setShowBulkAdd(false)}
                className="btn-secondary btn-pill w-full-mobile"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {showForm && (
          <div className="card" style={{ marginBottom: '1rem' }}>
            <h3>{editingStudent ? t('editStudent') : t('addStudent')}</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem' }}>
                  {t('studentName')}:
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="input"
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    checked={formData.active}
                    onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  />
                  {t('activeStudents')}
                </label>
              </div>

              <div className="flex gap-2 stack-mobile">
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-soft-primary btn-pill w-full-mobile"
                >
                  {saving ? t('saving') : (editingStudent ? t('save') : t('add'))}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="btn-secondary btn-pill w-full-mobile"
                >
                  {t('cancel')}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Active Students */}
        <h3 className="text-success title-tight">{t('activeStudents')} ({activeStudents.length})</h3>
        <div className="grid gap-2" style={{ marginBottom: '2rem' }}>
          {activeStudents.map(student => (
            <div
              key={student.id}
              className="bg-white border rounded p-3 flex justify-between items-center flex-col-mobile card-hover"
            >
              <span className="font-semibold text-center-mobile mb-2">{student.name}</span>
              <div className="flex gap-2 stack-mobile w-full-mobile">
                <button
                  onClick={() => handleEdit(student)}
                  className="btn-soft-warning btn-pill btn-icon w-full-mobile"
                >
                  ✏️ <span className="hidden-mobile">{t('edit')}</span>
                </button>
                <button
                  onClick={() => handleToggleActive(student)}
                  className="btn-secondary btn-pill btn-icon w-full-mobile"
                >
                  ❌ <span className="hidden-mobile">{t('deactivate')}</span>
                </button>
                <button
                  onClick={() => handleDelete(student.id, student.name)}
                  className="btn-soft-error btn-pill btn-icon w-full-mobile"
                >
                  🗑️ <span className="hidden-mobile">{t('delete')}</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Inactive Students */}
        {inactiveStudents.length > 0 && (
          <>
            <h3 className="text-error title-tight">{t('inactiveStudents')} ({inactiveStudents.length})</h3>
            <div className="grid gap-2">
              {inactiveStudents.map(student => (
                <div
                  key={student.id}
                  className="bg-gray-50 border rounded p-3 flex justify-between items-center flex-col-mobile card-hover"
                  style={{ opacity: 0.8 }}
                >
                  <span className="text-center-mobile mb-2" style={{ textDecoration: 'line-through' }}>{student.name}</span>
                  <div className="flex gap-2 stack-mobile w-full-mobile">
                    <button
                      onClick={() => handleToggleActive(student)}
                      className="btn-soft-success btn-pill btn-icon w-full-mobile"
                    >
                      ✅ <span className="hidden-mobile">{t('activate')}</span>
                    </button>
                    <button
                      onClick={() => handleDelete(student.id, student.name)}
                      className="btn-soft-error btn-pill btn-icon w-full-mobile"
                    >
                      🗑️ <span className="hidden-mobile">{t('delete')}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {students.length === 0 && (
          <p className="text-muted">{t('noStudents')}</p>
        )}
      </div>
    </div>
  );
}

export default StudentManagement;
