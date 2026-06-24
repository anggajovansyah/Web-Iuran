import { useState, useMemo } from 'react';

/**
 * Reusable TableToolbar component.
 *
 * Usage:
 *   const { displayedData, toolbarElement } = useTableToolbar({
 *     data: myArray,
 *     searchKeys: ['nama', 'email', 'id'],
 *     defaultSortKey: 'created_at',
 *     defaultSortDir: 'desc',
 *     perPageOptions: [10, 25, 50],
 *   });
 *
 * Then render {toolbarElement} above your <table>, and use displayedData for rows.
 */

// Traverses nested objects to retrieve values by flat or dotted keys
const getValueByPath = (obj, path) => {
  if (obj == null) return null;
  if (obj[path] !== undefined) return obj[path];
  
  if (path.includes('.')) {
    let val = obj;
    for (const part of path.split('.')) {
      if (val == null) return null;
      val = val[part];
    }
    return val;
  }
  
  const findKey = (target, k) => {
    if (target == null) return undefined;
    if (target[k] !== undefined) return target[k];
    if (typeof target === 'object') {
      for (const val of Object.values(target)) {
        if (val && typeof val === 'object') {
          const found = findKey(val, k);
          if (found !== undefined) return found;
        }
      }
    }
    return undefined;
  };
  
  return findKey(obj, path);
};

// Generates multiple string formats to match against the search query
const getSearchableStrings = (val) => {
  if (val == null) return [];
  const strs = [String(val).toLowerCase()];
  
  if (typeof val === 'number') {
    strs.push(`rp ${val.toLocaleString('id-ID')}`.toLowerCase());
    strs.push(val.toLocaleString('id-ID').toLowerCase());
    if (val >= 1000000) {
      strs.push(`${val / 1000000}m`);
      strs.push(`${val / 1000000} juta`);
    } else if (val >= 1000) {
      strs.push(`${val / 1000}k`);
      strs.push(`${val / 1000} ribu`);
    }
    
    // If it looks like a period (YYYYMM)
    if (val >= 202001 && val <= 209912) {
      const year = Math.floor(val / 100);
      const month = val % 100;
      const months = ['', 'januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
      const monthsEn = ['', 'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
      const monthsShort = ['', 'jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agt', 'sep', 'okt', 'nov', 'des'];
      
      const mStr = months[month];
      const mStrEn = monthsEn[month];
      const mStrShort = monthsShort[month];
      if (mStr) {
        strs.push(`${mStr} ${year}`);
        strs.push(mStr);
      }
      if (mStrEn) {
        strs.push(`${mStrEn} ${year}`);
        strs.push(mStrEn);
      }
      if (mStrShort) {
        strs.push(`${mStrShort} ${year}`);
        strs.push(mStrShort);
      }
    }
  }

  if (typeof val === 'string') {
    if (/^\d{4}-\d{2}-\d{2}/.test(val)) {
      try {
        const d = new Date(val);
        if (!isNaN(d.getTime())) {
          const months = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
          const monthsShort = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agt', 'sep', 'okt', 'nov', 'des'];
          const day = d.getDate();
          const monthStr = months[d.getMonth()];
          const monthShort = monthsShort[d.getMonth()];
          const year = d.getFullYear();
          
          strs.push(`${day} ${monthStr} ${year}`);
          strs.push(`${monthStr} ${year}`);
          strs.push(`${day} ${monthShort} ${year}`);
          strs.push(monthStr);
        }
      } catch (e) {}
    }
    
    // Check if YYYYMM string representation
    if (/^\d{6}$/.test(val)) {
      const num = parseInt(val);
      if (num >= 202001 && num <= 209912) {
        const year = Math.floor(num / 100);
        const month = num % 100;
        const months = ['', 'januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
        const mStr = months[month];
        if (mStr) {
          strs.push(`${mStr} ${year}`);
          strs.push(mStr);
        }
      }
    }
  }
  
  return strs;
};

export function useTableToolbar({
  data = [],
  searchKeys = [],
  defaultSortKey = '',
  defaultSortDir = 'asc',
  perPageOptions = [10, 25, 50],
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState(defaultSortKey);
  const [sortDir, setSortDir] = useState(defaultSortDir);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(perPageOptions[0] || 10);

  // Search
  const searched = useMemo(() => {
    if (!searchQuery.trim()) return data;
    const q = searchQuery.toLowerCase().trim();
    return data.filter(row =>
      searchKeys.some(key => {
        const val = getValueByPath(row, key);
        if (val == null) return false;
        const searchableStrings = getSearchableStrings(val);
        return searchableStrings.some(s => s.includes(q));
      })
    );
  }, [data, searchQuery, searchKeys]);

  // Sort
  const sorted = useMemo(() => {
    if (!sortKey) return searched;
    return [...searched].sort((a, b) => {
      let valA = getValueByPath(a, sortKey);
      let valB = getValueByPath(b, sortKey);
      if (valA == null) valA = '';
      if (valB == null) valB = '';

      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDir === 'asc' ? valA - valB : valB - valA;
      }
      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      if (strA < strB) return sortDir === 'asc' ? -1 : 1;
      if (strA > strB) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [searched, sortKey, sortDir]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(sorted.length / perPage));
  const safePage = Math.min(currentPage, totalPages);
  const displayedData = sorted.slice((safePage - 1) * perPage, safePage * perPage);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setCurrentPage(1);
  };


  const SortButton = ({ field, children }) => (
    <button
      onClick={() => handleSort(field)}
      className="inline-flex items-center gap-1 group hover:text-blue-700 transition"
    >
      {children}
      <span className="flex flex-col text-[8px] leading-none opacity-40 group-hover:opacity-100 transition">
        <span className={sortKey === field && sortDir === 'asc' ? 'text-blue-700 opacity-100' : ''}>▲</span>
        <span className={sortKey === field && sortDir === 'desc' ? 'text-blue-700 opacity-100' : ''}>▼</span>
      </span>
    </button>
  );

  const toolbarElement = (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
      {/* Left: Search */}
      <div className="relative w-full sm:w-72">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <svg className="h-4 w-4 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
          placeholder="Cari data..."
          className="w-full bg-gray-50 border border-gray-200 text-sm rounded-lg pl-10 pr-3 py-2.5 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition"
        />
        {searchQuery && (
          <button
            onClick={() => { setSearchQuery(''); setCurrentPage(1); }}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
          >
            <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Right: Per Page + Pagination + Count */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-xs text-gray-500">
          {sorted.length === 0 ? '0 data' : `${(safePage - 1) * perPage + 1}-${Math.min(safePage * perPage, sorted.length)} dari ${sorted.length}`}
        </span>

        <select
          value={perPage}
          onChange={(e) => { setPerPage(Number(e.target.value)); setCurrentPage(1); }}
          className="bg-gray-50 border border-gray-200 text-xs rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none"
        >
          {perPageOptions.map(n => (
            <option key={n} value={n}>{n} / halaman</option>
          ))}
        </select>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={safePage <= 1}
            className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition"
          >
            <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <span className="text-xs font-medium text-gray-600 px-2">{safePage}/{totalPages}</span>
          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={safePage >= totalPages}
            className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition"
          >
            <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );

  return {
    displayedData,
    toolbarElement,
    SortButton,
    handleSort,
    sortKey,
    sortDir,
    totalFiltered: sorted.length,
  };
}
