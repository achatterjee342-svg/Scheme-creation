
import React, { useState, useMemo } from 'react';
import Header from './components/Header';
import DataInput from './components/DataInput';
import ResultTable from './components/ResultTable';
import { InputDataRow, ProcessedDataRow, GeminiParsedScheme, AppStage, MDMRow, ValidationReport } from './types';
import { parseFileToRows, downloadAsCSV, generateMDMRows, validateMDMAgainstSource, exportToMDM130 } from './utils/parsers';
import { parseSchemeBatch } from './services/geminiService';

const BATCH_SIZE = 15;
const THROTTLE_DELAY = 600;

const cleanVanData = (text: string) => {
  return text.replace(/\bVAN\b/gi, "").replace(/\s\s+/g, ' ').trim();
};

const App: React.FC = () => {
  const [stage, setStage] = useState<AppStage>('UPLOAD_RAW');
  const [processedData, setProcessedData] = useState<ProcessedDataRow[]>([]);
  const [mdmRows, setMdmRows] = useState<MDMRow[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [asmName, setAsmName] = useState('');
  const [validationReport, setValidationReport] = useState<ValidationReport | null>(null);
  const [mdmTemplateFile, setMdmTemplateFile] = useState<File | null>(null);

  const isAllCompleted = useMemo(() => {
    if (processedData.length === 0) return false;
    return processedData.every(row => row.status === 'completed' || row.status === 'error');
  }, [processedData]);

  const handleInitialUpload = async (file: File) => {
    setIsProcessing(true);
    setStage('VALIDATING');
    try {
      const inputRows = await parseFileToRows(file);
      if (inputRows.length === 0) {
        alert("Empty or invalid file.");
        setStage('UPLOAD_RAW');
        setIsProcessing(false);
        return;
      }

      const initial: ProcessedDataRow[] = inputRows.map(row => ({
        ...row,
        Retail: '', WS: '', Rural: '',
        TopRetail: '', TopWS: '', TopRural: '',
        MatchedWithEColumn: 'Not Matched',
        status: 'processing'
      }));
      setProcessedData(initial);

      const finalResults = [...initial];
      for (let i = 0; i < inputRows.length; i += BATCH_SIZE) {
        const batch = inputRows.slice(i, i + BATCH_SIZE);
        const validIndices = batch.map((r, idx) => r.Additional?.trim() ? idx : -1).filter(idx => idx !== -1);
        const validTexts = validIndices.map(idx => batch[idx].Additional);

        try {
          let batchResults: GeminiParsedScheme[] = [];
          if (validTexts.length > 0) {
            batchResults = await parseSchemeBatch(validTexts);
          }

          batch.forEach((row, bIdx) => {
            const globalIdx = i + bIdx;
            const validMapIdx = validIndices.indexOf(bIdx);
            const parsed = (validMapIdx !== -1 && batchResults[validMapIdx]) ? batchResults[validMapIdx] : null;

            const baseVal = row.Base || 0;
            const topLimit = row.TOP || 0;

            if (parsed && parsed.hasAdditionalChannels) {
              const maxRet = Math.max(...parsed.channels.Ret.slabs.map(s => s.discount), 0);
              const maxWS = Math.max(...parsed.channels.WS.slabs.map(s => s.discount), 0);
              const maxRural = Math.max(...parsed.channels.Rural.slabs.map(s => s.discount), 0);
              const maxSub = Math.max(...parsed.channels.Sub.slabs.map(s => s.discount), 0);
              const maxVikas = Math.max(...parsed.channels.Vikas.slabs.map(s => s.discount), 0);

              const tRetail = baseVal + maxRet;
              const tWS = baseVal + maxWS;
              const tRural = baseVal + Math.max(maxRural, maxSub, maxVikas);

              finalResults[globalIdx] = {
                ...row,
                Retail: cleanVanData(parsed.channels.Ret.text || 'Extracted'),
                WS: cleanVanData(parsed.channels.WS.text || 'Extracted'),
                Rural: cleanVanData(`${parsed.channels.Rural.text || ''} ${parsed.channels.Sub.text || ''}`.trim()),
                TopRetail: `${tRetail}%`,
                TopWS: `${tWS}%`,
                TopRural: `${tRural}%`,
                MatchedWithEColumn: (tRetail <= topLimit && tWS <= topLimit && tRural <= topLimit) ? 'Matched' : 'Not Matched',
                status: 'completed',
                extractedData: parsed
              };
            } else {
              finalResults[globalIdx] = {
                ...row,
                Retail: 'Base Only', WS: 'Base Only', Rural: 'Base Only',
                TopRetail: `${baseVal}%`,
                TopWS: `${baseVal}%`,
                TopRural: `${baseVal}%`,
                MatchedWithEColumn: baseVal <= topLimit ? 'Matched' : 'Not Matched',
                status: 'completed',
                extractedData: parsed || undefined
              };
            }
          });

          setProcessedData([...finalResults]);
          if (i + BATCH_SIZE < inputRows.length) await new Promise(r => setTimeout(r, THROTTLE_DELAY));
        } catch (e) {
          batch.forEach((_, bIdx) => { finalResults[i + bIdx].status = 'error'; });
          setProcessedData([...finalResults]);
        }
      }
      setStage('VALIDATION_DONE');
    } catch (err) {
      console.error(err);
      setStage('UPLOAD_RAW');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleValidatedDownload = () => {
    downloadAsCSV(processedData);
    setStage('UPLOAD_VALIDATED');
  };

  const handleValidatedUpload = async (file: File) => {
    setIsProcessing(true);
    try {
      const rows = await parseFileToRows(file);
      if (rows.length > 0) {
        setStage('UPLOAD_TEMPLATE');
      } else {
        alert("Uploaded file contains no valid data.");
      }
    } catch (e) {
      alert("Error parsing validated file.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTemplateUpload = async (file: File) => {
    setMdmTemplateFile(file);
    setStage('CONFIG_ASM');
  };

  const startMDMGeneration = () => {
    if (!asmName.trim()) {
      alert("ASM Name required.");
      return;
    }
    setIsProcessing(true);
    setStage('GENERATING_MDM');
    
    setTimeout(() => {
      const rows = generateMDMRows(asmName, processedData);
      const report = validateMDMAgainstSource(rows, processedData);
      setMdmRows(rows);
      setValidationReport(report);
      setStage('MDM_READY');
      setIsProcessing(false);
    }, 1200);
  };

  const handleFinalExport = async () => {
    await exportToMDM130(mdmRows, mdmTemplateFile || undefined);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-20">
      <Header />
      
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Progress Stepper */}
        <div className="mb-12 flex items-center justify-center space-x-4">
          {[
            { id: 'VAL', label: '1. Validation & TOP Check' },
            { id: 'MDM', label: '2. MDM_130 Generation' }
          ].map((s, i) => (
            <React.Fragment key={s.id}>
              <div className={`flex items-center space-x-3 ${
                ((i === 0 && (stage === 'UPLOAD_RAW' || stage === 'VALIDATING' || stage === 'VALIDATION_DONE')) ||
                 (i === 1 && (stage === 'UPLOAD_VALIDATED' || stage === 'UPLOAD_TEMPLATE' || stage === 'CONFIG_ASM' || stage === 'GENERATING_MDM' || stage === 'MDM_READY')))
                ? 'text-indigo-600 font-bold' 
                : 'text-slate-400 font-medium'
              }`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                   ((i === 0 && (stage === 'UPLOAD_RAW' || stage === 'VALIDATING' || stage === 'VALIDATION_DONE')) ||
                    (i === 1 && (stage === 'UPLOAD_VALIDATED' || stage === 'UPLOAD_TEMPLATE' || stage === 'CONFIG_ASM' || stage === 'GENERATING_MDM' || stage === 'MDM_READY')))
                   ? 'border-indigo-600 bg-indigo-50' 
                   : 'border-slate-200 bg-white'
                }`}>
                  {i + 1}
                </div>
                <span>{s.label}</span>
              </div>
              {i === 0 && <div className="w-16 h-0.5 bg-slate-200"></div>}
            </React.Fragment>
          ))}
        </div>

        {/* Phase 1: Validation */}
        {(stage === 'UPLOAD_RAW' || stage === 'VALIDATING' || stage === 'VALIDATION_DONE') && (
          <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-10 animate-in fade-in duration-500">
            <div className="mb-10 border-b border-slate-100 pb-6">
              <h2 className="text-2xl font-black text-slate-800 tracking-tight">Phase 1: Financial Validation</h2>
              <p className="text-slate-500 text-sm mt-1 font-medium italic">Validate Base & Additional schemes (Excluding VAN).</p>
            </div>
            {stage === 'UPLOAD_RAW' && (
              <DataInput onProcess={handleInitialUpload} isLoading={isProcessing} label="Upload Initial Scheme File" />
            )}
            {(stage === 'VALIDATING' || stage === 'VALIDATION_DONE') && (
              <div className="space-y-8">
                <ResultTable data={processedData} />
                <div className="flex justify-end">
                  <button
                    disabled={!isAllCompleted}
                    onClick={handleValidatedDownload}
                    className={`px-10 py-4 rounded-2xl font-black flex items-center transition-all ${
                      isAllCompleted ? 'bg-indigo-600 text-white shadow-xl hover:bg-indigo-700' : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {isAllCompleted ? "Approve & Go to Phase 2" : "Analyzing..."}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Phase 2: MDM Construction */}
        {(stage === 'UPLOAD_VALIDATED' || stage === 'UPLOAD_TEMPLATE' || stage === 'CONFIG_ASM' || stage === 'GENERATING_MDM' || stage === 'MDM_READY') && (
          <div className="bg-white rounded-3xl border border-indigo-100 shadow-2xl p-10 animate-in slide-in-from-bottom-10 duration-700">
            <div className="flex items-center space-x-6 mb-10">
              <div className="bg-indigo-600 p-4 rounded-2xl text-white shadow-lg shadow-indigo-200">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
              </div>
              <div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Phase 2: MDM_130 Architect</h2>
                <p className="text-slate-500 font-medium">Generating Base, Ret, WS, Rural, Sub, and Vikas records.</p>
              </div>
            </div>

            {stage === 'UPLOAD_VALIDATED' && (
              <div className="animate-in fade-in duration-500">
                <div className="bg-indigo-50 border border-indigo-100 text-indigo-800 p-5 rounded-2xl mb-8 flex items-center space-x-4 font-bold">
                  <span>Step A: Upload Validated CSV from Phase 1</span>
                </div>
                <DataInput onProcess={handleValidatedUpload} isLoading={isProcessing} label="Upload Validated CSV" />
              </div>
            )}

            {stage === 'UPLOAD_TEMPLATE' && (
              <div className="animate-in fade-in duration-500">
                <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 p-5 rounded-2xl mb-8 flex items-center space-x-4 font-bold">
                  <span>Step B: Upload MDM-130 Format Excel Template</span>
                </div>
                <DataInput onProcess={handleTemplateUpload} isLoading={isProcessing} label="Upload MDM-130 Template" />
              </div>
            )}

            {stage === 'CONFIG_ASM' && (
              <div className="max-w-xl animate-in fade-in duration-500">
                <label className="block mb-8">
                  <span className="text-slate-500 font-bold uppercase text-[11px] tracking-widest mb-3 block">ASM Official First Name</span>
                  <input type="text" value={asmName} onChange={(e) => setAsmName(e.target.value)} className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-indigo-500 outline-none font-black text-lg" placeholder="e.g. Rahul" />
                </label>
                <button onClick={startMDMGeneration} className="w-full bg-indigo-600 text-white py-5 rounded-2xl font-black text-lg shadow-2xl hover:bg-indigo-700 active:scale-95 transition-all">Build Final Scheme Dataset</button>
              </div>
            )}

            {stage === 'GENERATING_MDM' && (
              <div className="py-24 text-center">
                <div className="inline-block relative w-24 h-24 mb-6">
                  <div className="absolute inset-0 border-4 border-indigo-100 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
                </div>
                <h3 className="text-xl font-black text-slate-800">Architecting Sequential Schemes...</h3>
                <p className="text-slate-400 font-medium mt-2 italic">Strict sequence: Base → Ret → WS → Rural → Sub → Vikas</p>
              </div>
            )}

            {stage === 'MDM_READY' && validationReport && (
              <div className="animate-in fade-in duration-700">
                <div className={`mb-10 p-8 rounded-3xl border-2 flex items-center space-x-8 ${validationReport.isValid ? 'bg-emerald-50 border-emerald-100 text-emerald-800' : 'bg-rose-50 border-rose-100 text-rose-800'}`}>
                  <div className={`p-5 rounded-2xl ${validationReport.isValid ? 'bg-emerald-600' : 'bg-rose-600'} text-white shadow-lg`}><svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d={validationReport.isValid ? "M5 13l4 4L19 7" : "M6 18L18 6M6 6l12 12"} /></svg></div>
                  <div>
                    <h4 className="text-2xl font-black">{validationReport.isValid ? 'MDM Ready for Template Injection' : 'Sequential Error'}</h4>
                    <p className="font-bold opacity-80">{validationReport.isValid ? `System ready to populate ${mdmRows.length} records into your MDM-130 file.` : `Errors blocked processing.`}</p>
                  </div>
                </div>
                {!validationReport.isValid && (
                  <div className="mb-8 p-6 bg-rose-50 rounded-2xl border border-rose-100">
                    <ul className="space-y-2">{validationReport.errors.map((err, i) => <li key={i} className="text-sm font-bold text-rose-600">• {err}</li>)}</ul>
                  </div>
                )}
                <div className="overflow-x-auto rounded-3xl border border-slate-100 mb-10 shadow-sm">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-widest">
                      <tr><th className="px-6 py-5">ERP ID</th><th className="px-6 py-5">Channel</th><th className="px-6 py-5">Unit</th><th className="px-6 py-5 text-indigo-600">Disc%</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {mdmRows.slice(0, 30).map((row, i) => (
                        <tr key={i} className="hover:bg-slate-50 transition-colors font-medium">
                          <td className="px-6 py-4 text-indigo-600 font-mono font-black">{row.erp_id}</td>
                          <td className="px-6 py-4"><span className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-tighter ${row.channel === 'Base' ? 'bg-slate-200 text-slate-700' : 'bg-indigo-100 text-indigo-800'}`}>{row.channel}</span></td>
                          <td className="px-6 py-4 font-black text-slate-400 italic">{row.schemetype}</td>
                          <td className="px-6 py-4 font-black text-emerald-600">{row.discount_percent}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex justify-end pt-6">
                  <button disabled={!validationReport.isValid} onClick={handleFinalExport} className={`px-14 py-5 rounded-2xl font-black text-xl shadow-2xl transition-all flex items-center ${validationReport.isValid ? 'bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-[1.02]' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}>
                    <svg className="w-6 h-6 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    Populate Template & Download
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
