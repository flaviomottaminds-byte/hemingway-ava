/**
 * Configuração Institucional Centralizada — Hemingway School
 *
 * Altere neste arquivo o logotipo, endereço institucional, nome/cargo da assinatura
 * da secretaria acadêmica e a nota mínima padrão de aprovação exibidos nos PDFs
 * de Grade Curricular e Histórico Escolar.
 */
export const INSTITUTION_CONFIG = {
  schoolName: 'Hemingway School',
  legalEntity: 'Brazilian Education LLC / Hemingway School',
  website: 'https://hemingwayschool.com',
  avaUrl: 'https://ava.hemingwayschool.com',
  address: '759 SW Federal Highway, Suite 304, Stuart, FL 34994 — USA',
  signatureName: 'Secretaria Acadêmica / Academic Registrar',
  signatureTitle: 'Hemingway School — Diretoria de Registro Acadêmico',
  /** Nota mínima padrão para aprovação em escala 0–100 (%) */
  defaultPassingGradePercent: 70,
  /** Equivalente na escala 0–10 */
  defaultPassingGradeScale10: 7.0,
  /** Regra fixa de slides por aula */
  requiredSlidesPerLesson: 10,
} as const
