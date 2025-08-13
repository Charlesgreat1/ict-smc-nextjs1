import type { NextApiRequest, NextApiResponse } from 'next'
import { genSeries, analyzeSeries } from '../../server/analysis'

export default function handler(req: NextApiRequest, res: NextApiResponse){
  const symbol = (req.query.symbol as string) || 'EURUSD'
  const series = genSeries(symbol, 400)
  const analysis = analyzeSeries(series)
  res.status(200).json({ symbol, series, analysis })
}