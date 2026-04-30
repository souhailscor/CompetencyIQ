# Deployment Instructions for Teachers' Pedagogical Dashboard

This project is built as a full-stack web application (React + Express) optimized for platforms like Vercel or Netlify.

## Environment Variables

To make the AI Report generation work, you MUST set the following environment variable in your hosting platform (Vercel, Netlify, or Cloud Run Dashboard):

- `GEMINI_API_KEY`: Your Google Gemini Pro API Key.

## How it works for Teachers

1. **Access**: Teachers open the public URL.
2. **Analysis**: They upload their Excel file (diagnostic evaluation results).
3. **AI Report**: They click "صياغة التقرير".
4. **Security**: The backend calls Gemini API securely. Your API key is NEVER shown to the teacher's browser.
5. **Export**: They can download the finished report as a Word document.

## Deployment on Vercel (Recommended)

1. Connect your GitHub repository to Vercel.
2. In **Project Settings > Environment Variables**, add `GEMINI_API_KEY`.
3. Vercel will automatically detect the build settings, but ensure:
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`
4. Deploy.

## Local Development

To run locally:
1. Create a `.env` file.
2. Add `GEMINI_API_KEY=your_key_here`.
3. Run `npm run dev`.
