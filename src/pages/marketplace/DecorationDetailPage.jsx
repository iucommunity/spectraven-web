import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { marketplaceService, eventService } from '../../lib/services'
import ImageCarousel from '../../components/common/ImageCarousel'
import EventSelectModal from '../../components/marketplace/EventSelectModal'
import { Star, MapPin, Phone, Globe, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function DecorationDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showEventModal, setShowEventModal] = useState(false)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    marketplaceService.getDecorationById(id).then(setItem).catch(() => {}).finally(() => setLoading(false))
  }, [id])

  const handleSelect = async (event) => {
    try {
      await eventService.updateDecoration(event.id, id, 0)
      toast.success('Decoration set for ' + event.name)
      navigate(`/events/${event.id}`)
    } catch (err) { toast.error(err.message || 'Failed') }
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#5669FF]" size={32} /></div>
  if (!item) return <div className="text-center py-20 text-text-secondary">Decoration not found</div>

  return (
    <div className="max-w-3xl mx-auto">
      <ImageCarousel images={item.imageUrls} height="h-72" className="mb-6" />
      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6 mb-6">
        <div className="flex items-start justify-between mb-4">
          <h1 className="text-2xl font-bold">{item.title}</h1>
          <div className="flex items-center gap-1">
            <Star size={18} className="text-yellow-500 fill-yellow-500" />
            <span className="font-semibold">{item.averageRating?.toFixed(1) || '0.0'}</span>
          </div>
        </div>
        <div className="text-2xl font-bold text-[#5669FF] mb-6">${item.pricePerEvent || 0} <span className="text-sm font-normal text-text-secondary">per event</span></div>
        <div className="space-y-3 mb-6">
          {item.fullAddress && <div className="flex items-center gap-3 text-sm"><MapPin size={18} className="text-[#5669FF]" /><span className="text-text-secondary">{item.fullAddress}</span></div>}
          {item.phoneNumber && <div className="flex items-center gap-3 text-sm"><Phone size={18} className="text-[#5669FF]" /><span className="text-text-secondary">{item.phoneNumber}</span></div>}
          {item.websiteUrl && <div className="flex items-center gap-3 text-sm"><Globe size={18} className="text-[#5669FF]" /><a href={item.websiteUrl.startsWith('http') ? item.websiteUrl : `https://${item.websiteUrl}`} target="_blank" rel="noreferrer" className="text-[#5669FF] hover:underline">{item.websiteUrl}</a></div>}
        </div>
        {item.description && (
          <div className="border-t border-border pt-4">
            <h3 className="text-sm font-semibold text-text-secondary uppercase mb-2">Description</h3>
            <p className={`text-sm text-text-secondary whitespace-pre-wrap ${!expanded ? 'line-clamp-3' : ''}`}>{item.description}</p>
            {item.description.length > 200 && <button onClick={() => setExpanded(!expanded)} className="text-sm text-[#5669FF] font-medium mt-1 cursor-pointer">{expanded ? 'Show less' : 'Read more'}</button>}
          </div>
        )}
      </div>
      <div className="flex gap-3">
        <button onClick={() => setShowEventModal(true)}
          className="flex-1 py-3.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-medium hover:opacity-90 cursor-pointer">
          Set As Event Decoration
        </button>
        <button onClick={() => navigate(`/marketplace/booking/decoration/${id}`)}
          className="flex-1 py-3.5 border-2 border-[#5669FF] text-[#5669FF] rounded-xl font-medium hover:bg-[#5669FF]/5 cursor-pointer">
          Book Now
        </button>
      </div>
      <EventSelectModal isOpen={showEventModal} onClose={() => setShowEventModal(false)} onSelect={handleSelect} />
    </div>
  )
}
