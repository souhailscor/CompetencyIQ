import { AnalysisResult, CompetencyStats, Grade } from '../types';
import { cn } from '../lib/utils';

interface CompetencyTableProps {
  data: AnalysisResult;
}

const GRADE_STYLES: Record<Grade, string> = {
  A: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  B: 'bg-blue-50 text-blue-700 border-blue-100',
  C: 'bg-amber-50 text-amber-700 border-amber-100',
  D: 'bg-red-50 text-red-700 border-red-100',
};

export function CompetencyTable({ data }: CompetencyTableProps) {
  return (
    <div className="glass-card rounded-2xl overflow-hidden">
      <div className="p-6 border-b border-slate-100">
        <h3 className="text-lg font-bold text-slate-900">Detailed Analysis</h3>
        <p className="text-sm text-slate-500">Breakdown of performance by competency</p>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/50">
              <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Competency</th>
              <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">A</th>
              <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">B</th>
              <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">C</th>
              <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">D</th>
              <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">Total</th>
              <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Success %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.stats.map((stat) => {
              const successPercent = ((stat.counts.A + stat.counts.B) / stat.total * 100).toFixed(1);
              
              return (
                <tr key={stat.code} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-mono font-bold text-slate-700">{stat.code}</span>
                      <span className="text-[10px] text-slate-500 truncate max-w-[200px]" title={stat.name}>
                        {stat.name}
                      </span>
                    </div>
                  </td>
                  <GradeCell count={stat.counts.A} grade="A" />
                  <GradeCell count={stat.counts.B} grade="B" />
                  <GradeCell count={stat.counts.C} grade="C" />
                  <GradeCell count={stat.counts.D} grade="D" />
                  <td className="px-6 py-4 text-center font-medium text-slate-600">
                    {stat.total}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-blue-500 transition-all duration-500" 
                          style={{ width: `${successPercent}%` }}
                        />
                      </div>
                      <span className="text-sm font-bold text-slate-900">{successPercent}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function GradeCell({ count, grade }: { count: number, grade: Grade }) {
  return (
    <td className="px-6 py-4 text-center">
      <span className={cn(
        "inline-flex items-center justify-center min-w-[2.5rem] px-2 py-1 rounded-lg border text-sm font-bold",
        GRADE_STYLES[grade]
      )}>
        {count}
      </span>
    </td>
  );
}
