
import React from 'react';
import { ProcessedDataRow } from '../types';
import { downloadAsCSV } from '../utils/parsers';

interface ResultTableProps {
  data: ProcessedDataRow[];
}

const ResultTable: React.FC<ResultTableProps> = ({ data }) => {
  if (data.length === 0) return null;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Validation Results</h2>
          <p className="text-xs text-gray-500">Retail, WS, and Rural (Sub/Vikas) validated against TOP</p>
        </div>
        <div className="flex items-center space-x-3">
          <button 
            onClick={() => downloadAsCSV(data)}
            className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50 shadow-sm transition-all"
          >
            <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export CSV
          </button>
          <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-2.5 py-1 rounded-full uppercase">
            {data.length} Records
          </span>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-100 text-gray-700 font-semibold uppercase tracking-wider text-[10px]">
            <tr>
              <th className="px-3 py-3 border-b">ASM</th>
              <th className="px-3 py-3 border-b">Brand</th>
              <th className="px-3 py-3 border-b">TOP</th>
              <th className="px-3 py-3 border-b">Base</th>
              <th className="px-3 py-3 border-b">Retail Text</th>
              <th className="px-3 py-3 border-b">WS Text</th>
              <th className="px-3 py-3 border-b">Rural Text</th>
              <th className="px-3 py-3 border-b">Top Retail</th>
              <th className="px-3 py-3 border-b">Top WS</th>
              <th className="px-3 py-3 border-b">Top Rural</th>
              <th className="px-3 py-3 border-b">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {data.map((row, idx) => (
              <tr key={idx} className="hover:bg-gray-50 transition-colors">
                <td className="px-3 py-4 whitespace-nowrap font-medium text-gray-900">{row.ASM}</td>
                <td className="px-3 py-4 whitespace-nowrap text-gray-600">{row.Brand}</td>
                <td className="px-3 py-4 whitespace-nowrap font-mono text-gray-600">{row.TOP}%</td>
                <td className="px-3 py-4 whitespace-nowrap font-mono text-gray-600">{row.Base}%</td>
                <td className="px-3 py-4 min-w-[120px] text-gray-500 italic text-[10px] leading-tight">{row.Retail || "-"}</td>
                <td className="px-3 py-4 min-w-[120px] text-gray-500 italic text-[10px] leading-tight">{row.WS || "-"}</td>
                <td className="px-3 py-4 min-w-[120px] text-gray-500 italic text-[10px] leading-tight">{row.Rural || "-"}</td>
                <td className="px-3 py-4 whitespace-nowrap text-[10px] font-medium text-gray-700">{row.TopRetail}</td>
                <td className="px-3 py-4 whitespace-nowrap text-[10px] font-medium text-gray-700">{row.TopWS}</td>
                <td className="px-3 py-4 whitespace-nowrap text-[10px] font-medium text-gray-700">{row.TopRural}</td>
                <td className="px-3 py-4 whitespace-nowrap">
                  {row.status === 'processing' ? (
                    <span className="text-gray-400 flex items-center">
                      <svg className="animate-spin h-3 w-3 mr-1" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                    </span>
                  ) : row.status === 'error' ? (
                    <span className="text-red-600 font-bold text-[10px] uppercase">Error</span>
                  ) : (
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-tight border ${
                      row.MatchedWithEColumn === 'Matched' 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}>
                      {row.MatchedWithEColumn}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ResultTable;
