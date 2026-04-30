import React, { useRef, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { AnalysisResult } from '../types';
import { Users, BookOpen, GraduationCap, TrendingUp, Download, Loader2 } from 'lucide-react';
import { exportToWord } from '../services/wordService';
import { toPng } from 'html-to-image';

interface DashboardProps {
  data: AnalysisResult;
}

const GRADE_COLORS = {
  A: '#22c55e', // green-500
  B: '#3b82f6', // blue-500
  C: '#f59e0b', // amber-500
  D: '#ef4444', // red-500
};

export function Dashboard({ data }: DashboardProps) {
  const [isExporting, setIsExporting] = useState(false);
  const chartRefs = useRef<(HTMLDivElement | null)[]>([]);
  
  // Group stats by category
  const categories = Array.from(new Set(data.stats.map(s => s.category || 'General')));
  
  const totalGrades = data.stats.reduce((acc, stat) => acc + stat.total, 0);
  const aGrades = data.stats.reduce((acc, stat) => acc + stat.counts.A, 0);
  const bGrades = data.stats.reduce((acc, stat) => acc + stat.counts.B, 0);
  const successRate = totalGrades > 0 ? ((aGrades + bGrades) / totalGrades * 100).toFixed(1) : '0';

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const images: string[] = [];
      for (const ref of chartRefs.current) {
        if (ref) {
          const dataUrl = await toPng(ref, { backgroundColor: '#ffffff', quality: 1 });
          images.push(dataUrl);
        }
      }
      await exportToWord(data, images);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Summary Stats & Actions */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 flex-1 w-full">
          <StatCard 
            icon={<Users className="w-5 h-5" />}
            label="Total Students"
            value={data.students.length}
            color="blue"
          />
          <StatCard 
            icon={<BookOpen className="w-5 h-5" />}
            label="Competencies"
            value={data.competencies.length}
            color="indigo"
          />
          <StatCard 
            icon={<GraduationCap className="w-5 h-5" />}
            label="Subject"
            value={data.subject}
            color="emerald"
          />
          <StatCard 
            icon={<GraduationCap className="w-5 h-5" />}
            label="Level"
            value={data.level !== 'Unknown' ? `المستوى ${data.level}` : 'Detected'}
            color="indigo"
          />
          <StatCard 
            icon={<TrendingUp className="w-5 h-5" />}
            label="Success Rate"
            value={`${successRate}%`}
            color="amber"
          />
        </div>
        
        <button
          onClick={handleExport}
          disabled={isExporting}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-all shadow-lg shadow-blue-200 shrink-0"
        >
          {isExporting ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Download className="w-5 h-5" />
          )}
          {isExporting ? 'جاري التحميل...' : 'تحميل التقرير (Word)'}
        </button>
      </div>

      {/* Unified Chart Section */}
      <div className="glass-card rounded-2xl p-6 flex flex-col bg-white">
        <div className="mb-6">
          <h3 className="text-sm font-bold text-blue-600 uppercase tracking-wider mb-1">توزيع المستويات حسب الكفايات</h3>
          <h4 className="text-lg font-bold text-slate-900">مبيان إجمالي لجميع الكفايات</h4>
        </div>

        <div 
          ref={el => { chartRefs.current[0] = el; }}
          className="h-[500px] w-full mt-auto"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
              data={data.stats.map(stat => ({ name: stat.code, ...stat.counts }))} 
              margin={{ top: 10, right: 10, left: -20, bottom: 40 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748b', fontSize: 11, fontWeight: 'bold' }}
                interval={0}
                angle={-45}
                textAnchor="end"
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748b', fontSize: 10 }}
              />
              <Tooltip 
                cursor={{ fill: '#f1f5f9' }}
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Legend iconType="circle" wrapperStyle={{ paddingTop: '40px', fontSize: '12px' }} />
              <Bar dataKey="A" fill={GRADE_COLORS.A} radius={[4, 4, 0, 0]} />
              <Bar dataKey="B" fill={GRADE_COLORS.B} radius={[4, 4, 0, 0]} />
              <Bar dataKey="C" fill={GRADE_COLORS.C} radius={[4, 4, 0, 0]} />
              <Bar dataKey="D" fill={GRADE_COLORS.D} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Student Breakdown Section */}
      <div className="glass-card rounded-2xl p-6 bg-white overflow-hidden">
        <div className="mb-6">
          <h3 className="text-sm font-bold text-blue-600 uppercase tracking-wider mb-1">نتائج التلاميذ الفردية</h3>
          <h4 className="text-lg font-bold text-slate-900">تحليل مستوى التحكم لكل تلميذ</h4>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-3 text-sm font-bold text-slate-600">التلميذ</th>
                <th className="px-4 py-3 text-sm font-bold text-slate-600">عدد الكفايات</th>
                <th className="px-4 py-3 text-sm font-bold text-slate-600 text-center">ألف (A)</th>
                <th className="px-4 py-3 text-sm font-bold text-slate-600 text-center">باء (B)</th>
                <th className="px-4 py-3 text-sm font-bold text-slate-600 text-center">جيم (C)</th>
                <th className="px-4 py-3 text-sm font-bold text-slate-600 text-center">دال (D)</th>
                <th className="px-4 py-3 text-sm font-bold text-slate-600">نسبة التحكم</th>
              </tr>
            </thead>
            <tbody>
              {data.students.map((student, idx) => {
                const grades = Object.values(student.grades);
                const a = grades.filter(g => g === 'A').length;
                const b = grades.filter(g => g === 'B').length;
                const total = grades.length;
                const rate = total > 0 ? ((a + b) / total * 100).toFixed(0) : '0';
                
                return (
                  <tr key={student.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-900">{student.name}</td>
                    <td className="px-4 py-3 text-slate-600">{total}</td>
                    <td className="px-4 py-3 text-center"><span className="px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-bold">{a}</span></td>
                    <td className="px-4 py-3 text-center"><span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">{b}</span></td>
                    <td className="px-4 py-3 text-center"><span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">{grades.filter(g => g === 'C').length}</span></td>
                    <td className="px-4 py-3 text-center"><span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-bold">{grades.filter(g => g === 'D').length}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${Number(rate) >= 70 ? 'bg-green-500' : Number(rate) >= 50 ? 'bg-blue-500' : 'bg-amber-500'}`}
                            style={{ width: `${rate}%` }}
                          />
                        </div>
                        <span className="text-sm font-bold text-slate-700 w-10 text-left">{rate}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode, label: string, value: string | number, color: string }) {
  const colors: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
  };

  return (
    <div className="glass-card rounded-2xl p-6 flex items-center gap-4">
      <div className={`p-3 rounded-xl border ${colors[color]}`}>
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
      </div>
    </div>
  );
}
