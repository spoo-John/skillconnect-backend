const express = require('express')
const router = express.Router()
const supabase = require('../supabase')
const authMiddleware = require('../middleware/auth')

// GET all professionals (public)
router.get('/', async (req, res) => {
  const { skill } = req.query

  let query = supabase
    .from('users')
    .select('id, name, bio, skills, portfolio_link, role, created_at, approved, is_admin')
    .eq('role', 'professional')

  if (skill) query = query.contains('skills', [skill])

  const { data, error } = await query
  if (error) return res.status(500).json({ error: error.message })

  res.json(data)
})

// GET single user profile (public)
router.get('/:id', async (req, res) => {
  const { data, error } = await supabase
    .from('users')
    .select('id, name, bio, skills, portfolio_link, role, created_at, approved, is_admin')
    .eq('id', req.params.id)
    .single()

  if (error) return res.status(404).json({ error: 'User not found' })
  res.json(data)
})

// GET all users (admin only)
router.get('/admin/all', authMiddleware, async (req, res) => {
  // Verify requester is admin
  const { data: requester } = await supabase
    .from('users')
    .select('is_admin')
    .eq('id', req.user.id)
    .single()

  if (!requester?.is_admin) return res.status(403).json({ error: 'Admin access required' })

  const { data, error } = await supabase
    .from('users')
    .select('id, name, email, role, created_at, approved, is_admin, bio, skills, portfolio_link')
    .order('created_at', { ascending: false })

  if (error) return res.status(500).json({ error: error.message })
  res.json(data)
})

// UPDATE user approval (admin only)
router.put('/admin/approve/:id', authMiddleware, async (req, res) => {
  const { approved } = req.body

  // Verify requester is admin
  const { data: requester } = await supabase
    .from('users')
    .select('is_admin')
    .eq('id', req.user.id)
    .single()

  if (!requester?.is_admin) return res.status(403).json({ error: 'Admin access required' })

  const { data, error } = await supabase
    .from('users')
    .update({ approved })
    .eq('id', req.params.id)
    .select()
    .single()

  if (error) return res.status(500).json({ error: error.message })
  res.json(data)
})

// DELETE user (admin only)
router.delete('/:id', authMiddleware, async (req, res) => {
  // Verify requester is admin
  const { data: requester } = await supabase
    .from('users')
    .select('is_admin')
    .eq('id', req.user.id)
    .single()

  if (!requester?.is_admin) return res.status(403).json({ error: 'Admin access required' })

  const { error } = await supabase
    .from('users')
    .delete()
    .eq('id', req.params.id)

  if (error) return res.status(500).json({ error: error.message })
  res.json({ message: 'User deleted' })
})

module.exports = router