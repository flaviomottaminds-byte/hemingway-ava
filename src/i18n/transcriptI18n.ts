export type TranscriptLanguage = 'pt' | 'en' | 'es';

export interface TranscriptDictionary {
  header: {
    brandName: string;
    brandTagline: string;
    website: string;
    docTitle: string;
    docSubtitlePartial: string;
    docSubtitleComplete: string;
    badgeInProgress: string;
    badgeInProgressNote: string;
    badgeCompleted: string;
    badgeCompletedNote: string;
    issuedAtLabel: string;
    verificationCodeLabel: string;
    pageCounter: string;
  };
  identification: {
    sectionTitle: string;
    studentName: string;
    studentId: string;
    studentEmail: string;
    programName: string;
    modality: string;
    modalityValue: string;
    enrollmentDate: string;
    completionDate: string;
    completionDatePending: string;
    documentLanguage: string;
    languageValue: string;
  };
  curriculum: {
    sectionTitle: string;
    subtitle: string;
    lessonBreakdownTitle: string;
    colOrder: string;
    colModule: string;
    colAxis: string;
    colHours: string;
    colLessonsCount: string;
    colGrade: string;
    colStatus: string;
    colLessonCode: string;
    colLessonTitle: string;
    colDuration: string;
    colDeliverables: string;
    gradeNotAvailable: string;
    hoursSuffix: string;
    status: {
      completed: string;
      inProgress: string;
      notStarted: string;
      pendingGrade: string;
      approved: string;
      belowMinimum: string;
    };
    deliverables: {
      slides: string;
      video: string;
      pdf: string;
      dossier: string;
      quiz: string;
      inProduction: string;
    };
  };
  summary: {
    sectionTitle: string;
    totalHours: string;
    completedHours: string;
    remainingHours: string;
    completionPercent: string;
    modulesCompleted: string;
    lessonsCompleted: string;
    averageGradePartial: string;
    averageGradeFinal: string;
    passingGrade: string;
    overallStanding: string;
    ofConnector: string;
  };
  evaluation: {
    sectionTitle: string;
    scaleNote: string;
    lessonScoreRule: string;
    moduleAvgRule: string;
    overallAvgRule: string;
    hoursRule: string;
    moduleCompletionRule: string;
    curriculumNote: string;
  };
  auth: {
    sectionTitle: string;
    signatureLabel: string;
    signaturePlaceholder: string;
    verifyOnlineText: string;
    qrCaption: string;
  };
  footer: {
    disclaimerVocational: string;
    disclaimerIntegrity: string;
    disclaimerJurisdiction: string;
    copyright: string;
  };
  ui: {
    tabCurriculum: string;
    tabTranscript: string;
    modePartial: string;
    modeComplete: string;
    lockedCompleteMsg: string;
    includeLessonsToggle: string;
    selectLanguage: string;
    btnPreview: string;
    btnDownloadPdf: string;
    btnDownloadCurriculum: string;
    btnPrint: string;
    historyTitle: string;
    btnRedownload: string;
    filterAll: string;
  };
  verificationPage: {
    validTitle: string;
    validDesc: string;
    invalidTitle: string;
    invalidDesc: string;
    privacyNote: string;
  };
}

export const TRANSCRIPT_LOCALE_MAP: Record<TranscriptLanguage, string> = {
  pt: 'pt-BR',
  en: 'en-US',
  es: 'es-US',
};

export const TRANSCRIPT_I18N: Record<TranscriptLanguage, TranscriptDictionary> = {
  pt: {
    header: {
      brandName: 'Hemingway School',
      brandTagline: 'Educação Vocacional Online',
      website: 'hemingwayschool.com',
      docTitle: 'Histórico Escolar',
      docSubtitlePartial: 'Registro Parcial de Estudos (Em Curso)',
      docSubtitleComplete: 'Registro Completo de Conclusão',
      badgeInProgress: 'SITUAÇÃO: CURSANDO (HISTÓRICO PARCIAL)',
      badgeInProgressNote:
        'Documento informativo do progresso acadêmico atual. Não atesta conclusão do curso.',
      badgeCompleted: 'SITUAÇÃO: CONCLUÍDO (HISTÓRICO COMPLETO)',
      badgeCompletedNote:
        'Todos os requisitos obrigatórios e critérios de aprovação deste programa foram cumpridos.',
      issuedAtLabel: 'Emitido em',
      verificationCodeLabel: 'Código de Verificação',
      pageCounter: 'Página {page} de {total}',
    },
    identification: {
      sectionTitle: 'Dados do Aluno e do Programa',
      studentName: 'Nome Completo',
      studentId: 'Matrícula / ID',
      studentEmail: 'E-mail',
      programName: 'Programa / Curso',
      modality: 'Modalidade',
      modalityValue: 'Educação a Distância (EAD Online)',
      enrollmentDate: 'Data de Matrícula',
      completionDate: 'Data de Conclusão',
      completionDatePending: 'Em andamento',
      documentLanguage: 'Idioma do Documento',
      languageValue: 'Português (PT)',
    },
    curriculum: {
      sectionTitle: 'Grade Curricular Completa',
      subtitle: 'Relação integral das disciplinas previstas no programa',
      lessonBreakdownTitle: 'Detalhamento por Aula',
      colOrder: 'Semana / Código',
      colModule: 'Disciplina (Módulo)',
      colAxis: 'Eixo Temático',
      colHours: 'CH',
      colLessonsCount: 'Aulas',
      colGrade: 'Nota',
      colStatus: 'Status',
      colLessonCode: 'Cód.',
      colLessonTitle: 'Título da Aula',
      colDuration: 'Duração',
      colDeliverables: 'Recursos',
      gradeNotAvailable: '—',
      hoursSuffix: 'h',
      status: {
        completed: 'Concluída',
        inProgress: 'Em andamento',
        notStarted: 'A cursar',
        pendingGrade: 'Aguardando nota',
        approved: 'Aprovado',
        belowMinimum: 'Abaixo da média',
      },
      deliverables: {
        slides: '10 Slides',
        video: 'Videoaula',
        pdf: 'Apostila PDF',
        dossier: 'Dossiê Oficial',
        quiz: 'Quiz',
        inProduction: 'Em produção',
      },
    },
    summary: {
      sectionTitle: 'Síntese Acadêmica',
      totalHours: 'Carga Horária Total',
      completedHours: 'Carga Horária Integralizada',
      remainingHours: 'Carga Horária Restante',
      completionPercent: 'Percentual de Conclusão',
      modulesCompleted: 'Disciplinas Concluídas',
      lessonsCompleted: 'Aulas Concluídas',
      averageGradePartial: 'Média Parcial Atual',
      averageGradeFinal: 'Média Final',
      passingGrade: 'Nota Mínima para Aprovação',
      overallStanding: 'Situação Geral',
      ofConnector: 'de',
    },
    evaluation: {
      sectionTitle: 'Critérios e Notas de Avaliação',
      scaleNote:
        'Escala de notas: 0 a 100 pontos (mínimo exigido para aprovação: {passingGrade}%).',
      lessonScoreRule:
        'Nota da aula: considera-se a maior pontuação obtida entre as tentativas válidas do quiz da aula.',
      moduleAvgRule:
        'Nota da disciplina: média aritmética das notas das aulas avaliáveis concluídas no módulo. Exibe-se "—" quando ainda não há avaliação concluída.',
      overallAvgRule:
        'Média geral: média aritmética das disciplinas que possuem ao menos uma avaliação registrada.',
      hoursRule:
        'Carga horária integralizada: contabiliza apenas as horas das aulas e disciplinas efetivamente concluídas pelo aluno.',
      moduleCompletionRule:
        'Uma disciplina é marcada como "Concluída" quando todas as aulas obrigatórias são finalizadas e a média atinge {passingGrade}% (quando há quiz).',
      curriculumNote:
        'As disciplinas futuras permanecem listadas na grade para transparência integral do percurso formativo.',
    },
    auth: {
      sectionTitle: 'Autenticidade e Registro Acadêmico',
      signatureLabel: 'Secretaria Acadêmica / Direção Pedagógica',
      signaturePlaceholder: '[NOME E CARGO CONFIGURÁVEIS]',
      verifyOnlineText: 'Confirme a autenticidade deste documento em:',
      qrCaption: 'Escaneie para validar',
    },
    footer: {
      disclaimerVocational:
        'Documento de caráter educacional e vocacional emitido pela Hemingway School. Não substitui diplomas universitários nem garante transferência automática de créditos ou licenciamento governamental; verifique os requisitos específicos do empregador, órgão estadual ou instituição receptora.',
      disclaimerIntegrity:
        'Qualquer rasura ou alteração manual invalida este registro. O conteúdo válido corresponde ao snapshot eletrônico armazenado na data de emissão.',
      disclaimerJurisdiction:
        'Nos cursos que abordam legislação, impostos ou normas sanitárias dos EUA, as regras podem variar por estado, município e ano fiscal; recomenda-se validação profissional local (CPA ou advogado licenciado) para casos concretos.',
      copyright: '© {year} Hemingway School • hemingwayschool.com',
    },
    ui: {
      tabCurriculum: 'Grade Curricular',
      tabTranscript: 'Histórico Escolar',
      modePartial: 'Cursando (Parcial)',
      modeComplete: 'Concluído (Completo)',
      lockedCompleteMsg:
        'Disponível após concluir 100% da grade obrigatória. Pendências: {remainingModules} disciplina(s) / {remainingLessons} aula(s).',
      includeLessonsToggle: 'Incluir detalhamento por aula no PDF',
      selectLanguage: 'Idioma do PDF',
      btnPreview: 'Pré-visualizar',
      btnDownloadPdf: 'Baixar Histórico (PDF)',
      btnDownloadCurriculum: 'Baixar Grade Curricular (PDF)',
      btnPrint: 'Imprimir',
      historyTitle: 'Meus Históricos Emitidos',
      btnRedownload: 'Baixar novamente',
      filterAll: 'Todas',
    },
    verificationPage: {
      validTitle: 'Documento Autêntico',
      validDesc:
        'Este código corresponde a um registro oficial emitido pela Hemingway School.',
      invalidTitle: 'Código Não Encontrado',
      invalidDesc:
        'Não localizamos nenhum histórico vinculado ao código informado. Confira os caracteres e tente novamente.',
      privacyNote:
        'Por privacidade, apenas dados essenciais de autenticidade são exibidos nesta consulta pública.',
    },
  },

  en: {
    header: {
      brandName: 'Hemingway School',
      brandTagline: 'Online Vocational Education',
      website: 'hemingwayschool.com',
      docTitle: 'Academic Transcript',
      docSubtitlePartial: 'Partial Training Record (In Progress)',
      docSubtitleComplete: 'Official Completion Record',
      badgeInProgress: 'STATUS: IN PROGRESS (PARTIAL TRANSCRIPT)',
      badgeInProgressNote:
        'Informational record of current academic progress. Does not certify program completion.',
      badgeCompleted: 'STATUS: COMPLETED (FULL TRANSCRIPT)',
      badgeCompletedNote:
        'All mandatory requirements and passing criteria for this program have been fulfilled.',
      issuedAtLabel: 'Issued on',
      verificationCodeLabel: 'Verification Code',
      pageCounter: 'Page {page} of {total}',
    },
    identification: {
      sectionTitle: 'Student and Program Information',
      studentName: 'Full Name',
      studentId: 'Student / Enrollment ID',
      studentEmail: 'Email Address',
      programName: 'Program / Course',
      modality: 'Delivery Format',
      modalityValue: 'Online Distance Learning',
      enrollmentDate: 'Enrollment Date',
      completionDate: 'Completion Date',
      completionDatePending: 'In progress',
      documentLanguage: 'Document Language',
      languageValue: 'English (EN)',
    },
    curriculum: {
      sectionTitle: 'Complete Curriculum',
      subtitle: 'Full listing of modules included in this program',
      lessonBreakdownTitle: 'Lesson-Level Breakdown',
      colOrder: 'Week / Code',
      colModule: 'Module / Subject',
      colAxis: 'Thematic Track',
      colHours: 'Hours',
      colLessonsCount: 'Lessons',
      colGrade: 'Score',
      colStatus: 'Status',
      colLessonCode: 'Code',
      colLessonTitle: 'Lesson Title',
      colDuration: 'Duration',
      colDeliverables: 'Materials',
      gradeNotAvailable: '—',
      hoursSuffix: 'hrs',
      status: {
        completed: 'Completed',
        inProgress: 'In Progress',
        notStarted: 'Upcoming',
        pendingGrade: 'Pending score',
        approved: 'Passed',
        belowMinimum: 'Below passing',
      },
      deliverables: {
        slides: '10 Slides',
        video: 'Video',
        pdf: 'Study Guide PDF',
        dossier: 'Reference Dossier',
        quiz: 'Quiz',
        inProduction: 'In production',
      },
    },
    summary: {
      sectionTitle: 'Academic Summary',
      totalHours: 'Total Program Hours',
      completedHours: 'Completed Hours',
      remainingHours: 'Remaining Hours',
      completionPercent: 'Completion Rate',
      modulesCompleted: 'Modules Completed',
      lessonsCompleted: 'Lessons Completed',
      averageGradePartial: 'Current Average Score',
      averageGradeFinal: 'Final Average Score',
      passingGrade: 'Minimum Passing Score',
      overallStanding: 'Overall Standing',
      ofConnector: 'of',
    },
    evaluation: {
      sectionTitle: 'Evaluation Criteria and Grading Notes',
      scaleNote:
        'Grading scale: 0 to 100 points (minimum passing threshold: {passingGrade}%).',
      lessonScoreRule:
        'Lesson score: calculated using the highest score achieved across valid quiz attempts for that lesson.',
      moduleAvgRule:
        'Module score: arithmetic mean of completed, graded lessons within the module. Displays "—" when no graded quiz has been completed yet.',
      overallAvgRule:
        'Overall average: arithmetic mean of modules with at least one recorded assessment.',
      hoursRule:
        'Completed hours: reflects only instructional hours from lessons and modules actually completed by the student.',
      moduleCompletionRule:
        'A module is marked "Completed" once all mandatory lessons are finished and the module score reaches {passingGrade}% (where applicable).',
      curriculumNote:
        'Upcoming modules remain listed on this transcript to provide full visibility of the program roadmap.',
    },
    auth: {
      sectionTitle: 'Authenticity and Academic Records',
      signatureLabel: 'Office of the Registrar / Academic Direction',
      signaturePlaceholder: '[CONFIGURABLE NAME AND TITLE]',
      verifyOnlineText: 'Verify the authenticity of this document at:',
      qrCaption: 'Scan to verify',
    },
    footer: {
      disclaimerVocational:
        'Educational and vocational training record issued by Hemingway School. This document does not substitute a college degree nor guarantee credit transfer or government licensure; please verify specific requirements with the receiving employer, state board, or institution.',
      disclaimerIntegrity:
        'Any manual alteration invalidates this record. The valid version corresponds to the electronic snapshot stored on the issuance date.',
      disclaimerJurisdiction:
        'For courses covering U.S. tax, legal, or sanitation rules, requirements may vary by state, locality, and tax year; local professional review (CPA or licensed attorney) is recommended for specific cases.',
      copyright: '© {year} Hemingway School • hemingwayschool.com',
    },
    ui: {
      tabCurriculum: 'Curriculum',
      tabTranscript: 'Academic Transcript',
      modePartial: 'In Progress (Partial)',
      modeComplete: 'Completed (Full)',
      lockedCompleteMsg:
        'Available after completing all mandatory modules. Pending: {remainingModules} module(s) / {remainingLessons} lesson(s).',
      includeLessonsToggle: 'Include lesson-level breakdown in PDF',
      selectLanguage: 'PDF Language',
      btnPreview: 'Preview',
      btnDownloadPdf: 'Download Transcript (PDF)',
      btnDownloadCurriculum: 'Download Curriculum (PDF)',
      btnPrint: 'Print',
      historyTitle: 'Previously Issued Transcripts',
      btnRedownload: 'Download again',
      filterAll: 'All',
    },
    verificationPage: {
      validTitle: 'Authentic Document',
      validDesc:
        'This code matches an official record issued by Hemingway School.',
      invalidTitle: 'Code Not Found',
      invalidDesc:
        'No transcript was found matching this code. Please check the characters and try again.',
      privacyNote:
        'For privacy protection, only essential verification details are displayed publicly.',
    },
  },

  es: {
    header: {
      brandName: 'Hemingway School',
      brandTagline: 'Educación Vocacional en Línea',
      website: 'hemingwayschool.com',
      docTitle: 'Expediente Académico',
      docSubtitlePartial: 'Registro Parcial de Estudios (En Curso)',
      docSubtitleComplete: 'Registro Completo de Finalización',
      badgeInProgress: 'ESTADO: EN CURSO (EXPEDIENTE PARCIAL)',
      badgeInProgressNote:
        'Documento informativo del progreso académico actual. No certifica la finalización del programa.',
      badgeCompleted: 'ESTADO: COMPLETADO (EXPEDIENTE COMPLETO)',
      badgeCompletedNote:
        'Todos los requisitos obligatorios y criterios de aprobación de este programa han sido cumplidos.',
      issuedAtLabel: 'Emitido el',
      verificationCodeLabel: 'Código de Verificación',
      pageCounter: 'Página {page} de {total}',
    },
    identification: {
      sectionTitle: 'Datos del Estudiante y del Programa',
      studentName: 'Nombre Completo',
      studentId: 'Matrícula / ID',
      studentEmail: 'Correo Electrónico',
      programName: 'Programa / Curso',
      modality: 'Modalidad',
      modalityValue: 'Educación en Línea (a Distancia)',
      enrollmentDate: 'Fecha de Matrícula',
      completionDate: 'Fecha de Finalización',
      completionDatePending: 'En curso',
      documentLanguage: 'Idioma del Documento',
      languageValue: 'Español (ES)',
    },
    curriculum: {
      sectionTitle: 'Plan de Estudios Completo',
      subtitle: 'Relación integral de los módulos previstos en el programa',
      lessonBreakdownTitle: 'Desglose por Lección',
      colOrder: 'Semana / Código',
      colModule: 'Módulo / Asignatura',
      colAxis: 'Eje Temático',
      colHours: 'Horas',
      colLessonsCount: 'Lecciones',
      colGrade: 'Calificación',
      colStatus: 'Estado',
      colLessonCode: 'Cód.',
      colLessonTitle: 'Título de la Lección',
      colDuration: 'Duración',
      colDeliverables: 'Recursos',
      gradeNotAvailable: '—',
      hoursSuffix: 'h',
      status: {
        completed: 'Completado',
        inProgress: 'En curso',
        notStarted: 'Por cursar',
        pendingGrade: 'Pendiente de nota',
        approved: 'Aprobado',
        belowMinimum: 'Por debajo del mínimo',
      },
      deliverables: {
        slides: '10 Diapositivas',
        video: 'Videoclase',
        pdf: 'Guía PDF',
        dossier: 'Dossier Oficial',
        quiz: 'Cuestionario',
        inProduction: 'En producción',
      },
    },
    summary: {
      sectionTitle: 'Resumen Académico',
      totalHours: 'Carga Horaria Total',
      completedHours: 'Horas Completadas',
      remainingHours: 'Horas Restantes',
      completionPercent: 'Porcentaje de Avance',
      modulesCompleted: 'Módulos Completados',
      lessonsCompleted: 'Lecciones Completadas',
      averageGradePartial: 'Promedio Parcial Actual',
      averageGradeFinal: 'Promedio Final',
      passingGrade: 'Calificación Mínima Aprobatoria',
      overallStanding: 'Estado General',
      ofConnector: 'de',
    },
    evaluation: {
      sectionTitle: 'Criterios y Notas de Evaluación',
      scaleNote:
        'Escala de calificaciones: 0 a 100 puntos (mínimo exigido para aprobar: {passingGrade}%).',
      lessonScoreRule:
        'Nota de la lección: se considera la puntuación más alta obtenida entre los intentos válidos del cuestionario.',
      moduleAvgRule:
        'Nota del módulo: promedio aritmético de las lecciones evaluables completadas en el módulo. Se muestra "—" cuando aún no hay evaluaciones.',
      overallAvgRule:
        'Promedio general: promedio aritmético de los módulos que cuentan con al menos una evaluación registrada.',
      hoursRule:
        'Horas completadas: contabiliza únicamente las horas de las lecciones y módulos efectivamente completados por el estudiante.',
      moduleCompletionRule:
        'Un módulo se marca como "Completado" cuando todas las lecciones obligatorias finalizan y la nota alcanza {passingGrade}% (cuando aplica).',
      curriculumNote:
        'Los módulos por cursar permanecen listados en este expediente para ofrecer transparencia total del plan de estudios.',
    },
    auth: {
      sectionTitle: 'Autenticidad y Registro Académico',
      signatureLabel: 'Secretaría Académica / Dirección Pedagógica',
      signaturePlaceholder: '[NOMBRE Y CARGO CONFIGURABLES]',
      verifyOnlineText: 'Confirme la autenticidad de este documento en:',
      qrCaption: 'Escanee para validar',
    },
    footer: {
      disclaimerVocational:
        'Documento de carácter educativo y vocacional emitido por Hemingway School. No sustituye títulos universitarios ni garantiza transferencia automática de créditos o licenciamiento gubernamental; verifique los requisitos específicos del empleador, organismo estatal o institución receptora.',
      disclaimerIntegrity:
        'Cualquier tachadura o alteración manual invalida este registro. La versión válida corresponde a la copia electrónica almacenada en la fecha de emisión.',
      disclaimerJurisdiction:
        'En los cursos que abordan legislación, impuestos o normas sanitarias de EE. UU., las reglas pueden variar por estado, municipio y año fiscal; se recomienda validación profesional local (CPA o abogado con licencia) para casos concretos.',
      copyright: '© {year} Hemingway School • hemingwayschool.com',
    },
    ui: {
      tabCurriculum: 'Plan de Estudios',
      tabTranscript: 'Expediente Académico',
      modePartial: 'En Curso (Parcial)',
      modeComplete: 'Completado (Completo)',
      lockedCompleteMsg:
        'Disponible tras completar el plan obligatorio. Pendiente: {remainingModules} módulo(s) / {remainingLessons} lección(es).',
      includeLessonsToggle: 'Incluir desglose por lección en el PDF',
      selectLanguage: 'Idioma del PDF',
      btnPreview: 'Vista previa',
      btnDownloadPdf: 'Descargar Expediente (PDF)',
      btnDownloadCurriculum: 'Descargar Plan de Estudios (PDF)',
      btnPrint: 'Imprimir',
      historyTitle: 'Mis Expedientes Emitidos',
      btnRedownload: 'Descargar de nuevo',
      filterAll: 'Todas',
    },
    verificationPage: {
      validTitle: 'Documento Auténtico',
      validDesc:
        'Este código corresponde a un registro oficial emitido por Hemingway School.',
      invalidTitle: 'Código No Encontrado',
      invalidDesc:
        'No encontramos ningún expediente vinculado al código indicado. Verifique los caracteres e inténtelo de nuevo.',
      privacyNote:
        'Por privacidad, solo se muestran los datos esenciales de verificación en esta consulta pública.',
    },
  },
};

export function formatTranscriptText(
  template: string,
  params: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    params[key] !== undefined ? String(params[key]) : `{${key}}`,
  );
}
