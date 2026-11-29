import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { getBrowserLocation } from './geolocation.js';
import './style.css';

const api = async (path, options = {}) => {
  const response = await fetch('/api' + path, {
    ...options,
    headers: { 'content-type': 'application/json', ...(options.headers || {}) }
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Request failed');
  return body;
};

function App() {
  const [mode, setMode] = useState('student');
  const [studentNumber, setStudentNumber] = useState('');
  const [token, setToken] = useState('');
  const [location, setLocation] = useState(null);
  const [message, setMessage] = useState('Choose a workspace to get started.');
  const [qr, setQr] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [password, setPassword] = useState('');
  const [teacherToken, setTeacherToken] = useState('');
  const [courseId, setCourseId] = useState('CSE3206');
  const [batch, setBatch] = useState([]);

  const signIn = async event => {
    event.preventDefault();
    try {
      const result = await api('/auth/student/login', {
        method: 'POST',
        body: JSON.stringify({ studentNumber })
      });
      setToken(result.token);
      setMessage('Signed in. Requesting your browser location…');
      const point = await getBrowserLocation();
      setLocation(point);
      setMessage('Location ready. Choose the active session shared by your teacher.');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const submit = async () => {
    try {
      const result = await api('/checkins', {
        method: 'POST',
        headers: { authorization: 'Bearer ' + token },
        body: JSON.stringify({
          token: qr,
          sessionId,
          location,
          deviceFingerprint: navigator.userAgent
        })
      });
      setMessage(result.accepted ? 'Attendance verified successfully.' : result.error);
    } catch (error) {
      setMessage(error.message);
    }
  };

  const teacherLogin = async event => {
    event.preventDefault();
    try {
      const result = await api('/auth/teacher/login', {
        method: 'POST',
        body: JSON.stringify({ institutionalId: teacherId, password })
      });
      setTeacherToken(result.token);
      setTeacherName(result.teacher.name);
      setMessage('Teacher authenticated. Create a session when you are ready.');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const createBatch = async () => {
    try {
      setMessage('Reading your location and creating a 120-second session…');
      const beacon = await getBrowserLocation();
      const session = await api('/sessions', {
        method: 'POST',
        headers: { authorization: 'Bearer ' + teacherToken },
        body: JSON.stringify({
          courseId,
          latitude: beacon.latitude,
          longitude: beacon.longitude,
          geofenceRadiusMeters: 50
        })
      });
      const tokens = await api('/sessions/' + session.id + '/tokens', {
        method: 'POST',
        headers: { authorization: 'Bearer ' + teacherToken }
      });
      setSessionId(session.id);
      setBatch(tokens.tokens);
      setMessage('Session active. Share the session ID and the student’s personal token before it expires.');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const saveReport = () => {
    localStorage.setItem('campusguard-report-' + sessionId, JSON.stringify({
      sessionId,
      batch,
      savedAt: new Date().toISOString()
    }));
    setMessage('Draft session report cached in this browser.');
  };

  const copyText = async text => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Copied to clipboard.');
    } catch {
      setMessage('Clipboard access was blocked. Select and copy the value manually.');
    }
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="CampusGuard home">
          <span className="brand-mark">C</span>
          <span><strong>CampusGuard</strong><small>Dynamic attendance portal</small></span>
        </a>
        <span className="system-status"><i /> Local system ready</span>
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow">SECURE ATTENDANCE</p>
          <h1>Attendance that <em>just works.</em></h1>
          <p className="hero-copy">A simple, verified way to record attendance with identity, location, and device checks.</p>
        </div>
        <div className="hero-check" aria-hidden="true">✓</div>
      </section>

      <nav className="tabs" aria-label="Choose workspace">
        <button className={mode === 'student' ? 'tab selected' : 'tab'} onClick={() => setMode('student')}>Student check-in <small>01</small></button>
        <button className={mode === 'teacher' ? 'tab selected' : 'tab'} onClick={() => setMode('teacher')}>Teacher console <small>02</small></button>
      </nav>

      <div className="notice" role="status" aria-live="polite">{message}</div>

      {mode === 'student' ? (
        !token ? (
          <section className="card auth-card">
            <div className="card-heading"><span className="step-number">01</span><div><h2>Student check-in</h2><p>Sign in to verify your attendance.</p></div></div>
            <form onSubmit={signIn}>
              <label>Student ID<input required value={studentNumber} onChange={event => setStudentNumber(event.target.value)} placeholder="e.g. DEMO001" /></label>
              <button className="primary full">Sign in &amp; enable location <span>→</span></button>
            </form>
            <div className="hint"><span>◎</span><div><strong>Location is required</strong><small>Your location is used only during this verification.</small></div></div>
          </section>
        ) : (
          <section className="card workspace-card">
            <div className="workspace-heading"><div><p className="eyebrow"><i className="status-dot" /> VERIFIED</p><h2>Complete your check-in</h2><p>Enter the session details shared by your teacher.</p></div><span className="user-badge">{studentNumber}</span></div>
            <label>Session ID<input value={sessionId} onChange={event => setSessionId(event.target.value)} placeholder="Paste the active session ID" /></label>
            <label>Personal QR payload<input value={qr} onChange={event => setQr(event.target.value)} placeholder="Paste your personal token" /></label>
            <div className="location-chip"><span>◎</span><div><strong>Location ready</strong><small>{location ? location.latitude.toFixed(5) + ', ' + location.longitude.toFixed(5) + ' · accuracy ' + Math.round(location.accuracy) + ' m' : 'Waiting for browser location'}</small></div></div>
            <p className="fine-print">Verification requires you to be within 50 metres of the teacher’s session location.</p>
            <button className="primary full" disabled={!qr || !location || !sessionId} onClick={submit}>Enter attendance <span>→</span></button>
          </section>
        )
      ) : (
        !teacherToken ? (
          <section className="card auth-card">
            <div className="card-heading"><span className="step-number">02</span><div><h2>Teacher console</h2><p>Manage sessions and review attendance.</p></div></div>
            <form onSubmit={teacherLogin}>
              <label>Institutional ID<input required value={teacherId} onChange={event => setTeacherId(event.target.value)} placeholder="e.g. farjana.parvin" /></label>
              <label>Password<input required type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Your password" /></label>
              <button className="primary full">Open teacher console <span>→</span></button>
            </form>
            <div className="hint"><span>✦</span><div><strong>Demo access</strong><small>farjana.parvin / SecureTake123!</small></div></div>
          </section>
        ) : (
          <section className="card workspace-card">
            <div className="workspace-heading"><div><p className="eyebrow"><i className="status-dot" /> TEACHER MODE</p><h2>Session control room</h2><p>Generate and monitor a secure 120-second session.</p></div><span className="user-badge">{teacherName}<small>Assistant Professor · Department of CSE, RUET</small></span></div>
            <div className="session-create">
              <label>Course ID<input value={courseId} onChange={event => setCourseId(event.target.value)} placeholder="CSE3206" /></label>
              <button className="primary" onClick={createBatch}>Generate new session <span>＋</span></button>
            </div>
            {sessionId && (
              <>
                <div className="session-summary"><div><small>ACTIVE SESSION</small><code>{sessionId}</code></div><button className="secondary" onClick={() => copyText(sessionId)}>Copy session ID</button></div>
                <h3>Personal QR tokens</h3>
                <div className="token-list">
                  {batch.length ? batch.map(item => (
                    <div className="token-row" key={item.studentId}><strong>{item.studentId}</strong><code>{item.token}</code><button className="icon-button" aria-label="Copy token" onClick={() => copyText(item.token)}>Copy</button></div>
                  )) : <p>No students are enrolled in this course yet.</p>}
                </div>
              </>
            )}
            <button className="secondary" disabled={!sessionId} onClick={saveReport}>Cache draft report locally</button>
          </section>
        )
      )}
      <footer>CampusGuard · Location-aware attendance prototype</footer>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
