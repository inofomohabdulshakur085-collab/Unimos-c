import { createMockServer } from './mock/ws-mock.js';

// UI elements
const fpsVal = document.getElementById('fpsVal');
const frameVal = document.getElementById('frameVal');
const memVal = document.getElementById('memVal');
const cpuVal = document.getElementById('cpuVal');
const logEl = document.getElementById('log');
const btnConnect = document.getElementById('btn-connect');
const btnRecord = document.getElementById('btn-record');
const btnExport = document.getElementById('btn-export');

const mockModeEl = document.getElementById('mockMode');
const mockProfileEl = document.getElementById('mockProfile');
const sampleRateEl = document.getElementById('sampleRate');

let ws = null;
let connected = false;
let recording = false;
let history = [];

// Charts
const fpsCtx = document.getElementById('fpsChart').getContext('2d');
const frameCtx = document.getElementById('frameChart').getContext('2d');

const labels = Array.from({length:60}).map((_,i)=>'');
const fpsData = {labels:labels.slice(), datasets:[{label:'FPS', data:Array(60).fill(null), tension:0.3, borderColor:'#00d1ff', borderWidth:2}]};
const frameData = {labels:labels.slice(), datasets:[{label:'Frame ms', data:Array(60).fill(null), tension:0.3, borderColor:'#ffd166', borderWidth:2}]};

const fpsChart = new Chart(fpsCtx, {type:'line', data:fpsData, options:{animation:false, plugins:{legend:{display:false}}, scales:{y:{min:0}}}});
const frameChart = new Chart(frameCtx, {type:'line', data:frameData, options:{animation:false, plugins:{legend:{display:false}}, scales:{y:{min:0}}}});

function appendLog(s){ const d = document.createElement('div'); d.textContent = '['+new Date().toLocaleTimeString()+'] '+s; logEl.prepend(d); if(logEl.children.length>300) logEl.removeChild(logEl.lastChild); }

function pushPoint(pt){
  fpsData.datasets[0].data.push(pt.fps); fpsData.datasets[0].data.shift(); fpsChart.update('none');
  frameData.datasets[0].data.push(pt.frameMs); frameData.datasets[0].data.shift(); frameChart.update('none');
  fpsVal.textContent = Math.round(pt.fps); frameVal.textContent = pt.frameMs.toFixed(2)+' ms';
  memVal.textContent = (pt.memGB!==undefined?pt.memGB:'--')+' GB'; cpuVal.textContent = (pt.cpuApprox!==undefined?pt.cpuApprox:'--')+' %';
  if(recording) history.push(pt);
  appendLog('telemetry: fps=' + Math.round(pt.fps) + ' frameMs=' + pt.frameMs.toFixed(2));
}

// ws handling
function connectWS(url='ws://localhost:8080/telemetry'){
  if(ws) return;
  ws = new WebSocket(url);
  ws.onopen = () => { appendLog('[WS] connected'); connected=true; btnConnect.textContent='Disconnect'; };
  ws.onclose = () => { appendLog('[WS] disconnected'); connected=false; ws=null; btnConnect.textContent='Connect'; };
  ws.onerror = (e) => { appendLog('[WS] error'); console.error(e); };
  ws.onmessage = (evt) => { try{ const msg=JSON.parse(evt.data); if(msg.type==='telemetry' || msg.fps!==undefined) pushPoint(normalize(msg)); }catch(e){ console.warn(e); } };
}

function disconnectWS(){ if(ws){ ws.close(); ws=null; } }

function normalize(msg){
  const t = { fps: msg.fps || (msg.frameMs?1000/msg.frameMs:0), frameMs: msg.frameMs || (msg.fps?1000/msg.fps:0), cpuApprox: msg.cpuApprox||msg.cpu, memGB: msg.memGB||msg.mem, ts: msg.serverTs||msg.ts||new Date().toISOString() };
  return t;
}

// Recording & Export
btnRecord.addEventListener('click', ()=>{
  recording = !recording;
  btnRecord.textContent = recording ? 'Stop Recording' : 'Start Recording';
  if(!recording && history.length>0) appendLog('Recording stopped, '+history.length+' samples saved');
});

btnExport.addEventListener('click', ()=>{
  if(history.length===0){ appendLog('No data to export'); return; }
  const csv = ['ts,fps,frameMs,cpu,memGB'].concat(history.map(h=>`${h.ts},${Math.round(h.fps)},${h.frameMs.toFixed(2)},${h.cpuApprox||''},${h.memGB||''}`)).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' }); const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download='fluxmos_trace.csv'; a.click(); URL.revokeObjectURL(url);
  appendLog('Exported CSV ('+history.length+' samples)');
});

// connect button behavior
btnConnect.addEventListener('click', ()=>{
  if(connected) { disconnectWS(); }
  else {
    if(mockModeEl.checked){ appendLog('Using built-in mock server'); createMockServer(parseInt(sampleRateEl.value), mockProfileEl.value, (pt)=>pushPoint(normalize(pt))); btnConnect.textContent='Disconnect'; connected=true; }
    else connectWS();
  }
});

// load default mock for quick demo
createMockServer(parseInt(sampleRateEl.value), mockProfileEl.value, (pt)=>pushPoint(normalize(pt)));
btnConnect.textContent='Disconnect'; connected=true; appendLog('Mock server started');
