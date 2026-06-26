import React, { useState, useMemo } from 'react';
import SkeletonLoader from './SkeletonLoader.jsx';
import EmptyState from './EmptyState.jsx';

const DataTable = ({
  columns = [],
  data = [],
  loading = false,
  searchPlaceholder = 'Search...',
  searchKeys = [], // array of object keys to search within
  onRowClick,
  rowsPerPage = 10,
  defaultSortKey = '',
  defaultSortDirection = 'asc',
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState(defaultSortKey);
  const [sortDirection, setSortDirection] = useState(defaultSortDirection);
  const [currentPage, setCurrentPage] = useState(1);

  // 1. Filter data based on search term
  const filteredData = useMemo(() => {
    if (!searchTerm.trim() || searchKeys.length === 0) return data;
    
    return data.filter((row) => {
      return searchKeys.some((key) => {
        const val = row[key];
        if (val === null || val === undefined) return false;
        return String(val).toLowerCase().includes(searchTerm.toLowerCase());
      });
    });
  }, [data, searchTerm, searchKeys]);

  // 2. Sort data
  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData;

    return [...filteredData].sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];

      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = (bVal ?? '').toLowerCase();
      }

      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredData, sortKey, sortDirection]);

  // 3. Paginate data
  const totalPages = Math.ceil(sortedData.length / rowsPerPage) || 1;
  const activePage = Math.min(currentPage, totalPages);
  
  const paginatedData = useMemo(() => {
    const startIndex = (activePage - 1) * rowsPerPage;
    return sortedData.slice(startIndex, startIndex + rowsPerPage);
  }, [sortedData, activePage, rowsPerPage]);

  const handleSort = (key, sortable) => {
    if (!sortable) return;
    if (sortKey === key) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
    setCurrentPage(1);
  };

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="card p-0 overflow-hidden">
      {/* Table Toolbar */}
      {searchKeys.length > 0 && (
        <div className="p-2 border-bottom d-flex justify-content-between align-items-center bg-body-tertiary gap-3 flex-wrap">
          <div className="input-group input-group-sm flex-grow-1" style={{ maxWidth: '240px' }}>
            <span className="input-group-text bg-transparent border-secondary-subtle text-color-muted">
              <i className="bi bi-search" style={{ fontSize: '0.75rem' }}></i>
            </span>
            <input
              type="text"
              className="form-control bg-transparent"
              placeholder={searchPlaceholder}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              style={{ fontSize: '0.75rem' }}
            />
          </div>
          <span className="small text-color-secondary" style={{ fontSize: '0.75rem' }}>
            {filteredData.length} entry{filteredData.length !== 1 ? 'ies' : 'y'}
          </span>
        </div>
      )}

      {/* Responsive Table Wrapper */}
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0" style={{ fontSize: '0.8rem' }}>
          <thead className="bg-body-secondary border-bottom">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => handleSort(col.key, col.sortable)}
                  style={{
                    cursor: col.sortable ? 'pointer' : 'default',
                    whiteSpace: 'nowrap',
                    padding: '0.5rem 0.75rem',
                    ...col.headerStyle,
                  }}
                  className="text-color-secondary fw-semibold"
                >
                  <div className="d-flex align-items-center gap-1">
                    <span>{col.label}</span>
                    {col.sortable && sortKey === col.key && (
                      <i className={`bi bi-arrow-${sortDirection === 'asc' ? 'up' : 'down'} text-primary`}></i>
                    )}
                    {col.sortable && sortKey !== col.key && (
                      <i className="bi bi-arrow-down-up text-color-muted" style={{ fontSize: '0.65rem' }}></i>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="p-3 text-center">
                  <SkeletonLoader lines={4} />
                </td>
              </tr>
            ) : paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-4 text-center">
                  <EmptyState
                    icon="bi-table"
                    title="No records found"
                    message="There are no entries available matching your filters."
                  />
                </td>
              </tr>
            ) : (
              paginatedData.map((row, idx) => (
                <tr
                  key={row.id || row._id || idx}
                  onClick={() => onRowClick && onRowClick(row)}
                  style={{ cursor: onRowClick ? 'pointer' : 'default' }}
                >
                  {columns.map((col) => (
                    <td key={col.key} className="text-color-primary" style={{ padding: '0.45rem 0.75rem', ...col.style }}>
                      {col.render ? col.render(row) : (row[col.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {!loading && totalPages > 1 && (
        <div className="p-2 border-top d-flex justify-content-between align-items-center bg-body-tertiary flex-wrap gap-2">
          <span className="small text-color-secondary" style={{ fontSize: '0.72rem' }}>
            Page {activePage} of {totalPages}
          </span>
          <nav aria-label="Table navigation">
            <ul className="pagination pagination-sm mb-0 gap-1">
              <li className={`page-item ${activePage === 1 ? 'disabled' : ''}`}>
                <button
                  className="btn btn-sm btn-outline-secondary py-0.5 px-2 d-flex align-items-center gap-1"
                  onClick={() => handlePageChange(activePage - 1)}
                  disabled={activePage === 1}
                  style={{ fontSize: '0.72rem' }}
                >
                  <i className="bi bi-chevron-left" style={{ fontSize: '0.7rem' }}></i>
                  <span>Prev</span>
                </button>
              </li>
              <li className={`page-item ${activePage === totalPages ? 'disabled' : ''}`}>
                <button
                  className="btn btn-sm btn-outline-secondary py-0.5 px-2 d-flex align-items-center gap-1"
                  onClick={() => handlePageChange(activePage + 1)}
                  disabled={activePage === totalPages}
                  style={{ fontSize: '0.72rem' }}
                >
                  <span>Next</span>
                  <i className="bi bi-chevron-right" style={{ fontSize: '0.7rem' }}></i>
                </button>
              </li>
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
};

export default DataTable;
