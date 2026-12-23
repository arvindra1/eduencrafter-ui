"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  MessageSquare,
  Plus,
  Radio,
  Send,
  Trash2,
  UserPlus,
  Users,
  Video,
} from "lucide-react";
import { commWsUrl } from "@/lib/config";
import { commApi, type ChatMessage, type ChatRoom, type VideoSession } from "@/lib/services-api";
import { roleCaps } from "@/lib/roles";
import { useSession } from "../session";
import {
  Badge,
  Button,
  Card,
  Empty,
  Field,
  fmtDateTime,
  inputCls,
  Loading,
  Modal,
  Notice,
  PageHeader,
  Tabs,
  Toolbar,
  type TabDef,
} from "../kit";
import { WebRTCRoomModal } from "./webrtc-room";

export function LiveClassesPage() {
  const { session } = useSession();
  const caps = roleCaps(session);
  const tabs: TabDef[] = [
    { key: "video", label: "Live Video Sessions", icon: Video },
    { key: "chat", label: "Messages & Chat", icon: MessageSquare },
  ];
  const [tab, setTab] = useState("video");
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [activeCall, setActiveCall] = useState<VideoSession | null>(null);
  const notify = useCallback((kind: "success" | "error", text: string) => setNotice({ kind, text }), []);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        icon={Radio}
        title="Live Classes & Chat"
        sub="WebRTC video classrooms, attendance tracking, and real-time WebSocket messaging"
      />
      {notice && <Notice kind={notice.kind} onClose={() => setNotice(null)}>{notice.text}</Notice>}
      <Tabs id="live-comm" tabs={tabs} value={tab} onChange={setTab} />

      {tab === "video" && (
        <VideoSessionsTab
          canHost={caps.canHostVideo}
          userId={session.user.id}
          onJoin={(s) => setActiveCall(s)}
          onNotify={notify}
        />
      )}
      {tab === "chat" && (
        <ChatTab
          userId={session.user.id}
          onNotify={notify}
        />
      )}

      {activeCall && (
        <WebRTCRoomModal
          session={activeCall}
          userId={session.user.id}
          isHost={activeCall.hostId === session.user.id || caps.isOrgAdmin}
          onClose={() => setActiveCall(null)}
        />
      )}
    </div>
  );
}

/* ==================== Live Video Sessions ==================== */

function VideoSessionsTab({
  canHost,
  userId,
  onJoin,
  onNotify,
}: {
  canHost: boolean;
  userId: string;
  onJoin: (s: VideoSession) => void;
  onNotify: (k: "success" | "error", t: string) => void;
}) {
  const [sessions, setSessions] = useState<VideoSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [courseId, setCourseId] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [attendance, setAttendance] = useState<{ title: string; items: VideoSession["attendance"] } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await commApi.listSessions();
      setSessions(r.items ?? []);
    } catch (e) {
      onNotify("error", (e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      {canHost && (
        <Toolbar>
          <div className="flex-1" />
          <Button icon={Plus} onClick={() => setCreating(true)}>Schedule Live Class</Button>
        </Toolbar>
      )}
      {loading ? (
        <Loading />
      ) : !sessions.length ? (
        <Empty icon={Video} title="No video sessions yet" sub="Schedule a live class to start streaming with WebRTC." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {sessions.map((s) => (
            <Card key={s.id} className="p-5">
              <div className="flex items-center justify-between gap-2">
                <Badge tone={s.status === "live" ? "red" : s.status === "ended" ? "muted" : "brand"}>{s.status}</Badge>
                <span className="text-xs text-muted">{fmtDateTime(s.startedAt || s.scheduledAt)}</span>
              </div>
              <h3 className="mt-2 font-display text-lg font-bold">{s.title}</h3>
              <p className="text-xs text-muted">Host: {s.hostName || s.hostId} · Room: <code>{s.roomId}</code></p>
              <div className="mt-4 flex flex-wrap gap-2">
                {s.status !== "ended" && <Button size="sm" icon={Video} onClick={() => onJoin(s)}>Join Room</Button>}
                {(canHost || s.hostId === userId) && s.status === "scheduled" && (
                  <Button size="sm" variant="secondary" onClick={async () => { await commApi.startSession(s.id); onNotify("success", "Session started."); load(); }}>Start</Button>
                )}
                {(canHost || s.hostId === userId) && s.status === "live" && (
                  <Button size="sm" variant="danger" onClick={async () => { await commApi.endSession(s.id); onNotify("success", "Session ended."); load(); }}>End</Button>
                )}
                {(canHost || s.hostId === userId) && (
                  <Button size="sm" variant="ghost" icon={Users} onClick={async () => { const r = await commApi.attendance(s.id); setAttendance({ title: s.title, items: r.attendance ?? [] }); }}>Attendance</Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Schedule Live Class"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>Cancel</Button>
            <Button
              onClick={async () => {
                if (!title.trim()) return;
                try {
                  await commApi.createSession({
                    title: title.trim(),
                    courseId: courseId || undefined,
                    scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
                  });
                  setCreating(false); setTitle(""); setCourseId(""); setScheduledAt("");
                  onNotify("success", "Live session scheduled.");
                  load();
                } catch (e) {
                  onNotify("error", (e as Error).message);
                }
              }}
            >
              Schedule
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Session Title"><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Live Q&A: Cloud Architecture" /></Field>
          <Field label="Course ID (optional)"><input className={inputCls} value={courseId} onChange={(e) => setCourseId(e.target.value)} /></Field>
          <Field label="Scheduled Time (optional)"><input className={inputCls} type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} /></Field>
        </div>
      </Modal>

      <Modal open={!!attendance} onClose={() => setAttendance(null)} title={`Attendance: ${attendance?.title ?? ""}`}>
        {!attendance?.items?.length ? <p className="text-sm text-muted">No attendance records yet.</p> : (
          <div className="space-y-2 text-sm">
            {attendance.items.map((a, i) => (
              <div key={i} className="flex justify-between rounded-xl border border-line p-3">
                <span className="font-semibold">{a.userName || a.userId}</span>
                <span className="text-xs text-muted">{fmtDateTime(a.joinedAt)} → {a.leftAt ? fmtDateTime(a.leftAt) : "active"}</span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </>
  );
}

/* ==================== Real-time Messaging Chat ==================== */

function ChatTab({ userId, onNotify }: { userId: string; onNotify: (k: "success" | "error", t: string) => void }) {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activeRoom, setActiveRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [onlineCount, setOnlineCount] = useState(0);
  const [newRoom, setNewRoom] = useState<{ name: string; type: ChatRoom["type"] } | null>(null);
  const [addMemberId, setAddMemberId] = useState("");
  const wsRef = useRef<WebSocket | null>(null);

  const loadRooms = useCallback(async () => {
    try {
      const [r, p] = await Promise.all([commApi.listRooms(), commApi.presence().catch(() => ({ onlineUsers: [] }))]);
      setRooms(r.items ?? []);
      setOnlineCount(p.onlineUsers?.length ?? 0);
      if (!activeRoom && r.items?.length) setActiveRoom(r.items[0]);
    } catch (e) {
      onNotify("error", (e as Error).message);
    }
  }, [activeRoom, onNotify]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  useEffect(() => {
    if (!activeRoom) return;
    commApi.listMessages(activeRoom.id, 60).then((r) => setMessages([...(r.items ?? [])].reverse())).catch(() => {});
    commApi.markRead(activeRoom.id).catch(() => {});

    const ws = new WebSocket(commWsUrl());
    wsRef.current = ws;
    ws.onopen = () => ws.send(JSON.stringify({ type: "room.join", roomId: activeRoom.id }));
    ws.onmessage = (ev) => {
      try {
        const env = JSON.parse(ev.data) as { type: string; payload?: { message?: ChatMessage; messageId?: string } };
        if (env.type === "message.new" && env.payload?.message) {
          const msg = env.payload.message;
          setMessages((prev) => (prev.some((x) => x.id === msg.id) ? prev : [...prev, msg]));
        } else if (env.type === "message.delete" && env.payload?.messageId) {
          setMessages((prev) => prev.map((m) => (m.id === env.payload!.messageId ? { ...m, deleted: true, body: "" } : m)));
        }
      } catch {}
    };
    return () => {
      ws.close();
    };
  }, [activeRoom]);

  async function send() {
    if (!activeRoom || !draft.trim()) return;
    const text = draft.trim();
    setDraft("");
    try {
      const msg = await commApi.sendMessage(activeRoom.id, { body: text });
      setMessages((prev) => (prev.some((x) => x.id === msg.id) ? prev : [...prev, msg]));
    } catch (e) {
      onNotify("error", (e as Error).message);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
      <Card className="p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-muted">Rooms ({rooms.length})</div>
          <Button size="sm" variant="secondary" icon={Plus} onClick={() => setNewRoom({ name: "", type: "batch" })}>New</Button>
        </div>
        <div className="text-xs text-muted">{onlineCount} user(s) online</div>
        <div className="space-y-1.5 max-h-[60vh] overflow-y-auto">
          {rooms.map((r) => (
            <button
              key={r.id}
              onClick={() => setActiveRoom(r)}
              className={`w-full rounded-2xl border p-3 text-left text-sm transition ${activeRoom?.id === r.id ? "border-brand bg-brand/8" : "border-line hover:border-brand/40"}`}
            >
              <div className="font-semibold truncate">{r.name}</div>
              <div className="mt-0.5 flex items-center justify-between text-xs text-muted">
                <span>{r.type}</span>
                <span>{r.members?.length ?? 0} members</span>
              </div>
            </button>
          ))}
          {!rooms.length && <p className="text-xs text-muted py-4 text-center">No rooms yet.</p>}
        </div>
      </Card>

      <Card className="flex flex-col h-[70vh] overflow-hidden">
        {!activeRoom ? (
          <div className="grid flex-1 place-items-center p-6"><Empty icon={MessageSquare} title="Select or create a chat room" /></div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4">
              <div>
                <div className="font-display text-base font-bold">{activeRoom.name}</div>
                <div className="text-xs text-muted">{activeRoom.type} · {activeRoom.members?.length ?? 0} members</div>
              </div>
              <div className="flex gap-1.5">
                <input className="w-36 rounded-xl border border-line bg-bg px-2.5 py-1 text-xs" placeholder="Add user ID" value={addMemberId} onChange={(e) => setAddMemberId(e.target.value)} />
                <Button
                  size="sm"
                  variant="secondary"
                  icon={UserPlus}
                  onClick={async () => {
                    if (!addMemberId.trim()) return;
                    const updated = await commApi.addMember(activeRoom.id, { userId: addMemberId.trim() });
                    setActiveRoom(updated); setAddMemberId("");
                    onNotify("success", "Member added.");
                  }}
                >
                  Add
                </Button>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m) => {
                const mine = m.senderId === userId;
                return (
                  <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                    <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${mine ? "bg-brand-gradient text-white" : "bg-surface-2"}`}>
                      {!mine && <div className="mb-0.5 text-[11px] font-bold opacity-75">{m.senderName || m.senderId}</div>}
                      {m.deleted ? <em className="opacity-60">Message deleted</em> : <div>{m.body}</div>}
                      <div className="mt-1 flex items-center gap-2 text-[10px] opacity-70">
                        <span>{fmtDateTime(m.createdAt)}</span>
                        {!m.deleted && (
                          <button onClick={async () => { const u = await commApi.reactMessage(activeRoom.id, m.id, "👍"); setMessages((prev) => prev.map((x) => (x.id === m.id ? u : x))); }}>👍</button>
                        )}
                        {mine && !m.deleted && (
                          <button onClick={async () => { await commApi.deleteMessage(activeRoom.id, m.id); setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, deleted: true, body: "" } : x))); }}><Trash2 className="size-3" /></button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {!messages.length && <p className="py-12 text-center text-sm text-muted">No messages yet. Say hello!</p>}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="flex gap-2 border-t border-line p-3"
            >
              <input className={inputCls} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Type a message..." />
              <Button type="submit" icon={Send}>Send</Button>
            </form>
          </>
        )}
      </Card>

      <Modal
        open={!!newRoom}
        onClose={() => setNewRoom(null)}
        title="Create Chat Room"
        footer={
          <>
            <Button variant="secondary" onClick={() => setNewRoom(null)}>Cancel</Button>
            <Button
              onClick={async () => {
                if (!newRoom?.name.trim()) return;
                const r = await commApi.createRoom({ name: newRoom.name.trim(), type: newRoom.type });
                setNewRoom(null); setActiveRoom(r); loadRooms();
              }}
            >
              Create
            </Button>
          </>
        }
      >
        {newRoom && (
          <div className="space-y-3">
            <Field label="Room Name"><input className={inputCls} value={newRoom.name} onChange={(e) => setNewRoom({ ...newRoom, name: e.target.value })} /></Field>
            <Field label="Type">
              <select className={inputCls} value={newRoom.type} onChange={(e) => setNewRoom({ ...newRoom, type: e.target.value as ChatRoom["type"] })}>
                <option value="batch">Batch</option>
                <option value="course">Course</option>
                <option value="live_class">Live Class</option>
                <option value="direct">Direct</option>
                <option value="support">Support</option>
              </select>
            </Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
