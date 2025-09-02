import React, { useState } from 'react';
import { doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useClasses, useTeachers } from '../../firebase/hooks';
import { useLanguage } from '../../contexts/LanguageContext';

function ClassManagement({ onManageStudents, onManageTeachers }) {
  const { classes, loading } = useClasses();
  const { teachers } = useTeachers();
  const { t } = useLanguage();
  const [showForm, setShowForm] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    teacherIds: []
  });
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('nameAsc'); // nameAsc | nameDesc | sizeDesc

  const resetForm = () => {
    setFormData({ name: '', teacherIds: [] });
    setEditingClass(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setSaving(true);
    try {
      const classId = editingClass?.id || formData.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const classRef = doc(db, 'classes', classId);
      
      const classData = {
        name: formData.name,
        teacherIds: formData.teacherIds,
        active: true,
        updatedAt: new Date()
      };

      if (editingClass) {
        await updateDoc(classRef, classData);
      } else {
        await setDoc(classRef, {
          ...classData,
          createdAt: new Date()
        });
      }

      resetForm();
    } catch (error) {
      console.error('Error saving class:', error);
      alert('Error saving class: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (cls) => {
    setFormData({
      name: cls.name,
      teacherIds: cls.teacherIds || []
    });
    setEditingClass(cls);
    setShowForm(true);
  };

  const handleDelete = async (classId, className) => {
    if (!confirm(t('deleteClassConfirm') + ` "${className}"?`)) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'classes', classId));
    } catch (error) {
      console.error('Error deleting class:', error);
      alert('Error deleting class: ' + error.message);
    }
  };

  const getTeacherNames = (teacherIds) => {
    if (!teacherIds || teacherIds.length === 0) return t('noTeachers');
    return teacherIds.map(id => {
      const teacher = teachers.find(t => t.id === id);
      return teacher ? (teacher.displayName || teacher.email.split('@')[0]) : (t('unknown') || 'Unknown');
    }).join(', ');
  };

  // Derived list for UI (no data changes)
  const classList = (() => {
    let list = classes;
    if (search.trim()) {
      const term = search.trim().toLowerCase();
      list = list.filter(c => (c.name || '').toLowerCase().includes(term));
    }
    if (sortBy === 'sizeDesc') {
      list = [...list].sort((a, b) => (b.teacherIds?.length || 0) - (a.teacherIds?.length || 0));
    } else if (sortBy === 'nameDesc') {
      list = [...list].sort((a, b) => (b.name || '').localeCompare(a.name || ''));
    } else {
      list = [...list].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }
    return list;
  })();

  if (loading) {
    return <div className="card">{t('loading')}...</div>;
  }

  return (
    <div className="card">
      <div style={{ textAlign: 'left' }}>
        <div className="flex justify-between items-start mb-4 flex-col-mobile gap-3 wrap">
          <div className="text-center-mobile">
            <h2 className="title-tight">{t('manageClasses')}</h2>
            <div className="subtitle">
              <span className="badge badge-soft-primary" style={{ marginRight: '8px' }}>{classes.length} {t('classes') || 'classes'}</span>
              <span className="badge badge-soft-success">{teachers.length} {t('teachers')}</span>
            </div>
          </div>
          <div className="flex gap-2 w-full-mobile" style={{ justifyContent: 'flex-end' }}>
            <button
              onClick={() => setShowForm(true)}
              className="btn-soft-success btn-pill w-full-mobile"
            >
              + {t('createClass')}
            </button>
          </div>
        </div>

        {/* Tools */}
        <div className="card" style={{ padding: '12px 16px' }}>
          <div className="flex gap-2 flex-col-mobile wrap">
            <input
              className="input w-full-mobile"
              placeholder={t('search') || 'Search classes...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search classes"
            />
            <select className="select w-full-mobile" value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort classes">
              <option value="nameAsc">{t('sortBy')}: {t('name')} ↑</option>
              <option value="nameDesc">{t('sortBy')}: {t('name')} ↓</option>
              <option value="sizeDesc">{t('sortBy')}: {t('teachers')} ↓</option>
            </select>
          </div>
        </div>

        {showForm && (
          <div className="card" style={{ marginBottom: '1rem' }}>
            <h3>{editingClass ? t('editClass') : t('createClass')}</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem' }}>
                  {t('className')}:
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="input"
                />
              </div>

              <div className="flex gap-2 stack-mobile">
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary w-full-mobile"
                >
                  {saving ? t('saving') : (editingClass ? t('save') : t('add'))}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="btn-secondary w-full-mobile"
                >
                  {t('cancel')}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="grid gap-2">
          {classList.map(cls => (
            <div
              key={cls.id}
              className="bg-white border rounded p-4 flex justify-between items-center flex-col-mobile card-hover"
            >
              <div className="text-center-mobile mb-2">
                <div className="font-semibold text-lg title-tight">{cls.name}</div>
                <div className="text-muted text-sm">
                  <span className="badge badge-soft-success" style={{ marginRight: '8px' }}>
                    {(cls.teacherIds || []).length} {t('teachers')}
                  </span>
                  <span>{getTeacherNames(cls.teacherIds)}</span>
                </div>
              </div>
              <div className="flex gap-2 stack-mobile w-full-mobile" style={{ justifyContent: 'flex-end' }}>
                <button
                  onClick={() => onManageStudents && onManageStudents(cls)}
                  className="btn-soft-primary btn-pill btn-icon w-full-mobile"
                >
                  👥 <span className="hidden-mobile">{t('students')}</span>
                </button>
                <button
                  onClick={() => onManageTeachers && onManageTeachers(cls)}
                  className="btn-soft-success btn-pill btn-icon w-full-mobile"
                >
                  👨‍🏫 <span className="hidden-mobile">{t('teachers')}</span>
                </button>
                <button
                  onClick={() => handleEdit(cls)}
                  className="btn-soft-warning btn-pill btn-icon w-full-mobile"
                >
                  ✏️ <span className="hidden-mobile">{t('edit')}</span>
                </button>
                <button
                  onClick={() => handleDelete(cls.id, cls.name)}
                  className="btn-soft-error btn-pill btn-icon w-full-mobile"
                >
                  🗑️ <span className="hidden-mobile">{t('delete')}</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {classList.length === 0 && (
          <p className="text-muted">{t('noClassesFound')}</p>
        )}
      </div>
    </div>
  );
}

export default ClassManagement;
