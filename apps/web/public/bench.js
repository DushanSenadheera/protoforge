const $ = (id) => document.getElementById(id)
let worker
function stop(label) {
  worker?.terminate()
  worker = null
  document.querySelector('i').className = ''
  $('state').textContent = label
  $('trace').textContent = 'Cycle       Pin changes       Current'
}
for (const id of ['firm', 'wire']) $(id).onchange = () => stop('Ready')
window.circuit = (pin) => ({
  parts: { r: 330, l: 'led' },
  wires: [
    ['r.2', 'l.A'],
    ['l.K', 'uno.GND'],
    ...(pin === 'Open' ? [] : [['uno.' + pin, 'r.1']]),
  ],
})
try {
  window.firmware = (await (await fetch('/firmware.json')).json()).artifacts
  $('run').disabled = false
} catch {
  stop('Build unavailable')
}
$('run').onclick = () => {
  stop('Running')
  const w = (worker = new Worker('/worker.js', { type: 'module' }))
  w.onerror = () => {
    if (worker === w) stop('Worker failed')
  }
  w.onmessage = ({ data: d }) => {
    if (worker !== w) return
    if (d.type === 'error') return stop(d.message)
    if (d.type === 'done') {
      w.terminate()
      $('trace').textContent += '\nComplete'
      return
    }
    document.querySelector('i').className = d.on ? 'live' : ''
    $('state').textContent = d.on ? 'ON' : 'OFF'
    $('trace').textContent +=
      '\n' +
      String(d.cycle).padEnd(12) +
      d.changes
        .map(([p, v]) => p + '=' + v)
        .join(' ')
        .padEnd(18) +
      d.mA.toFixed(2) +
      ' mA'
  }
  w.postMessage({
    hex: firmware[$('firm').value].hex,
    circuit: circuit($('wire').value),
    batch: 50000,
    end: 84000000,
  })
}
