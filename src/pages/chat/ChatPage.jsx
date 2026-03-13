import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { chatService, storageService } from '../../lib/services'
import { Message } from '../../lib/models/ChatModels'
import Avatar from '../../components/ui/Avatar'
import { appHelper } from '../../lib/helpers/appHelper'
import { MESSAGE_TYPES } from '../../lib/constants'
import { Send, Image as ImageIcon, UserPlus, SmilePlus, Plus } from 'lucide-react'
import EmojiPicker from 'emoji-picker-react'

const QUICK_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥']

export default function ChatPage() {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [rooms, setRooms] = useState([])
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [emojiPickerMsgId, setEmojiPickerMsgId] = useState(null)
  const [fullPickerMsgId, setFullPickerMsgId] = useState(null)
  const messagesEndRef = useRef()
  const fileRef = useRef()
  const selectedRoomRef = useRef(null)

  // Keep ref in sync for use in clearUnread
  useEffect(() => { selectedRoomRef.current = selectedRoom }, [selectedRoom])

  // Load chat rooms
  useEffect(() => {
    const unsub = chatService.onChatRoomsSnapshot((r) => {
      setRooms(r)
      if (roomId) {
        const found = r.find(rm => rm.id === roomId)
        if (found) setSelectedRoom(found)
      }
    })
    return unsub
  }, [roomId])

  // Load messages + clear unread for selected room
  useEffect(() => {
    if (!selectedRoom) return

    // Clear unread immediately when opening a room
    chatService.clearUnread(selectedRoom.id).catch((err) => {
      console.error('clearUnread failed:', err)
    })

    const unsub = chatService.onMessagesSnapshot(selectedRoom.id, (msgs) => {
      setMessages(msgs)
      // Clear unread again when new messages arrive while viewing
      if (selectedRoomRef.current?.id === selectedRoom.id) {
        chatService.clearUnread(selectedRoom.id).catch(() => {})
      }
    })
    return unsub
  }, [selectedRoom?.id])

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (messageType = MESSAGE_TYPES.TEXT, content = text) => {
    if (!content.trim() || !selectedRoom || !user) return
    setSending(true)
    const other = selectedRoom.getOtherUser(user.uid)
    try {
      const msg = new Message({
        message: content.trim(),
        sentBy: user.uid,
        message_type: messageType,
        created_at: new Date(),
      })
      await chatService.addMessage(selectedRoom.id, other.id, msg)
      setText('')
    } catch { /* ignore */ }
    finally { setSending(false) }
  }

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !selectedRoom) return
    try {
      const url = await storageService.uploadImage(file, `chat/${selectedRoom.id}`)
      await sendMessage(MESSAGE_TYPES.IMAGE, url)
    } catch { /* ignore */ }
  }

  const openRoom = (room) => {
    setSelectedRoom(room)
    navigate(`/chat/${room.id}`, { replace: true })
  }

  // ── Emoji reaction handler ──
  const handleReaction = useCallback(async (msg, emoji) => {
    if (!user || !selectedRoom) return
    setEmojiPickerMsgId(null)
    setFullPickerMsgId(null)

    const currentReactions = msg.reaction?.reactions || []
    const currentUserIds = msg.reaction?.reactedUserIds || []
    const myIndex = currentUserIds.indexOf(user.uid)

    let newReactions, newUserIds
    if (myIndex >= 0 && currentReactions[myIndex] === emoji) {
      // Remove my reaction (toggle off)
      newReactions = currentReactions.filter((_, i) => i !== myIndex)
      newUserIds = currentUserIds.filter((_, i) => i !== myIndex)
    } else if (myIndex >= 0) {
      // Change my reaction
      newReactions = [...currentReactions]
      newReactions[myIndex] = emoji
      newUserIds = [...currentUserIds]
    } else {
      // Add new reaction
      newReactions = [...currentReactions, emoji]
      newUserIds = [...currentUserIds, user.uid]
    }

    try {
      await chatService.updateReaction(selectedRoom.id, msg.id, newReactions, newUserIds)
    } catch { /* ignore */ }
  }, [user, selectedRoom])

  return (
    <div className="flex h-[calc(100vh-8rem)] bg-surface/80 backdrop-blur-md rounded-2xl border border-border overflow-hidden">
      {/* Sidebar - room list */}
      <div className={`w-80 border-r border-border flex flex-col shrink-0 ${selectedRoom && 'hidden md:flex'}`}>
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="font-semibold">Messages</h2>
          <button onClick={() => navigate('/search')} className="text-[#5669FF] hover:bg-primary-light p-1.5 rounded-lg cursor-pointer">
            <UserPlus size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {rooms.length === 0 ? (
            <p className="text-center text-text-secondary text-sm py-8">No conversations yet</p>
          ) : rooms.map(room => {
            const other = room.getOtherUser(user?.uid)
            const myInfo = room.getMyInfo(user?.uid)
            const isActive = selectedRoom?.id === room.id
            const unread = isActive ? 0 : (myInfo?.unreadCount || 0)
            return (
              <div key={room.id} onClick={() => openRoom(room)}
                className={`flex items-center gap-3 p-3 cursor-pointer hover:bg-surface-secondary transition-colors ${isActive ? 'bg-primary-light' : ''}`}>
                <Avatar name={other?.fullName} src={other?.avatarUrl} size="md" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium truncate">{other?.fullName || 'Unknown'}</p>
                    {room.lastMessage?.createdAt && (
                      <span className="text-[10px] text-text-muted shrink-0">
                        {appHelper.formatRelativeTime(room.lastMessage.createdAt)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-text-secondary truncate">
                      {room.lastMessage?.messageType === 'image' ? 'Image' : room.lastMessage?.message || ''}
                    </p>
                    {unread > 0 && (
                      <span className="w-5 h-5 bg-[#5669FF] text-white text-[10px] rounded-full flex items-center justify-center shrink-0">
                        {unread}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Chat area */}
      <div className={`flex-1 flex flex-col ${!selectedRoom && 'hidden md:flex'}`}>
        {!selectedRoom ? (
          <div className="flex-1 flex items-center justify-center text-text-secondary">
            Select a conversation to start messaging
          </div>
        ) : (
          <>
            {/* Chat header */}
            <div className="p-4 border-b border-border flex items-center gap-3">
              <button onClick={() => { setSelectedRoom(null); navigate('/chat') }}
                className="md:hidden text-text-secondary cursor-pointer">&larr;</button>
              <Avatar name={selectedRoom.getOtherUser(user?.uid)?.fullName} src={selectedRoom.getOtherUser(user?.uid)?.avatarUrl} size="sm" />
              <div>
                <p className="text-sm font-semibold">{selectedRoom.getOtherUser(user?.uid)?.fullName}</p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-1" onClick={() => { setEmojiPickerMsgId(null); setFullPickerMsgId(null) }}>
              {messages.map(msg => {
                const isMine = msg.sentBy === user?.uid
                const reactions = msg.reaction?.reactions || []
                const reactedUserIds = msg.reaction?.reactedUserIds || []
                const hasReactions = reactions.length > 0

                return (
                  <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'} group`}>
                    <div className="relative">
                      {/* Message bubble */}
                      <div className={`max-w-[70%] min-w-[80px] px-4 py-2.5 rounded-2xl ${
                        isMine ? 'bg-[#5669FF] text-white rounded-br-sm' : 'bg-surface-tertiary rounded-bl-sm'
                      }`}>
                        {msg.messageType === MESSAGE_TYPES.IMAGE ? (
                          <img src={msg.message} alt="" className="max-w-full rounded-lg" />
                        ) : (
                          <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                        )}
                        <p className={`text-[10px] mt-1 ${isMine ? 'text-white/70' : 'text-text-muted'}`}>
                          {msg.createdAt ? appHelper.formatTime(msg.createdAt) : ''}
                        </p>
                      </div>

                      {/* Emoji add button (appears on hover) */}
                      <button
                        onClick={(e) => { e.stopPropagation(); setEmojiPickerMsgId(emojiPickerMsgId === msg.id ? null : msg.id) }}
                        className={`absolute ${isMine ? '-left-8' : '-right-8'} top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-surface-tertiary rounded-full cursor-pointer`}>
                        <SmilePlus size={16} className="text-text-muted" />
                      </button>

                      {/* Quick emoji picker */}
                      {emojiPickerMsgId === msg.id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className={`absolute ${isMine ? 'right-0' : 'left-0'} -top-10 z-10 flex items-center gap-1 px-2 py-1.5 bg-surface border border-border rounded-full shadow-lg`}>
                          {QUICK_EMOJIS.map(emoji => {
                            const myIdx = reactedUserIds.indexOf(user?.uid)
                            const isSelected = myIdx >= 0 && reactions[myIdx] === emoji
                            return (
                              <button key={emoji}
                                onClick={() => handleReaction(msg, emoji)}
                                className={`text-lg hover:scale-125 transition-transform cursor-pointer px-0.5 ${isSelected ? 'scale-125' : ''}`}>
                                {emoji}
                              </button>
                            )
                          })}
                          <button
                            onClick={() => setFullPickerMsgId(fullPickerMsgId === msg.id ? null : msg.id)}
                            className="w-7 h-7 flex items-center justify-center rounded-full bg-surface-tertiary hover:bg-surface-secondary cursor-pointer ml-0.5">
                            <Plus size={14} className="text-text-muted" />
                          </button>
                        </div>
                      )}

                      {/* Full emoji picker */}
                      {fullPickerMsgId === msg.id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className={`absolute ${isMine ? 'right-0' : 'left-0'} -top-[340px] z-20`}>
                          <EmojiPicker
                            onEmojiClick={(emojiData) => handleReaction(msg, emojiData.emoji)}
                            width={300}
                            height={320}
                            searchPlaceholder="Search emoji..."
                            previewConfig={{ showPreview: false }}
                            skinTonesDisabled
                            lazyLoadEmojis
                          />
                        </div>
                      )}
                    </div>

                    {/* Reaction display */}
                    {hasReactions && (
                      <div className={`flex items-center gap-0.5 mt-0.5 ${isMine ? 'mr-1' : 'ml-1'}`}>
                        <div className="flex items-center gap-0.5 px-1.5 py-0.5 bg-surface-tertiary/80 border border-border rounded-full">
                          {/* Show unique emojis with counts */}
                          {[...new Set(reactions)].map(emoji => {
                            const count = reactions.filter(r => r === emoji).length
                            const iReacted = reactedUserIds.some((uid, i) => uid === user?.uid && reactions[i] === emoji)
                            return (
                              <button key={emoji}
                                onClick={() => handleReaction(msg, emoji)}
                                className={`text-xs cursor-pointer flex items-center gap-0.5 px-1 py-0.5 rounded-full transition-colors ${
                                  iReacted ? 'bg-[#5669FF]/15' : 'hover:bg-surface-tertiary'
                                }`}>
                                <span>{emoji}</span>
                                {count > 1 && <span className="text-[10px] text-text-muted">{count}</span>}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-border">
              <div className="flex items-center gap-2">
                <button onClick={() => fileRef.current?.click()}
                  className="p-2 text-text-secondary hover:text-[#5669FF] cursor-pointer">
                  <ImageIcon size={20} />
                </button>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                <input value={text} onChange={e => setText(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-2.5 rounded-full bg-surface-secondary border-none focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 text-sm" />
                <button onClick={() => sendMessage()} disabled={!text.trim() || sending}
                  className="w-10 h-10 bg-[#5669FF] text-white rounded-full flex items-center justify-center cursor-pointer hover:bg-primary-hover disabled:opacity-50">
                  <Send size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}