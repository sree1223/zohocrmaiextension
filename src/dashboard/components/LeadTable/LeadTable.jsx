import React, { useState, useMemo } from 'react';

export const LeadTable = ({ leads, onUpdate, onSelect, onDelete }) => {
  const [selectedLeads, setSelectedLeads] = useState(new Set());
  const [sortConfig, setSortConfig] = useState({
    key: 'companyName',
    direction: 'asc'
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [expandedRow, setExpandedRow] = useState(null);

  // Format and validate leads data
  const formattedLeads = leads.map((lead, index) => ({
    id: lead.id || `lead-${index}-${Date.now()}`,
    companyName: lead.company || lead.companyName || 'Unknown Company',
    contactName: lead.name || lead.contactName || 'Unknown Contact',
    title: lead.position || lead.title || '',
    email: lead.email || '',
    phone: lead.phone || '',
    industry: lead.industry || '',
    location: lead.location || '',
    website: lead.website || '',
    linkedin: lead.linkedin || '',
    description: lead.description || '',
    size: lead.size || '',
    products: lead.products || '',
    technologies: lead.technologies || '',
    needs: lead.needs || '',
    source: lead.source || '',
    confidence: lead.confidence || 0,
    status: lead.status || 'pending',
    enriched: lead.enriched || false,
    // Additional fields from enriched data if available
    companyProfile: lead.companyProfile || {},
    marketPosition: lead.marketPosition || {},
    businessIntelligence: lead.businessIntelligence || {},
    salesIntelligence: lead.salesIntelligence || {}
  }));

  // Search and filter
  const filteredLeads = useMemo(() => {
    if (!searchTerm) return formattedLeads;
    
    const search = searchTerm.toLowerCase();
    return formattedLeads.filter(lead => 
      lead.companyName?.toLowerCase().includes(search) ||
      lead.contactName?.toLowerCase().includes(search) ||
      lead.email?.toLowerCase().includes(search) ||
      lead.phone?.toLowerCase().includes(search) ||
      lead.title?.toLowerCase().includes(search) ||
      lead.industry?.toLowerCase().includes(search) ||
      lead.location?.toLowerCase().includes(search)
    );
  }, [formattedLeads, searchTerm]);

  // Sort leads
  const sortedLeads = useMemo(() => {
    return [...filteredLeads].sort((a, b) => {
      if (!a[sortConfig.key]) return 1;
      if (!b[sortConfig.key]) return -1;
      
      if (typeof a[sortConfig.key] === 'string') {
        return sortConfig.direction === 'asc' 
          ? a[sortConfig.key].localeCompare(b[sortConfig.key])
          : b[sortConfig.key].localeCompare(a[sortConfig.key]);
      }
      
      return sortConfig.direction === 'asc'
        ? a[sortConfig.key] - b[sortConfig.key]
        : b[sortConfig.key] - a[sortConfig.key];
    });
  }, [filteredLeads, sortConfig]);

  // Pagination
  const totalPages = Math.ceil(sortedLeads.length / pageSize);
  const paginatedLeads = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedLeads.slice(start, start + pageSize);
  }, [sortedLeads, currentPage, pageSize]);

  // Reset to page 1 when search changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const handleSort = (key) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleSelectAll = (checked) => {
    if (checked) {
      const allIds = formattedLeads.map(lead => lead.id);
      setSelectedLeads(new Set(allIds));
      onSelect?.(allIds);
    } else {
      setSelectedLeads(new Set());
      onSelect?.([]);
    }
  };

  const handleSelectLead = (leadId, checked) => {
    setSelectedLeads(current => {
      const newSelection = new Set(current);
      if (checked) {
        newSelection.add(leadId);
      } else {
        newSelection.delete(leadId);
      }
      onSelect?.(Array.from(newSelection));
      return newSelection;
    });
  };

  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return '↕️';
    return sortConfig.direction === 'asc' ? '↑' : '↓';
  };

  const truncateText = (text, maxLength = 50) => {
    if (!text) return '-';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  const handlePageChange = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  return (
    <div className="space-y-2">
      {/* Search and Controls */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="relative flex-1">
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
          <input
            type="text"
            placeholder="Search leads by name, company, email, phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-8 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          {searchTerm && (
            <button 
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              onClick={() => setSearchTerm('')}
              title="Clear search"
            >
              ✕
            </button>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-600 whitespace-nowrap">
            {filteredLeads.length} lead{filteredLeads.length !== 1 ? 's' : ''} 
            {searchTerm && ` (of ${formattedLeads.length})`}
          </span>
          <select 
            className="text-xs border border-gray-300 rounded px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
          >
            <option value="10">10</option>
            <option value="25">25</option>
            <option value="50">50</option>
            <option value="100">100</option>
          </select>
        </div>
      </div>

      {/* Compact Table */}
      <div className="overflow-x-auto border border-gray-200 rounded">
        <table className="w-full text-xs">
          <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
            <tr>
              <th className="px-2 py-1.5 text-left w-8">
                <input
                  type="checkbox"
                  className="rounded border-gray-300"
                  onChange={(e) => { e.stopPropagation(); handleSelectAll(e.target.checked)}}
                  checked={selectedLeads.size === formattedLeads.length && formattedLeads.length > 0}
                  ref={(el) => {
                    if (el) {
                      el.indeterminate = selectedLeads.size > 0 && selectedLeads.size < formattedLeads.length;
                    }
                  }}
                />
              </th>
              <th onClick={() => handleSort('companyName')} className="px-2 py-1.5 text-left font-semibold text-gray-700 cursor-pointer hover:bg-gray-100">
                Company {getSortIcon('companyName')}
              </th>
              <th onClick={() => handleSort('contactName')} className="px-2 py-1.5 text-left font-semibold text-gray-700 cursor-pointer hover:bg-gray-100">
                Contact {getSortIcon('contactName')}
              </th>
              <th onClick={() => handleSort('email')} className="px-2 py-1.5 text-left font-semibold text-gray-700 cursor-pointer hover:bg-gray-100">
                Email {getSortIcon('email')}
              </th>
              <th onClick={() => handleSort('phone')} className="px-2 py-1.5 text-left font-semibold text-gray-700 cursor-pointer hover:bg-gray-100">
                Phone {getSortIcon('phone')}
              </th>
              <th onClick={() => handleSort('industry')} className="px-2 py-1.5 text-left font-semibold text-gray-700 cursor-pointer hover:bg-gray-100">
                Industry {getSortIcon('industry')}
              </th>
              <th onClick={() => handleSort('location')} className="px-2 py-1.5 text-left font-semibold text-gray-700 cursor-pointer hover:bg-gray-100">
                Location {getSortIcon('location')}
              </th>
              <th onClick={() => handleSort('confidence')} className="px-2 py-1.5 text-left font-semibold text-gray-700 cursor-pointer hover:bg-gray-100">
                Quality {getSortIcon('confidence')}
              </th>
              <th className="px-2 py-1.5 text-left font-semibold text-gray-700">Status</th>
              <th className="px-2 py-1.5 text-left font-semibold text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {paginatedLeads.length === 0 ? (
              <tr>
                <td colSpan="10" className="px-4 py-8 text-center text-xs text-gray-500">
                  {searchTerm ? `No leads found matching "${searchTerm}"` : 'No leads available'}
                </td>
              </tr>
            ) : (
              paginatedLeads.map(lead => (
                <>
                  <tr 
                    key={lead.id}
                    className={`hover:bg-gray-50 cursor-pointer transition-colors ${selectedLeads.has(lead.id) ? 'bg-primary-50' : ''} ${expandedRow === lead.id ? 'bg-gray-50' : ''}`}
                    onClick={() => setExpandedRow(expandedRow === lead.id ? null : lead.id)}
                  >
                    <td className="px-2 py-1.5" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        className="rounded border-gray-300"
                        checked={selectedLeads.has(lead.id)}
                        onChange={(e) => handleSelectLead(lead.id, e.target.checked)}
                      />
                    </td>
                    <td title={lead.companyName} className="px-2 py-1.5">
                      <div className="font-medium text-gray-900">{truncateText(lead.companyName, 30)}</div>
                    </td>
                    <td title={lead.contactName} className="px-2 py-1.5">
                      <div className="font-medium text-gray-900">{truncateText(lead.contactName, 25)}</div>
                      {lead.title && <div className="text-xxs text-gray-500">{truncateText(lead.title, 25)}</div>}
                    </td>
                    <td title={lead.email} className="px-2 py-1.5">
                      {lead.email ? (
                        <a href={`mailto:${lead.email}`} className="text-primary-600 hover:underline" onClick={(e) => e.stopPropagation()}>
                          {truncateText(lead.email, 25)}
                        </a>
                      ) : <span className="text-gray-400">-</span>}
                    </td>
                    <td className="px-2 py-1.5 text-gray-700">{lead.phone || <span className="text-gray-400">-</span>}</td>
                    <td title={lead.industry} className="px-2 py-1.5 text-gray-700">{truncateText(lead.industry, 20)}</td>
                    <td title={lead.location} className="px-2 py-1.5 text-gray-700">{truncateText(lead.location, 20)}</td>
                    <td className="px-2 py-1.5">
                      <div className="flex items-center gap-1">
                        <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-success-500 transition-all"
                            style={{ width: `${lead.confidence * 100}%` }}
                          />
                        </div>
                        <span className="text-xxs text-gray-600 w-8 text-right">{Math.round(lead.confidence * 100)}%</span>
                      </div>
                    </td>
                    <td className="px-2 py-1.5">
                      <span 
                        className={`inline-block px-2 py-0.5 text-xxs font-medium rounded-full ${
                          lead.status === 'pending' ? 'bg-warning-100 text-warning-700' : 
                          lead.status === 'ignored' ? 'bg-gray-100 text-gray-700' : 
                          'bg-success-100 text-success-700'
                        }`}
                      >
                        {lead.status}
                      </span>
                    </td>
                    <td className="px-2 py-1.5" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        <button 
                          className="px-1.5 py-0.5 text-xxs text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded"
                          onClick={() => setExpandedRow(expandedRow === lead.id ? null : lead.id)}
                          title="View details"
                        >
                          {expandedRow === lead.id ? '▲' : '▼'}
                        </button>
                        <button 
                          className="px-1.5 py-0.5 text-xxs text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded disabled:opacity-50"
                          onClick={() => onUpdate(lead.id, { status: 'ignored' })}
                          disabled={lead.status === 'ignored'}
                          title="Ignore lead"
                        >
                          ✕
                        </button>
                        {onDelete && (
                          <button 
                            className="px-1.5 py-0.5 text-xxs text-danger-600 hover:text-danger-900 hover:bg-danger-50 rounded"
                            onClick={() => {
                              if (window.confirm('Delete this lead?')) {
                                onDelete(lead.id);
                              }
                            }}
                            title="Delete lead"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {expandedRow === lead.id && (
                    <tr className="bg-gray-50">
                      <td colSpan="10" className="px-4 py-3">
                        <div className="grid grid-cols-3 gap-3">
                          <div className="space-y-2">
                            <h4 className="text-xs font-semibold text-gray-900 mb-1.5">Company Information</h4>
                            {lead.website && (
                              <p className="text-xs text-gray-700">
                                <span className="font-medium">Website:</span>{' '}
                                <a href={lead.website} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">
                                  {lead.website}
                                </a>
                              </p>
                            )}
                            {lead.linkedin && (
                              <p className="text-xs text-gray-700">
                                <span className="font-medium">LinkedIn:</span>{' '}
                                <a href={lead.linkedin} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">
                                  {lead.linkedin}
                                </a>
                              </p>
                            )}
                            {lead.size && <p className="text-xs text-gray-700"><span className="font-medium">Size:</span> {lead.size}</p>}
                            {lead.description && <p className="text-xs text-gray-700"><span className="font-medium">Description:</span> {lead.description}</p>}
                          </div>
                          
                          {(lead.products || lead.technologies || lead.needs) && (
                            <div className="space-y-2">
                              <h4 className="text-xs font-semibold text-gray-900 mb-1.5">Business Details</h4>
                              {lead.products && <p className="text-xs text-gray-700"><span className="font-medium">Products/Services:</span> {lead.products}</p>}
                              {lead.technologies && <p className="text-xs text-gray-700"><span className="font-medium">Technologies:</span> {lead.technologies}</p>}
                              {lead.needs && <p className="text-xs text-gray-700"><span className="font-medium">Business Needs:</span> {lead.needs}</p>}
                            </div>
                          )}
                          
                          {lead.source && (
                            <div className="space-y-2">
                              <h4 className="text-xs font-semibold text-gray-900 mb-1.5">Source</h4>
                              <p className="text-xs text-gray-700">{lead.source}</p>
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
        <div className="flex items-center justify-between mt-2 px-2">
          <div className="text-xs text-gray-600">
            Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, filteredLeads.length)} of {filteredLeads.length}
          </div>
          
          <div className="flex items-center gap-1">
            <button
              className="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={() => handlePageChange(1)}
              disabled={currentPage === 1}
              title="First page"
            >
              ⟪
            </button>
            <button
              className="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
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
                  className={`px-2 py-1 text-xs border rounded ${
                    currentPage === pageNum 
                      ? 'bg-primary-600 text-white border-primary-600' 
                      : 'border-gray-300 hover:bg-gray-50'
                  }`}
                  onClick={() => handlePageChange(pageNum)}
                >
                  {pageNum}
                </button>
              );
            })}
            
            <button
              className="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === Math.ceil(filteredLeads.length / pageSize)}
              title="Next page"
            >
              ›
            </button>
            <button
              className="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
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

export default LeadTable;
