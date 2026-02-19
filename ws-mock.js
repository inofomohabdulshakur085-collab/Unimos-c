export function createMockServer(rate=250, profile='Balanced', onData){
  let running = true;
  function tick(){
    if(!running) return;
    let target = profile==='Performance'?180:profile==='Quality'?90:144;
    const jitter = Math.random()*20 - 10;
    let fps = Math.max(8, Math.round(target + jitter - (Math.random()<0.05?Math.random()*80:0)));
    const frameMs = +(1000/fps).toFixed(2);
    const cpu = Math.min(99,Math.round(30 + (240-fps)/2 + Math.random()*15));
    const mem = (4 + Math.random()*6).toFixed(2);
    const obj = { type:'telemetry', ts: new Date().toISOString(), fps, frameMs, cpuApprox: cpu, memGB: mem };
    onData(obj);
    setTimeout(tick, rate);
  }
  tick();
  return { stop: ()=>{ running=false; } };
}
