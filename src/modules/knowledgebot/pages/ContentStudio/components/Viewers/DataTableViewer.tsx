/**
 * DataTableViewer - Tabular data viewer
 * Features: Responsive table, source notes
 */
import React from 'react';
import type { DataTable } from '../../../../types';

interface DataTableViewerProps {
  data: DataTable;
}

export const DataTableViewer: React.FC<DataTableViewerProps> = ({ data }) => {
  return (
    <div className="space-y-4">
      {data.description && (
        <p className="text-sm text-slate-600 dark:text-slate-400">{data.description}</p>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800">
              {data.columns.map((col) => (
                <th
                  key={col.key}
                  className="px-4 py-3 text-left font-medium text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, i) => (
              <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                {data.columns.map((col) => (
                  <td
                    key={col.key}
                    className="px-4 py-3 text-slate-600 dark:text-slate-300 border-b border-slate-100 dark:border-slate-800"
                  >
                    {String(row[col.key] ?? '-')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.sourcenotes && <p className="text-xs text-slate-400 italic">{data.sourcenotes}</p>}
    </div>
  );
};

export default DataTableViewer;
