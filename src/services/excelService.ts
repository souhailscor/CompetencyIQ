import * as XLSX from 'xlsx';
import { AnalysisResult, CompetencyStats, Grade, Student, SubjectType, LevelType } from '../types';

function normalizeGrade(value: any): Grade {
  const strVal = String(value || '').trim().toUpperCase();
  
  // 1. Direct match for A, B, C, D
  if (['A', 'B', 'C', 'D'].includes(strVal)) return strVal as Grade;
  if (strVal === 'أ') return 'A';
  if (strVal === 'ب') return 'B';
  if (strVal === 'ج') return 'C';
  if (strVal === 'د') return 'D';
  
  // 2. Arabic/French equivalents
  const positive = ['تحكم', 'متمكن', 'ACQUIS', 'ACQUI', 'YES', 'OUI', 'VRAI', 'TRUE', '1'];
  if (positive.some(p => strVal.includes(p))) return 'A';
  
  const mid = ['في طريق', 'متوسط', 'EN COURS', 'PARTIEL', 'MOYEN'];
  if (mid.some(m => strVal.includes(m))) return 'B';

  const low = ['غير', 'لم يتمكن', 'NON ACQUIS', 'ECHEC', 'FAIBLE', '0'];
  if (low.some(l => strVal.includes(l))) return 'D';
  
  // 3. Numeric conversion
  const num = parseFloat(strVal);
  if (!isNaN(num)) {
    if (num >= 8.5) return 'A';
    if (num >= 7) return 'B';
    if (num >= 5) return 'C';
    return 'D';
  }

  return 'D';
}

const KEYWORDS = {
  CODE: ['الرمز', 'code', 'رمز', 'id', 'n°', 'numéro', 'id_comp'],
  NAME: ['الكفايات', 'competency', 'competencies', 'كفاية', 'اسم الكفاية', 'libellé', 'intitulé', 'désignation', 'المهارات'],
  CATEGORY: ['المجموعات', 'category', 'group', 'مجموعة', 'axe', 'domaine', 'المجال']
};

const SUBJECT_KEYWORDS = [
  { name: 'اللغة العربية', keys: ['اللغة العربية', 'العربية', 'arabe'] },
  { name: 'الرياضيات', keys: ['رياضيات', 'الرياضيات', 'mathématiques', 'mathématique', 'math'] },
  { name: 'Français', keys: ['français', 'francais', 'french'] },
  { name: 'التربية الإسلامية', keys: ['إسلامية', 'تربية إسلامية', 'islamic'] },
  { name: 'النشاط العلمي', keys: ['نشاط علمي', 'النشاط العلمي', 'science', 'sciences'] }
];

const LEVEL_KEYWORDS = [
  { name: 'المستوى الأول', keys: ['المستوى الأول', 'الأول', '1AP', '1 AEP', '1A'] },
  { name: 'المستوى الثاني', keys: ['المستوى الثاني', 'الثاني', '2AP', '2 AEP', '2A'] },
  { name: 'المستوى الثالث', keys: ['المستوى الثالث', 'الثالث', '3AP', '3 AEP', '3A'] },
  { name: 'المستوى الرابع', keys: ['المستوى الرابع', 'الرابع', '4AP', '4 AEP', '4A'] },
  { name: 'المستوى الخامس', keys: ['المستوى الخامس', 'الخامس', '5AP', '5 AEP', '5A'] },
  { name: 'المستوى السادس', keys: ['المستوى السادس', 'السادس', '6AP', '6 AEP', '6A'] }
];

export async function analyzeExcel(file: File): Promise<AnalysisResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

        if (rows.length === 0) throw new Error('The Excel file is empty.');

        const sheetName = firstSheetName.toLowerCase();
        
        // --- Subject & Level Detection (Global Search) ---
        const subject = detectSubjectFromRows(rows, firstSheetName, file.name);
        const level = detectLevelFromRows(rows, firstSheetName, file.name);

        // --- Template Selection ---
        if (sheetName.includes('evaluationlivretscompetence') || (rows[22] && rows[22].some(c => String(c).includes('مسار')))) {
          resolve(parseGrilleEvaluation(rows, firstSheetName, file.name, subject, level));
        } else if (sheetName.includes('livretsdecompetences') || (rows[10] && rows[10].slice(4).filter(Boolean).length > 5)) {
          resolve(parseLivretDeCompetences(rows, firstSheetName, file.name, subject, level));
        } else {
          resolve(parseDynamic(rows, firstSheetName, file.name, subject, level));
        }

      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsArrayBuffer(file);
  });
}

function detectByLabel(rows: any[][], labels: string[]): string | null {
  // Search in a reasonable range (top headers)
  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const row = rows[i] || [];
    for (let j = 0; j < row.length; j++) {
      const cellVal = String(row[j] || '').trim();
      if (labels.some(l => cellVal.toLowerCase().includes(l.toLowerCase()))) {
        // Label found. Look for value in 1) Current cell (if label is prefix), 2) Cell to the right, 3) Cell below
        
        // 1. Check if the value is part of the same cell (e.g., "المادة: الرياضيات")
        const labelUsed = labels.find(l => cellVal.toLowerCase().includes(l.toLowerCase()));
        if (labelUsed && cellVal.length > labelUsed.length + 1) {
          const suffix = cellVal.slice(cellVal.toLowerCase().indexOf(labelUsed.toLowerCase()) + labelUsed.length).replace(/[:：]/g, '').trim();
          if (suffix.length > 1) return suffix;
        }

        // 2. Check next few cells to the right
        for (let k = j + 1; k < Math.min(row.length, j + 6); k++) {
          const nextVal = String(row[k] || '').trim().replace(/[:：]/g, '');
          if (nextVal.length > 1) return nextVal;
        }
        
        // 3. Check cell immediately below
        if (rows[i + 1] && String(rows[i + 1][j] || '').trim().length > 1) {
          return String(rows[i + 1][j]).trim().replace(/[:：]/g, '');
        }
      }
    }
  }
  return null;
}

function normalizeLevel(val: string): string {
  if (!val) return 'المستوى غير محدد';
  const text = val.toLowerCase().trim();
  
  // Clean up punctuation
  const cleanVal = val.replace(/[:：]/g, '').trim();
  
  // Standard Arabic Mappings
  if (text.includes('أول') || text.includes('premier') || text.includes('1ap')) return 'المستوى الأول';
  if (text.includes('ثاني') || text.includes('deuxième') || text.includes('2ap')) return 'المستوى الثاني';
  if (text.includes('ثالث') || text.includes('troisième') || text.includes('3ap')) return 'المستوى الثالث';
  if (text.includes('رابع') || text.includes('quatrième') || text.includes('4ap')) return 'المستوى الرابع';
  if (text.includes('خامس') || text.includes('cinquième') || text.includes('5ap')) return 'المستوى الخامس';
  if (text.includes('سادس') || text.includes('sixième') || text.includes('6ap')) return 'المستوى السادس';
  
  // If it already starts with "المستوى", just return it
  if (cleanVal.startsWith('المستوى')) return cleanVal;
  
  // Otherwise prefix it
  return `المستوى ${cleanVal}`;
}

function detectSubjectFromRows(rows: any[][], sheetName: string, fileName: string): string {
  // Priority 1: Label-based search (Matière, Subject, المادة)
  const labelFound = detectByLabel(rows, ['المادة', 'Matière', 'Subject']);
  if (labelFound) {
    const lower = labelFound.toLowerCase();
    // Match against known subject aliases for clean output
    for (const s of SUBJECT_KEYWORDS) {
      if (s.keys.some(k => lower.includes(k.toLowerCase()))) return s.name;
    }
    // If it's something specific not in our alias list (e.g. "اللغة الفرنسية"), return it as is
    return labelFound;
  }

  // Priority 2: Keyword Search in likely cells
  const searchIn = (text: string) => {
    if (!text) return null;
    const lower = text.toLowerCase();
    for (const s of SUBJECT_KEYWORDS) {
      if (s.keys.some(k => lower.includes(k.toLowerCase()))) return s.name;
    }
    return null;
  };

  // Check specific common locations if labels weren't found
  const cellO4 = String(rows[3]?.[14] || '').trim();
  const cellK14 = String(rows[13]?.[10] || '').trim();
  
  let found = searchIn(cellO4) || searchIn(cellK14);
  if (found) return found;

  // Priority 3: Search in top area headers
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const rowText = rows[i].join(' ').toLowerCase();
    found = searchIn(rowText);
    if (found) return found;
  }

  // Priority 4: Context
  found = searchIn(sheetName) || searchIn(fileName);
  if (found) return found;

  return 'مادة غير محددة';
}

function detectLevelFromRows(rows: any[][], sheetName: string, fileName: string): string {
  // Priority 1: Label-based search (Level, Niveau, المستوى)
  const labelFound = detectByLabel(rows, ['المستوى', 'Niveau', 'Level']);
  if (labelFound) return normalizeLevel(labelFound);

  // Priority 2: Search in likely cells
  const searchIn = (text: string) => {
    if (!text) return null;
    const lower = text.toLowerCase();
    for (const l of LEVEL_KEYWORDS) {
      if (l.keys.some(k => lower.includes(k.toLowerCase()))) return l.name;
    }
    return null;
  };

  const cellC4 = String(rows[3]?.[2] || '').trim();
  const cellC14 = String(rows[13]?.[2] || '').trim();
  
  let found = searchIn(cellC4) || searchIn(cellC14);
  if (found) return found;

  // Priority 3: Search in top area
  for (let i = 0; i < Math.min(rows.length, 20); i++) {
    const rowText = rows[i].join(' ').toLowerCase();
    found = searchIn(rowText);
    if (found) return found;
  }

  // Priority 4: Context
  found = searchIn(sheetName) || searchIn(fileName);
  if (found) return found;

  return 'المستوى غير محدد';
}

function parseGrilleEvaluation(rows: any[][], sheetName: string, fileName: string, subject: string, level: string): AnalysisResult {
  // Header row 23 (index 22)
  const headerRow = rows[22] || [];
  const compStartCol = 5; // Column F (0-indexed 5)
  
  // Find where competencies end (before "المعدل على 10")
  let compEndCol = headerRow.length;
  for (let j = compStartCol; j < headerRow.length; j++) {
    const val = String(headerRow[j] || '').trim();
    if (val.includes('المعدل') || val.includes('10')) {
      compEndCol = j;
      break;
    }
  }

  const competencies: string[] = [];
  const competencyNames: Record<string, string> = {};
  
  for (let j = compStartCol; j < compEndCol; j++) {
    const name = String(headerRow[j] || '').trim();
    if (name) {
      const code = `C${j - compStartCol + 1}`; // Synthetic code if not provided
      competencies.push(code);
      competencyNames[code] = name;
    }
  }

  // Students start from row 24 (index 23)
  const students: Student[] = [];
  for (let i = 23; i < rows.length; i++) {
    const row = rows[i] || [];
    const massar = String(row[2] || '').trim(); // Column C
    const name = String(row[3] || '').trim();   // Column D
    
    if (!massar && !name) break; // End of list
    
    const grades: Record<string, Grade> = {};
    competencies.forEach((code, idx) => {
      const val = row[compStartCol + idx];
      if (val !== undefined && val !== null && val !== '') {
        grades[code] = normalizeGrade(val);
      }
    });

    if (Object.keys(grades).length > 0) {
      students.push({ id: massar || `s-${i}`, name: name || massar, grades });
    }
  }

  return finalizeAnalysis({ fileName, subject, level, competencies, competencyNames, competencyCategories: {}, students });
}

function parseLivretDeCompetences(rows: any[][], sheetName: string, fileName: string, subject: string, level: string): AnalysisResult {
  // Student names in row 11 (index 10) starting from Col E (index 4)
  const studentRow = rows[10] || [];
  const studentStartCol = 4;
  const studentNames = studentRow.slice(studentStartCol).map(s => String(s || '').trim()).filter(Boolean);

  // Competencies starting row 12 (index 11)
  // Code in Col C (index 2), Name in Col D (index 3)
  const competencies: string[] = [];
  const competencyNames: Record<string, string> = {};
  const competencyCategories: Record<string, string> = {};
  const students: Student[] = studentNames.map((name, idx) => ({ id: `s-${idx}`, name, grades: {} }));

  let currentCategory = '';
  for (let i = 11; i < rows.length; i++) {
    const row = rows[i] || [];
    const code = String(row[2] || '').trim();
    const name = String(row[3] || '').trim();
    const category = String(row[1] || '').trim(); // Column B for category maybe?
    
    if (category) currentCategory = category;
    if (!code || !name) continue;

    competencies.push(code);
    competencyNames[code] = name;
    competencyCategories[code] = currentCategory;

    // Read grades for each student
    studentNames.forEach((_, sIdx) => {
      const val = row[studentStartCol + sIdx];
      if (val !== undefined && val !== null && val !== '') {
        students[sIdx].grades[code] = normalizeGrade(val);
      }
    });
  }

  return finalizeAnalysis({ fileName, subject, level, competencies, competencyNames, competencyCategories, students });
}

function parseDynamic(rows: any[][], sheetName: string, fileName: string, subject: string, level: string): AnalysisResult {
  let headerRowIndex = -1, codeColIndex = -1, nameColIndex = -1, categoryColIndex = -1, studentStartColIndex = -1;

  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const row = rows[i] || [];
    let foundCode = -1, foundName = -1, foundCategory = -1;
    row.forEach((cell, idx) => {
      const val = String(cell || '').toLowerCase().trim();
      if (foundCode === -1 && KEYWORDS.CODE.some(k => val === k || val.includes(k))) foundCode = idx;
      if (foundName === -1 && KEYWORDS.NAME.some(k => val === k || val.includes(k))) foundName = idx;
      if (foundCategory === -1 && KEYWORDS.CATEGORY.some(k => val === k || val.includes(k))) foundCategory = idx;
    });

    if (foundName !== -1) {
      const potentialStudents = row.slice(foundName + 1).filter(c => String(c || '').trim().length > 2);
      if (foundCode !== -1 || potentialStudents.length > 5) {
        headerRowIndex = i;
        codeColIndex = foundCode;
        nameColIndex = foundName;
        categoryColIndex = foundCategory;
        const firstStudentIdx = row.findIndex((c, idx) => idx > Math.max(codeColIndex, nameColIndex, categoryColIndex) && String(c || '').trim().length > 2);
        studentStartColIndex = firstStudentIdx !== -1 ? firstStudentIdx : Math.max(codeColIndex, nameColIndex, categoryColIndex) + 1;
        break;
      }
    }
  }

  if (headerRowIndex === -1) throw new Error('Could not detect the Excel structure.');

  const headerRow = rows[headerRowIndex];
  const studentNames = headerRow.slice(studentStartColIndex).map(name => String(name || '').trim()).filter(Boolean);
  const competencies: string[] = [];
  const competencyNames: Record<string, string> = {};
  const competencyCategories: Record<string, string> = {};
  const studentMap: Record<string, Student> = {};

  studentNames.forEach((name, idx) => {
    studentMap[name] = { id: `s-${idx}`, name, grades: {} };
  });

  let currentCategory = '';
  for (let i = headerRowIndex + 1; i < rows.length; i++) {
    const row = rows[i];
    const code = String(row[codeColIndex] || '').trim();
    const name = String(row[nameColIndex] || '').trim();
    const category = categoryColIndex !== -1 ? String(row[categoryColIndex] || '').trim() : '';
    if (category) currentCategory = category;
    if (!code || !name) continue;
    competencies.push(code);
    competencyNames[code] = name;
    competencyCategories[code] = currentCategory;

    studentNames.forEach((studentName, studentIdx) => {
      const value = row[studentIdx + studentStartColIndex];
      if (value !== undefined && value !== null && value !== '') {
        studentMap[studentName].grades[code] = normalizeGrade(value);
      }
    });
  }

  return finalizeAnalysis({ fileName, subject, level, competencies, competencyNames, competencyCategories, students: Object.values(studentMap) });
}


// --- Helper Utilities ---

function finalizeAnalysis(data: {
  fileName: string, subject: string, level: string, 
  competencies: string[], competencyNames: Record<string, string>, 
  competencyCategories: Record<string, string>, students: Student[]
}): AnalysisResult {
  const { fileName, subject, level, competencies, competencyNames, competencyCategories, students } = data;
  
  const stats: CompetencyStats[] = competencies.map(comp => {
    const counts: Record<Grade, number> = { A: 0, B: 0, C: 0, D: 0 };
    students.forEach(student => {
      const grade = student.grades[comp];
      if (grade) counts[grade]++;
    });
    return {
      code: comp,
      name: competencyNames[comp],
      category: competencyCategories[comp],
      counts,
      total: Object.values(counts).reduce((a, b) => a + b, 0)
    };
  });

  return { fileName, subject, level, competencies, competencyNames, competencyCategories, students: students.filter(s => Object.keys(s.grades).length > 0), stats };
}

