export const dateHelpers = {
  parse: (dateStr: string): string | null => {
    const match = dateStr.match(/(\d{1,2})[/\-](\d{1,2})[/\-](\d{2,4})|(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i);
    if (!match) return null;
    
    const month = match[2] || match[4];
    const day = match[1] || match[3];
    const year = match[3] ? match[3] : String(new Date().getFullYear());
    
    return `${month.padStart(2, '0')}/${day.padStart(2, '0')}/${year}`;
  },

  addDays: (dateStr: string, days: number): string => {
    const date = new Date(dateStr);
    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0].replace(/-/g, '/');
  },

  format: (date: Date): string => date.toISOString().split('T')[0]
};