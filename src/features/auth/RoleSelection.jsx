import React, { useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useLanguage } from '../../contexts/LanguageContext';

function RoleSelection({ user, onRoleSelected }) {
  const [selectedRole, setSelectedRole] = useState('teacher');
  const [teacherName, setTeacherName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { t } = useLanguage();

  const handleRoleSelect = async () => {
    if (!selectedRole) {
      setError(t('roleSelectError'));
      return;
    }

    // Require name for teachers
    if (selectedRole === 'teacher' && !teacherName.trim()) {
      setError(t('pleaseEnterName'));
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Create user profile with role
      const displayName = selectedRole === 'teacher' 
        ? teacherName.trim()
        : (user.displayName || user.email.split('@')[0]);

      await setDoc(doc(db, 'users', user.uid), {
        email: user.email,
        displayName: displayName,
        role: selectedRole,
        createdAt: new Date(),
        active: true
      });

      onRoleSelected(selectedRole);
    } catch (err) {
      console.error('Error setting role:', err);
      setError(t('attendanceUpdateError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: '420px', margin: '2rem auto' }}>
      <h2>{t('welcome')}</h2>
      <p className="text-muted mb-4">
        {user.email}! {t('selectRole')}
      </p>

      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      <div className="mb-4">
        <div 
          onClick={() => setSelectedRole('teacher')}
          className={`card cursor-pointer mb-4 ${selectedRole === 'teacher' ? 'border text-primary' : 'border'}`}
          style={{ padding: '1rem' }}
        >
          <h3 className={`mb-2 font-semibold ${selectedRole === 'teacher' ? 'text-primary' : ''}`}>
            👨‍🏫 {t('teacher')}
          </h3>
          <p className="text-muted text-sm mb-0">
            {t('teacherDesc')}
          </p>
        </div>

        <div className="card mb-4" style={{ padding: '1rem', background: '#f8f9ff', border: '1px solid #e1e8ff' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
            {t('yourName')}:
          </label>
          <input
            type="text"
            value={teacherName}
            onChange={(e) => setTeacherName(e.target.value)}
            placeholder={t('enterYourName')}
            className="input"
            style={{ width: '100%' }}
          />
          <p className="text-muted text-sm mt-2 mb-0">
            {t('nameWillBeDisplayed')}
          </p>
        </div>
      </div>

      <button
        onClick={handleRoleSelect}
        disabled={loading || !teacherName.trim()}
        className={`w-full ${teacherName.trim() ? 'btn-primary' : 'btn-secondary'}`}
      >
        {loading ? t('settingUp') : t('continue')}
      </button>
    </div>
  );
}

export default RoleSelection;
