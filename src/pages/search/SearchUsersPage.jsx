import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { algoliaService } from '../../lib/services'
import { db } from '../../lib/firebase'
import { collection, query, where, getDocs, limit as fbLimit } from 'firebase/firestore'
import Avatar from '../../components/ui/Avatar'
import { Search, Loader2 } from 'lucide-react'

export default function SearchUsersPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        if (search.trim()) {
          const result = await algoliaService.searchUsers(search, { excludeUserId: user?.uid })
          setUsers(result.hits.map(h => ({
            id: h.objectID,
            firstName: h.first_name,
            lastName: h.last_name,
            avatarUrl: h.avatar_url,
            phoneNumber: h.phone_number,
            fullName: `${h.first_name || ''} ${h.last_name || ''}`.trim()
          })))
        } else {
          const ref = collection(db, 'users')
          const q = query(ref, where('profile_completed', '==', true), fbLimit(30))
          const snap = await getDocs(q)
          setUsers(snap.docs
            .filter(d => d.id !== user?.uid)
            .map(d => {
              const data = d.data()
              return {
                id: d.id,
                firstName: data.first_name,
                lastName: data.last_name,
                avatarUrl: data.avatar_url,
                phoneNumber: data.phone_number,
                fullName: `${data.first_name || ''} ${data.last_name || ''}`.trim()
              }
            }))
        }
      } catch {}
      finally { setLoading(false) }
    }
    load()
  }, [search, user])

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Find People</h1>

      <div className="relative mb-6">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name..."
          className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border bg-surface focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 focus:border-[#5669FF]" />
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#5669FF]" size={32} /></div>
      ) : users.length === 0 ? (
        <div className="text-center py-20 text-text-secondary">No users found</div>
      ) : (
        <div className="space-y-2">
          {users.map(u => (
            <div key={u.id} onClick={() => navigate(`/users/${u.id}`)}
              className="flex items-center gap-3 p-3 bg-surface rounded-xl border border-border hover:shadow-sm transition-shadow cursor-pointer">
              <Avatar name={u.fullName} src={u.avatarUrl} size="md" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{u.fullName || 'Unknown'}</p>
                {u.phoneNumber && <p className="text-xs text-text-secondary">{u.phoneNumber}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
