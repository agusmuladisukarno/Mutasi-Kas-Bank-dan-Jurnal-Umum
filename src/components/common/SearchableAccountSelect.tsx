import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, X, Check } from 'lucide-react';
import { Account } from '../../types';

interface SearchableAccountSelectProps {
  accounts: Account[];
  value: string;
  onChange: (accountId: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  size?: 'xs' | 'sm' | 'md';
  autoSelectFirstOnSingleMatch?: boolean;
  dropdownPlacement?: 'bottom' | 'top' | 'auto';
  badgeColorByCategory?: boolean;
  excludeHeaders?: boolean;
}

export const SearchableAccountSelect: React.FC<SearchableAccountSelectProps> = ({
  accounts = [],
  value,
  onChange,
  placeholder = '-- Pilih Akun --',
  required = false,
  disabled = false,
  className = '',
  size = 'sm',
  excludeHeaders = true,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selectedAccount = accounts.find((acc) => acc.id === value);

  // Filter accounts based on search query (search by code, name, or category) and exclude header accounts if requested
  const filteredAccounts = accounts.filter((acc) => {
    if (excludeHeaders && acc.isHeader) {
      // Only show if it's the currently selected value for backward compatibility viewing
      if (acc.id !== value) return false;
    }
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    const matchCode = acc.code.toLowerCase().includes(q);
    const matchName = acc.name.toLowerCase().includes(q);
    const matchCat = (acc.category || '').toLowerCase().includes(q);
    return matchCode || matchName || matchCat;
  });

  // Reset highlight when filter changes
  useEffect(() => {
    setHighlightedIndex(0);
  }, [searchQuery, isOpen]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }, 50);
    } else {
      setSearchQuery('');
    }
  }, [isOpen]);

  // Click outside to close
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === ' ' || e.key === 'Tab') {
        if (e.key !== 'Tab') {
          e.preventDefault();
          setIsOpen(true);
        }
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < filteredAccounts.length - 1 ? prev + 1 : prev
      );
      scrollItemIntoView(highlightedIndex + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0));
      scrollItemIntoView(highlightedIndex - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredAccounts.length > 0 && filteredAccounts[highlightedIndex]) {
        handleSelect(filteredAccounts[highlightedIndex].id);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
    }
  };

  const scrollItemIntoView = (index: number) => {
    if (!listRef.current) return;
    const item = listRef.current.children[index] as HTMLElement;
    if (item) {
      item.scrollIntoView({ block: 'nearest' });
    }
  };

  const handleSelect = (accountId: string) => {
    onChange(accountId);
    setIsOpen(false);
    setSearchQuery('');
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setSearchQuery('');
  };

  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'ASET':
        return 'bg-emerald-950/80 text-emerald-300 border-emerald-800';
      case 'KEWAJIBAN':
        return 'bg-amber-950/80 text-amber-300 border-amber-800';
      case 'EKUITAS':
        return 'bg-blue-950/80 text-blue-300 border-blue-800';
      case 'PENDAPATAN':
        return 'bg-teal-950/80 text-teal-300 border-teal-800';
      case 'BEBAN':
        return 'bg-rose-950/80 text-rose-300 border-rose-800';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  const sizeClasses = {
    xs: 'py-1 px-2 text-[11px]',
    sm: 'py-1.5 px-2.5 text-xs',
    md: 'py-2 px-3 text-xs',
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Hidden input for HTML5 required form validation */}
      {required && (
        <input
          type="text"
          tabIndex={-1}
          value={value || ''}
          onChange={() => {}}
          required={required}
          className="sr-only"
        />
      )}

      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
        className={`w-full flex items-center justify-between gap-1.5 rounded-lg border text-left font-medium transition-all ${
          sizeClasses[size]
        } ${
          disabled
            ? 'bg-slate-900/50 border-slate-800 text-slate-500 cursor-not-allowed'
            : isOpen
            ? 'bg-slate-900 border-emerald-500 ring-1 ring-emerald-500/30 text-white'
            : 'bg-slate-900 border-slate-700 hover:border-slate-600 text-white cursor-pointer'
        }`}
      >
        <div className="flex items-center gap-1.5 truncate flex-1 min-w-0">
          {selectedAccount ? (
            <>
              <span className="font-mono font-bold text-emerald-400 shrink-0 text-[11px]">
                {selectedAccount.code}
              </span>
              <span className="truncate text-slate-100 font-medium">
                {selectedAccount.name}
              </span>
              <span
                className={`hidden sm:inline-block text-[9px] font-semibold uppercase px-1.5 py-0.2 rounded border shrink-0 ${getCategoryBadgeClass(
                  selectedAccount.category
                )}`}
              >
                {selectedAccount.category}
              </span>
            </>
          ) : (
            <span className="text-slate-400 font-normal truncate">{placeholder}</span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 text-slate-400">
          {selectedAccount && !disabled && !required && (
            <span
              onClick={handleClear}
              className="p-0.5 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors"
              title="Kosongkan pilihan"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-emerald-400' : ''
            }`}
          />
        </div>
      </button>

      {/* Searchable Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-72 min-w-[280px]">
          {/* Search Header */}
          <div className="p-2 border-b border-slate-800 bg-slate-950/80 sticky top-0 z-10 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ketik kode, nama akun, atau kategori..."
              className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-slate-400 hover:text-white p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Accounts List */}
          <div
            ref={listRef}
            className="overflow-y-auto flex-1 p-1 divide-y divide-slate-800/50 scrollbar-thin scrollbar-thumb-slate-700"
          >
            {filteredAccounts.length > 0 ? (
              filteredAccounts.map((acc, index) => {
                const isSelected = acc.id === value;
                const isHighlighted = index === highlightedIndex;

                return (
                  <div
                    key={acc.id}
                    onClick={() => handleSelect(acc.id)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg cursor-pointer text-xs transition-colors ${
                      isSelected
                        ? 'bg-emerald-950/70 text-emerald-200 font-semibold'
                        : isHighlighted
                        ? 'bg-slate-800/90 text-white'
                        : 'text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="font-mono text-[11px] font-bold text-emerald-400 bg-slate-950/60 px-1.5 py-0.5 rounded border border-slate-800 shrink-0">
                        {acc.code}
                      </span>
                      <span className="truncate font-medium">{acc.name}</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${getCategoryBadgeClass(
                          acc.category
                        )}`}
                      >
                        {acc.category}
                      </span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-4 text-center text-xs text-slate-500">
                Tidak ada akun yang cocok dengan "{searchQuery}"
              </div>
            )}
          </div>

          {/* Footer Info */}
          <div className="px-3 py-1.5 bg-slate-950/60 border-t border-slate-800 text-[10px] text-slate-400 flex items-center justify-between">
            <span>
              {filteredAccounts.length} dari {accounts.length} akun
            </span>
            <span className="text-slate-400">Tekan Enter untuk memilih</span>
          </div>
        </div>
      )}
    </div>
  );
};
