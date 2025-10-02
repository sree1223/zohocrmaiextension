import React, { useState, useMemo, useEffect } from 'react';
import './CreatedLeadsTable.css';

const CreatedLeadsTable = ({ createdLeads, createdLeadsCount, onDeleteLead, onOpenInCRM }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [expandedRow, setExpandedRow] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: 'createdAt', direction: 'desc' });

  // Filter leads based on search term
  const filteredLeads = useMemo(() => {
    if (!searchTerm.trim()) return createdLeads;
    
    const searchLower = searchTerm.toLowerCase();
    return createdLeads.filter(lead => 
      (lead.companyName?.toLowerCase().includes(searchLower)) ||
      (lead.contactName?.toLowerCase().includes(searchLower)) ||
      (lead.email?.toLowerCase().includes(searchLower)) ||
      (lead.phone?.toLowerCase().includes(searchLower)) ||
      (lead.zohoCrmId?.toLowerCase().includes(searchLower))
    );
  }, [createdLeads, searchTerm]);

  // Sort leads
  const sortedLeads = useMemo(() => {
    const sorted = [...filteredLeads];
    if (sortConfig.key) {
      sorted.sort((a, b) => {
        let aVal = a[sortConfig.key] || '';
        let bVal = b[sortConfig.key] || '';
        
        // Special handling for dates
        if (sortConfig.key === 'createdAt') {
          aVal = new Date(aVal).getTime();
          bVal = new Date(bVal).getTime();
        }
        
        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return sorted;
  }, [filteredLeads, sortConfig]);

  // Paginate leads
  const paginatedLeads = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedLeads.slice(start, start + pageSize);
  }, [sortedLeads, currentPage, pageSize]);

  // Reset page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handlePageChange = (page) => {
    const totalPages = Math.ceil(sortedLeads.length / pageSize);
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return ' ↕';
    return sortConfig.direction === 'asc' ? ' ↑' : ' ↓';
  };

  const truncateText = (text, maxLength = 50) => {
    if (!text) return '-';
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (!createdLeads || createdLeads.length === 0) {
    return (
      <div className="created-leads-container">
        <div className="no-selection">
          <p>No leads created yet</p>
          <p style={{ fontSize: '0.9rem', color: 'var(--gray-500)' }}>
            Use the "Create Selected" button to add leads to Zoho CRM
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="created-leads-wrapper">
      {/* Search and Controls */}
      <div className="created-controls">
        <div className="created-header">
          <h2>Created Leads ({createdLeadsCount})</h2>
        </div>
        
        <div className="table-controls">
          <div className="search-box">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search created leads..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            {searchTerm && (
              <button 
                className="clear-search"
                onClick={() => setSearchTerm('')}
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>
          
          <div className="table-info">
            <span className="results-count">
              {filteredLeads.length} lead{filteredLeads.length !== 1 ? 's' : ''} 
              {searchTerm && ` (filtered from ${createdLeads.length})`}
            </span>
            <select 
              className="page-size-select"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
            >
              <option value="10">10 per page</option>
              <option value="25">25 per page</option>
              <option value="50">50 per page</option>
              <option value="100">100 per page</option>
            </select>
          </div>
        </div>
      </div>

      {/* Compact Table */}
      <div className="created-table-container">
        <table className="created-table compact">
          <thead>
            <tr>
              <th onClick={() => handleSort('companyName')} className="sortable">
                Company {getSortIcon('companyName')}
              </th>
              <th onClick={() => handleSort('contactName')} className="sortable">
                Contact {getSortIcon('contactName')}
              </th>
              <th onClick={() => handleSort('email')} className="sortable">
                Email {getSortIcon('email')}
              </th>
              <th onClick={() => handleSort('phone')} className="sortable">
                Phone {getSortIcon('phone')}
              </th>
              <th>CRM ID</th>
              <th onClick={() => handleSort('createdAt')} className="sortable">
                Created {getSortIcon('createdAt')}
              </th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedLeads.length === 0 ? (
              <tr>
                <td colSpan="8" className="no-results">
                  {searchTerm ? `No leads found matching "${searchTerm}"` : 'No leads available'}
                </td>
              </tr>
            ) : (
              paginatedLeads.map(lead => (
                <>
                  <tr 
                    key={lead.id}
                    className={expandedRow === lead.id ? 'expanded' : ''}
                    onClick={() => setExpandedRow(expandedRow === lead.id ? null : lead.id)}
                  >
                    <td title={lead.companyName}>
                      <div className="company-name-compact">
                        {truncateText(lead.companyName || 'N/A', 30)}
                      </div>
                    </td>
                    <td title={lead.contactName}>
                      {truncateText(lead.contactName, 25)}
                    </td>
                    <td title={lead.email} className="email-cell">
                      {lead.email ? (
                        <a href={`mailto:${lead.email}`} onClick={(e) => e.stopPropagation()}>
                          {truncateText(lead.email, 25)}
                        </a>
                      ) : '-'}
                    </td>
                    <td>{lead.phone || '-'}</td>
                    <td className="crm-id-cell" title={lead.zohoCrmId}>
                      {lead.zohoCrmId ? truncateText(lead.zohoCrmId, 20) : '-'}
                    </td>
                    <td>{formatDate(lead.createdAt)}</td>
                    <td>
                      <span className="status-badge success">
                        {lead.status || 'Created'}
                      </span>
                    </td>
                    <td className="actions-cell" onClick={(e) => e.stopPropagation()}>
                      <button 
                        className="action-btn view"
                        onClick={() => setExpandedRow(expandedRow === lead.id ? null : lead.id)}
                        title="View details"
                      >
                        {expandedRow === lead.id ? '▲' : '▼'}
                      </button>
                      <button 
                        className="action-btn crm"
                        onClick={() => onOpenInCRM(lead)}
                        title="Open in Zoho CRM"
                      >
                        🔗
                      </button>
                      <button 
                        className="action-btn delete"
                        onClick={() => {
                          if (window.confirm('Delete this lead from the local list?')) {
                            onDeleteLead(lead.id);
                          }
                        }}
                        title="Delete from list"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                  
                  {expandedRow === lead.id && (
                    <tr className="expanded-details">
                      <td colSpan="8">
                        <div className="details-grid">
                          <div className="detail-section">
                            <h4>Contact Information</h4>
                            {lead.companyName && <p><strong>Company:</strong> {lead.companyName}</p>}
                            {lead.contactName && <p><strong>Contact:</strong> {lead.contactName}</p>}
                            {lead.email && <p><strong>Email:</strong> {lead.email}</p>}
                            {lead.phone && <p><strong>Phone:</strong> {lead.phone}</p>}
                          </div>
                          
                          <div className="detail-section">
                            <h4>CRM Details</h4>
                            {lead.zohoCrmId && <p><strong>Zoho CRM ID:</strong> {lead.zohoCrmId}</p>}
                            {lead.zohoOrgId && <p><strong>Org ID:</strong> {lead.zohoOrgId}</p>}
                            {lead.zohoDomain && <p><strong>Domain:</strong> {lead.zohoDomain}</p>}
                            {lead.createdAt && (
                              <p><strong>Created:</strong> {new Date(lead.createdAt).toLocaleString()}</p>
                            )}
                          </div>
                          
                          {lead.sourceSessionId && (
                            <div className="detail-section">
                              <h4>Source</h4>
                              <p><strong>Session:</strong> {new Date(lead.sourceSessionId).toLocaleString()}</p>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {filteredLeads.length > 0 && (
        <div className="pagination-controls">
          <div className="pagination-info">
            Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, filteredLeads.length)} of {filteredLeads.length}
          </div>
          
          <div className="pagination-buttons">
            <button
              className="page-btn"
              onClick={() => handlePageChange(1)}
              disabled={currentPage === 1}
              title="First page"
            >
              ⟪
            </button>
            <button
              className="page-btn"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              title="Previous page"
            >
              ‹
            </button>
            
            {Array.from({ length: Math.min(5, Math.ceil(filteredLeads.length / pageSize)) }, (_, i) => {
              const totalPages = Math.ceil(filteredLeads.length / pageSize);
              let pageNum;
              
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (currentPage <= 3) {
                pageNum = i + 1;
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = currentPage - 2 + i;
              }
              
              return (
                <button
                  key={pageNum}
                  className={`page-btn ${currentPage === pageNum ? 'active' : ''}`}
                  onClick={() => handlePageChange(pageNum)}
                >
                  {pageNum}
                </button>
              );
            })}
            
            <button
              className="page-btn"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === Math.ceil(filteredLeads.length / pageSize)}
              title="Next page"
            >
              ›
            </button>
            <button
              className="page-btn"
              onClick={() => handlePageChange(Math.ceil(filteredLeads.length / pageSize))}
              disabled={currentPage === Math.ceil(filteredLeads.length / pageSize)}
              title="Last page"
            >
              ⟫
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreatedLeadsTable;
