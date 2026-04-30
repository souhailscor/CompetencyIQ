import { AnalysisResult, Student, Grade } from '../types';
import { cn } from '../lib/utils';
import { Search, User, Info, ChevronRight, ThumbsUp, ThumbsDown, Target } from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface StudentPortfolioProps {
  data: AnalysisResult;
}

const GRADE_COLORS: Record<Grade, string> = {
  A: 'bg-emerald-500',
  B: 'bg-blue-500',
  C: 'bg-amber-500',
  D: 'bg-red-500',
};

export function StudentPortfolio({ data }: StudentPortfolioProps) {
  const [search, setSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);

  const filteredStudents = data.students.filter(s => 
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Student Portfolios</h3>
          <p className="text-sm text-slate-500">Individual performance tracking and support plans</p>
        </div>
        <div className="relative max-w-xs w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search students..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredStudents.map((student) => (
          <div key={student.id} className="glass-card rounded-2xl p-6 flex flex-col">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 leading-tight">{student.name}</h4>
                <p className="text-xs text-slate-500">{Object.keys(student.grades).length} Competencies</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-6">
              {data.competencies.map(comp => {
                const grade = student.grades[comp];
                if (!grade) return null;
                return (
                  <div 
                    key={comp}
                    className="flex items-center gap-1.5 px-2 py-1 bg-slate-50 border border-slate-100 rounded-lg group relative"
                    title={data.competencyNames[comp]}
                  >
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">{comp}</span>
                    <div className={cn("w-2 h-2 rounded-full", GRADE_COLORS[grade])} />
                    <span className="text-xs font-bold text-slate-700">{grade}</span>
                  </div>
                );
              })}
            </div>

            <button
              onClick={() => setSelectedStudent(selectedStudent === student.id ? null : student.id)}
              className="mt-auto w-full flex items-center justify-center gap-2 py-2.5 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all group"
            >
              <Info className="w-4 h-4" />
              SC - تقرير التتبع والدعم
              <ChevronRight className={`w-4 h-4 transition-transform ${selectedStudent === student.id ? 'rotate-90' : ''}`} />
            </button>

            <AnimatePresence>
              {selectedStudent === student.id && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-emerald-600 text-xs font-bold">
                        <ThumbsUp className="w-3 h-3" /> مكامن القوة
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        يظهر المتعلم تحكماً جيداً في المهارات الأساسية المرتبطة بـ {
                          Object.entries(student.grades)
                            .filter(([_, g]) => g === 'A' || g === 'B')
                            .slice(0, 2)
                            .map(([c]) => c)
                            .join(' و ') || 'المكتسبات السابقة'
                        }.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-red-600 text-xs font-bold">
                        <ThumbsDown className="w-3 h-3" /> مكامن الضعف
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        يواجه صعوبات في {
                          Object.entries(student.grades)
                            .filter(([_, g]) => g === 'C' || g === 'D')
                            .slice(0, 2)
                            .map(([c]) => c)
                            .join(' و ') || 'تطبيق القواعد المعقدة'
                        }.
                      </p>
                    </div>

                    <div className="p-3 bg-blue-50 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-blue-700 text-xs font-bold">
                        <Target className="w-3 h-3" /> طريقة الدعم
                      </div>
                      <ul className="text-[10px] text-blue-600 space-y-1 list-disc list-inside">
                        <li>إعادة شرح المفاهيم الأساسية المتعثرة</li>
                        <li>تقديم تمارين تطبيقية متدرجة الصعوبة</li>
                        <li>العمل ضمن مجموعات الأقران</li>
                      </ul>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
}
