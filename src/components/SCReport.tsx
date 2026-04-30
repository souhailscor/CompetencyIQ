import React, { useState } from 'react';
import { AnalysisResult } from '../types';
import { ThumbsUp, ThumbsDown, Target, ShieldAlert, Lightbulb, Users, ClipboardCheck, Sparkles, Download, Loader2 } from 'lucide-react';
import { generateAIReport, generateFallbackReport } from '../services/aiService';
import { exportSCReportToWord } from '../services/wordService';
import ReactMarkdown from 'react-markdown';
import { AlertCircle } from 'lucide-react';

interface SCReportProps {
  data: AnalysisResult;
}

export function SCReport({ data }: SCReportProps) {
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const totalGrades = data.stats.reduce((acc, stat) => acc + stat.total, 0);
  const aGrades = data.stats.reduce((acc, stat) => acc + stat.counts.A, 0);
  const bGrades = data.stats.reduce((acc, stat) => acc + stat.counts.B, 0);
  const cGrades = data.stats.reduce((acc, stat) => acc + stat.counts.C, 0);
  const dGrades = data.stats.reduce((acc, stat) => acc + stat.counts.D, 0);

  const successRate = totalGrades > 0 ? ((aGrades + bGrades) / totalGrades * 100).toFixed(1) : '0';
  const weakRate = totalGrades > 0 ? ((cGrades + dGrades) / totalGrades * 100).toFixed(1) : '0';

  const topCompetencies = [...data.stats]
    .sort((a, b) => (b.counts.A + b.counts.B) / b.total - (a.counts.A + a.counts.B) / a.total)
    .slice(0, 3);

  const lowCompetencies = [...data.stats]
    .sort((a, b) => (b.counts.C + b.counts.D) / b.total - (a.counts.C + a.counts.D) / a.total)
    .slice(0, 3);

  const handleGenerateAI = async () => {
    console.log("[SCReport] Report generation button clicked");
    setIsGenerating(true);
    setGenerationError(null);
    setAiReport(null);

    try {
      const enrichedData = {
        subject: data.subject,
        level: data.level,
        studentCount: data.students.length,
        className: data.fileName.replace(/\.[^/.]+$/, ""), 
        overallSuccessRate: successRate,
        supportRate: weakRate,
        competencies: data.stats.map(s => s.name),
        competencyPercentages: data.stats.map(s => ((s.counts.A + s.counts.B) / s.total * 100).toFixed(1)),
        strongCompetencies: topCompetencies.map(s => s.name),
        weakCompetencies: lowCompetencies.map(s => s.name),
        studentPerformanceSummary: `Total students: ${data.students.length}. Success: ${successRate}%, Support needed: ${weakRate}%`,
        chartsData: data.stats.map(s => ({ name: s.name, control: (s.counts.A + s.counts.B), weak: (s.counts.C + s.counts.D) })),
        tableData: data.stats.map(s => ({ code: s.code, name: s.name, A: s.counts.A, B: s.counts.B, C: s.counts.C, D: s.counts.D }))
      };

      console.log("[SCReport] Calling generateAIReport service with enriched data");
      const report = await generateAIReport(enrichedData);
      console.log("[SCReport] AI Report received successfully");
      setAiReport(report);
    } catch (error: any) {
      console.error("[SCReport] Generation failed:", error.message);
      setGenerationError(error.message);
    } finally {
      console.log("[SCReport] Generation process finished");
      setIsGenerating(false);
    }
  };

  const handleGenerateFallback = () => {
    console.log("[SCReport] Generating local fallback report");
    const isFrench = data.subject.toLowerCase().includes('français') || data.subject.toLowerCase().includes('french');
    const report = generateFallbackReport(data, isFrench);
    setAiReport(report);
    setGenerationError(null);
  };

  const handleDownload = async () => {
    if (!aiReport) return;
    setIsExporting(true);
    try {
      await exportSCReportToWord(data, aiReport);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Executive Summary */}
      <div className="glass-card rounded-3xl p-8 bg-gradient-to-br from-blue-600 to-indigo-700 text-white border-none shadow-xl shadow-blue-200">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">التقرير التركيبي للمرحلة</h2>
            <p className="text-blue-100 opacity-90">تحليل شامل للأداء العام والتدخلات البيداغوجية المقترحة</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <div className="bg-white/10 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/20 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-200 mb-1">نسبة التحكم</p>
              <p className="text-3xl font-black">{successRate}%</p>
            </div>
            <div className="bg-white/10 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/20 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-200 mb-1">فئة الدعم</p>
              <p className="text-3xl font-black">{weakRate}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* AI Report Generator Button & Error Handling */}
      {!aiReport ? (
        <div className="flex flex-col items-center gap-6 py-8">
          {generationError && (
            <div className="w-full max-w-2xl bg-red-50 border border-red-100 p-6 rounded-2xl animate-in fade-in slide-in-from-top-4 duration-300">
              <div className="flex items-start gap-4">
                <div className="p-2 bg-red-100 rounded-lg text-red-600">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <h4 className="text-red-900 font-bold mb-1">فشل صياغة التقرير الذكي</h4>
                  <p className="text-red-700 text-sm mb-4 leading-relaxed">{generationError}</p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={handleGenerateAI}
                      className="px-4 py-2 bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 transition-colors"
                    >
                      إعادة المحاولة
                    </button>
                    <button
                      onClick={handleGenerateFallback}
                      className="px-4 py-2 bg-white text-red-600 border border-red-200 rounded-xl text-sm font-bold hover:bg-red-50 transition-colors"
                    >
                      توليد تقرير محلي بديل
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <button
            onClick={handleGenerateAI}
            disabled={isGenerating}
            className="flex items-center gap-3 px-8 py-4 bg-slate-900 text-white rounded-2xl font-bold text-lg hover:bg-slate-800 transition-all shadow-xl disabled:opacity-50 disabled:cursor-not-allowed group border border-slate-700"
          >
            {isGenerating ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <Sparkles className="w-6 h-6 text-amber-400 group-hover:scale-110 transition-transform" />
            )}
            {isGenerating ? 'جاري صياغة التقرير...' : 'صياغة التقرير'}
          </button>
          
          <p className="text-slate-400 text-sm">يتم التوليد باستخدام نموذج Gemini 3.1 Pro</p>
        </div>
      ) : (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-amber-500" />
              التقرير المولد بالذكاء الاصطناعي
            </h3>
            <button
              onClick={handleDownload}
              disabled={isExporting}
              className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
            >
              {isExporting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
              تحميل التقرير (Word)
            </button>
          </div>
          
          <div className="glass-card rounded-3xl p-10 bg-white border-slate-200 shadow-xl shadow-slate-200/50 max-w-none">
            <div 
              dir={data.subject.toLowerCase().includes('français') || data.subject.toLowerCase().includes('french') ? 'ltr' : 'rtl'} 
              className={`prose prose-slate max-w-none 
                prose-headings:text-blue-900 prose-headings:font-black 
                prose-h1:text-4xl prose-h1:pb-4 prose-h1:border-b-4 prose-h1:border-blue-600 prose-h1:mb-8
                prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-4 prose-h2:bg-slate-50 prose-h2:p-4 prose-h2:rounded-xl prose-h2:border-r-8 prose-h2:border-blue-500
                prose-p:text-slate-700 prose-p:leading-relaxed prose-p:text-lg
                prose-li:text-slate-700 prose-li:text-lg
                prose-strong:text-blue-700
                ${data.subject.toLowerCase().includes('français') || data.subject.toLowerCase().includes('french') ? 'text-left' : 'text-right'}
              `}
            >
              <ReactMarkdown>{aiReport}</ReactMarkdown>
            </div>
          </div>
          
          <button 
            onClick={() => setAiReport(null)}
            className="text-sm text-slate-400 hover:text-slate-600 transition-colors"
          >
            إعادة توليد التقرير...
          </button>
        </div>
      )}

      {/* Standard Sections (Visible if AI report not yet generated or as fallback) */}
      {!aiReport && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Positive Aspects */}
            <div className="space-y-6">
              <SectionHeader icon={<ThumbsUp className="text-emerald-500" />} title="الإيجابيات ونقاط القوة" />
              <div className="grid gap-4">
                {topCompetencies.map(comp => (
                  <div key={comp.code} className="glass-card rounded-2xl p-5 border-emerald-100 hover:shadow-md transition-all">
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-mono font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded text-sm">{comp.code}</span>
                      <span className="text-sm font-bold text-slate-400">{((comp.counts.A + comp.counts.B) / comp.total * 100).toFixed(0)}% تحكم</span>
                    </div>
                    <p className="text-slate-700 font-medium leading-relaxed">{comp.name}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Areas for Improvement */}
            <div className="space-y-6">
              <SectionHeader icon={<ShieldAlert className="text-red-500" />} title="الصعوبات ونقاط الضعف" />
              <div className="grid gap-4">
                {lowCompetencies.map(comp => (
                  <div key={comp.code} className="glass-card rounded-2xl p-5 border-red-100 hover:shadow-md transition-all">
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-mono font-bold text-red-600 bg-red-50 px-2 py-1 rounded text-sm">{comp.code}</span>
                      <span className="text-sm font-bold text-slate-400">{((comp.counts.C + comp.counts.D) / comp.total * 100).toFixed(0)}% تعثر</span>
                    </div>
                    <p className="text-slate-700 font-medium leading-relaxed">{comp.name}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Support Plan */}
          <div className="glass-card rounded-3xl p-8 border-blue-100 bg-blue-50/30">
            <SectionHeader icon={<ClipboardCheck className="text-blue-600" />} title="خطة الدعم والمعالجة المقترحة" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
              <SupportCard 
                title="الدعم الفوري"
                description="تخصيص حصص للدعم المندمج لمعالجة التعثرات البسيطة من خلال أنشطة موازية."
                icon={<Users className="w-6 h-6" />}
              />
              <SupportCard 
                title="المعالجة المركزة"
                description="اعتماد بيداغوجيا الخطأ وتفكيك الصعوبات إلى مهام بسيطة قابلة للإنجاز."
                icon={<Target className="w-6 h-6" />}
              />
              <SupportCard 
                title="التتبع الفردي"
                description="وضع بطاقات تتبع فردية للمتعلمين المتعثرين جداً لضمان مواكبة مستمرة."
                icon={<Users className="w-6 h-6" />}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function SectionHeader({ icon, title }: { icon: React.ReactNode, title: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="p-2 bg-white rounded-xl shadow-sm border border-slate-100">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-slate-800">{title}</h3>
    </div>
  );
}

function SupportCard({ title, description, icon }: { title: string, description: string, icon: React.ReactNode }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-blue-100 shadow-sm hover:shadow-md transition-all">
      <div className="text-blue-600 mb-4">{icon}</div>
      <h4 className="font-bold text-slate-900 mb-2">{title}</h4>
      <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
    </div>
  );
}
