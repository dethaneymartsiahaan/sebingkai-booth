import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { BoothMode } from "@/lib/boothLayout";
import { sortPeers, type PeerInfo, type PeerStage, type RoomEvent } from "@/lib/booth/roomLogic";

const ICE_SERVERS: RTCIceServer[] = [
  {
    urls: "stun:stun.relay.metered.ca:80",
  },
  {
    urls: "turn:global.relay.metered.ca:80",
    username: "5fc43aa44ce3309c82121be8",
    credential: "s5e8aGA0LQ+f4Ywu",
  },
  {
    urls: "turn:global.relay.metered.ca:80?transport=tcp",
    username: "5fc43aa44ce3309c82121be8",
    credential: "s5e8aGA0LQ+f4Ywu",
  },
  {
    urls: "turn:global.relay.metered.ca:443",
    username: "5fc43aa44ce3309c82121be8",
    credential: "s5e8aGA0LQ+f4Ywu",
  },
  {
    urls: "turns:global.relay.metered.ca:443?transport=tcp",
    username: "5fc43aa44ce3309c82121be8",
    credential: "s5e8aGA0LQ+f4Ywu",
  },
];

type Signal = { to: string; from: string; kind: "offer" | "answer"; sdp: string };
type Listener = (event: RoomEvent, from: string) => void;

export interface BoothRoom {
  selfId: string;
  joinedAt: number;
  /** true once the list of people in the booth has arrived */
  synced: boolean;
  /** everyone else in the booth, oldest first (people still knocking are left out) */
  peers: PeerInfo[];
  remoteStreams: Record<string, MediaStream>;
  micOn: boolean;
  micError: string | null;
  setLocalVideoTrack: (track: MediaStreamTrack | null) => void;
  setMic: (on: boolean) => Promise<void>;
  send: (event: RoomEvent) => void;
  subscribe: (fn: Listener) => () => void;
}

function waitForIce(pc: RTCPeerConnection, ms = 2500): Promise<void> {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      pc.removeEventListener("icegatheringstatechange", check);
      clearTimeout(timer);
      resolve();
    };
    const check = () => {
      if (pc.iceGatheringState === "complete") done();
    };
    const timer = setTimeout(done, ms);
    pc.addEventListener("icegatheringstatechange", check);
  });
}

/**
 * A live booth shared by everyone holding the same code: who is inside and what
 * they are doing, picture and voice between devices, and the snap/retake signals.
 */
export function useBoothRoom(opts: {
  code: string | null;
  mode: BoothMode;
  stage: PeerStage;
  poses: number;
  bgId: string;
  bgAt: number;
  designs?: unknown[];
}): BoothRoom {
  const { code } = opts;
  const [selfId] = useState(() => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4));
  const [joinedAt, setJoinedAt] = useState(0);
  const [synced, setSynced] = useState(false);
  const [peers, setPeers] = useState<PeerInfo[]>([]);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [micOn, setMicOn] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const subscribedRef = useRef(false);
  const pcs = useRef(new Map<string, RTCPeerConnection>());
  const videoTrackRef = useRef<MediaStreamTrack | null>(null);
  const audioTrackRef = useRef<MediaStreamTrack | null>(null);
  const listeners = useRef(new Set<Listener>());
  const meta = useMemo(
    () => ({ id: selfId, joinedAt, stage: opts.stage, mode: opts.mode, poses: opts.poses, bgId: opts.bgId, bgAt: opts.bgAt, designs: opts.designs ?? [] }),
    [selfId, joinedAt, opts.stage, opts.mode, opts.poses, opts.bgId, opts.bgAt, opts.designs],
  );
  const metaRef = useRef(meta);
  metaRef.current = meta;

  const applyLocalTracks = useCallback((pc: RTCPeerConnection) => {
    for (const t of pc.getTransceivers()) {
      const kind = t.receiver.track.kind;
      const track = kind === "video" ? videoTrackRef.current : audioTrackRef.current;
      if (t.direction !== "sendrecv" && t.currentDirection !== "stopped") t.direction = "sendrecv";
      if (t.sender.track !== track) void t.sender.replaceTrack(track).catch(() => { });
    }
  }, []);

  useEffect(() => {
    if (!code) return;
    const now = Date.now();
    setJoinedAt(now);
    metaRef.current = { ...metaRef.current, joinedAt: now };
    const conns = pcs.current;
    let closed = false;

    const channel = supabase.channel(`booth-${code}`, {
      config: { presence: { key: selfId }, broadcast: { self: false } },
    });
    channelRef.current = channel;

    const sendSignal = (signal: Signal) => {
      void channel.send({ type: "broadcast", event: "signal", payload: signal });
    };

    const dropPeer = (id: string) => {
      conns.get(id)?.close();
      conns.delete(id);
      setRemoteStreams((prev) => {
        if (!(id in prev)) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
    };

    const makePc = (id: string): RTCPeerConnection => {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      conns.set(id, pc);
      const stream = new MediaStream();
      pc.ontrack = (ev) => {
        if (!stream.getTracks().includes(ev.track)) stream.addTrack(ev.track);
        setRemoteStreams((prev) => ({ ...prev, [id]: stream }));
      };
      pc.onconnectionstatechange = () => {
        if (closed || conns.get(id) !== pc) return;
        if (pc.connectionState === "failed") {
          dropPeer(id);
          if (selfId > id) void offerTo(id);
        }
      };
      return pc;
    };

    const offerTo = async (id: string) => {
      const pc = makePc(id);
      pc.addTransceiver("video", { direction: "sendrecv" });
      pc.addTransceiver("audio", { direction: "sendrecv" });
      applyLocalTracks(pc);
      try {
        await pc.setLocalDescription(await pc.createOffer());
        await waitForIce(pc);
        if (closed || conns.get(id) !== pc || !pc.localDescription) return;
        sendSignal({ to: id, from: selfId, kind: "offer", sdp: pc.localDescription.sdp });
      } catch (err) {
        console.error("Booth call offer failed", err);
      }
    };

    const onSignal = async (signal: Signal) => {
      if (signal.to !== selfId || closed) return;
      try {
        if (signal.kind === "offer") {
          conns.get(signal.from)?.close();
          const pc = makePc(signal.from);
          await pc.setRemoteDescription({ type: "offer", sdp: signal.sdp });
          applyLocalTracks(pc);
          await pc.setLocalDescription(await pc.createAnswer());
          await waitForIce(pc);
          if (closed || conns.get(signal.from) !== pc || !pc.localDescription) return;
          sendSignal({ to: signal.from, from: selfId, kind: "answer", sdp: pc.localDescription.sdp });
        } else {
          const pc = conns.get(signal.from);
          if (pc && pc.signalingState === "have-local-offer") {
            await pc.setRemoteDescription({ type: "answer", sdp: signal.sdp });
          }
        }
      } catch (err) {
        console.error("Booth call signal failed", err);
      }
    };

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<PeerInfo>();
        const everyone = Object.values(state)
          .map((metas) => metas[metas.length - 1])
          .filter((p): p is NonNullable<typeof p> => Boolean(p && p.id));
        const sawSelf = everyone.some((p) => p.id === selfId);
        const iAmKnocking = metaRef.current.stage === "knocking";
        const others = sortPeers(
          everyone
            .filter((p) => p.id !== selfId && p.stage !== "knocking")
            .map((p) => ({ id: p.id, joinedAt: p.joinedAt, stage: p.stage, mode: p.mode, poses: p.poses, bgId: p.bgId, bgAt: p.bgAt, designs: Array.isArray(p.designs) ? p.designs : [] })),
        );
        setPeers(others);
        if (sawSelf) setSynced(true);
        const ids = new Set(others.map((p) => p.id));
        for (const id of [...conns.keys()]) if (!ids.has(id)) dropPeer(id);
        if (!iAmKnocking) {
          for (const id of ids) if (!conns.has(id) && selfId > id) void offerTo(id);
        }
      })
      .on("broadcast", { event: "signal" }, ({ payload }) => void onSignal(payload as Signal))
      .on("broadcast", { event: "room" }, ({ payload }) => {
        const p = payload as { e: RoomEvent; from: string };
        listeners.current.forEach((fn) => fn(p.e, p.from));
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED" && !closed) {
          subscribedRef.current = true;
          void channel.track(metaRef.current);
        }
      });

    return () => {
      closed = true;
      subscribedRef.current = false;
      channelRef.current = null;
      for (const pc of conns.values()) pc.close();
      conns.clear();
      setRemoteStreams({});
      setPeers([]);
      setSynced(false);
      void supabase.removeChannel(channel);
    };
  }, [code, selfId, applyLocalTracks]);

  // tell the others whenever what I am doing changes
  useEffect(() => {
    if (subscribedRef.current && channelRef.current) void channelRef.current.track(meta);
  }, [meta]);

  const setLocalVideoTrack = useCallback(
    (track: MediaStreamTrack | null) => {
      videoTrackRef.current = track;
      for (const pc of pcs.current.values()) applyLocalTracks(pc);
    },
    [applyLocalTracks],
  );

  const setMic = useCallback(
    async (on: boolean) => {
      setMicError(null);
      if (on && !audioTrackRef.current) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true },
          });
          audioTrackRef.current = stream.getAudioTracks()[0] ?? null;
        } catch {
          setMicError("Mikrofon belum diizinkan di browser ini.");
          setMicOn(false);
          return;
        }
      }
      if (audioTrackRef.current) audioTrackRef.current.enabled = on;
      for (const pc of pcs.current.values()) applyLocalTracks(pc);
      setMicOn(on && Boolean(audioTrackRef.current));
    },
    [applyLocalTracks],
  );

  useEffect(
    () => () => {
      audioTrackRef.current?.stop();
      audioTrackRef.current = null;
    },
    [],
  );

  const send = useCallback(
    (event: RoomEvent) => {
      void channelRef.current?.send({ type: "broadcast", event: "room", payload: { e: event, from: selfId } });
    },
    [selfId],
  );

  const subscribe = useCallback((fn: Listener) => {
    listeners.current.add(fn);
    return () => {
      listeners.current.delete(fn);
    };
  }, []);

  return { selfId, joinedAt, synced, peers, remoteStreams, micOn, micError, setLocalVideoTrack, setMic, send, subscribe };
}
