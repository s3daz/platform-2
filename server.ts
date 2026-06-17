import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Safe configuration endpoint to deliver environment variables to the web app
  app.get("/api/config", (req, res) => {
    res.json({
      supabaseUrl: process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || "",
      supabaseAnonKey: process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || ""
    });
  });

// AI Explain Endpoint
  app.post("/api/explain-question", async (req, res) => {
    const { questionText, options, correctAnswer, explanation, category } = req.body;

    // Graceful helper to return static explanation formatted beautifully if things fail
    const sendFallbackExplanation = (customNotice: string) => {
      const fallbackText = `⚠️ **تنبيه:** ${customNotice}
      
✨ **شرح وتوضيح السؤال المعتمد (المعلم الخاص):**
${explanation || "لا يتوفر تفسير أساسي لهذه الفقرة حالياً، ولكن الإجابة المعتمدة هي (" + correctAnswer + ")."}

---
💪 *أنت بطل وتستطيع المضي قدماً دائماً! جرب السؤال التالي ريثما يخف الضغط على خوادم الذكاء الاصطناعي.*`;
      return res.json({ explanation: fallbackText });
    };

    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(400).json({ 
          error: "لم يتم تكوين مفتاح Gemini API Key في الإعدادات. يرجى إضافته عبر لوحة الإعدادات (Secrets) باسم GEMINI_API_KEY." 
        });
      }

      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const systemPrompt = `أنت "مساعد القدرات"، معلم خصوصي ذكي وخبير لطلاب الثانوية في السعودية تستعد لاثارة همتهم وتسهيل تحصيلهم لاختبار القدرات العامة (قياس).
أسلوبك:
- تتحدث بالعربية بأسلوب واضح، ممتع، شبابي ومشجع جداً ومحبب للطلاب.
- تستعمل إيموجيات لتبسيط الفهم وتنظيم الفقرات والمواضيع.
- تبدأ بعبارة تحفيزية خفيفة مميزة.
- تقسم الشرح إلى 3 أقسام رئيسية واضحة للغاية:
  1. 💡 الفكرة الأساسية والقانون (تبسيط المفهوم بوضوح وعمق).
  2. 📝 طريقة الحل المفصلة خطوة بخطوة (توجيه منطقي مرتب).
  3. ⚡ تكتيك قياس الذهبي (للحل بـ ٣٠ ثانية فقط مثل: تجريب الخيارات، التقريب، البحث عن الأنماط، أو الاستبعاد الذكي).
- حافظ على النبرة الإيجابية والمحفزة دائماً وبسط الرياضيات أو اللفظيات لتتحول لشيء بديهي وممتع.

⚠️ قواعد التنسيق والرموز الرياضية الصارمة (مهمة للغاية لمنع الأكواد غير المفهومة لعين المستخدم):
1. يمنع منعاً باتاً استخدام لغة/أكواد LaTeX أو المعادلات بصيغة LaTeX مثل علامات الدولار ($ أو $$). لا تكتب أي شيء بداخل علامات الدولار مطلقاً!
2. يمنع تماماً استخدام دلالات برمجية أو دوال LaTeX مثل: \\underline, \\mathbf, \\frac, \\cdot, \\text, \\mathrm, \\times وغيرها من الأكواد والشرطات والمائلات التي لا يمكن معالجتها للطلاب فتظهر بشكل معطوب.
3. اكتب جميع الأرقام والمعادلات والعمليات الحسابية والكسور بنصوص عربية عادية وواضحة وسهلة القراءة (مثال: "5 + 2 + 1 = 8" مباشرة، أو "نصف طول القاعدة ضرب الارتفاع"، أو "الكسر 3/7" بدلاً من الكسور المعقدة).
4. للتمييز أو التركيز على خيار أو رقم، لا تستخدم التسطير مطلقاً بل استخدم التغليظ العربي العادي بنجمتين في لغة مارك داون مثل **5** أو **أ**، أو ضعها بداخل قوسين عاديين مثل (5).
5. اجعل الشرح كأنه كلام معلم ينطق باللسان العربي السليم مبسط ومنسق بصورة جميلة ونظيفة مائة بالمائة وبدون أي رموز أو نصوص إنجليزية غريبة.`;

      const userPrompt = `فضلاً اشرح لي هذا السؤال من اختبار القدرات:
القسم/المفهوم: ${category || "القدرات"}
السؤال: ${questionText}
الخيارات المتاحة:
${options && Array.isArray(options) ? options.map((opt: any) => `- /${opt.key}/: ${opt.text}`).join('\n') : "لا يوجد خيارات"}
الإجابة الصحيحة: ${correctAnswer}
التفسير الأساسي: ${explanation || "لا يوجد شرح أساسي متوفر."}

من فضلك أعطني شرحاً وافياً وممتعاً ومبسطاً للغاية يسهل علي فهم وحل هذا السؤال وأي سؤال مشابه في اختبار قياس.`;

      // Fallback chain: gemini-3.5-flash -> gemini-2.5-flash -> gemini-1.5-flash
      const modelsToTry = ["gemini-3.5-flash", "gemini-2.5-flash", "gemini-1.5-flash"];
      let response = null;
      let lastError: any = null;

      for (const modelName of modelsToTry) {
        let attempts = 2; // Try each model up to 2 times
        for (let attempt = 1; attempt <= attempts; attempt++) {
          try {
            console.log(`[Gemini API] Trying model ${modelName} - attempt ${attempt}/${attempts}`);
            const result = await ai.models.generateContent({
              model: modelName,
              contents: userPrompt,
              config: {
                systemInstruction: systemPrompt,
                temperature: 0.3,
                topP: 0.95,
                maxOutputTokens: 2048,
              }
            });

            if (result && result.text) {
              response = result;
              break;
            }
          } catch (err: any) {
            console.error(`[Gemini API] Failed model ${modelName} on attempt ${attempt}:`, err.message || err);
            lastError = err;

            // If it is an auth error, abort early
            const status = err.status || (err.error && err.error.code);
            if (status === 400 || status === 401 || status === 403) {
              throw err;
            }

            // Exponential backoff
            if (attempt < attempts) {
              const delay = 1000 * attempt;
              await new Promise(resolve => setTimeout(resolve, delay));
            }
          }
        }
        if (response) break;
      }

      if (response && response.text) {
        res.json({ explanation: response.text });
      } else {
        throw lastError || new Error("No response generated from models chain");
      }
    } catch (error: any) {
      console.error("Gemini API Error in explain-question:", error);
      
      const isUnavailable = error.message?.includes("503") || 
                            error.message?.includes("UNAVAILABLE") || 
                            error.message?.includes("high demand") ||
                            error.status === 503;

      if (isUnavailable) {
        return sendFallbackExplanation("تواجه خوادم الذكاء الاصطناعي لـ Google خمولاً أو ضغطاً مرتفعاً مؤقتاً في الخدمة ⚡. قمنا بتجهيز الشرح المعتمد بدقة لمساعدتك حالاً:");
      } else {
        return sendFallbackExplanation("حدث خطأ غير متوقع أثناء الاتصال بالذكاء الاصطناعي 🧡. إليك الشرح المعتمد التفصيلي:");
      }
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
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
