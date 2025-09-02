import React, { useState } from 'react';
import { useCallable } from '../../firebase/hooks';

function DemoSetup() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const { call } = useCallable('initDemoData');

  const handleInitDemo = async () => {
    setLoading(true);
    try {
      const response = await call({});
      setResult(response);
    } catch (error) {
      setResult({ error: error.message });
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <div className="card" style={{ maxWidth: '500px', margin: '2rem auto' }}>
        <h3>Demo Setup Complete! 🎉</h3>
        {result.error ? (
          <div style={{ color: '#ef4444' }}>
            Error: {result.error}
          </div>
        ) : (
          <div>
            <p style={{ color: '#22c55e', marginBottom: '1rem' }}>
              {result.message}
            </p>
            <div style={{ 
              background: '#1a1a1a', 
              padding: '1rem', 
              borderRadius: '6px',
              marginBottom: '1rem'
            }}>
              <h4>Demo Accounts Created:</h4>
              {result.users?.map(user => (
                <div key={user.email} style={{ marginBottom: '0.5rem' }}>
                  <strong>{user.email}</strong> ({user.role}) - password: <code>password</code>
                </div>
              ))}
            </div>
            <p style={{ color: '#888', fontSize: '0.9em' }}>
              You can now sign out and sign in with these demo accounts to test the app!
            </p>
          </div>
        )}
        <button onClick={() => setResult(null)}>
          Run Setup Again
        </button>
      </div>
    );
  }

  return (
    <div className="card" style={{ maxWidth: '500px', margin: '2rem auto' }}>
      <h3>Initialize Demo Data</h3>
      <p style={{ color: '#888', marginBottom: '2rem' }}>
        This will create sample classes, students, and demo user accounts for testing the app.
      </p>
      
      <div style={{ 
        background: '#2a1a1a', 
        padding: '1rem', 
        borderRadius: '6px',
        marginBottom: '2rem',
        border: '1px solid #fbbf24'
      }}>
        <strong style={{ color: '#fbbf24' }}>⚠️ Demo Accounts:</strong>
        <br />
        • teacher@demo.com / password (Teacher)
        <br />
        • admin@demo.com / password (Admin)
      </div>

      <button 
        onClick={handleInitDemo}
        disabled={loading}
        style={{
          width: '100%',
          padding: '0.75rem',
          background: '#22c55e',
          color: 'white',
          border: 'none',
          borderRadius: '6px',
          fontSize: '1rem',
          cursor: loading ? 'not-allowed' : 'pointer',
          opacity: loading ? 0.7 : 1
        }}
      >
        {loading ? 'Setting up demo...' : 'Initialize Demo Data'}
      </button>
    </div>
  );
}

export default DemoSetup;