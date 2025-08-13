import type { NextApiRequest, NextApiResponse } from 'next'

export default function handler(req: NextApiRequest, res: NextApiResponse){
  const users = [
    { role: 'admin', email: 'admin@ictsmc.app', password: 'Demo!2025' },
    { role: 'analyst', email: 'analyst@ictsmc.app', password: 'Demo!2025' }
  ]
  if(req.method === 'POST'){
    const { email, password } = req.body
    const user = users.find(u=>u.email === email && u.password === password)
    if(!user) return res.status(401).json({ error: 'Invalid credentials' })
    return res.status(200).json({ ok: true, user: { email: user.email, role: user.role } })
  }
  res.status(200).json({ info: 'POST /api/demo-auth with {email,password} to login (demo only)' })
}