import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route for AI Report Generation via Google Gemini
  app.post("/api/generate-report", async (req, res) => {
    console.log("[Server] Received report generation request");
    
    // Set a very long timeout for this specific route (5 minutes)
    // Gemini can take time for very long reports
    req.setTimeout(300000); 
    
    try {
      const data = req.body; // Analysis data
      if (!data) {
        console.error("[Server] Missing analysis data in request body");
        return res.status(400).json({ error: "Missing analysis data" });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "PASTE_GEMINI_KEY_HERE" || apiKey === "") {
        console.error("[Server] GEMINI_API_KEY is missing or not configured correctly in .env");
        return res.status(500).json({ error: "GEMINI_API_KEY is missing. Please add your key to the .env file." });
      }

      // Initialize Gemini AI
      const ai = new GoogleGenAI({ apiKey });
      
      const subjectStr = (data.subject || '').toLowerCase();
      // Logic for language:
      // Arabic / اللغة العربية -> Arabic
      // French / اللغة الفرنسية / Français -> French
      // Mathematics / الرياضيات / Mathématiques -> Arabic
      const isFrench = subjectStr.includes('français') || subjectStr.includes('french');
      const isMath = subjectStr.includes('math'); // Includes Mathematics / الرياضيات
      
      const targetLanguage = isFrench ? 'French' : 'Arabic';
      
      console.log(`[Server] Generating prompt for subject: ${data.subject}, language: ${targetLanguage}`);
      
      const prompt = targetLanguage === 'French' ? `
        Rédigez un RAPPORT PÉDAGOGIQUE ANALYTIQUE DÉTAILLÉ (entre 1000 et 1400 mots).
        Vous êtes un inspecteur de l'éducation nationale expérimenté ou un conseiller pédagogique expert.
        Le ton doit être professionnel, analytique, nuancé et hautement constructif.
        
        DONNÉES DU DIAGNOSTIC :
        - Matière : ${data.subject}
        - Niveau : ${data.level}
        - Effectif : ${data.studentCount}
        - Classe : ${data.className}
        - Taux de réussite globale : ${data.overallSuccessRate}%
        - Taux de besoin de soutien : ${data.supportRate}%
        
        RÉSULTATS PAR COMPÉTENCE :
        ${data.competencies.map((c: any, i: number) => `- ${c}: ${data.competencyPercentages[i]}%`).join('\n')}
        
        COMPÉTENCES FORTES : ${data.strongCompetencies.join(', ') || 'Aucune'}
        COMPÉTENCES FRAGILES : ${data.weakCompetencies.join(', ') || 'Aucune'}
        
        RÈGLES D'ÉCRITURE :
        - NE FAITES PAS un court résumé. Le rapport doit être LONG et exhaustif.
        - INTERPRÉTEZ les chiffres, ne vous contentez pas de les citer.
        - Si une compétence n'a qu'un code technique (ex: PO1, LF1), transformez-le en une description pédagogique significative.
        - Identifiez des zones d'amélioration même si les résultats sont bons.
        
        STRUCTURE OBLIGATOIRE (Utilisez H1, H2, H3 en Markdown) :
        # Rapport pédagogique analytique détaillé
        ## Introduction générale
        ## Données générales de la classe
        ## Analyse statistique globale
        ## Analyse des compétences
        ### Compétences maîtrisées
        ### Compétences nécessitant un soutien
        ## Points forts
        ## Points faibles
        ## Plan de soutien détaillé (Pour chaque compétence fragile, inclure : Nature de la difficulté, Cause probable, Activités de soutien pratiques, Modalités de travail en classe, Durée suggérée, Indicateur de progrès)
        ## Recommandations pédagogiques
        ## Conclusion
      ` : `
        صغ تقريراً تربوياً تحليلياً مفصلاً (بين 1000 و 1400 كلمة).
        أنت مفتش تربوي خبير أو مستشار بيداغوجي متمرس.
        يجب أن يكون الأسلوب مهنياً، تحليلياً، دقيقاً وبناءً للغاية.
        
        معطيات التشخيص:
        - المادة: ${data.subject}
        - المستوى: ${data.level}
        - عدد التلاميذ: ${data.studentCount}
        - اسم القسم: ${data.className}
        - نسبة النجاح العامة: ${data.overallSuccessRate}%
        - نسبة الحاجة للدعم: ${data.supportRate}%
        
        نتائج الكفايات:
        ${data.competencies.map((c: any, i: number) => `- ${c}: ${data.competencyPercentages[i]}%`).join('\n')}
        
        الكفايات المتحكم فيها: ${data.strongCompetencies.join('، ') || 'لا يوجد'}
        الكفايات المتعثرة: ${data.weakCompetencies.join('، ') || 'لا يوجد'}
        
        قواعد الكتابة:
        - لا تكتب ملخصاً قصيراً. التقرير يجب أن يكون طويلاً وشاملاً.
        - فسر الأرقام ولا تكتفِ بسردها.
        - إذا كانت الكفاية تحمل كوداً تقنياً فقط (مثل PO1)، أعد صيغتها كوصوف بيداغوجي ذي معنى.
        - حدد مجالات التحسين حتى لو كانت النتائج مرتفعة.
        
        الهيكل الإلزامي (استخدم H1, H2, H3):
        # تقرير تربوي تحليلي مفصل
        ## مقدمة عامة
        ## المعطيات العامة للقسم
        ## التحليل الإحصائي العام
        ## تحليل نتائج الكفايات
        ### الكفايات المتحكم فيها
        ### الكفايات التي تحتاج إلى دعم
        ## نقاط القوة
        ## نقاط الضعف
        ## خطة الدعم المفصلة (لكل كفاية متعثرة، أدرج: طبيعة التعثر، سبب محتمل، أنشطة دعم عملية، طريقة الاشتغال داخل القسم، مدة مقترحة للدعم، مؤشر قياس التحسن)
        ## توصيات تربوية
        ## خاتمة
      `;

      console.log("[Server] Calling Gemini API...");
      
      const response = await ai.models.generateContent({
        model: "gemini-1.5-flash",
        contents: prompt
      });

      const content = response.text;

      if (!content) {
        console.error("[Server] Empty content received from Gemini");
        throw new Error("Failed to receive content from Gemini API");
      }

      console.log("[Server] Report generated successfully. Length:", content.length);
      res.json({ report: content });

    } catch (error: any) {
      console.error("[Server] Critical error in /api/generate-report:", error);
      res.status(500).json({ error: error.message || "An unexpected error occurred" });
    }
  });


  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
