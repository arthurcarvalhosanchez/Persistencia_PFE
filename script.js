const STORAGE_KEY = 'ultima-localizacao-gps';

const latEl = document.getElementById('lat-value');
const lngEl = document.getElementById('lng-value');
const statusEl = document.getElementById('status-line');
const lastKnownEl = document.getElementById('last-known');
const refreshBtn = document.getElementById('refresh-btn');
const toastEl = document.getElementById('toast');
const paperEl = document.getElementById('paper');
const trashEl = document.getElementById('trash');
const liveDot = document.getElementById('live-dot');
const accuracyLabel = document.getElementById('accuracy-label');

function showToast(msg){
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 2200);
}

function formatCoord(value){
  return value.toFixed(6) + '°';
}

function readSavedLocation(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return null;
    return JSON.parse(raw);
  }catch(e){
    return null;
  }
}

function saveLocation(lat, lng, accuracy){
  const data = {
    lat: lat,
    lng: lng,
    accuracy: accuracy,
    timestamp: new Date().toISOString()
  };
  try{
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }catch(e){
    console.warn('Não foi possível salvar no localStorage:', e);
  }
  return data;
}

function clearSavedLocation(){
  try{
    localStorage.removeItem(STORAGE_KEY);
  }catch(e){
    console.warn('Não foi possível limpar o localStorage:', e);
  }
}

function renderCoords(lat, lng, accuracy){
  latEl.textContent = formatCoord(lat);
  lngEl.textContent = formatCoord(lng);
  if(typeof accuracy === 'number'){
    accuracyLabel.textContent = '±' + Math.round(accuracy) + ' m';
  }
  liveDot.classList.add('active');
}

function renderEmpty(){
  latEl.textContent = '—';
  lngEl.textContent = '—';
  accuracyLabel.textContent = '— m';
  liveDot.classList.remove('active');
}

function renderLastKnownBanner(data){
  if(!data){
    lastKnownEl.classList.remove('visible');
    lastKnownEl.textContent = '';
    return;
  }
  const dt = new Date(data.timestamp);
  const dtStr = dt.toLocaleString('pt-BR');
  lastKnownEl.textContent = `Sua última localização salva foi: ${formatCoord(data.lat)}, ${formatCoord(data.lng)} — ${dtStr}`;
  lastKnownEl.classList.add('visible');
}

function initFromStorage(){
  const saved = readSavedLocation();
  if(saved){
    renderCoords(saved.lat, saved.lng, saved.accuracy);
    renderLastKnownBanner(saved);
    statusEl.textContent = 'Registro anterior carregado do seu dispositivo.';
    statusEl.className = 'status-line success';
  } else {
    renderLastKnownBanner(null);
  }
}

function captureLocation(){
  if(!('geolocation' in navigator)){
    statusEl.textContent = 'Geolocalização não é suportada neste navegador.';
    statusEl.className = 'status-line error';
    return;
  }

  statusEl.textContent = 'Buscando sinal...';
  statusEl.className = 'status-line';
  refreshBtn.disabled = true;

  navigator.geolocation.getCurrentPosition(
    function(position){
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      const accuracy = position.coords.accuracy;
      renderCoords(lat, lng, accuracy);
      const data = saveLocation(lat, lng, accuracy);
      renderLastKnownBanner(data);
      statusEl.textContent = 'Posição capturada e salva com sucesso.';
      statusEl.className = 'status-line success';
      refreshBtn.disabled = false;
    },
    function(error){
      let msg = 'Não foi possível obter sua localização.';
      if(error.code === error.PERMISSION_DENIED){
        msg = 'Permissão de localização negada. Habilite nas configurações do navegador.';
      } else if(error.code === error.POSITION_UNAVAILABLE){
        msg = 'Localização indisponível no momento.';
      } else if(error.code === error.TIMEOUT){
        msg = 'Tempo esgotado ao tentar obter a localização.';
      }
      statusEl.textContent = msg;
      statusEl.className = 'status-line error';
      refreshBtn.disabled = false;
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

refreshBtn.addEventListener('click', captureLocation);

// ===== Drag and Drop =====
paperEl.addEventListener('dragstart', function(e){
  e.dataTransfer.setData('text/plain', 'paper');
  e.dataTransfer.effectAllowed = 'move';
});

trashEl.addEventListener('dragover', function(e){
  e.preventDefault(); // necessário para permitir o drop
  e.dataTransfer.dropEffect = 'move';
  trashEl.classList.add('drag-over');
});

trashEl.addEventListener('dragleave', function(){
  trashEl.classList.remove('drag-over');
});

trashEl.addEventListener('drop', function(e){
  e.preventDefault();
  trashEl.classList.remove('drag-over');

  const draggedItem = e.dataTransfer.getData('text/plain');
  if(draggedItem === 'paper'){
    clearSavedLocation();
    renderEmpty();
    renderLastKnownBanner(null);
    statusEl.textContent = 'Registro apagado. Toque em "Registrar posição" para começar de novo.';
    statusEl.className = 'status-line';
    showToast('Localização salva foi apagada');

    paperEl.style.transition = 'transform 0.3s ease, opacity 0.3s ease';
    paperEl.style.transform = 'scale(0)';
    paperEl.style.opacity = '0';
    setTimeout(() => {
      paperEl.style.transform = 'scale(1)';
      paperEl.style.opacity = '1';
    }, 350);
  }
});

// suporte básico a toque (mobile) - drag and drop simplificado
let touchDragging = false;
paperEl.addEventListener('touchstart', function(){ touchDragging = true; }, {passive:true});
paperEl.addEventListener('touchend', function(e){
  if(!touchDragging) return;
  touchDragging = false;
  const touch = e.changedTouches[0];
  const trashRect = trashEl.getBoundingClientRect();
  const withinX = touch.clientX >= trashRect.left - 20 && touch.clientX <= trashRect.right + 20;
  const withinY = touch.clientY >= trashRect.top - 20 && touch.clientY <= trashRect.bottom + 20;
  if(withinX && withinY){
    clearSavedLocation();
    renderEmpty();
    renderLastKnownBanner(null);
    statusEl.textContent = 'Registro apagado. Toque em "Registrar posição" para começar de novo.';
    statusEl.className = 'status-line';
    showToast('Localização salva foi apagada');
  }
});

initFromStorage();