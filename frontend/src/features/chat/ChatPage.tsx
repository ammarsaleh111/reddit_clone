import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../../services/api'
import { getApiErrorMessage } from '../../services/authservices'

interface Message {
  id: string
  text: string
  mine: boolean
  createdAt: string
}

export default function ChatPage() {
  const { username } = useParams()
  return <Conversation key={username ?? 'inbox'} username={username} />
}

function Conversation({ username }: { username?: string }) {
  const [users, setUsers] = useState<{ username: string }[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [loading, setLoading] = useState(true)
  const messageList = useRef<HTMLDivElement>(null)
  const latestId = messages.at(-1)?.id
  useEffect(() => {
    const list = messageList.current
    if (list) list.scrollTop = list.scrollHeight
  }, [latestId])

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const { data } = await api.get<{ data: { username: string }[] }>(
          '/chat',
        )
        if (active) setUsers(data.data)
        if (username) {
          const response = await api.get<{ data: Message[] }>(
            '/chat/' + encodeURIComponent(username),
          )
          if (active) setMessages(response.data.data)
        }
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Unable to load chat.'))
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    const timer = window.setInterval(() => void load(), 4000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [username, refresh])

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!username || sending || !text.trim()) return
    setSending(true)
    setError('')
    try {
      await api.post('/chat/' + encodeURIComponent(username), { text })
      setText('')
      setRefresh((value) => value + 1)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to send message.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#0B0D12] p-5 text-white">
      <div className="mx-auto max-w-4xl space-y-4">
        <Link to="/" className="text-[#A99BFF]">
          Back to feed
        </Link>
        <h1 className="text-xl font-bold">Messages</h1>
        {error && (
          <p role="alert" className="text-rose-300">
            {error}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
          <nav className="rounded-xl border border-[#30384A] bg-[#151923] p-3">
            {users.length === 0 && (
              <p className="text-sm text-[#9AA3B2]">
                {loading ? 'Loading conversations…' : 'No conversations yet.'} <Link className="text-[#A99BFF]" to="/search?type=users">Find people</Link>.
              </p>
            )}
            {users.map((user) => (
              <Link
                key={user.username}
                to={'/chat/' + encodeURIComponent(user.username)}
                aria-current={user.username === username ? "page" : undefined}
                className={"block rounded-lg p-3 hover:bg-[#292444] " + (user.username === username ? "bg-[#292444] font-semibold" : "")}
              >
                @{user.username}
              </Link>
            ))}
          </nav>
          {username && (
            <section className="rounded-xl border border-[#30384A] bg-[#151923] p-4">
              <Link
                to={'/u/' + encodeURIComponent(username)}
                className="font-semibold"
              >
                @{username}
              </Link>
              <div
                ref={messageList}
                className="my-4 flex max-h-[60vh] min-h-60 flex-col gap-2 overflow-y-auto"
                aria-live="polite"
              >
                {messages.length === 0 && <p className="text-center text-sm text-[#A0A6B5]">{loading ? "Loading messages…" : "Start the conversation."}</p>}
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={
                      'max-w-[85%] rounded-lg p-3 ' +
                      (message.mine
                        ? 'self-end bg-[#292444]'
                        : 'self-start bg-[#252B3A]')
                    }
                  >
                    <p className="whitespace-pre-wrap break-words">
                      {message.text}
                    </p>
                    <time className="text-xs text-[#9AA3B2]">
                      {new Date(message.createdAt).toLocaleString()}
                    </time>
                  </div>
                ))}
              </div>
              <form onSubmit={send} className="flex gap-2">
                <input
                  aria-label="Message"
                  placeholder="Write a message"
                  value={text}
                  maxLength={2000}
                  onChange={(e) => setText(e.target.value)}
                  className="min-w-0 flex-1 rounded-lg border border-[#30384A] bg-[#10131B] p-3"
                />
                <button
                  disabled={sending || !text.trim()}
                  className="rounded-lg bg-[#8B7CFF] px-4 text-black disabled:opacity-50"
                >
                  {sending ? "Sending…" : "Send"}
                </button>
              </form>
            </section>
          )}
        </div>
      </div>
    </main>
  )
}
