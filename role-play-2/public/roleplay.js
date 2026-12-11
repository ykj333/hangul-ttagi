const topics = [
  {
    id: "hospital",
    name: "병원놀이",
    opener: "안녕! 병원놀이를 시작해 볼까? 너는 의사 선생님 할래, 환자 할래?"
  },
  {
    id: "picnic",
    name: "소꿉놀이",
    opener: "안녕! 우리 집에 손님이 왔어. 먼저 무슨 음식을 차려 줄까?"
  },
  {
    id: "cafe",
    name: "커피숍놀이",
    opener: "어서 오세요! 오늘 카페에서 어떤 맛있는 음료를 주문할래?"
  },
  {
    id: "salon",
    name: "미장원놀이",
    opener: "안녕! 미장원에 왔구나. 오늘은 어떤 머리 모양을 해 볼까?"
  },
  {
    id: "shoe",
    name: "신발가게 놀이",
    opener: "어서 오세요! 신발가게예요. 어떤 색 신발을 찾아볼까?"
  },
  {
    id: "chef",
    name: "식당 요리사 놀이",
    opener: "딩동! 식당에 손님이 왔어. 오늘의 요리는 무엇으로 만들까?"
  }
];

const startButton = document.querySelector("#startButton");
const form = document.querySelector("#roleplayForm");
const playroom = document.querySelector("#playroom");
const statusText = document.querySelector("#statusText");
const sceneTitle = document.querySelector("#sceneTitle");
const transcript = document.querySelector("#transcript");
const muteButton = document.querySelector("#muteButton");
const stopButton = document.querySelector("#stopButton");
const modelBadge = document.querySelector("#modelBadge");

let peerConnection;
let dataChannel;
let micStream;
let isMuted = false;
let attempt;

function syncSelectedCards(selector, selectedClass) {
  document.querySelectorAll(selector).forEach((card) => {
    const input = card.querySelector("input");
    card.classList.toggle(selectedClass, Boolean(input?.checked));
  });
}

function bindCardSelection() {
  form.addEventListener("change", () => {
    syncSelectedCards("[data-topic-card]", "selected");
    syncSelectedCards("[data-voice-card]", "selected");
  });

  syncSelectedCards("[data-topic-card]", "selected");
  syncSelectedCards("[data-voice-card]", "selected");
}

function selectedTopic() {
  const value = new FormData(form).get("topic");
  return topics.find((topic) => topic.id === value) || topics[0];
}

function setStatus(message) {
  statusText.textContent = message;
}

function addLine(speaker, text) {
  const line = document.createElement("p");
  const label = document.createElement("strong");
  label.textContent = speaker;
  line.append(label, ` ${stringifyMessage(text)}`);
  transcript.append(line);
  transcript.scrollTop = transcript.scrollHeight;
}

function stringifyMessage(value) {
  if (typeof value === "string") return value;
  if (value?.message) return value.message;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function cleanup() {
  attempt?.abort();
  dataChannel?.close();
  peerConnection?.close();
  micStream?.getTracks().forEach((track) => track.stop());
  dataChannel = undefined;
  peerConnection = undefined;
  micStream = undefined;
  isMuted = false;
  startButton.disabled = false;
  muteButton.textContent = "마이크 끄기";
  setStatus("연결이 종료되었어요");
}

function sendEvent(event) {
  if (dataChannel?.readyState === "open") {
    dataChannel.send(JSON.stringify(event));
  }
}

function startAiFirst(topic) {
  sendEvent({
    type: "response.create",
    response: {
      instructions: topic.opener
    }
  });
  addLine("AI", topic.opener);
}

async function startSession(event) {
  event.preventDefault();
  const topic = selectedTopic();
  const voiceStyle = new FormData(form).get("voiceStyle") || "calm";

  cleanup();
  attempt = new AbortController();
  const { signal } = attempt;
  startButton.disabled = true;
  playroom.hidden = false;
  transcript.innerHTML = "";
  sceneTitle.textContent = topic.name;
  setStatus("마이크 권한을 기다리는 중");

  try {
    peerConnection = new RTCPeerConnection();
    dataChannel = peerConnection.createDataChannel("oai-events");

    const audio = document.createElement("audio");
    audio.autoplay = true;
    peerConnection.ontrack = (event) => {
      audio.srcObject = event.streams[0];
    };

    dataChannel.addEventListener("open", () => {
      if (signal.aborted) return;
      setStatus("AI가 먼저 말을 시작해요");
      startAiFirst(topic);
    });

    dataChannel.addEventListener("message", (event) => {
      if (signal.aborted) return;
      const message = JSON.parse(event.data);
      if (message.type === "response.output_text.delta" && message.delta) {
        addLine("AI", message.delta);
      }
      if (message.type === "input_audio_buffer.speech_started") {
        setStatus("듣고 있어요");
      }
      if (["response.audio.delta", "response.output_audio.delta", "output_audio_buffer.started"].includes(message.type)) {
        setStatus("AI가 말하고 있어요");
      }
      if (message.type === "response.done") {
        setStatus("이제 말해도 좋아요");
      }
      if (message.type === "error") {
        addLine("오류", message.error?.message || "Realtime 오류가 발생했어요.");
      }
    });

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });
    if (signal.aborted) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    micStream = stream;
    stream.getAudioTracks().forEach((track) => peerConnection.addTrack(track, stream));

    setStatus("AI와 연결하는 중");
    const offer = await peerConnection.createOffer();
    if (signal.aborted) return;
    await peerConnection.setLocalDescription(offer);

    const response = await fetch(`/api/realtime/session?topic=${topic.id}&voiceStyle=${voiceStyle}`, {
      method: "POST",
      headers: { "Content-Type": "application/sdp" },
      body: offer.sdp,
      signal
    });

    if (!response.ok) {
      const text = await response.text();
      let message = text || `Realtime connection failed: ${response.status}`;
      try {
        const payload = JSON.parse(text);
        message = stringifyMessage(payload.error) || message;
      } catch {
        // Keep the raw response text.
      }
      throw new Error(message);
    }

    const sdp = await response.text();
    if (!signal.aborted) await peerConnection.setRemoteDescription({ type: "answer", sdp });
  } catch (error) {
    if (signal.aborted) return;
    cleanup();
    setStatus("연결에 실패했어요");
    addLine("오류", toFriendlyError(error));
  } finally {
    if (!signal.aborted) startButton.disabled = false;
  }
}

function toFriendlyError(error) {
  const message = error?.message || "알 수 없는 오류가 발생했어요.";
  const name = error?.name || "";
  if (name === "NotAllowedError" || message.includes("Permission denied")) {
    return "마이크 권한이 거부되었어요. 브라우저 주소창의 권한 설정에서 마이크를 허용한 뒤 다시 시작해주세요.";
  }
  if (name === "NotFoundError") {
    return "마이크를 찾을 수 없어요. 컴퓨터에 마이크가 연결되어 있는지 확인해주세요.";
  }
  if (message.includes("Failed to fetch")) {
    return "서버 연결에 실패했어요. 잠시 뒤 다시 시작해 주세요.";
  }
  return message;
}

function toggleMute() {
  if (!micStream) return;
  isMuted = !isMuted;
  micStream.getAudioTracks().forEach((track) => {
    track.enabled = !isMuted;
  });
  muteButton.textContent = isMuted ? "마이크 켜기" : "마이크 끄기";
  setStatus(isMuted ? "마이크가 꺼졌어요" : "다시 듣고 있어요");
}

async function loadConfig() {
  try {
    const response = await fetch("/api/config");
    const config = await response.json();
    modelBadge.textContent = config.model || "Realtime Voice AI";
  } catch {
    modelBadge.textContent = "Realtime Voice AI";
  }
}

bindCardSelection();
loadConfig();
form.addEventListener("submit", startSession);
muteButton.addEventListener("click", toggleMute);
stopButton.addEventListener("click", cleanup);
window.addEventListener("beforeunload", cleanup);
