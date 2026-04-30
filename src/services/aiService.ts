import { AnalysisResult } from "../types";

export async function generateAIReport(data: any): Promise<string> {
  console.log("[AI Service] Starting report generation...");
  
  // Set a 30s timeout as requested by user (Step 7)
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    console.warn("[AI Service] Request timed out after 30 seconds");
    controller.abort();
  }, 30000);

  try {
    console.log("[AI Service] Sending request to /api/generate-report");
    const response = await fetch('/api/generate-report', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: response.statusText }));
      console.error("[AI Service] API Error:", errorData.error);
      throw new Error(errorData.error || `API Error: ${response.status}`);
    }
    
    console.log("[AI Service] Response received successfully");
    const result = await response.json();
    return result.report;
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      console.error("[AI Service] Timeout error caught");
      throw new Error("فشل إنشاء التقرير: انتهت مهلة الاتصال (30s)");
    }
    console.error("[AI Service] Error during generation:", error.message);
    throw error; // Rethrow to let the UI handle the "Show exact API error" requirement
  }
}

export function generateFallbackReport(data: AnalysisResult, isFrench: boolean): string {
  const totalStats = data.stats.reduce((acc, s) => ({
    A: acc.A + s.counts.A,
    B: acc.B + s.counts.B,
    C: acc.C + s.counts.C,
    D: acc.D + s.counts.D,
    total: acc.total + s.total
  }), { A: 0, B: 0, C: 0, D: 0, total: 0 });

  const successRate = ((totalStats.A + totalStats.B) / totalStats.total * 100).toFixed(1);
  const supportRate = ((totalStats.C + totalStats.D) / totalStats.total * 100).toFixed(1);
  const strongStats = data.stats.filter(s => ((s.counts.A + s.counts.B) / s.total * 100) > 70);
  const weakStats = data.stats.filter(s => ((s.counts.A + s.counts.B) / s.total * 100) < 50);

  if (isFrench) {
    return `
# RAPPORT DE SYNTHÈSE PÉDAGOGIQUE INSTITUTIONNEL

## 1. Introduction et Contexte
Ce rapport présente une analyse exhaustive des acquis des élèves pour la matière **${data.subject}** (${data.level}). Il s'inscrit dans une démarche de pilotage pédagogique visant à optimiser les apprentissages par un diagnostic précis des performances.

## 2. Analyse de la Performance Globale
L'examen des données révèle un taux de réussite globale de **${successRate}%**. Ce résultat indique que la majorité des élèves ont atteint les seuils de maîtrise attendus, bien qu'un reliquat de **${supportRate}%** d'élèves nécessite une intervention pédagogique ciblée pour combler les lacunes identifiées.

## 3. Diagnostic des Points Forts
Une analyse fine des résultats montre une excellente appropriation des compétences liées à : **${strongStats.map(s => s.name).join(', ') || "divers domaines clés"}**. Cette réussite témoigne de l'efficacité des pratiques d'enseignement mises en œuvre dans ces axes spécifiques.

## 4. Analyse des Difficultés et Zones de Fragilité
Malgré les réussites globales, des points de vigilance subsistent, notamment pour : **${weakStats.map(s => s.name).join(', ') || "certaines compétences spécifiques"}**. Ces zones de fragilité requièrent une analyse de l'erreur pour identifier les blocages cognitifs des apprenants.

## 5. Plan d'Action et de Soutien
Le plan de remédiation s'articulera autour de :
- Organiser des ateliers de remédiation ciblés pour les compétences dont le taux de maîtrise est inférieur à 50%.
- Utiliser des approches différenciées pour répondre aux besoins spécifiques des élèves en difficulté.
- Consolider les acquis par des activités de renforcement pour les élèves ayant déjà atteint le niveau B.

## 6. Recommandations et Conclusion
Il est recommandé d'intensifier le suivi individualisé et de favoriser l'apprentissage coopératif. La mise en œuvre des actions proposées devrait permettre une progression significative des indicateurs de performance lors de la prochaine évaluation.
`.trim();
  }

  return `
# التقرير التربوي المفصل: تحليل مكتسبات المتعلمين وخطة الريادة البيداغوجية

## أولاً: مقدمة وسياق عملية التقييم
يأتي هذا التقرير في إطار تتبع وتقويم التعلمات لمادة **${data.subject}** (المستوى: **${data.level}**)، حيث يهدف إلى تقديم قراءة بيداغوجية تحليلية لنتائج المتعلمين ووضع خارطة طريق للتدخل والمعالجة والارتقاء بالمستوى التعليمي.

## ثانياً: تحليل الأداء العام والقراءة الإحصائية
تشير المعطيات الإحصائية المرصودة إلى تحقيق نسبة نجاح وتحكم بلغت **${successRate}%**، وهي نسبة تعكس مستوى مقبولاً من التحكم العام في الكفايات المسطرة رغم تفاوت الأداء بين المتعلمين. في المقابل، تظل نسبة **${supportRate}%** من المتعلمين في حاجة ماسة إلى مواكبة ودعم لتجاوز التعثرات المرصودة.

## ثالثاً: تشخيص المكتسبات ونقاط القوة
أبانت النتائج عن تمكن لافت للمتعلمين في الكفايات المرتبطة بـ: **${strongStats.map(s => s.name).join('، ') || "مجالات متعددة"}**. ويظهر هذا التفوق نجاعة المقاربات الديداكتيكية المعتمدة في هذه المحاور وقدرة المتعلمين على استيعاب مفاهيمها الأساسية.

## رابعاً: تحليل التعثرات ومجالات التدخل
رغم المؤشرات الإيجابية، يلاحظ وجود صعوبات بيداغوجية في: **${weakStats.map(s => s.name).join('، ') || "بعض الكفايات النوعية"}**. تتطلب هذه التعثرات وقفة تحليلية لتفكيك أسباب الضعف، سواء كانت مرتبطة بنقص المكتسبات القبلية أو بطرائق المعالجة الديداكتيكية.

## خامساً: خطة عمل الدعم والمعالجة المندمجة
لمعالجة هذه التعثرات، تقرر تفعيل الإجراءات التالية:
- تفييء المتعلمين حسب نوع الصعوبات وتخصيص حصص دعم مركزة للكفايات المتعثرة.
- اعتماد وضعيات ديداكتيكية مبسطة تركز على الجوانب الأكثر استعصاءً لدى المتعلمين.
- تفعيل مبدأ التعلم بالأقران لتعزيز التفاعل الإيجابي وتجاوز العوائق النفسية أمام التعلم.

## سادساً: التوصيات والخاتمة
نوصي بضرورة الاستمرار في نهج التقويم التكويني المستمر وتنويع الوسائل التعليمية المعتمدة. إن التنزيل السليم لخطة الدعم كفيل بالرفع من جودة التعلمات وتحسين نسب التحكم في المحطات القادمة.
`.trim();
}
