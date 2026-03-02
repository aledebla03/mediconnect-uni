import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'

export default function Login() {
  const navigate = useNavigate()
  const [role, setRole] = useState('Paziente')
  const [id, setId] = useState('')
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    api.get('/users/')
      .then((res) => setUsers(res.data))
      .catch(() => setError('Impossibile caricare gli utenti. Verifica che il backend sia attivo.'))
  }, [])

  const filteredUsers = useMemo(
    () => users.filter((u) => u.role === role),
    [users, role]
  )

  const handleRoleChange = (newRole) => {
    setRole(newRole)
    setId('')
    setError('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!id) return

    setSubmitting(true)
    sessionStorage.setItem('role', role)
    sessionStorage.setItem('userId', id)

    if (role === 'Paziente') {
      navigate('/patient')
    } else {
      navigate('/doctor')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
        {/* Logo e titolo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-teal-100 rounded-full mb-4">
            <svg className="w-8 h-8 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-800">MediConnect</h1>
          <p className="text-gray-500 mt-1">Piattaforma Follow-up Oncologico</p>
        </div>

        {/* Form di login */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ruolo</label>
            <select
              value={role}
              onChange={(e) => handleRoleChange(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent cursor-pointer"
            >
              <option value="Paziente">Paziente</option>
              <option value="Medico">Medico</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Utente</label>
            <select
              value={id}
              onChange={(e) => { setId(e.target.value); setError('') }}
              required
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent cursor-pointer"
            >
              <option value="">Seleziona un utente...</option>
              {filteredUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {role === 'Medico' ? 'Dr. ' : ''}{u.first_name} {u.last_name}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2.5 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !id}
            className="w-full bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors cursor-pointer"
          >
            Accedi
          </button>
        </form>

        <p className="text-center text-xs text-gray-400 mt-6">
          Accesso simulato — Prototipo universitario
        </p>
      </div>
    </div>
  )
}
