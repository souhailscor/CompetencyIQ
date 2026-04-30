import React, { useState } from 'react';
import { FileUpload } from './components/FileUpload';
import { Dashboard } from './components/Dashboard';
import { CompetencyTable } from './components/CompetencyTable';
import { StudentPortfolio } from './components/StudentPortfolio';
import { SCReport } from './components/SCReport';
import { analyzeExcel } from './services/excelService';
import { AnalysisResult } from './types';
import { LayoutDashboard, Table as TableIcon, Users, FileText, RefreshCw, GraduationCap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

type View = 'dashboard' | 'table' | 'students' | 'report';

export default function App() {
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<View>('dashboard');

  const handleFileSelect = async (file: File) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await analyzeExcel(file);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setError(null);
    setActiveView('dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-200">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">CompetencyIQ</h1>
              <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Intelligent Analysis</p>
            </div>
          </div>

          {result && (
            <button
              onClick={reset}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              Analyze New File
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <AnimatePresence mode="wait">
          {!result ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center justify-center min-h-[60vh]"
            >
              <div className="text-center mb-12">
                <h2 className="text-4xl font-extrabold text-slate-900 mb-4 tracking-tight">
                  Intelligent Excel Analysis
                </h2>
                <p className="text-lg text-slate-500 max-w-xl mx-auto">
                  Upload any student competency spreadsheet. Our AI-driven system automatically detects structures, subjects, and performance patterns.
                </p>
              </div>
              <FileUpload 
                onFileSelect={handleFileSelect} 
                isLoading={isLoading} 
                error={error} 
              />
            </motion.div>
          ) : (
            <motion.div
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8"
            >
              {/* Navigation Tabs */}
              <div className="flex items-center gap-1 p-1 bg-slate-200/50 rounded-xl w-fit">
                <TabButton 
                  active={activeView === 'dashboard'} 
                  onClick={() => setActiveView('dashboard')}
                  icon={<LayoutDashboard className="w-4 h-4" />}
                  label="Dashboard"
                />
                <TabButton 
                  active={activeView === 'table'} 
                  onClick={() => setActiveView('table')}
                  icon={<TableIcon className="w-4 h-4" />}
                  label="Detailed Table"
                />
                <TabButton 
                  active={activeView === 'students'} 
                  onClick={() => setActiveView('students')}
                  icon={<Users className="w-4 h-4" />}
                  label="Student Portfolios"
                />
                <TabButton 
                  active={activeView === 'report'} 
                  onClick={() => setActiveView('report')}
                  icon={<FileText className="w-4 h-4" />}
                  label="SC Report"
                />
              </div>

              {/* View Content */}
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                {activeView === 'dashboard' && <Dashboard data={result} />}
                {activeView === 'table' && <CompetencyTable data={result} />}
                {activeView === 'students' && <StudentPortfolio data={result} />}
                {activeView === 'report' && <SCReport data={result} />}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-400 text-sm">
          All Rights Reserved SB 20026
        </div>
      </footer>
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200",
        active 
          ? "bg-white text-blue-600 shadow-sm" 
          : "text-slate-500 hover:text-slate-700 hover:bg-white/50"
      )}
    >
      {icon}
      {label}
    </button>
  );
}
