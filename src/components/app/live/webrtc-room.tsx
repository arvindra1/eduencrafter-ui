"use client";

import { useEffect, useRef, useState } from "react";
import { Hand, Mic, MicOff, PhoneOff, ScreenShare, Users, Video, VideoOff, VolumeX } from "lucide-react";
import { commWsUrl } from "@/lib/config";
import { commApi, type VideoSession } from "@/lib/services-api";
import { Badge, Button, Card, Modal, Notice } from "../kit";

type WsEnvelope = {
  type: string;
  roomId?: string;
  targetId?: string;
  fromId?: string;
  fromName?: string;
  payload?: Record<string, unknown>;
};

export function WebRTCRoomModal({
  session,
  userId,
  isHost,
  onClose,
}: {
  session: VideoSession;
  userId: string;
  isHost: boolean;
  onClose: () => void;
}) {
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const iceRef = useRef<RTCIceServer[]>([{ urls: "stun:stun.l.google.com:19302" }]);

  const [audioOn, setAudioOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);
  const [handUp, setHandUp] = useState(false);
  const [status, setStatus] = useState("Connecting...");
  const [err, setErr] = useState("");
  const [remoteStreams, setRemoteStreams] = useState<{ peerId: string; name: string; stream: MediaStream }[]>([]);

  useEffect(() => {
    let active = true;
    const peers = peersRef.current;

    function send(env: WsEnvelope) {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ ...env, roomId: session.roomId }));
      }
    }

    function ensurePeer(peerId: string, name: string): RTCPeerConnection {
      const existing = peers.get(peerId);
      if (existing) return existing;
      const pc = new RTCPeerConnection({ iceServers: iceRef.current });
      localStreamRef.current?.getTracks().forEach((t) => pc.addTrack(t, localStreamRef.current!));
      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          send({ type: "webrtc.ice_candidate", targetId: peerId, payload: { candidate: ev.candidate } });
        }
      };
      pc.ontrack = (ev) => {
        const stream = ev.streams[0];
        if (!stream || !active) return;
        setRemoteStreams((prev) => {
          if (prev.some((p) => p.peerId === peerId)) return prev;
          return [...prev, { peerId, name, stream }];
        });
      };
      peers.set(peerId, pc);
      return pc;
    }

    async function init() {
      try {
        const ice = await commApi.iceServers().catch(() => ({ iceServers: iceRef.current }));
        if (ice.iceServers?.length) iceRef.current = ice.iceServers;

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true }).catch(() => null);
        if (!active) {
          stream?.getTracks().forEach((t) => t.stop());
          return;
        }
        if (stream) {
          localStreamRef.current = stream;
          if (localVideoRef.current) localVideoRef.current.srcObject = stream;
        } else {
          setErr("Camera/microphone unavailable or denied — joining in listen-only mode.");
        }

        const ws = new WebSocket(commWsUrl());
        wsRef.current = ws;

        ws.onopen = () => {
          setStatus("Connected");
          send({ type: "call.join", payload: { audioOn: !!stream, videoOn: !!stream } });
        };
        ws.onclose = () => active && setStatus("Disconnected");
        ws.onerror = () => active && setErr("WebSocket signaling error.");
        ws.onmessage = async (ev) => {
          let env: WsEnvelope;
          try {
            env = JSON.parse(ev.data) as WsEnvelope;
          } catch {
            return;
          }
          if (env.type === "call.participants") {
            const list = (env.payload?.participants as { userId: string; userName?: string }[]) ?? [];
            for (const p of list) {
              if (p.userId === userId) continue;
              const pc = ensurePeer(p.userId, p.userName || p.userId);
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              send({ type: "webrtc.offer", targetId: p.userId, payload: { sdp: offer } });
            }
          } else if (env.type === "webrtc.offer" && env.fromId) {
            const pc = ensurePeer(env.fromId, env.fromName || env.fromId);
            await pc.setRemoteDescription(env.payload?.sdp as RTCSessionDescriptionInit);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            send({ type: "webrtc.answer", targetId: env.fromId, payload: { sdp: answer } });
          } else if (env.type === "webrtc.answer" && env.fromId) {
            const pc = peers.get(env.fromId);
            if (pc) await pc.setRemoteDescription(env.payload?.sdp as RTCSessionDescriptionInit);
          } else if (env.type === "webrtc.ice_candidate" && env.fromId) {
            const pc = peers.get(env.fromId);
            if (pc && env.payload?.candidate) {
              await pc.addIceCandidate(env.payload.candidate as RTCIceCandidateInit).catch(() => {});
            }
          } else if (env.type === "call.participant_left" && env.fromId) {
            peers.get(env.fromId)?.close();
            peers.delete(env.fromId);
            setRemoteStreams((prev) => prev.filter((r) => r.peerId !== env.fromId));
          } else if (env.type === "call.mute_all") {
            localStreamRef.current?.getAudioTracks().forEach((t) => (t.enabled = false));
            setAudioOn(false);
          } else if (env.type === "call.ended") {
            setStatus("Session ended by host");
          }
        };
      } catch (e) {
        if (active) setErr((e as Error).message);
      }
    }

    init();
    return () => {
      active = false;
      send({ type: "call.leave" });
      wsRef.current?.close();
      peers.forEach((pc) => pc.close());
      peers.clear();
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [session.roomId, userId]);

  function toggleAudio() {
    const next = !audioOn;
    localStreamRef.current?.getAudioTracks().forEach((t) => (t.enabled = next));
    setAudioOn(next);
    wsRef.current?.send(JSON.stringify({ type: "call.media_state", roomId: session.roomId, payload: { audioOn: next, videoOn, handUp } }));
  }

  function toggleVideo() {
    const next = !videoOn;
    localStreamRef.current?.getVideoTracks().forEach((t) => (t.enabled = next));
    setVideoOn(next);
    wsRef.current?.send(JSON.stringify({ type: "call.media_state", roomId: session.roomId, payload: { audioOn, videoOn: next, handUp } }));
  }

  async function shareScreen() {
    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = screen.getVideoTracks()[0];
      peersRef.current.forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track?.kind === "video");
        if (sender) sender.replaceTrack(track);
      });
      if (localVideoRef.current) localVideoRef.current.srcObject = screen;
      track.onended = () => {
        const camTrack = localStreamRef.current?.getVideoTracks()[0];
        if (camTrack) {
          peersRef.current.forEach((pc) => {
            const sender = pc.getSenders().find((s) => s.track?.kind === "video");
            if (sender) sender.replaceTrack(camTrack);
          });
          if (localVideoRef.current && localStreamRef.current) localVideoRef.current.srcObject = localStreamRef.current;
        }
      };
    } catch {}
  }

  return (
    <Modal open onClose={onClose} title={session.title} sub={`Signaling: ${status}`} wide>
      {err && <Notice kind="info" onClose={() => setErr("")}>{err}</Notice>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="relative overflow-hidden bg-black aspect-video">
          <video ref={localVideoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
          <div className="absolute bottom-2 left-2"><Badge tone="brand">You {!audioOn ? "(Muted)" : ""}</Badge></div>
        </Card>
        {remoteStreams.map((r) => (
          <RemoteVideo key={r.peerId} name={r.name} stream={r.stream} />
        ))}
        {remoteStreams.length === 0 && (
          <Card className="grid place-items-center aspect-video bg-surface-2/60 p-6 text-center text-sm text-muted">
            <div><Users className="mx-auto mb-2 size-6 opacity-50" />Waiting for other participants to join...</div>
          </Card>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Button variant={audioOn ? "secondary" : "danger"} size="sm" icon={audioOn ? Mic : MicOff} onClick={toggleAudio}>{audioOn ? "Mute" : "Unmute"}</Button>
        <Button variant={videoOn ? "secondary" : "danger"} size="sm" icon={videoOn ? Video : VideoOff} onClick={toggleVideo}>{videoOn ? "Stop Cam" : "Start Cam"}</Button>
        <Button variant="secondary" size="sm" icon={ScreenShare} onClick={shareScreen}>Share Screen</Button>
        <Button
          variant={handUp ? "primary" : "secondary"}
          size="sm"
          icon={Hand}
          onClick={() => {
            const next = !handUp;
            setHandUp(next);
            wsRef.current?.send(JSON.stringify({ type: "call.media_state", roomId: session.roomId, payload: { handUp: next } }));
          }}
        >
          {handUp ? "Hand Raised" : "Raise Hand"}
        </Button>
        {isHost && (
          <Button variant="secondary" size="sm" icon={VolumeX} onClick={() => wsRef.current?.send(JSON.stringify({ type: "call.mute_all", roomId: session.roomId }))}>
            Mute All
          </Button>
        )}
        <Button variant="danger" size="sm" icon={PhoneOff} onClick={onClose}>Leave</Button>
      </div>
    </Modal>
  );
}

function RemoteVideo({ name, stream }: { name: string; stream: MediaStream }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <Card className="relative overflow-hidden bg-black aspect-video">
      <video ref={ref} autoPlay playsInline className="h-full w-full object-cover" />
      <div className="absolute bottom-2 left-2"><Badge tone="accent">{name}</Badge></div>
    </Card>
  );
}
