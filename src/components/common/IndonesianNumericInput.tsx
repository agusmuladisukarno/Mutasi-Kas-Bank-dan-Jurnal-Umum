import React, { useEffect, useState } from 'react';

interface IndonesianNumericInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> {
  value: number | undefined | null;
  onChange: (val: number) => void;
  prefix?: string;
  allowNegative?: boolean;
}

export function formatIndonesianNumber(num: number | undefined | null): string {
  if (num === undefined || num === null || isNaN(num)) return '';
  if (num === 0) return '0';
  const isNeg = num < 0;
  const absNum = Math.abs(num);
  const parts = absNum.toString().split('.');
  const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const decimalPart = parts[1] ? `,${parts[1]}` : '';
  return `${isNeg ? '-' : ''}${integerPart}${decimalPart}`;
}

export function parseIndonesianNumber(str: string): number {
  if (!str) return 0;
  const isNegative = str.startsWith('-');
  const cleanStr = str.replace(/[^\d,]/g, '').replace(',', '.');
  const parsed = parseFloat(cleanStr);
  if (isNaN(parsed)) return 0;
  return isNegative ? -parsed : parsed;
}

export const IndonesianNumericInput: React.FC<IndonesianNumericInputProps> = ({
  value,
  onChange,
  prefix,
  allowNegative = false,
  className = '',
  placeholder = '0',
  ...rest
}) => {
  const [displayValue, setDisplayValue] = useState<string>(() => {
    if (value === undefined || value === null || value === 0) return '';
    return formatIndonesianNumber(value);
  });

  useEffect(() => {
    const currentParsed = parseIndonesianNumber(displayValue);
    if (value !== currentParsed) {
      if (value === undefined || value === null || value === 0) {
        if (displayValue !== '' && displayValue !== '0') {
          setDisplayValue('');
        }
      } else {
        setDisplayValue(formatIndonesianNumber(value));
      }
    }
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    
    let isNeg = false;
    if (allowNegative && raw.startsWith('-')) {
      isNeg = true;
    }

    const digitsOnly = raw.replace(/\D/g, '');

    if (!digitsOnly) {
      setDisplayValue('');
      onChange(0);
      return;
    }

    // Remove leading zeros then format with dots every 3 digits
    const cleanedLeadingZeros = digitsOnly.replace(/^0+(?=\d)/, '');
    const formattedInt = cleanedLeadingZeros.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const finalFormatted = isNeg ? `-${formattedInt}` : formattedInt;
    const numericVal = parseInt(cleanedLeadingZeros, 10) * (isNeg ? -1 : 1);

    setDisplayValue(finalFormatted);
    onChange(isNaN(numericVal) ? 0 : numericVal);
  };

  return (
    <div className="relative flex items-center w-full">
      {prefix && (
        <span className="absolute left-2.5 text-xs font-semibold text-slate-400 pointer-events-none select-none z-10">
          {prefix}
        </span>
      )}
      <input
        type="text"
        inputMode="numeric"
        value={displayValue}
        onChange={handleChange}
        placeholder={placeholder}
        className={`${prefix ? 'pl-9 ' : ''}${className}`}
        {...rest}
      />
    </div>
  );
};
