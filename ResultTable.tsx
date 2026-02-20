
import React, { useState, useRef } from 'react';

interface DataInputProps {
  onProcess: (file: File) => void;
  isLoading: boolean;
  label?: string;
}

const DataInput: React.FC<DataInputProps> = ({ onProcess, isLoading, label = "Upload Scheme File" }) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) setSelectedFile(e.dataTransfer.files[0]);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) setSelectedFile(e.target.files[0]);
  };

  return (
    <div className="flex flex-col items-center">
      {!selectedFile ? (
        <div 
          className={`w-full max-w-3xl h-56 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center transition-all cursor-pointer ${
            dragActive ? "border-indigo-500 bg-indigo-50" : "border-slate-300 bg-white hover:border-indigo-400 hover:bg-slate-50"
          }`}
          onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
        >
          <input ref={inputRef} type="file" className="hidden" accept=".csv, .xlsx, .xls" onChange={handleChange} />
          <div className="bg-indigo-100 p-4 rounded-full mb-3">
            <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <p className="text-slate-700 font-bold">{label}</p>
          <p className="text-slate-400 text-xs mt-1">Excel or CSV formats supported</p>
        </div>
      ) : (
        <div className="w-full max-w-3xl p-5 border-2 rounded-2xl bg-white flex items-center justify-between border-indigo-200 shadow-sm">
          <div className="flex items-center space-x-4">
            <div className="bg-emerald-100 p-2.5 rounded-xl">
              <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <p className="text-slate-900 font-bold truncate max-w-xs">{selectedFile.name}</p>
              <p className="text-slate-400 text-[10px] uppercase font-bold">Ready for Phase {label.includes("Raw") ? "1" : "2"}</p>
            </div>
          </div>
          <button onClick={() => setSelectedFile(null)} className="text-slate-400 hover:text-rose-500">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
      )}

      <button
        onClick={() => selectedFile && onProcess(selectedFile)}
        disabled={isLoading || !selectedFile}
        className={`mt-8 px-12 py-4 rounded-2xl font-black text-white transition-all shadow-xl active:scale-95 ${
          isLoading || !selectedFile ? 'bg-slate-300' : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-200'
        }`}
      >
        {isLoading ? 'Processing...' : 'Run Analysis'}
      </button>
    </div>
  );
};

export default DataInput;
