import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, HeadingLevel, ImageRun, BorderStyle, ShadingType, Header, Footer, UnderlineType } from 'docx';
import { saveAs } from 'file-saver';
import { AnalysisResult } from '../types';

const COLORS = {
  PRIMARY: "2563EB", // Blue 600
  SECONDARY: "475569", // Slate 600
  BORDER: "E2E8F0",
  HEADING_BG: "F8FAFC",
  ACCENT: "059669", // Emerald 600
};

export async function exportToWord(data: AnalysisResult, chartImages: string[] = []) {
  const isArabic = data.subject.includes('رياضيات') || data.subject.includes('عربية') || !data.subject.toLowerCase().includes('french');

  const children: any[] = [
    // Institutional Header
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: isArabic ? "المملكة المغربية" : "Royaume du Maroc",
          bold: true,
          size: 20,
          color: COLORS.SECONDARY,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: isArabic 
            ? "وزارة التربية الوطنية والتعليم الأولي والرياضة" 
            : "Ministère de l'Éducation Nationale, du Préscolaire et des Sports",
          bold: true,
          size: 18,
          color: COLORS.SECONDARY,
        }),
      ],
      spacing: { after: 400 },
    }),

    // Divider
    new Paragraph({
      border: { bottom: { color: COLORS.BORDER, size: 6, style: BorderStyle.SINGLE } },
      spacing: { after: 400 },
    }),

    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: isArabic ? "تقرير تشخيصي لنتائج الكفايات" : "RAPPORT DIAGNOSTIQUE DES COMPÉTENCES",
          bold: true,
          size: 32,
          color: COLORS.PRIMARY,
          underline: {},
        }),
      ],
      spacing: { after: 600 },
    }),

    // Status Table
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            createStyledCell(isArabic ? "المادة" : "Matière", true, true),
            createStyledCell(data.subject, false, true),
            createStyledCell(isArabic ? "المستوى" : "Niveau", true, true),
            createStyledCell(data.level, false, true),
          ],
        }),
      ],
    }),
    new Paragraph({ text: "", spacing: { after: 400 } }),
  ];

  // Add Charts
  if (chartImages.length > 0) {
    children.push(createSectionHeading("2. التمثيل البياني للنتائج", isArabic));
    
    chartImages.forEach((imgData, idx) => {
      const base64Data = imgData.split(',')[1];
      const binaryString = window.atob(base64Data);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);

      children.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new ImageRun({
            data: bytes,
            transformation: { width: 450, height: 250 },
          } as any),
        ],
        spacing: { before: 200, after: 200 },
      }));
    });
  }

  // Detailed Table
  children.push(createSectionHeading("3. تفصيل نتائج التحكم حسب الكفايات", isArabic));
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            createStyledCell("الكفاية", true, true),
            createStyledCell("A", true, true),
            createStyledCell("B", true, true),
            createStyledCell("C", true, true),
            createStyledCell("D", true, true),
            createStyledCell("النسبة %", true, true),
          ],
        }),
        ...data.stats.map(stat => {
          const successPercent = ((stat.counts.A + stat.counts.B) / stat.total * 100).toFixed(1);
          return new TableRow({
            children: [
              createStyledCell(stat.code),
              createStyledCell(stat.counts.A.toString()),
              createStyledCell(stat.counts.B.toString()),
              createStyledCell(stat.counts.C.toString()),
              createStyledCell(stat.counts.D.toString()),
              createStyledCell(`${successPercent}%`, false, false, Number(successPercent) >= 70 ? COLORS.ACCENT : undefined),
            ],
          });
        }),
      ],
    })
  );

  const doc = new Document({
    sections: [{
      properties: {
        page: {
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }, // 1 inch
        }
      },
      children: children,
    }],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `Report_${data.fileName.split('.')[0]}.docx`);
}

export async function exportSCReportToWord(data: AnalysisResult, aiContent: string) {
  const isFrench = data.subject.toLowerCase().includes('français') || data.subject.toLowerCase().includes('french');
  const isArabic = !isFrench;

  const children: any[] = [
    // Institutional Header
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: isArabic ? "المملكة المغربية" : "Royaume du Maroc",
          bold: true,
          size: 20,
          color: COLORS.SECONDARY,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: isArabic 
            ? "وزارة التربية الوطنية والتعليم الأولي والرياضة" 
            : "Ministère de l'Éducation Nationale, du Préscolaire et des Sports",
          bold: true,
          size: 18,
          color: COLORS.SECONDARY,
        }),
      ],
      spacing: { after: 400 },
    }),

    // Divider
    new Paragraph({
      border: { bottom: { color: COLORS.BORDER, size: 6, style: BorderStyle.SINGLE } },
      spacing: { after: 400 },
    }),

    // Main Title
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: isArabic ? "تقرير التركيب البيداغوجي المتقدم" : "RAPPORT DE SYNTHÈSE PÉDAGOGIQUE INSTITUTIONNEL",
          bold: true,
          size: 36,
          color: COLORS.PRIMARY,
          allCaps: !isArabic,
        }),
      ],
      spacing: { after: 200 },
    }),

    // Detailed Info Table
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            createStyledCell(isArabic ? "المادة" : "Matière", true, true),
            createStyledCell(data.subject, false, true),
            createStyledCell(isArabic ? "المستوى" : "Niveau", true, true),
            createStyledCell(data.level, false, true),
          ],
        }),
      ],
    }),
    new Paragraph({ text: "", spacing: { after: 600 } }),
  ];

  // Process AI Content lines
  const lines = aiContent.split('\n');
  lines.forEach(line => {
    const trimmed = line.trim();
    if (!trimmed) return;

    // Headings with backgrounds and accents
    if (trimmed.startsWith('# ')) {
      children.push(new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: isArabic ? AlignmentType.RIGHT : AlignmentType.LEFT,
        spacing: { before: 500, after: 300 },
        children: [
          new TextRun({ 
            text: trimmed.replace(/^#\s*/, ''), 
            bold: true, 
            size: 32, 
            color: COLORS.PRIMARY,
            underline: { color: COLORS.PRIMARY, type: UnderlineType.SINGLE }
          })
        ],
      }));
    } else if (trimmed.startsWith('## ')) {
      children.push(new Paragraph({
        heading: HeadingLevel.HEADING_2,
        shading: { fill: "F1F5F9", type: ShadingType.SOLID },
        border: { 
          left: isArabic ? undefined : { color: COLORS.PRIMARY, size: 12, style: BorderStyle.SINGLE },
          right: isArabic ? { color: COLORS.PRIMARY, size: 12, style: BorderStyle.SINGLE } : undefined,
        },
        spacing: { before: 400, after: 200 },
        indent: { left: isArabic ? 0 : 200, right: isArabic ? 200 : 0 },
        children: [
          new TextRun({ 
            text: trimmed.replace(/^##\s*/, ''), 
            bold: true, 
            size: 26, 
            color: COLORS.PRIMARY 
          })
        ],
        alignment: isArabic ? AlignmentType.RIGHT : AlignmentType.LEFT,
      }));
    } else if (trimmed.startsWith('### ')) {
      children.push(new Paragraph({
        heading: HeadingLevel.HEADING_3,
        spacing: { before: 300, after: 150 },
        children: [
          new TextRun({ 
            text: trimmed.replace(/^###\s*/, ''), 
            bold: true, 
            size: 22, 
            color: COLORS.SECONDARY 
          })
        ],
        alignment: isArabic ? AlignmentType.RIGHT : AlignmentType.LEFT,
      }));
    } 
    // Styled Bullet Lists
    else if (trimmed.startsWith('- ') || trimmed.startsWith('• ') || trimmed.startsWith('* ')) {
      children.push(new Paragraph({
        text: trimmed.replace(/^[-•*]\s*/, ''),
        bullet: { level: 0 },
        alignment: isArabic ? AlignmentType.RIGHT : AlignmentType.LEFT,
        spacing: { after: 120, line: 360 },
      }));
    } 
    // Numbered Lists
    else if (trimmed.match(/^\d+[\.\)]\s/)) {
      children.push(new Paragraph({
        text: trimmed.replace(/^\d+[\.\)]\s*/, ''),
        numbering: {
          reference: "standard-numbering",
          level: 0,
        },
        alignment: isArabic ? AlignmentType.RIGHT : AlignmentType.LEFT,
        spacing: { after: 120, line: 360 },
      }));
    }
    // Handle percentages or bold text inside lines
    else {
      const parts = trimmed.split(/(\*\*.*?\*\*)/);
      const textRuns = parts.map(part => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return new TextRun({ 
            text: part.slice(2, -2), 
            bold: true, 
            color: COLORS.PRIMARY,
            size: 22 
          });
        }
        return new TextRun({ text: part, size: 22 });
      });

      children.push(new Paragraph({
        alignment: isArabic ? AlignmentType.RIGHT : AlignmentType.LEFT,
        children: textRuns,
        spacing: { after: 200, line: 400 },
      }));
    }
  });

  // Footer with Page Numbers
  const doc = new Document({
    numbering: {
      config: [
        {
          reference: "standard-numbering",
          levels: [
            {
              level: 0,
              format: "decimal",
              text: "%1.",
              alignment: AlignmentType.START,
            },
          ],
        },
      ],
    },
    sections: [{
      properties: {
        page: {
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
        }
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [
                new TextRun({ text: `Rapport: ${data.fileName}`, size: 16, color: COLORS.SECONDARY })
              ]
            })
          ]
        })
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({ 
                  text: isArabic ? "منصة تحليل الكفايات - SB 20026" : "Plateforme d'Analyse des Compétences - SB 20026",
                  size: 16,
                  color: COLORS.SECONDARY 
                })
              ]
            })
          ]
        })
      },
      children: children,
    }],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `Pedagogical_Report_${data.fileName.split('.')[0]}.docx`);
}

// Helpers
function createSectionHeading(text: string, isArabic: boolean) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    shading: { fill: COLORS.PRIMARY, type: ShadingType.SOLID },
    children: [new TextRun({ text, bold: true, color: "FFFFFF", size: 24 })],
    alignment: isArabic ? AlignmentType.RIGHT : AlignmentType.LEFT,
    spacing: { before: 400, after: 200 },
  });
}

function createStyledCell(text: string, isHeader = false, isCentered = false, textColor?: string) {
  return new TableCell({
    children: [new Paragraph({ 
      children: [new TextRun({ text, bold: isHeader, color: textColor || (isHeader ? "000000" : "333333") })],
      alignment: isCentered ? AlignmentType.CENTER : AlignmentType.LEFT,
    })],
    shading: isHeader ? { fill: COLORS.HEADING_BG, type: ShadingType.SOLID } : undefined,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: COLORS.BORDER },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: COLORS.BORDER },
      left: { style: BorderStyle.SINGLE, size: 1, color: COLORS.BORDER },
      right: { style: BorderStyle.SINGLE, size: 1, color: COLORS.BORDER },
    },
    verticalAlign: AlignmentType.CENTER,
    margins: { top: 100, bottom: 100, left: 100, right: 100 },
  });
}
