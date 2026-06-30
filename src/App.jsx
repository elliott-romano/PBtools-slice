import { useCallback, useEffect, useRef, useState } from 'react'
import { PATTERNS, renderShear } from './shear.js'

const defaultAxis = () => ({
  strip: 20,
  offset: 40,
  pattern: 'random',
  freq: 50,
  seed: 1,
  wrap: true,
})

function AxisControls({ title, axis, maxOffset, onChange }) {
  const set = (key) => (e) => {
    const el = e.target
    const value = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value
    onChange({ ...axis, [key]: value })
  }

  return (
    <div className="axis">
      {title && <div className="axis-title">{title}</div>}

      <div className="group">
        <div className="row">
          <label className="title">Strip size</label>
          <span className="val">{axis.strip} px</span>
        </div>
        <input type="range" min="1" max="200" value={axis.strip} onChange={set('strip')} />
      </div>

      <div className="group">
        <div className="row">
          <label className="title">Max offset</label>
          <span className="val">{axis.offset} px</span>
        </div>
        <input type="range" min="0" max={maxOffset} value={axis.offset} onChange={set('offset')} />
      </div>

      <div className="group">
        <label className="title">Offset pattern</label>
        <select value={axis.pattern} onChange={set('pattern')}>
          {PATTERNS.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
      </div>

      {axis.pattern === 'sine' && (
        <div className="group">
          <div className="row">
            <label className="title">Wave frequency</label>
            <span className="val">{(axis.freq / 100).toFixed(2)}</span>
          </div>
          <input type="range" min="1" max="100" value={axis.freq} onChange={set('freq')} />
        </div>
      )}

      {axis.pattern === 'random' && (
        <div className="group">
          <div className="row">
            <label className="title">Random seed</label>
            <span className="val">{axis.seed}</span>
          </div>
          <input type="range" min="1" max="999" value={axis.seed} onChange={set('seed')} />
        </div>
      )}

      <div className="group">
        <label className="check">
          <input type="checkbox" checked={axis.wrap} onChange={set('wrap')} /> Wrap edges
        </label>
      </div>
    </div>
  )
}

export default function App() {
  const canvasRef = useRef(null)
  const srcRef = useRef(null)

  const [direction, setDirection] = useState('horizontal')
  const [hAxis, setHAxis] = useState(defaultAxis)
  const [vAxis, setVAxis] = useState(defaultAxis)
  const [bg, setBg] = useState('#14161a')
  const [maxOffset, setMaxOffset] = useState(600)
  const [hasImage, setHasImage] = useState(false)
  const [dragHot, setDragHot] = useState(false)

  const render = useCallback(() => {
    if (!srcRef.current || !canvasRef.current) return
    renderShear(canvasRef.current, srcRef.current, direction, hAxis, vAxis, bg)
  }, [direction, hAxis, vAxis, bg])

  useEffect(() => {
    render()
  }, [render])

  const loadImage = useCallback((file) => {
    if (!file || !file.type.startsWith('image/')) return
    const url = URL.createObjectURL(file)
    const im = new Image()
    im.onload = () => {
      const src = document.createElement('canvas')
      src.width = im.naturalWidth
      src.height = im.naturalHeight
      src.getContext('2d').drawImage(im, 0, 0)
      srcRef.current = src
      setMaxOffset(Math.max(im.naturalWidth, im.naturalHeight))
      setHasImage(true)
      URL.revokeObjectURL(url)
      render()
    }
    im.src = url
  }, [render])

  const onDrop = (e) => {
    e.preventDefault()
    setDragHot(false)
    loadImage(e.dataTransfer.files[0])
  }

  const reset = () => {
    setHAxis(defaultAxis())
    setVAxis(defaultAxis())
    setBg('#14161a')
  }

  const download = () => {
    if (!srcRef.current) return
    const a = document.createElement('a')
    a.download = 'strip-shear.png'
    a.href = canvasRef.current.toDataURL('image/png')
    a.click()
  }

  const fileInput = useRef(null)
  const showH = direction === 'horizontal' || direction === 'both'
  const showV = direction === 'vertical' || direction === 'both'

  return (
    <div className="app">
      <aside className="panel">
        <h1>Strip Shear</h1>
        <div className="sub">Slice an image into strips and offset them.</div>

        <div className="group">
          <button className="btn primary" onClick={() => fileInput.current.click()}>Upload image</button>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => loadImage(e.target.files[0])} />
          <div className="hint">Or drag &amp; drop onto the canvas. Everything runs locally in your browser.</div>
        </div>

        <div className="group">
          <label className="title">Direction</label>
          <div className="seg">
            {['horizontal', 'vertical', 'both'].map((d) => (
              <button key={d} className={direction === d ? 'active' : ''} onClick={() => setDirection(d)}>
                {d[0].toUpperCase() + d.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {showH && (
          <AxisControls
            title={direction === 'both' ? 'Horizontal strips' : null}
            axis={hAxis}
            maxOffset={maxOffset}
            onChange={setHAxis}
          />
        )}
        {showV && (
          <AxisControls
            title={direction === 'both' ? 'Vertical strips' : null}
            axis={vAxis}
            maxOffset={maxOffset}
            onChange={setVAxis}
          />
        )}

        <div className="group">
          <label className="title">Gap / background color</label>
          <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
        </div>

        <div className="group btns">
          <button className="btn" onClick={reset}>Reset</button>
          <button className="btn primary" onClick={download}>Download PNG</button>
        </div>
      </aside>

      <main
        className="stage"
        onDragEnter={(e) => { e.preventDefault(); setDragHot(true) }}
        onDragOver={(e) => { e.preventDefault(); setDragHot(true) }}
        onDragLeave={(e) => { e.preventDefault(); setDragHot(false) }}
        onDrop={onDrop}
      >
        <canvas ref={canvasRef} width="800" height="500" />
        {(!hasImage || dragHot) && (
          <div className={`drop${dragHot ? ' hot' : ''}`}>
            Drop an image here, or click “Upload image”.
          </div>
        )}
      </main>
    </div>
  )
}
