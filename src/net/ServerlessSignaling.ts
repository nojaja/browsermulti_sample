import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';

export interface SdpPayload {
  type: 'offer' | 'answer';
  sdp: string;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(token: string): Uint8Array {
  const base64 = token.replace(/-/g, '+').replace(/_/g, '/');
  const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
  const binary = atob(base64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Vanilla ICE SDP を Deflate 圧縮 + Base64URL 化して共有可能な短文字列へ変換
 */
export function compressSdpPayload(payload: SdpPayload): string {
  const jsonBytes = strToU8(JSON.stringify(payload));
  const compressed = deflateSync(jsonBytes, { level: 9 });
  return toBase64Url(compressed);
}

export function decompressSdpPayload(token: string): SdpPayload {
  const compressed = fromBase64Url(token.trim());
  const raw = inflateSync(compressed);
  return JSON.parse(strFromU8(raw)) as SdpPayload;
}

export function buildInviteUrl(baseUrl: string, offerToken: string): string {
  const cleanBase = baseUrl.split('#')[0];
  return `${cleanBase}#offer=${offerToken}`;
}

export function extractOfferFromHash(hash: string): string | null {
  if (!hash.startsWith('#')) return null;
  const params = new URLSearchParams(hash.slice(1));
  return params.get('offer');
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

function waitForIceGathering(pc: RTCPeerConnection, timeoutMs = 3000): Promise<void> {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      pc.removeEventListener('icegatheringstatechange', onChange);
      resolve();
    }, timeoutMs);
    const onChange = () => {
      if (pc.iceGatheringState === 'complete') {
        clearTimeout(timer);
        pc.removeEventListener('icegatheringstatechange', onChange);
        resolve();
      }
    };
    pc.addEventListener('icegatheringstatechange', onChange);
  });
}

export interface PeerConnectionSession {
  pc: RTCPeerConnection;
  stateChannel: RTCDataChannel;
  eventChannel: RTCDataChannel;
}

/**
 * ホスト側: ゲスト1人分の Offer トークンを生成
 */
export async function createHostOfferSession(): Promise<{
  session: PeerConnectionSession;
  offerToken: string;
}> {
  const pc = new RTCPeerConnection(RTC_CONFIG);
  const stateChannel = pc.createDataChannel('realtime_state', { ordered: false, maxRetransmits: 0 });
  const eventChannel = pc.createDataChannel('reliable_events', { ordered: true });
  stateChannel.binaryType = 'arraybuffer';

  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  await waitForIceGathering(pc);

  const localDesc = pc.localDescription;
  if (!localDesc?.sdp) throw new Error('SDP offer generation failed');
  const offerToken = compressSdpPayload({ type: 'offer', sdp: localDesc.sdp });

  return { session: { pc, stateChannel, eventChannel }, offerToken };
}

/**
 * ホスト側: ゲストから受け取った Answer トークンを適用して接続完了
 */
export async function acceptGuestAnswer(pc: RTCPeerConnection, answerToken: string): Promise<void> {
  const payload = decompressSdpPayload(answerToken);
  await pc.setRemoteDescription(new RTCSessionDescription({ type: 'answer', sdp: payload.sdp }));
}

/**
 * ゲスト側: Offer トークンから Answer トークンを生成し DataChannel 受信待機
 */
export async function joinWithOfferToken(
  offerToken: string,
  onChannels: (stateChannel: RTCDataChannel, eventChannel: RTCDataChannel) => void
): Promise<{ pc: RTCPeerConnection; answerToken: string }> {
  const pc = new RTCPeerConnection(RTC_CONFIG);
  let stateChannel: RTCDataChannel | null = null;
  let eventChannel: RTCDataChannel | null = null;

  pc.ondatachannel = (ev) => {
    if (ev.channel.label === 'realtime_state') {
      stateChannel = ev.channel;
      stateChannel.binaryType = 'arraybuffer';
    } else if (ev.channel.label === 'reliable_events') {
      eventChannel = ev.channel;
    }
    if (stateChannel && eventChannel) {
      onChannels(stateChannel, eventChannel);
    }
  };

  const offer = decompressSdpPayload(offerToken);
  await pc.setRemoteDescription(new RTCSessionDescription({ type: 'offer', sdp: offer.sdp }));
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  await waitForIceGathering(pc);

  const localDesc = pc.localDescription;
  if (!localDesc?.sdp) throw new Error('SDP answer generation failed');
  const answerToken = compressSdpPayload({ type: 'answer', sdp: localDesc.sdp });

  return { pc, answerToken };
}
