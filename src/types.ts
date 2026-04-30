export type Grade = 'A' | 'B' | 'C' | 'D';

export interface Student {
  id: string;
  name: string;
  grades: Record<string, Grade>;
}

export interface CompetencyStats {
  code: string;
  name: string;
  category: string;
  counts: Record<Grade, number>;
  total: number;
}

export type SubjectType = string;
export type LevelType = string;

export interface AnalysisResult {
  fileName: string;
  subject: SubjectType;
  level: LevelType;
  competencies: string[];
  competencyNames: Record<string, string>;
  competencyCategories: Record<string, string>;
  students: Student[];
  stats: CompetencyStats[];
}
