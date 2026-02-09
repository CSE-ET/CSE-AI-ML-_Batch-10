const express = require('express');
const auth = require('../middleware/authMiddleware');
const JobPost = require('../models/JobPost');

const router = express.Router();

const adminEmails = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map(s => s.trim().toLowerCase())
  .filter(Boolean);
const isAdmin = (email) => adminEmails.includes((email || '').toLowerCase());

// Public: list posts (newest first), restricted to admin-created posts
router.get('/', async (req, res) => {
  try {
    const posts = await JobPost.find({ createdBy: { $in: adminEmails } })
      .sort({ createdAt: -1 })
      .lean();
    res.json(posts);
  } catch {
    res.status(500).json({ message: 'Failed to fetch posts' });
  }
});

// Admin: create post
router.post('/', auth, async (req, res) => {
  try {
    const { role } = req.user;
    if (role !== 'admin') return res.status(403).json({ message: 'Forbidden: Admin access required' });

    const { title, company, location, description, requirements, link, image } = req.body;
    const post = await JobPost.create({
      title,
      company,
      location,
      description,
      requirements: Array.isArray(requirements) ? requirements : [],
      link,
      image: typeof image === 'string' ? image : '',
      createdBy: (req.user?.email || '').toLowerCase()
    });
    res.json(post);
  } catch {
    res.status(500).json({ message: 'Failed to create post' });
  }
});

// Admin: update post
router.put('/:id', auth, async (req, res) => {
  try {
    const email = req.user?.email;
    if (!isAdmin(email)) return res.status(403).json({ message: 'Forbidden' });

    const { id } = req.params;
    const update = req.body || {};
    const post = await JobPost.findByIdAndUpdate(id, update, { new: true });
    if (!post) return res.status(404).json({ message: 'Not found' });
    res.json(post);
  } catch {
    res.status(500).json({ message: 'Failed to update post' });
  }
});

// Admin: delete post
router.delete('/:id', auth, async (req, res) => {
  try {
    const email = req.user?.email;
    if (!isAdmin(email)) return res.status(403).json({ message: 'Forbidden' });

    const { id } = req.params;
    const post = await JobPost.findByIdAndDelete(id);
    if (!post) return res.status(404).json({ message: 'Not found' });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ message: 'Failed to delete post' });
  }
});

module.exports = router;
