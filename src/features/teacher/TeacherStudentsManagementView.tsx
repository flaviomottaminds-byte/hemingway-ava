import React, { useState, useEffect } from 'react'
import {
  Users,
  Search,
  Plus,
  Pencil,
  GraduationCap,
  Trash2,
  Phone,
  Mail,
  FileText,
  UserCheck,
  UserX,
  RefreshCw,
  Sparkles,
  Database,
  Filter,
  Award,
  KeyRound,
  Copy,
  Check,
  Globe,
  MessageCircle,
  X,
} from 'lucide-react'
import type { SupabaseStudent } from '../../types'
import { studentEnrollmentService } from '../../services/studentEnrollmentService'
import type { CreateStudentDTO } from '../../services/studentEnrollmentService'
import { StudentFormModal } from './components/StudentFormModal'
import { EnrollmentsManagementModal } from './components/EnrollmentsManagementModal'
import { CompletionStatementModal } from '../../components/certificate/CompletionStatementModal'

export const TeacherStudentsManagementView: React.FC = () => {
  const [students, setStudents] = useState<SupabaseStudent[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [loading, setLoading] = useState(true)

  // Modais
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [selectedStudentForEdit, setSelectedStudentForEdit] =
    useState<SupabaseStudent | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [selectedStudentForEnrollments, setSelectedStudentForEnrollments] =
    useState<SupabaseStudent | null>(null)
  const [isEnrollmentsModalOpen, setIsEnrollmentsModalOpen] = useState(false)

  // Modal de Declaração de Conclusão de Curso
  const [statementStudent, setStatementStudent] = useState<SupabaseStudent | null>(null)
  const [statementCourses, setStatementCourses] = useState<{ id: string; title: string }[]>([])
  const [isStatementOpen, setIsStatementOpen] = useState(false)

  // Modal de Envio / Liberação de Acesso para Aluno Existente
  const [accessModalData, setAccessModalData] = useState<{
    name: string
    email: string
    phone: string
    password: string
    url: string
    alreadyExists: boolean
  } | null>(null)
  const [isProvisioningAccessId, setIsProvisioningAccessId] = useState<string | null>(null)
  const [copiedAccessField, setCopiedAccessField] = useState<string | null>(null)

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3500)
  }

  // Carrega alunos
  const fetchStudents = async () => {
    setLoading(true)
    try {
      const data = await studentEnrollmentService.getStudents()
      setStudents(data)
    } catch (err) {
      console.error('Erro ao carregar estudantes:', err)
      showToast('Erro ao sincronizar diretório de alunos.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStudents()
  }, [])

  // Abertura do modal para Novo Aluno
  const handleOpenCreateModal = () => {
    setSelectedStudentForEdit(null)
    setIsFormModalOpen(true)
  }

  // Abertura do modal para Editar Perfil
  const handleOpenEditModal = (student: SupabaseStudent) => {
    setSelectedStudentForEdit(student)
    setIsFormModalOpen(true)
  }

  // Salvar Aluno (Criar ou Atualizar)
  const handleSaveStudent = async (dto: CreateStudentDTO) => {
    setIsSubmitting(true)
    try {
      if (selectedStudentForEdit) {
        const updated = await studentEnrollmentService.updateStudent(
          selectedStudentForEdit.id,
          dto,
        )
        setStudents((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
        showToast(`Perfil de "${updated.name}" atualizado no Supabase!`)
        setIsFormModalOpen(false)
        setSelectedStudentForEdit(null)
      } else {
        const created = await studentEnrollmentService.createStudent(dto)
        setStudents((prev) => [created, ...prev])
        showToast(`Novo aluno "${created.name}" cadastrado com sucesso!`)
      }
    } catch (err) {
      console.error('Erro ao salvar aluno:', err)
      showToast('Falha ao processar cadastro no banco.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Abertura do modal de Gerenciar Matrículas
  const handleOpenEnrollmentsModal = (student: SupabaseStudent) => {
    setSelectedStudentForEnrollments(student)
    setIsEnrollmentsModalOpen(true)
  }

  // Forçar criação de login no Supabase Auth + abrir modal de envio para aluno existente
  const handleSendAccess = async (student: SupabaseStudent) => {
    setIsProvisioningAccessId(student.id)
    try {
      const res = await studentEnrollmentService.provisionStudentAuthAccess(student)
      setAccessModalData({
        name: student.name,
        email: student.email,
        phone: student.phone,
        password: res.password,
        url: window.location.origin,
        alreadyExists: res.alreadyExists,
      })
      setCopiedAccessField(null)
    } catch (err) {
      console.error('Erro ao liberar acesso do aluno:', err)
      showToast('Falha ao liberar acesso do aluno.')
    } finally {
      setIsProvisioningAccessId(null)
    }
  }

  const handleCopyAccess = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedAccessField(field)
      setTimeout(() => setCopiedAccessField(null), 2000)
    } catch {
      // ignore
    }
  }

  const handleOpenStatement = async (student: SupabaseStudent) => {
    setStatementStudent(student)
    setStatementCourses([])
    setIsStatementOpen(true)
    try {
      const enrollments = await studentEnrollmentService.getStudentEnrollments(student.id)
      const mapped = enrollments.map((e) => ({
        id: e.course.id,
        title: e.course.title,
      }))
      setStatementCourses(mapped)
    } catch (err) {
      console.warn('Erro ao carregar cursos matriculados para declaração:', err)
    }
  }

  // Excluir Aluno
  const handleDeleteStudent = async (student: SupabaseStudent) => {
    if (
      !window.confirm(
        `Deseja realmente remover o aluno "${student.name}" do sistema? Todas as matrículas associadas serão revogadas.`,
      )
    ) {
      return
    }

    try {
      await studentEnrollmentService.deleteStudent(student.id)
      setStudents((prev) => prev.filter((s) => s.id !== student.id))
      showToast(`Aluno "${student.name}" excluído do sistema.`)
    } catch (err) {
      console.error('Erro ao excluir aluno:', err)
      showToast('Falha ao excluir registro do banco.')
    }
  }

  // Reset de Demonstração
  const handleResetDefaults = () => {
    studentEnrollmentService.resetDefaults()
    fetchStudents()
    showToast('Diretório de alunos e matrículas restaurado para o padrão.')
  }

  // Filtro em tempo real por busca (Nome, Email ou Documento/CPF)
  const filteredStudents = students.filter((s) => {
    const q = searchQuery.toLowerCase().trim()
    const matchesSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.document_id.toLowerCase().includes(q) ||
      s.phone.toLowerCase().includes(q)

    const matchesStatus =
      statusFilter === 'all' || s.status === statusFilter

    return matchesSearch && matchesStatus
  })

  // Métricas
  const totalStudents = students.length
  const activeStudents = students.filter((s) => s.status === 'active').length
  const inactiveStudents = students.filter((s) => s.status === 'inactive').length

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 border border-slate-700 animate-in slide-in-from-top-4 duration-200">
          <Database className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-medium">{toastMessage}</span>
        </div>
      )}

      {/* ================= CABEÇALHO & BOTÃO PRIMÁRIO "+ NOVO ALUNO" ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-2 border border-blue-100">
            <Users className="w-3.5 h-3.5" />
            <span>Gestão Acadêmica • Painel Administrativo</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            Gestão de Alunos & Matrículas
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
              {totalStudents} cadastrados
            </span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Cadastre estudantes, gerencie credenciais de acesso e controle o vínculo de matrículas nos cursos do AVA.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleResetDefaults}
            title="Restaurar dados padrão"
            className="p-3 text-slate-400 hover:text-slate-700 hover:bg-white border border-slate-200/80 rounded-2xl transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {/* Botão Primário: "+ Novo Aluno" */}
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#C59E5D] hover:bg-[#B38C4B] text-[#0F1B2F] text-xs sm:text-sm font-bold shadow-lg shadow-[#C59E5D]/25 transition-all transform active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>+ Novo Aluno</span>
          </button>
        </div>
      </div>

      {/* Cards de Métricas Rápidas */}
      <div className="grid grid-cols-3 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{totalStudents}</p>
            <p className="text-xs font-medium text-slate-500">Total de Alunos</p>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{activeStudents}</p>
            <p className="text-xs font-medium text-slate-500">Alunos Ativos</p>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <UserX className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{inactiveStudents}</p>
            <p className="text-xs font-medium text-slate-500">Inativos / Bloqueados</p>
          </div>
        </div>
      </div>

      {/* ================= 1. DIRETÓRIO DE ALUNOS (SEARCH BAR & TABELA) ================= */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
        {/* Barra de Pesquisa e Filtro de Status */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50/50">
          {/* Search Bar no Topo */}
          <div className="relative flex-1 max-w-lg">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <Search className="w-4 h-4 text-slate-400" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar aluno por nome, e-mail, CPF ou documento..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all shadow-xs"
            />
          </div>

          {/* Filtro de Status */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs shadow-2xs">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="bg-transparent text-slate-700 font-semibold focus:outline-none cursor-pointer"
              >
                <option value="all">Status: Todos</option>
                <option value="active">🟢 Apenas Ativos</option>
                <option value="inactive">🟡 Apenas Inativos</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tabela de Dados dos Alunos */}
        {loading ? (
          <div className="py-20 text-center">
            <div className="w-10 h-10 border-3 border-blue-600/30 border-t-blue-600 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs text-slate-500">Consultando tabela students no Supabase...</p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-800">Nenhum aluno encontrado</h3>
            <p className="text-xs text-slate-500 mt-1">
              Verifique os termos da busca ou cadastre um novo aluno.
            </p>
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              + Cadastrar Aluno
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase font-bold text-[11px] tracking-wider">
                <tr>
                  <th className="px-6 py-4">Aluno</th>
                  <th className="px-6 py-4">Documento (CPF / ITIN)</th>
                  <th className="px-6 py-4">Telefone / WhatsApp</th>
                  <th className="px-6 py-4 text-center">Status</th>
                  <th className="px-6 py-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student) => {
                  const isActive = student.status === 'active'

                  return (
                    <tr
                      key={student.id}
                      className="hover:bg-slate-50/80 transition-colors group"
                    >
                      {/* Coluna Aluno: Foto (Avatar), Nome e E-mail */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3.5">
                          <img
                            src={student.avatar_url}
                            alt={student.name}
                            className="w-10 h-10 rounded-full object-cover ring-2 ring-slate-100 shrink-0"
                          />
                          <div>
                            <span className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors text-sm block">
                              {student.name}
                            </span>
                            <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                              <Mail className="w-3 h-3 text-slate-400" />
                              {student.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Coluna Documento */}
                      <td className="px-6 py-4 whitespace-nowrap text-slate-700 font-mono text-xs">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-slate-400" />
                          {student.document_id}
                        </span>
                      </td>

                      {/* Coluna Telefone */}
                      <td className="px-6 py-4 whitespace-nowrap text-slate-700">
                        <span className="flex items-center gap-1.5 font-medium">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {student.phone}
                        </span>
                      </td>

                      {/* Coluna Status (Ativo / Inativo) */}
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isActive ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                          />
                          <span>{isActive ? 'Ativo' : 'Inativo'}</span>
                        </span>
                      </td>

                      {/* Coluna Ações */}
                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {/* Liberar / Enviar Acesso */}
                          <button
                            type="button"
                            onClick={() => handleSendAccess(student)}
                            disabled={isProvisioningAccessId === student.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-all cursor-pointer shadow-2xs disabled:opacity-50"
                            title="Liberar login no Supabase e enviar URL/senha por WhatsApp ou E-mail"
                          >
                            <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{isProvisioningAccessId === student.id ? 'Gerando...' : 'Acesso'}</span>
                          </button>

                          {/* Editar Perfil */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(student)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-all cursor-pointer shadow-2xs hover:border-slate-300"
                            title="Editar dados cadastrais do aluno"
                          >
                            <Pencil className="w-3.5 h-3.5 text-slate-500" />
                            <span>Editar</span>
                          </button>

                          {/* Gerenciar Matrículas */}
                          <button
                            type="button"
                            onClick={() => handleOpenEnrollmentsModal(student)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50/80 hover:bg-blue-100 border border-blue-200/80 rounded-xl transition-all cursor-pointer shadow-2xs"
                            title="Gerenciar cursos em que o aluno está matriculado"
                          >
                            <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
                            <span>Matrículas</span>
                          </button>

                          {/* Emitir Declaração de Conclusão */}
                          <button
                            type="button"
                            onClick={() => handleOpenStatement(student)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0F1B2F] bg-[#FAF8F2] hover:bg-[#EADBBE]/50 border border-[#C59E5D]/40 rounded-xl transition-all cursor-pointer shadow-2xs"
                            title="Emitir Declaração de Conclusão oficial para este aluno"
                          >
                            <Award className="w-3.5 h-3.5 text-[#C59E5D]" />
                            <span>Declaração</span>
                          </button>

                          {/* Excluir Aluno */}
                          <button
                            type="button"
                            onClick={() => handleDeleteStudent(student)}
                            className="p-1.5 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            title="Remover aluno"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Rodapé da Tabela */}
        <div className="p-4 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span>
              Diretório sincronizado com as tabelas <strong>students</strong> e{' '}
              <strong>enrollments</strong> do Supabase.
            </span>
          </div>
          <span className="font-semibold text-slate-700">
            {filteredStudents.length} de {totalStudents} alunos exibidos
          </span>
        </div>
      </div>

      {/* ================= 2. MODAL DE CADASTRO/EDIÇÃO DE ALUNO ================= */}
      <StudentFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false)
          setSelectedStudentForEdit(null)
        }}
        onSave={handleSaveStudent}
        initialData={selectedStudentForEdit}
        isSubmitting={isSubmitting}
      />

      {/* ================= 3. MODAL DE GESTÃO DE MATRÍCULAS ================= */}
      <EnrollmentsManagementModal
        student={selectedStudentForEnrollments}
        isOpen={isEnrollmentsModalOpen}
        onClose={() => {
          setIsEnrollmentsModalOpen(false)
          setSelectedStudentForEnrollments(null)
        }}
        onEnrollmentChanged={fetchStudents}
      />

      {/* ================= 4. MODAL DE DECLARAÇÃO DE CONCLUSÃO ================= */}
      <CompletionStatementModal
        isOpen={isStatementOpen}
        onClose={() => {
          setIsStatementOpen(false)
          setStatementStudent(null)
          setStatementCourses([])
        }}
        studentName={statementStudent?.name || ''}
        studentDocumentType={statementStudent?.document_type || 'Passaporte'}
        studentDocumentNumber={
          statementStudent?.document_number || statementStudent?.document_id || ''
        }
        availableCourses={statementCourses}
        courseTitle={statementCourses[0]?.title || 'Formação Geral Hemingway School'}
      />

      {/* ================= 5. MODAL DE LIBERAÇÃO / ENVIO DE ACESSO ================= */}
      {accessModalData && (() => {
        const shareText = [
          `Olá ${accessModalData.name}! Seu acesso de aluno à Hemingway School foi liberado:`,
          `🔗 URL de Acesso: ${accessModalData.url}`,
          `📧 Login: ${accessModalData.email}`,
          `🔑 Senha Provisória: ${accessModalData.password}`,
        ].join('\n')

        const rawDigits = accessModalData.phone.replace(/\D/g, '')
        const waDigits =
          rawDigits.length >= 10 && rawDigits.length <= 11 && !rawDigits.startsWith('55')
            ? `55${rawDigits}`
            : rawDigits
        const waHref =
          waDigits.length >= 10
            ? `https://wa.me/${waDigits}?text=${encodeURIComponent(shareText)}`
            : `https://wa.me/?text=${encodeURIComponent(shareText)}`

        const mailHref = `mailto:${encodeURIComponent(accessModalData.email)}?subject=${encodeURIComponent(
          'Seu acesso à Hemingway School (AVA)',
        )}&body=${encodeURIComponent(shareText)}`

        return (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-6 py-5 border-b border-slate-100 bg-gradient-to-r from-emerald-50 via-white to-blue-50/40 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Acesso Liberado para o Aluno!
                    </h3>
                    <p className="text-xs text-slate-500">
                      {accessModalData.name}
                      {accessModalData.alreadyExists
                        ? ' • Conta já registrada no Supabase Auth'
                        : ' • Credencial criada no Supabase Auth'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAccessModalData(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex items-center gap-2.5">
                    <Globe className="w-4 h-4 text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        URL de Acesso
                      </span>
                      <span className="text-xs font-mono text-slate-800 truncate block">
                        {accessModalData.url}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyAccess(accessModalData.url, 'url')}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition cursor-pointer"
                  >
                    {copiedAccessField === 'url' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Login (E-mail)
                      </span>
                      <span className="text-xs font-mono text-slate-800 truncate block">
                        {accessModalData.email}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyAccess(accessModalData.email, 'email')}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition cursor-pointer"
                  >
                    {copiedAccessField === 'email' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex items-center gap-2.5">
                    <KeyRound className="w-4 h-4 text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Senha Provisória
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-900 truncate block">
                        {accessModalData.password}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyAccess(accessModalData.password, 'password')}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition cursor-pointer"
                  >
                    {copiedAccessField === 'password' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyAccess(shareText, 'all')}
                  className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-[#0F1B2F] hover:bg-[#1C2E4A] text-[#FAF8F2] border border-[#C59E5D]/50 shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {copiedAccessField === 'all' ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Tudo Copiado (Login, Senha e URL)!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-[#C59E5D]" />
                      <span>Copiar Tudo (Login, Senha e URL)</span>
                    </>
                  )}
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-[#25D366] hover:bg-[#1EBE5D] text-white shadow-sm flex items-center justify-center gap-2 transition"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>Enviar via WhatsApp</span>
                  </a>

                  <a
                    href={mailHref}
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 flex items-center justify-center gap-2 transition"
                  >
                    <Mail className="w-4 h-4 shrink-0" />
                    <span>Enviar por E-mail</span>
                  </a>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                <button
                  type="button"
                  onClick={() => setAccessModalData(null)}
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition cursor-pointer"
                >
                  Concluir e Fechar
                </button>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
