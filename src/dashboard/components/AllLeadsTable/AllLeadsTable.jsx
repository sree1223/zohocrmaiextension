import React, { useState, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  flexRender,
} from '@tanstack/react-table';
import {
  Search,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Trash2,
  Tag,
  Plus,
  X,
  Check,
  ExternalLink,
  Filter,
  MoreVertical,
  Archive,
  RefreshCw
} from 'lucide-react';
import './AllLeadsTable.css';

const AllLeadsTable = ({ 
  sessions, 
  onDeleteLead, 
  onRestoreLead, 
  onAddLabel, 
  onRemoveLabel,
  onCreateInCRM,
  showRecycleBin = false
}) => {
  const [globalFilter, setGlobalFilter] = useState('');
  const [columnFilters, setColumnFilters] = useState({});
  const [sorting, setSorting] = useState([]);
  const [rowSelection, setRowSelection] = useState({});
  const [expandedRows, setExpandedRows] = useState({});
  const [editingLabel, setEditingLabel] = useState(null);
  const [newLabel, setNewLabel] = useState('');
  const [showFilterMenu, setShowFilterMenu] = useState(null);

  // Flatten all leads from all sessions with soft delete filtering
  const allLeads = useMemo(() => {
    const leads = [];
    Object.entries(sessions).forEach(([sessionId, session]) => {
      session.leads.forEach((lead) => {
        // Filter based on showRecycleBin flag
        const isDeleted = lead.deleted === true;
        if (showRecycleBin ? isDeleted : !isDeleted) {
          leads.push({
            ...lead,
            sessionId,
            sessionDate: new Date(session.timestamp).toLocaleDateString(),
            sessionTime: new Date(session.timestamp).toLocaleTimeString(),
            sourceUrl: session.sourceUrl,
            sourceDomain: new URL(session.sourceUrl).hostname,
            labels: lead.labels || [],
            deletedAt: lead.deletedAt || null,
          });
        }
      });
    });
    return leads;
  }, [sessions, showRecycleBin]);

  // Column definitions with advanced filtering
  const columns = useMemo(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <input
            type="checkbox"
            checked={table.getIsAllRowsSelected()}
            indeterminate={table.getIsSomeRowsSelected()}
            onChange={table.getToggleAllRowsSelectedHandler()}
            className="table-checkbox"
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            checked={row.getIsSelected()}
            onChange={row.getToggleSelectedHandler()}
            className="table-checkbox"
          />
        ),
        size: 40,
      },
      {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => (
          <div className="cell-name">
            <span className="name-text">{row.original.name || row.original.firstName + ' ' + row.original.lastName}</span>
            {row.original.labels?.length > 0 && (
              <div className="labels-inline">
                {row.original.labels.map((label, idx) => (
                  <span key={idx} className="label-tag">{label}</span>
                ))}
              </div>
            )}
          </div>
        ),
        filterFn: (row, columnId, filterValue) => {
          const name = row.original.name || `${row.original.firstName} ${row.original.lastName}`;
          return filterValue.test ? filterValue.test(name) : true;
        },
      },
      {
        accessorKey: 'company',
        header: 'Company',
        cell: ({ row }) => row.original.company || row.original.companyName || '-',
        filterFn: (row, columnId, filterValue) => {
          const company = row.original.company || row.original.companyName || '';
          return filterValue.test ? filterValue.test(company) : true;
        },
      },
      {
        accessorKey: 'title',
        header: 'Title',
        cell: ({ row }) => row.original.title || row.original.jobTitle || '-',
        filterFn: (row, columnId, filterValue) => {
          const title = row.original.title || row.original.jobTitle || '';
          return filterValue.test ? filterValue.test(title) : true;
        },
      },
      {
        accessorKey: 'email',
        header: 'Email',
        cell: ({ row }) => row.original.email || '-',
        filterFn: (row, columnId, filterValue) => {
          const email = row.original.email || '';
          return filterValue.test ? filterValue.test(email) : true;
        },
      },
      {
        accessorKey: 'phone',
        header: 'Phone',
        cell: ({ row }) => row.original.phone || '-',
        filterFn: (row, columnId, filterValue) => {
          const phone = row.original.phone || '';
          return filterValue.test ? filterValue.test(phone) : true;
        },
      },
      {
        accessorKey: 'sourceDomain',
        header: 'Source',
        cell: ({ row }) => (
          <span className="source-domain" title={row.original.sourceUrl}>
            {row.original.sourceDomain}
          </span>
        ),
      },
      {
        accessorKey: 'sessionDate',
        header: 'Extracted',
        cell: ({ row }) => (
          <div className="cell-date">
            <div>{row.original.sessionDate}</div>
            <small>{row.original.sessionTime}</small>
          </div>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="cell-actions">
            <button
              className="action-btn"
              onClick={() => toggleRowExpansion(row.original.id)}
              title="View Details"
            >
              <MoreVertical size={16} />
            </button>
            {showRecycleBin ? (
              <button
                className="action-btn restore"
                onClick={() => onRestoreLead(row.original.sessionId, row.original.id)}
                title="Restore Lead"
              >
                <RefreshCw size={16} />
              </button>
            ) : (
              <>
                <button
                  className="action-btn"
                  onClick={() => setEditingLabel(row.original.id)}
                  title="Add Label"
                >
                  <Tag size={16} />
                </button>
                <button
                  className="action-btn delete"
                  onClick={() => onDeleteLead(row.original.sessionId, row.original.id)}
                  title="Move to Recycle Bin"
                >
                  <Archive size={16} />
                </button>
              </>
            )}
          </div>
        ),
        size: 120,
      },
    ],
    [showRecycleBin]
  );

  const table = useReactTable({
    data: allLeads,
    columns,
    state: {
      globalFilter,
      sorting,
      rowSelection,
    },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 25,
      },
    },
  });

  const toggleRowExpansion = (rowId) => {
    setExpandedRows((prev) => ({
      ...prev,
      [rowId]: !prev[rowId],
    }));
  };

  const handleAddLabel = (leadId) => {
    if (newLabel.trim()) {
      const lead = allLeads.find(l => l.id === leadId);
      onAddLabel(lead.sessionId, leadId, newLabel.trim());
      setNewLabel('');
      setEditingLabel(null);
    }
  };

  const handleBulkAction = (action) => {
    const selectedLeads = table.getSelectedRowModel().rows.map(row => ({
      sessionId: row.original.sessionId,
      leadId: row.original.id,
      lead: row.original
    }));

    if (selectedLeads.length === 0) {
      alert('Please select at least one lead');
      return;
    }

    switch (action) {
      case 'create':
        onCreateInCRM(selectedLeads);
        break;
      case 'delete':
        if (confirm(`Move ${selectedLeads.length} lead(s) to recycle bin?`)) {
          selectedLeads.forEach(({ sessionId, leadId }) => {
            onDeleteLead(sessionId, leadId);
          });
          setRowSelection({});
        }
        break;
      case 'restore':
        selectedLeads.forEach(({ sessionId, leadId }) => {
          onRestoreLead(sessionId, leadId);
        });
        setRowSelection({});
        break;
      default:
        break;
    }
  };

  const selectedCount = Object.keys(rowSelection).length;

  return (
    <div className="all-leads-table-container">
      {/* Table Header with Search and Filters */}
      <div className="table-toolbar">
        <div className="toolbar-left">
          <div className="search-box">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search all fields..."
              value={globalFilter ?? ''}
              onChange={(e) => setGlobalFilter(e.target.value)}
              className="search-input"
            />
            {globalFilter && (
              <button
                className="clear-search"
                onClick={() => setGlobalFilter('')}
              >
                <X size={16} />
              </button>
            )}
          </div>
          <div className="results-count">
            {table.getFilteredRowModel().rows.length} of {allLeads.length} leads
          </div>
        </div>
        
        <div className="toolbar-right">
          {selectedCount > 0 && (
            <div className="bulk-actions">
              <span className="selected-count">{selectedCount} selected</span>
              {!showRecycleBin ? (
                <>
                  <button
                    className="bulk-btn create"
                    onClick={() => handleBulkAction('create')}
                  >
                    <Plus size={16} /> Create in CRM
                  </button>
                  <button
                    className="bulk-btn delete"
                    onClick={() => handleBulkAction('delete')}
                  >
                    <Archive size={16} /> Move to Bin
                  </button>
                </>
              ) : (
                <button
                  className="bulk-btn restore"
                  onClick={() => handleBulkAction('restore')}
                >
                  <RefreshCw size={16} /> Restore
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="table-wrapper">
        <table className="leads-table">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    style={{ width: header.getSize() }}
                    className={header.column.getCanSort() ? 'sortable' : ''}
                  >
                    <div
                      className="header-content"
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                      {header.column.getCanSort() && (
                        <span className="sort-icon">
                          {header.column.getIsSorted() === 'asc' ? (
                            <ChevronUp size={16} />
                          ) : header.column.getIsSorted() === 'desc' ? (
                            <ChevronDown size={16} />
                          ) : (
                            <ChevronsUpDown size={14} />
                          )}
                        </span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="no-data">
                  {showRecycleBin ? 'Recycle bin is empty' : 'No leads found'}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <React.Fragment key={row.id}>
                  <tr className={row.getIsSelected() ? 'selected' : ''}>
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    ))}
                  </tr>
                  {expandedRows[row.original.id] && (
                    <tr className="expanded-row">
                      <td colSpan={columns.length}>
                        <div className="expanded-content">
                          <div className="expanded-grid">
                            <div className="expanded-section">
                              <h4>Contact Information</h4>
                              <div className="info-grid">
                                <div className="info-item">
                                  <label>Full Name:</label>
                                  <span>{row.original.name || '-'}</span>
                                </div>
                                <div className="info-item">
                                  <label>Company:</label>
                                  <span>{row.original.company || '-'}</span>
                                </div>
                                <div className="info-item">
                                  <label>Title:</label>
                                  <span>{row.original.title || '-'}</span>
                                </div>
                                <div className="info-item">
                                  <label>Email:</label>
                                  <span>{row.original.email || '-'}</span>
                                </div>
                                <div className="info-item">
                                  <label>Phone:</label>
                                  <span>{row.original.phone || '-'}</span>
                                </div>
                                {row.original.linkedInUrl && (
                                  <div className="info-item">
                                    <label>LinkedIn:</label>
                                    <a
                                      href={row.original.linkedInUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="external-link"
                                    >
                                      View Profile <ExternalLink size={14} />
                                    </a>
                                  </div>
                                )}
                              </div>
                            </div>
                            
                            <div className="expanded-section">
                              <h4>Metadata</h4>
                              <div className="info-grid">
                                <div className="info-item">
                                  <label>Source:</label>
                                  <a
                                    href={row.original.sourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="external-link"
                                  >
                                    {row.original.sourceDomain} <ExternalLink size={14} />
                                  </a>
                                </div>
                                <div className="info-item">
                                  <label>Extracted:</label>
                                  <span>{row.original.sessionDate} {row.original.sessionTime}</span>
                                </div>
                                {row.original.deletedAt && (
                                  <div className="info-item">
                                    <label>Deleted:</label>
                                    <span>{new Date(row.original.deletedAt).toLocaleString()}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                            
                            <div className="expanded-section">
                              <h4>Labels & Tags</h4>
                              <div className="labels-section">
                                {row.original.labels?.map((label, idx) => (
                                  <span key={idx} className="label-tag-large">
                                    {label}
                                    {!showRecycleBin && (
                                      <button
                                        className="remove-label"
                                        onClick={() => onRemoveLabel(row.original.sessionId, row.original.id, label)}
                                      >
                                        <X size={12} />
                                      </button>
                                    )}
                                  </span>
                                ))}
                                {!showRecycleBin && (
                                  <>
                                    {editingLabel === row.original.id ? (
                                      <div className="add-label-form">
                                        <input
                                          type="text"
                                          placeholder="New label..."
                                          value={newLabel}
                                          onChange={(e) => setNewLabel(e.target.value)}
                                          onKeyPress={(e) => {
                                            if (e.key === 'Enter') {
                                              handleAddLabel(row.original.id);
                                            }
                                          }}
                                          autoFocus
                                        />
                                        <button
                                          className="save-label"
                                          onClick={() => handleAddLabel(row.original.id)}
                                        >
                                          <Check size={14} />
                                        </button>
                                        <button
                                          className="cancel-label"
                                          onClick={() => {
                                            setEditingLabel(null);
                                            setNewLabel('');
                                          }}
                                        >
                                          <X size={14} />
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        className="add-label-btn"
                                        onClick={() => setEditingLabel(row.original.id)}
                                      >
                                        <Plus size={14} /> Add Label
                                      </button>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="table-pagination">
        <div className="pagination-info">
          Showing {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1} to{' '}
          {Math.min(
            (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
            table.getFilteredRowModel().rows.length
          )}{' '}
          of {table.getFilteredRowModel().rows.length} results
        </div>
        
        <div className="pagination-controls">
          <button
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
            className="pagination-btn"
          >
            «
          </button>
          <button
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="pagination-btn"
          >
            ‹
          </button>
          
          <span className="page-indicator">
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
          </span>
          
          <button
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="pagination-btn"
          >
            ›
          </button>
          <button
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
            className="pagination-btn"
          >
            »
          </button>
        </div>
        
        <div className="page-size-selector">
          <label>Show</label>
          <select
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
          >
            {[10, 25, 50, 100].map((pageSize) => (
              <option key={pageSize} value={pageSize}>
                {pageSize}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};

export default AllLeadsTable;
