import React from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
export default function SearchFilters({
  search,
  setSearch,
  purok,
  setPurok,
  puroks
}) {
  return <section className="filter-bar" aria-label="Search and filter residents">
    <label className="search-field"><Search size={19} /><span className="sr-only">Search residents</span>
      <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, household code, or contact..." />
    </label>
    <label className="filter-field"><SlidersHorizontal size={17} /><span className="sr-only">Filter by purok</span>
      <select value={purok} onChange={e => setPurok(e.target.value)}><option value="all">All puroks</option>{puroks.map(item => <option key={item} value={item}>{item}</option>)}</select>
    </label>
  </section>;
}
