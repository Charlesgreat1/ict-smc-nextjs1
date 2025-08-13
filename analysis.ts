export function genSeries(symbol = 'EURUSD', len = 240){
  const base = 1.08 + (Math.random() - 0.5) * 0.01
  const data = [] as any[]
  let price = base
  for(let i=0;i<len;i++){
    const drift = (Math.random() - 0.5) * 0.0015
    const vol = 0.001 + Math.random() * 0.002
    const open = price
    const close = price + drift
    const high = Math.max(open, close) + vol * Math.random()
    const low = Math.min(open, close) - vol * Math.random()
    price = close
    const ts = new Date(Date.now() - (len - i) * 5 * 60 * 1000)
    data.push({ t: ts.toISOString(), open, high, low, close, symbol, idx: i })
  }
  return data
}

export function detectStructure(data:any[]){
  const swings:any[] = []
  const signals:any[] = []
  for(let i=2;i<data.length-2;i++){
    const isSwingHigh = data[i].high > data[i-1].high && data[i].high > data[i-2].high && data[i].high > data[i+1].high && data[i].high > data[i+2].high
    const isSwingLow = data[i].low < data[i-1].low && data[i].low < data[i-2].low && data[i].low < data[i+1].low && data[i].low < data[i+2].low
    if(isSwingHigh) swings.push({ type:'SH', i, price: data[i].high })
    if(isSwingLow) swings.push({ type:'SL', i, price: data[i].low })
  }
  for(let i=1;i<swings.length;i++){
    const prev = swings[i-1]
    const cur = swings[i]
    if(prev.type === 'SH' && cur.type === 'SH'){
      signals.push({ i: cur.i, kind: cur.price > prev.price ? 'HH' : 'LH' })
    }
    if(prev.type === 'SL' && cur.type === 'SL'){
      signals.push({ i: cur.i, kind: cur.price < prev.price ? 'LL' : 'HL' })
    }
    const bar = data[cur.i]
    if(cur.type === 'SH' && bar.close < prev.price && prev.type === 'SH') signals.push({ i: cur.i, kind: 'BOS↓' })
    if(cur.type === 'SL' && bar.close > prev.price && prev.type === 'SL') signals.push({ i: cur.i, kind: 'BOS↑' })
  }
  return { swings, signals }
}

export function detectFVGs(data:any[]){
  const fvg:any[] = []
  for(let i=1;i<data.length-1;i++){
    const a = data[i-1], b = data[i], c = data[i+1]
    if(a.high < c.low) fvg.push({ i, type: 'bull', top: c.low, bottom: a.high })
    if(a.low > c.high) fvg.push({ i, type: 'bear', top: a.low, bottom: c.high })
  }
  return fvg
}

export function detectOrderBlocks(data:any[], swings:any[]){
  const obs:any[] = []
  for(let i=3;i<data.length;i++){
    const prev3 = data[i-3], prev2 = data[i-2], prev1 = data[i-1], cur = data[i]
    const bullBOS = cur.close > Math.max(prev1.high, prev2.high) && (prev1.close < prev1.open || prev2.close < prev2.open)
    const bearBOS = cur.close < Math.min(prev1.low, prev2.low) && (prev1.close > prev1.open || prev2.close > prev2.open)
    if(bullBOS){
      const j = [prev3, prev2, prev1].reverse().findIndex(b=>b.close < b.open)
      const idx = j>=0 ? i-1-j : i-1
      const base = data[idx]
      obs.push({ i: idx, type: 'bull', high: base.open, low: base.low })
    }
    if(bearBOS){
      const j = [prev3, prev2, prev1].reverse().findIndex(b=>b.close > b.open)
      const idx = j>=0 ? i-1-j : i-1
      const base = data[idx]
      obs.push({ i: idx, type: 'bear', high: base.high, low: base.open })
    }
  }
  const uniq:any[] = []
  const seen = new Set()
  for(const o of obs){ if(seen.has(o.i)) continue; seen.add(o.i); uniq.push(o) }
  return uniq
}

export function analyzeSeries(data:any[]){
  const { swings, signals } = detectStructure(data)
  const fvgs = detectFVGs(data)
  const obs = detectOrderBlocks(data, swings)
  const bias = computeBias(signals)
  return { swings, signals, fvgs, obs, bias }
}

function computeBias(signals:any[]){
  const last5 = signals.slice(-5)
  const ups = last5.filter(s => s.kind.includes('↑') || s.kind === 'HH' || s.kind === 'HL').length
  const downs = last5.filter(s => s.kind.includes('↓') || s.kind === 'LL' || s.kind === 'LH').length
  if(ups > downs) return 'Bullish'
  if(downs > ups) return 'Bearish'
  return 'Neutral'
}