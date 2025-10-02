// import React, { useState, useEffect } from 'react';
// import { chromeStorage } from '../services/chromeStorage';
// import LeadTable from './components/LeadTable/LeadTable';
// import './Dashboard.css';

// export const Dashboard = () => {
//   const [sessions, setSessions] = useState({});
//   const [selectedSession, setSelectedSession] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);

//   // Track the current session ID
//   const [selectedSessionId, setSelectedSessionId] = useState(null);

//   useEffect(() => {
//     loadSessions();
//   }, []);

//   const loadSessions = async () => {
//     try {
//       setLoading(true);
//       const data = await chromeStorage.getAllSessions();
//       setSessions(data);
      
//       // Select the most recent session if exists
//       const sessionIds = Object.keys(data);
//       if (sessionIds.length > 0) {
//         const mostRecent = sessionIds.reduce((a, b) => {
//           return data[a].timestamp > data[b].timestamp ? a : b;
//         });
//         setSelectedSessionId(mostRecent);
//         setSelectedSession(data[mostRecent]);
//       }
//     } catch (err) {
//       setError(err.message);
//       console.error('Error loading sessions:', err);
//     } finally {
//       setLoading(false);
//     }
//   };

//   if (loading) {
//     return (
//       <div className="dashboard loading">
//         <div className="loader">Loading sessions...</div>
//       </div>
//     );
//   }

//   if (error) {
//     return (
//       <div className="dashboard error">
//         <div className="error-message">
//           Error: {error}
//           <button onClick={loadSessions}>Retry</button>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="dashboard">
//       <header className="dashboard-header">
//         <div className="header-content">
//           <h1>Lead Management Dashboard</h1>
//           <div className="dashboard-stats">
//             <div className="stat-item">
//               <label>Total Sessions</label>
//               <span>{Object.keys(sessions).length}</span>
//             </div>
//             <div className="stat-item">
//               <label>Total Leads</label>
//               <span>
//                 {Object.values(sessions).reduce((total, session) => total + session.leads.length, 0)}
//               </span>
//             </div>
//           </div>
//         </div>
//       </header>

//       <main className="dashboard-content">
//         <aside className="session-list">
//           <h2>Extraction Sessions</h2>
//           {Object.entries(sessions).length === 0 ? (
//             <div className="no-sessions">
//               No lead extraction sessions yet
//             </div>
//           ) : (
//             <ul>
//               {Object.entries(sessions)
//                 .sort(([,a], [,b]) => new Date(b.timestamp) - new Date(a.timestamp))
//                 .map(([sessionId, session]) => (
//                   <li 
//                     key={sessionId}
//                     className={`session-item ${selectedSessionId === sessionId ? 'selected' : ''}`}
//                     onClick={() => {
//                       setSelectedSessionId(sessionId);
//                       setSelectedSession(session);
//                     }}
//                   >
//                     <div className="session-header">
//                       <span className="session-date">
//                         {new Date(session.timestamp).toLocaleDateString()}
//                       </span>
//                       <span className="lead-count">
//                         {session.leads.length} leads
//                       </span>
//                     </div>
//                     <div className="session-source">
//                       {new URL(session.sourceUrl).hostname}
//                     </div>
//                   </li>
//                 ))}
//             </ul>
//           )}
//         </aside>

//         <section className="leads-section">
//           {selectedSession ? (
//             <>
//               <div className="leads-header">
//                 <h2>Leads from {new URL(selectedSession.sourceUrl).hostname}</h2>
//                 <div className="lead-actions">
//                   <button className="btn-primary">
//                     Create Selected ({selectedSession.metadata.selectedCount})
//                   </button>
//                   <button className="btn-secondary">
//                     Enrich Selected
//                   </button>
//                 </div>
//               </div>
              
//               <div className="leads-table">
//                 <LeadTable 
//                   leads={selectedSession.leads}
//                   onUpdate={async (leadId, updates) => {
//                     try {
//                       if (!selectedSessionId) {
//                         throw new Error('No session selected');
//                       }
//                       await chromeStorage.updateLead(selectedSessionId, leadId, updates);
//                       await loadSessions(); // Refresh the data
//                     } catch (err) {
//                       console.error('Error updating lead:', err);
//                       setError(err.message);
//                     }
//                   }}
//                   onSelect={async (selectedIds) => {
//                     try {
//                       if (!selectedSessionId || !selectedSession) {
//                         return;
//                       }

//                       await chromeStorage.updateSession(selectedSessionId, {
//                         ...selectedSession,
//                         metadata: {
//                           ...selectedSession.metadata,
//                           selectedCount: selectedIds.length
//                         }
//                       });
//                       await loadSessions(); // Refresh the data
//                     } catch (err) {
//                       console.error('Error updating selection:', err);
//                       setError(err.message);
//                     }
//                   }}
//                 />
//               </div>
//             </>
//           ) : (
//             <div className="no-selection">
//               Select a session to view leads
//             </div>
//           )}
//         </section>
//       </main>
//     </div>
//   );
// };

// export default Dashboard;
