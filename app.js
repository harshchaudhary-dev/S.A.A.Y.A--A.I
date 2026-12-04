
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const $ = id => document.getElementById(id);

const canvas = $("aiCore");
const status = $("systemStatus");
const coreStatus = $("coreStatus");
const voiceStatus = $("voiceStatus");
const aiStatus = $("aiStatus");
const voiceEngineStatus = $("voiceEngineStatus");
const chatMessages = $("chatMessages");
const chatForm = $("chatForm");
const userInput = $("userInput");
const micBtn = $("micBtn");

const API_URL = "https://saaya-api.harshchaudhary-codes.workers.dev/api/chat";

let isListening = false;
let recognition = null;

status.textContent = "SYSTEM ONLINE";
coreStatus.textContent = "SAAYA ONLINE";
aiStatus.textContent = "CONNECTING";

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  45,
  canvas.clientWidth / canvas.clientHeight,
  0.1,
  100
);

camera.position.z = 7;

const renderer = new THREE.WebGLRenderer({
  canvas,
  alpha: true,
  antialias: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(canvas.clientWidth, canvas.clientHeight);

const core = new THREE.Group();
scene.add(core);

const sphere = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.25, 2),
  new THREE.MeshPhysicalMaterial({
    color: 0x087dff,
    metalness: 0.8,
    roughness: 0.18,
    wireframe: true,
    emissive: 0x003bff,
    emissiveIntensity: 0.8
  })
);

core.add(sphere);

const innerSphere = new THREE.Mesh(
  new THREE.IcosahedronGeometry(0.8, 3),
  new THREE.MeshBasicMaterial({
    color: 0x00d9ff,
    wireframe: true,
    transparent: true,
    opacity: 0.35
  })
);

core.add(innerSphere);

const rings = [];

for (let i = 0; i < 3; i++) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.65 + i * 0.17, 0.012, 8, 120),
    new THREE.MeshBasicMaterial({
      color: i === 1 ? 0x9b4dff : 0x00d9ff,
      transparent: true,
      opacity: 0.8
    })
  );

  ring.rotation.x = Math.PI / 2 + i * 0.5;
  ring.rotation.y = i * 0.6;
  core.add(ring);
  rings.push(ring);
}

const starsGeometry = new THREE.BufferGeometry();
const starPositions = [];

for (let i = 0; i < 350; i++) {
  starPositions.push(
    (Math.random() - 0.5) * 12,
    (Math.random() - 0.5) * 9,
    (Math.random() - 0.5) * 5
  );
}

starsGeometry.setAttribute(
  "position",
  new THREE.Float32BufferAttribute(starPositions, 3)
);

const stars = new THREE.Points(
  starsGeometry,
  new THREE.PointsMaterial({
    color: 0x58dfff,
    size: 0.018
  })
);

scene.add(stars);

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const time = clock.getElapsedTime();

  core.rotation.y = time * 0.2;
  core.rotation.x = Math.sin(time * 0.3) * 0.15;

  sphere.rotation.y = time * 0.25;
  innerSphere.rotation.x = -time * 0.3;
  innerSphere.rotation.y = time * 0.4;

  rings.forEach((ring, index) => {
    ring.rotation.z = time * (0.15 + index * 0.08);
  });

  const scale = 1 + Math.sin(time * 1.5) * 0.025;
  core.scale.setScalar(scale);

  renderer.render(scene, camera);
}

animate();

function resizeCore() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  if (!width || !height) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

window.addEventListener("resize", resizeCore);

function addMessage(text, sender) {
  const message = document.createElement("div");
  message.className = `message ${sender}-message`;
  message.textContent = text;
  chatMessages.appendChild(message);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function setListening(active) {
  isListening = active;
  micBtn.classList.toggle("listening", active);

  voiceStatus.textContent = active ? "LISTENING..." : "TAP TO SPEAK";
  coreStatus.textContent = active ? "SAAYA LISTENING" : "SAAYA ONLINE";
}

function setVoiceLanguage() {
  const language = navigator.language || "en-IN";
  return language.toLowerCase().startsWith("hi") ? "hi-IN" : "en-IN";
}

function setupRecognition() {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    voiceEngineStatus.textContent = "UNSUPPORTED";
    voiceStatus.textContent = "VOICE NOT SUPPORTED";
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = setVoiceLanguage();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => setListening(true);

  recognition.onresult = event => {
    let transcript = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }

    userInput.value = transcript;

    const finalResult = event.results[event.results.length - 1];

    if (finalResult.isFinal && transcript.trim()) {
      setListening(false);
      sendMessage(transcript.trim());
    }
  };

  recognition.onerror = event => {
    setListening(false);

    voiceStatus.textContent =
      event.error === "not-allowed"
        ? "MIC PERMISSION DENIED"
        : "VOICE ERROR: " + event.error;
  };

  recognition.onend = () => setListening(false);

  voiceEngineStatus.textContent = "READY";
}

micBtn.addEventListener("click", () => {
  if (!recognition) {
    voiceStatus.textContent = "VOICE NOT AVAILABLE";
    return;
  }

  if (isListening) {
    recognition.stop();
    setListening(false);
    return;
  }

  recognition.lang = setVoiceLanguage();

  try {
    recognition.start();
  } catch {
    voiceStatus.textContent = "PLEASE TRY AGAIN";
  }
});

async function sendMessage(text) {
  const message = text.trim();

  if (!message) return;

  addMessage(message, "user");
  userInput.value = "";

  const typing = document.createElement("div");
  typing.className = "message assistant-message";
  typing.textContent = "SAAYA IS THINKING...";
  chatMessages.appendChild(typing);

  coreStatus.textContent = "PROCESSING";
  aiStatus.textContent = "CONNECTING";

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message,
        history: []
      })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.details || data.error || `HTTP ERROR ${response.status}`
      );
    }

    if (!data.reply) {
      throw new Error("AI returned an empty response");
    }

    typing.remove();

    addMessage(data.reply, "assistant");
    speak(data.reply);

    aiStatus.textContent = "CONNECTED";

  } catch (error) {
    typing.remove();

    addMessage(
      "SAAYA ERROR: " + error.message,
      "assistant"
    );

    aiStatus.textContent = "OFFLINE";
  }

  coreStatus.textContent = "SAAYA ONLINE";
}

chatForm.addEventListener("submit", event => {
  event.preventDefault();
  sendMessage(userInput.value);
});

$("clearChatBtn").addEventListener("click", () => {
  chatMessages.innerHTML = "";
});

document.querySelectorAll(".feature-btn").forEach(button => {
  button.addEventListener("click", () => {
    const feature = button.dataset.feature;
    userInput.value = `Tell me about ${feature}`;
    userInput.focus();
  });
});

function speak(text) {
  if (!("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();

  const isHindi = /[\u0900-\u097F]/.test(text);

  const preferredVoice = voices.find(voice =>
    isHindi
      ? voice.lang.toLowerCase().startsWith("hi")
      : /male|daniel|ryan|david|google uk english/i.test(voice.name)
  );

  utterance.voice = preferredVoice || null;
  utterance.lang = isHindi ? "hi-IN" : "en-GB";
  utterance.rate = 0.88;
  utterance.pitch = 0.82;

  window.speechSynthesis.speak(utterance);
}

setupRecognition();

if ("speechSynthesis" in window) {
  window.speechSynthesis.getVoices();

  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}

if (!navigator.onLine) {
  status.textContent = "OFFLINE";
}

window.addEventListener("online", () => {
  status.textContent = "SYSTEM ONLINE";
});

window.addEventListener("offline", () => {
  status.textContent = "OFFLINE";
});
