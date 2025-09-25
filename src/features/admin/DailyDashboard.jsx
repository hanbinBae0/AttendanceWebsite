import { useState, useEffect } from 'react';
import { getDailyDetailedAttendance, getAvailableDates, formatDateId, getTodayId } from '../../firebase/hooks';
import { useLanguage } from '../../contexts/LanguageContext';

function DailyDashboard() {
  const [selectedDateId, setSelectedDateId] = useState(getTodayId());
  const [availableDates, setAvailableDates] = useState([]);
  const [detailedData, setDetailedData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('name'); // name | percDesc | percAsc | sizeDesc
  const [studentFilter, setStudentFilter] = useState('all'); // all | present | absent
  const { t } = useLanguage();

  // Load available dates
  useEffect(() => {
    const loadAvailableDates = async () => {
      try {
        const dates = await getAvailableDates();
        setAvailableDates(dates);
        // If today has no data, default to most recent date with data
        if (dates.length > 0 && !dates.includes(getTodayId())) {
          setSelectedDateId(dates[0]);
        }
      } catch (error) {
        console.error('Error loading available dates:', error);
      }
    };
    loadAvailableDates();
  }, []);

  // Load stats for selected date
  useEffect(() => {
    const loadStats = async () => {
      setLoading(true);
      setError(null);
      try {
        const detailedAttendance = await getDailyDetailedAttendance(selectedDateId);
        setDetailedData(detailedAttendance);
      } catch (error) {
        console.error('Error loading stats:', error);
        setError(t('attendanceUpdateError'));
      } finally {
        setLoading(false);
      }
    };

    if (selectedDateId) {
      loadStats();
    }
  }, [selectedDateId]);

  const handleDateChange = (e) => {
    const selectedDate = e.target.value; // Already in YYYY-MM-DD format
    setSelectedDateId(selectedDate);
    setShowDatePicker(false);
  };

  const navigateDate = (direction) => {
    const currentIndex = availableDates.indexOf(selectedDateId);
    const newIndex = direction === 'prev' ? currentIndex + 1 : currentIndex - 1;
    
    if (newIndex >= 0 && newIndex < availableDates.length) {
      setSelectedDateId(availableDates[newIndex]);
    }
  };

  const goToToday = () => {
    setSelectedDateId(getTodayId());
  };

  const isToday = selectedDateId === getTodayId();
  const totalPresent = detailedData.reduce((sum, classData) => sum + classData.presentCount, 0);
  const totalStudents = detailedData.reduce((sum, classData) => sum + classData.totalCount, 0);
  const overallPercentage = totalStudents > 0 ? Math.round((totalPresent / totalStudents) * 100) : 0;

  // Derived filtering/sorting for class list
  let classList = detailedData;
  if (search.trim()) {
    const term = search.trim().toLowerCase();
    classList = classList.filter(c => c.className.toLowerCase().includes(term));
  }
  // Removed low-only and threshold filtering per request
  if (sortBy === 'percDesc') {
    classList = [...classList].sort((a, b) => b.percentage - a.percentage);
  } else if (sortBy === 'percAsc') {
    classList = [...classList].sort((a, b) => a.percentage - b.percentage);
  } else if (sortBy === 'sizeDesc') {
    classList = [...classList].sort((a, b) => b.totalCount - a.totalCount);
  } else {
    classList = [...classList].sort((a, b) => a.className.localeCompare(b.className));
  }

  if (loading) {
    return <div className="card">{t('loading')}...</div>;
  }

  if (error) {
    return (
      <div className="card">
        <div style={{ color: '#ef4444' }}>{error}</div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="text-left">
        <div className="flex justify-between items-start mb-6 flex-col-mobile gap-4 wrap">
          <div className="text-center-mobile flex-1 min-w-0">
            <h2 className="title-tight" style={{ margin: 0 }}>{t('dailyDashboard')}</h2>
            <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
              <span className="badge badge-soft-primary">{formatDateId(selectedDateId)}</span>
              <span className="badge badge-neutral">{selectedDateId}</span>
              {isToday && (
                <span className="badge badge-success">{t('today').toUpperCase()}</span>
              )}
            </div>
          </div>
          <button
            onClick={() => setShowDatePicker(!showDatePicker)}
            className="btn-soft-primary btn-pill w-full-mobile flex-shrink-0"
            style={{ minWidth: '160px' }}
          >
            📅 {t('selectDate')}
          </button>
        </div>

        {/* Date Navigation */}
        <div className="bg-gray-100 p-4 rounded-lg mb-6 mt-4 border">
          <div className="flex justify-between items-center date-nav-mobile">
            <button
              onClick={() => navigateDate('prev')}
              disabled={availableDates.indexOf(selectedDateId) >= availableDates.length - 1}
              className="btn-primary flex-shrink-0"
              style={{ minWidth: '44px', height: '44px' }}
            >
              ←<span className="hidden-mobile ml-2">{t('previousDay')}</span>
            </button>
            
            <div className="text-center flex-1 mx-4">
              <h3 style={{ margin: '0 0 8px 0', fontSize: '1.25rem', fontWeight: '600' }}>
                {formatDateId(selectedDateId)}
              </h3>
              <div className="text-muted text-sm mb-3">
                {selectedDateId}
              </div>
              {!isToday && (
                <button
                  onClick={goToToday}
                  className="btn-success btn-sm"
                >
                  {t('goToToday')}
                </button>
              )}
            </div>
            
            <button
              onClick={() => navigateDate('next')}
              disabled={availableDates.indexOf(selectedDateId) <= 0}
              className="btn-primary flex-shrink-0"
              style={{ minWidth: '44px', height: '44px' }}
            >
              <span className="hidden-mobile mr-2">{t('nextDay')}</span>→
            </button>
          </div>
        </div>

        {/* Date Picker */}
        {showDatePicker && (
          <div className="card">
            <div className="flex justify-between items-center mb-4 flex-col-mobile">
              <h4>{t('selectDate')}</h4>
              <button 
                onClick={() => setShowDatePicker(false)}
                className="btn-secondary block-mobile w-full-mobile"
              >
                {t('close')}
              </button>
            </div>
            <div className="flex items-center gap-4 mb-4 flex-col-mobile">
              <input
                type="date"
                value={selectedDateId}
                onChange={handleDateChange}
                max={getTodayId()} // Don't allow future dates
                className="input w-full-mobile"
              />
              <span className="text-muted text-center-mobile">{t('selectFromRecent')}</span>
            </div>
            
            <div className="flex gap-2 justify-center w-full" style={{ flexWrap: 'wrap' }}>
              {availableDates.slice(0, 10).map(dateId => (
                <span
                  key={dateId}
                  onClick={() => setSelectedDateId(dateId)}
                  className={`chip ${dateId === selectedDateId ? 'active' : ''}`}
                  role="button"
                  style={{ minWidth: '80px', textAlign: 'center' }}
                >
                  {formatDateId(dateId)}
                </span>
              ))}
            </div>
            
            <button
              onClick={() => setShowDatePicker(false)}
              className="btn-secondary mt-4"
            >
              {t('close')}
            </button>
          </div>
        )}

        {/* Overall Stats */}
        <div className="card mb-6" style={{ background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)', border: '1px solid #bae6fd' }}>
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-primary" style={{ margin: '0 0 8px 0', fontSize: '1.25rem', fontWeight: '600' }}>
                {t('overallAttendance')}
              </h3>
              <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
                {formatDateId(selectedDateId)}
              </p>
            </div>
            <div className="text-right">
              <div style={{ 
                fontSize: '2.5rem', 
                fontWeight: '700', 
                lineHeight: '1',
                color: overallPercentage >= 80 ? '#10b981' : overallPercentage >= 60 ? '#f59e0b' : '#ef4444'
              }}>
                {overallPercentage}%
              </div>
              <div className="text-muted" style={{ fontSize: '0.9rem', marginTop: '4px' }}>
                {totalPresent} / {totalStudents} {t('present')}
              </div>
            </div>
          </div>
        </div>

        {/* Class Breakdown */}
        <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.5rem', fontWeight: '600' }}>{t('classBreakdown')}</h3>
        
        {/* Filters / Tools */}
        <div className="card" style={{ padding: '12px 16px', marginTop: '-4px' }}>
          <div className="flex items-center gap-2 flex-col-mobile">
            <div className="flex gap-2 flex-1 w-full-mobile">
              <input
                className="input"
                placeholder={`${t('searchClasses')}...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select className="select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="name">{t('sortNameAZ')}</option>
                <option value="percDesc">{t('sortAttendanceHighLow')}</option>
                <option value="percAsc">{t('sortAttendanceLowHigh')}</option>
                <option value="sizeDesc">{t('sortSizeStudents')}</option>
              </select>
            </div>
            <div className="flex items-center gap-2 w-full-mobile" style={{ flexWrap: 'wrap' }}>
              <div className="flex items-center gap-2">
                <span className="text-muted text-sm">{t('show')}:</span>
                {[
                  { key: 'all', label: t('all') || 'All' },
                  { key: 'present', label: t('presentOnly') },
                  { key: 'absent', label: t('absentOnly') }
                ].map(opt => (
                  <span
                    key={opt.key}
                    className={`chip ${studentFilter === opt.key ? 'active' : ''}`}
                    role="button"
                    onClick={() => setStudentFilter(opt.key)}
                  >
                    {opt.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
        {classList.length === 0 ? (
          <div className="card text-center">
            <p className="text-muted" style={{ margin: 0 }}>
              {availableDates.length === 0 
                ? t('noData')
                : t('noDataForDate')
              }
            </p>
            {availableDates.length > 0 && !isToday && (
              <button
                onClick={goToToday}
                className="btn-success mt-4"
              >
                {t('goToToday')}
              </button>
            )}
          </div>
        ) : (
          // Detailed view with individual students
          <div className="grid gap-4">
            {classList.map(classData => (
              <div key={classData.classId} className="card card-hover" style={{ border: '1px solid #e5e7eb', borderRadius: '12px' }}>
                <div className="flex justify-between items-start mb-4 pb-3" style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <div>
                    <h4 style={{ margin: '0 0 4px 0', fontSize: '1.25rem', fontWeight: '600', color: '#1f2937' }}>
                      👥 {classData.className}
                    </h4>
                    <div className="text-muted" style={{ fontSize: '0.875rem' }}>
                      {classData.totalCount} {classData.totalCount === 1 ? t('student') : t('students')}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`badge ${classData.percentage >= 80 ? 'badge-success' : classData.percentage >= 60 ? 'badge-warning' : 'badge-error'}`}>
                      {classData.percentage}%
                    </span>
                    <div className="text-muted subtitle" style={{ marginTop: '6px' }}>
                      ✅ {classData.presentCount} / {classData.totalCount}
                    </div>
                  </div>
                </div>
                {/* Progress bar */}
                <div className="mb-4">
                  <div className="progress">
                    <div
                      className={`progress-bar ${classData.percentage >= 80 ? 'success' : classData.percentage >= 60 ? 'warning' : 'error'}`}
                      style={{ width: `${classData.percentage}%` }}
                    />
                  </div>
                </div>
                
                <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
                  {classData.students
                    .filter(student => studentFilter === 'all' ? true : studentFilter === 'present' ? student.isPresent : !student.isPresent)
                    .map(student => (
                    <div
                      key={student.id}
                      className={`border rounded-lg flex items-center transition-all duration-200 ${
                        student.isPresent 
                          ? 'bg-green-50 border-green-200 hover:bg-green-100' 
                          : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                      }`}
                      style={{ 
                        minHeight: '56px',
                        padding: '12px 16px'
                      }}
                    >
                      <div 
                        className={`w-4 h-4 rounded-full flex-shrink-0 ${
                          student.isPresent ? 'bg-green-500' : 'bg-gray-400'
                        }`}
                        style={{ 
                          boxShadow: student.isPresent ? '0 2px 4px rgba(16, 185, 129, 0.3)' : 'none',
                          marginRight: '12px'
                        }}
                      ></div>
                      <span 
                        className={`flex-1 ${
                          student.isPresent ? 'font-medium text-green-800' : 'text-gray-600'
                        }`}
                        style={{ fontSize: '0.9rem', lineHeight: '1.4' }}
                      >
                        {student.name}
                      </span>
                      {student.isPresent && (
                        <div className="text-green-600 flex-shrink-0" style={{ 
                          fontSize: '1.1rem',
                          marginLeft: '8px',
                          paddingRight: '4px',
                          width: '20px',
                          textAlign: 'center'
                        }}>
                          ✓
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {classData.students.filter(s => studentFilter === 'all' ? true : studentFilter === 'present' ? s.isPresent : !s.isPresent).length === 0 && (
                  <div className="text-muted text-center py-6" style={{ fontSize: '0.9rem' }}>
                    {t('noStudentsMatchFilter')}
                  </div>
                )}
                
                {classData.students.length === 0 && (
                  <div className="text-muted text-center py-8" style={{ fontSize: '0.9rem' }}>
                    📚 {t('noStudents')}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}

export default DailyDashboard;
