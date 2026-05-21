require('dotenv').config();

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

const app = express();
const PORT = process.env.PORT 
const JWT_SECRET = process.env.JWT_SECRET || 'replace-this-secret';

app.use(cors());
app.use(express.json({ limit: '4mb' }));

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true },
);

const contactSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    normalizedPhone: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    company: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    tags: [{ type: String, trim: true }],
    favorite: { type: Boolean, default: false },
    recentAt: { type: Date, default: null },
    birthday: { type: Date, default: null },
    notes: [
      {
        text: { type: String, required: true, trim: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        if (Array.isArray(ret.notes)) {
          ret.notes = ret.notes.map((note) => ({
            id: note._id ? note._id.toString() : note.id,
            text: note.text,
            createdAt: note.createdAt,
          }));
        }
        delete ret._id;
        delete ret.user;
        delete ret.normalizedPhone;
      },
    },
  },
);

contactSchema.index({ user: 1, email: 1 }, { unique: true });
contactSchema.index({ user: 1, normalizedPhone: 1 }, { unique: true });
contactSchema.index({ name: 'text', phone: 'text', email: 'text', company: 'text', address: 'text', tags: 'text' });

const User = mongoose.model('User', userSchema);
const Contact = mongoose.model('Contact', contactSchema);

function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function normalize(value) {
  return cleanText(value).toLowerCase();
}

function normalizePhone(value) {
  return String(value ?? '').replace(/[^\d+]/g, '');
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapePdfText(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '');
}

function wrapPdfLine(value, maxLength = 86) {
  const words = cleanText(value).split(' ').filter(Boolean);
  const lines = [];
  let line = '';

  for (const word of words) {
    if ((line + word).length > maxLength) {
      if (line) lines.push(line.trim());
      line = `${word} `;
    } else {
      line += `${word} `;
    }
  }

  if (line.trim()) lines.push(line.trim());
  return lines.length ? lines : [''];
}

function buildPdf(contacts, ownerName) {
  const pageWidth = 612;
  const pageHeight = 792;
  const margin = 48;
  const lineHeight = 15;
  const pages = [];
  let lines = [];

  const pushLine = (text = '', size = 10) => {
    lines.push({ text, size });
    if (lines.length * lineHeight > pageHeight - margin * 2) {
      pages.push(lines);
      lines = [];
    }
  };

  pushLine('Smart Phonebook Contacts', 18);
  pushLine(`Owner: ${ownerName || 'User'}`, 11);
  pushLine(`Exported: ${new Date().toLocaleString()}`, 10);
  pushLine('');

  contacts.forEach((contact, index) => {
    pushLine(`${index + 1}. ${contact.name}`, 13);
    pushLine(`Phone: ${contact.phone}`);
    pushLine(`Email: ${contact.email}`);
    pushLine(`Company: ${contact.company}`);
    wrapPdfLine(`Address: ${contact.address}`, 78).forEach((line) => pushLine(line));
    pushLine(`Tags: ${(contact.tags || []).join(', ') || 'None'}`);
    pushLine(`Favorite: ${contact.favorite ? 'Yes' : 'No'}`);
    pushLine('');
  });

  if (!contacts.length) pushLine('No contacts available.');
  if (lines.length) pages.push(lines);

  const objects = [];
  const addObject = (body) => {
    objects.push(body);
    return objects.length;
  };

  const catalogId = addObject('<< /Type /Catalog /Pages 2 0 R >>');
  const pagesId = addObject('');
  const fontId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const pageIds = [];

  pages.forEach((pageLines) => {
    let y = pageHeight - margin;
    const streamLines = ['BT', '/F1 10 Tf'];
    pageLines.forEach(({ text, size }) => {
      streamLines.push(`/F1 ${size} Tf`);
      streamLines.push(`1 0 0 1 ${margin} ${y} Tm (${escapePdfText(text)}) Tj`);
      y -= lineHeight;
    });
    streamLines.push('ET');
    const stream = streamLines.join('\n');
    const contentId = addObject(`<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`);
    const pageId = addObject(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    pageIds.push(pageId);
  });

  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return Buffer.from(pdf, 'utf8');
}

function levenshtein(a, b) {
  const left = normalize(a);
  const right = normalize(b);
  if (!left || !right) return Math.max(left.length, right.length);
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    let last = i - 1;
    previous[0] = i;
    for (let j = 1; j <= right.length; j += 1) {
      const old = previous[j];
      previous[j] =
        left[i - 1] === right[j - 1]
          ? last
          : Math.min(last + 1, previous[j] + 1, previous[j - 1] + 1);
      last = old;
    }
  }
  return previous[right.length];
}

function contactHaystack(contact) {
  return [contact.name, contact.phone, contact.email, contact.company, contact.address, ...(contact.tags || [])]
    .map(normalize)
    .join(' ');
}

function fuzzyScore(contact, query) {
  const q = normalize(query);
  if (!q) return 0;
  const haystack = contactHaystack(contact);
  if (haystack.includes(q)) return q.length + 20;
  const pieces = haystack.split(/\s+/).filter(Boolean);
  const bestDistance = pieces.reduce((best, piece) => Math.min(best, levenshtein(q, piece)), Infinity);
  return Math.max(0, q.length - bestDistance);
}

function validateContact(input) {
  const contact = {
    name: cleanText(input.name),
    phone: cleanText(input.phone),
    normalizedPhone: normalizePhone(input.phone),
    email: normalize(input.email),
    company: cleanText(input.company),
    address: cleanText(input.address),
    tags: Array.isArray(input.tags)
      ? input.tags.map(cleanText).filter(Boolean).slice(0, 8)
      : cleanText(input.tags)
          .split(',')
          .map(cleanText)
          .filter(Boolean)
          .slice(0, 8),
    favorite: Boolean(input.favorite),
    birthday: input.birthday && !isNaN(Date.parse(input.birthday)) ? new Date(input.birthday) : null,
  };

  const errors = {};
  if (contact.name.length < 2) errors.name = 'Name must be at least 2 characters.';
  if (!/^[+\d][\d\s().-]{6,20}$/.test(contact.phone)) errors.phone = 'Enter a valid phone number.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) errors.email = 'Enter a valid email address.';
  if (!contact.company) errors.company = 'Company is required.';
  if (!contact.address) errors.address = 'Address is required.';
  if (input.birthday && isNaN(Date.parse(input.birthday))) {
    errors.birthday = 'Enter a valid birthday date.';
  }

  return { contact, errors };
}

function signToken(userId) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '24h' });
}

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) return res.status(401).json({ message: 'Authentication required.' });

    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(payload.userId).select('_id name email');
    if (!user) return res.status(401).json({ message: 'Session expired. Please sign in again.' });

    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Session expired. Please sign in again.' });
  }
}

async function ensureDemoUser() {
  const email = 'demo@smartphonebook.local';
  const existing = await User.findOne({ email });
  if (existing) return existing;

  const passwordHash = await bcrypt.hash('demo123', 10);
  const user = await User.create({ name: 'Demo User', email, passwordHash });
  await Contact.insertMany([
    {
      user: user._id,
      name: 'Aarav Mehta',
      phone: '+91 98765 43210',
      normalizedPhone: normalizePhone('+91 98765 43210'),
      email: 'aarav.mehta@example.com',
      company: 'Northstar Analytics',
      address: '12 Lake View Road, Pune',
      tags: ['Client', 'Analytics'],
      favorite: true,
      recentAt: new Date(),
    },
    {
      user: user._id,
      name: 'Mira Shah',
      phone: '+91 99887 77665',
      normalizedPhone: normalizePhone('+91 99887 77665'),
      email: 'mira.shah@example.com',
      company: 'Bloom Studio',
      address: '44 River Lane, Ahmedabad',
      tags: ['Design', 'Vendor'],
      favorite: false,
    },
    {
      user: user._id,
      name: 'Kabir Rao',
      phone: '+91 91234 56780',
      normalizedPhone: normalizePhone('+91 91234 56780'),
      email: 'kabir.rao@example.com',
      company: 'CivicGrid Labs',
      address: '8 Station Street, Bengaluru',
      tags: ['Engineering', 'Partner'],
      favorite: true,
    },
  ]);
  return user;
}

async function findDuplicate(userId, contact, currentId = null) {
  const duplicate = await Contact.findOne({
    user: userId,
    _id: { $ne: currentId || new mongoose.Types.ObjectId() },
    $or: [{ email: contact.email }, { normalizedPhone: contact.normalizedPhone }],
  });

  return duplicate;
}

async function listContacts(userId, query) {
  const { q = '', tag = 'all', favorite = 'all', sort = 'name', direction = 'asc' } = query;
  const needle = normalize(q);
  const filter = { user: userId };

  if (tag !== 'all') filter.tags = { $in: [new RegExp(`^${escapeRegex(tag)}$`, 'i')] };
  if (favorite === 'true') filter.favorite = true;
  if (needle) {
    const regex = new RegExp(escapeRegex(needle), 'i');
    filter.$or = [
      { name: regex },
      { phone: regex },
      { email: regex },
      { company: regex },
      { address: regex },
      { tags: regex },
    ];
  }

  const sortMap = {
    name: { name: direction === 'desc' ? -1 : 1 },
    company: { company: direction === 'desc' ? -1 : 1 },
    email: { email: direction === 'desc' ? -1 : 1 },
    recentAt: { recentAt: direction === 'desc' ? -1 : 1 },
  };

  let contacts = await Contact.find(filter).sort(sortMap[sort] || sortMap.name).lean({ virtuals: true });
  contacts = contacts.map((contact) => ({
    ...contact,
    id: contact._id.toString(),
    _id: undefined,
    user: undefined,
    normalizedPhone: undefined,
  }));

  if (needle) {
    const broadCandidates = await Contact.find({ user: userId }).lean();
    const fuzzyMatches = broadCandidates
      .map((contact) => ({ contact, score: fuzzyScore(contact, needle) }))
      .filter(({ score }) => score > Math.max(1, needle.length - 3))
      .sort((a, b) => b.score - a.score)
      .map(({ contact }) => ({
        ...contact,
        id: contact._id.toString(),
        _id: undefined,
        user: undefined,
        normalizedPhone: undefined,
      }));

    const seen = new Set();
    contacts = [...contacts, ...fuzzyMatches].filter((contact) => {
      if (seen.has(contact.id)) return false;
      seen.add(contact.id);
      return true;
    });
  }

  return contacts;
}

app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Smart Phonebook API</title>
      <style>
        body {
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
          background: #f1f5f3;
          color: #1c1917;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          margin: 0;
        }
        .card {
          background: white;
          padding: 2.5rem;
          border-radius: 1.5rem;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.05), 0 10px 10px -5px rgba(0, 0, 0, 0.02);
          border: 1px solid rgba(16, 185, 129, 0.15);
          text-align: center;
          max-width: 480px;
          width: 90%;
        }
        .icon {
          font-size: 3rem;
          margin-bottom: 1rem;
        }
        h1 {
          color: #047857;
          margin-top: 0;
          font-size: 1.8rem;
          font-weight: 800;
        }
        p {
          color: #4b5563;
          font-size: 0.95rem;
          line-height: 1.6;
          margin-bottom: 1.5rem;
        }
        .btn {
          display: inline-block;
          background: linear-gradient(135deg, #059669, #0d9488);
          color: white;
          text-decoration: none;
          padding: 0.75rem 1.5rem;
          border-radius: 0.75rem;
          font-weight: 700;
          font-size: 0.9rem;
          box-shadow: 0 4px 6px -1px rgba(5, 150, 105, 0.2);
          transition: all 0.2s;
        }
        .btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 16px -1px rgba(5, 150, 105, 0.3);
        }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="icon">🟢</div>
        <h1>Smart Phonebook API</h1>
        <p>The backend server is running successfully and is connected to MongoDB Atlas.</p>
        <p>To access the user interface, please open the frontend app below:</p>
        <a href="http://localhost:5173" class="btn">Go to Dashboard</a>
      </div>
    </body>
    </html>
  `);
});

app.post('/api/auth/register', async (req, res, next) => {
  try {
    const name = cleanText(req.body.name || 'New User');
    const email = normalize(req.body.email);
    const password = String(req.body.password || '');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(422).json({ errors: { email: 'Enter a valid email address.' } });
    }
    if (password.length < 6) {
      return res.status(422).json({ errors: { password: 'Password must be at least 6 characters.' } });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });
    res.status(201).json({
      token: signToken(user._id),
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'An account already exists for this email.' });
    next(error);
  }
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const email = normalize(req.body.email);
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    res.json({
      token: signToken(user._id),
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/contacts', requireAuth, async (req, res, next) => {
  try {
    const contacts = await listContacts(req.user._id, req.query);
    const total = await Contact.countDocuments({ user: req.user._id });
    const tagGroups = await Contact.aggregate([
      { $match: { user: req.user._id } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags' } },
      { $sort: { _id: 1 } },
    ]);
    res.json({ contacts, tags: tagGroups.map((item) => item._id), total });
  } catch (error) {
    next(error);
  }
});

app.get('/api/contacts/suggestions', requireAuth, async (req, res, next) => {
  try {
    const q = normalize(req.query.q);
    if (!q) return res.json({ suggestions: [] });

    const regex = new RegExp(escapeRegex(q), 'i');
    const contacts = await Contact.find({
      user: req.user._id,
      $or: [{ name: regex }, { phone: regex }, { email: regex }, { company: regex }, { tags: regex }],
    })
      .limit(12)
      .lean();

    const values = contacts.flatMap((contact) => [
      contact.name,
      contact.phone,
      contact.email,
      contact.company,
      ...(contact.tags || []),
    ]);
    const suggestions = [...new Set(values)].filter((value) => normalize(value).includes(q)).slice(0, 8);
    res.json({ suggestions });
  } catch (error) {
    next(error);
  }
});

app.post('/api/contacts', requireAuth, async (req, res, next) => {
  try {
    const { contact, errors } = validateContact(req.body);
    if (Object.keys(errors).length) return res.status(422).json({ errors });

    const duplicate = await findDuplicate(req.user._id, contact);
    if (duplicate) {
      return res.status(409).json({
        errors: { duplicate: `This looks like ${duplicate.name}. Phone numbers and emails must be unique.` },
      });
    }

    const created = await Contact.create({ ...contact, user: req.user._id, recentAt: new Date() });
    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
});

app.put('/api/contacts/:id', requireAuth, async (req, res, next) => {
  try {
    const { contact, errors } = validateContact(req.body);
    if (Object.keys(errors).length) return res.status(422).json({ errors });

    const existing = await Contact.findOne({ _id: req.params.id, user: req.user._id });
    if (!existing) return res.status(404).json({ message: 'Contact not found.' });

    const duplicate = await findDuplicate(req.user._id, contact, req.params.id);
    if (duplicate) {
      return res.status(409).json({
        errors: { duplicate: `This looks like ${duplicate.name}. Phone numbers and emails must be unique.` },
      });
    }

    Object.assign(existing, contact);
    await existing.save();
    res.json(existing);
  } catch (error) {
    next(error);
  }
});

app.patch('/api/contacts/:id/favorite', requireAuth, async (req, res, next) => {
  try {
    const contact = await Contact.findOne({ _id: req.params.id, user: req.user._id });
    if (!contact) return res.status(404).json({ message: 'Contact not found.' });
    contact.favorite = !contact.favorite;
    await contact.save();
    res.json(contact);
  } catch (error) {
    next(error);
  }
});

app.patch('/api/contacts/:id/recent', requireAuth, async (req, res, next) => {
  try {
    const contact = await Contact.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { recentAt: new Date() },
      { new: true },
    );
    if (!contact) return res.status(404).json({ message: 'Contact not found.' });
    res.json(contact);
  } catch (error) {
    next(error);
  }
});

app.delete('/api/contacts/:id', requireAuth, async (req, res, next) => {
  try {
    const deleted = await Contact.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!deleted) return res.status(404).json({ message: 'Contact not found.' });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.post('/api/contacts/:id/notes', requireAuth, async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Note text is required.' });
    }
    const contact = await Contact.findOne({ _id: req.params.id, user: req.user._id });
    if (!contact) return res.status(404).json({ message: 'Contact not found.' });

    contact.notes.push({ text: text.trim(), createdAt: new Date() });
    await contact.save();
    res.json(contact);
  } catch (error) {
    next(error);
  }
});

app.delete('/api/contacts/:id/notes/:noteId', requireAuth, async (req, res, next) => {
  try {
    const contact = await Contact.findOne({ _id: req.params.id, user: req.user._id });
    if (!contact) return res.status(404).json({ message: 'Contact not found.' });

    contact.notes = contact.notes.filter(n => (n._id ? n._id.toString() : n.id) !== req.params.noteId);
    await contact.save();
    res.json(contact);
  } catch (error) {
    next(error);
  }
});

app.get('/api/contacts/export', requireAuth, async (req, res, next) => {
  try {
    const contacts = await Contact.find({ user: req.user._id }).sort({ name: 1 });
    res.setHeader('Content-Disposition', 'attachment; filename="smart-phonebook-contacts.json"');
    res.json({ exportedAt: new Date().toISOString(), contacts });
  } catch (error) {
    next(error);
  }
});

app.get('/api/contacts/export/pdf', requireAuth, async (req, res, next) => {
  try {
    const contacts = await Contact.find({ user: req.user._id }).sort({ name: 1 }).lean();
    const pdf = buildPdf(contacts, req.user.name);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="smart-phonebook-contacts.pdf"');
    res.send(pdf);
  } catch (error) {
    next(error);
  }
});

app.post('/api/contacts/import', requireAuth, async (req, res, next) => {
  try {
    const incoming = Array.isArray(req.body.contacts) ? req.body.contacts : [];
    const imported = [];
    const skipped = [];

    for (const item of incoming) {
      const { contact, errors } = validateContact(item);
      if (Object.keys(errors).length) {
        skipped.push({ name: item.name || 'Unnamed contact', errors });
        continue;
      }

      const duplicate = await findDuplicate(req.user._id, contact);
      if (duplicate || imported.some((saved) => saved.email === contact.email || saved.normalizedPhone === contact.normalizedPhone)) {
        skipped.push({ name: contact.name, errors: { duplicate: 'Duplicate phone or email.' } });
      } else {
        imported.push({ ...contact, user: req.user._id });
      }
    }

    if (imported.length) await Contact.insertMany(imported, { ordered: false });
    res.json({ imported: imported.length, skipped });
  } catch (error) {
    next(error);
  }
});

app.use((error, req, res, _next) => {
  if (error instanceof SyntaxError) return res.status(400).json({ message: 'Invalid JSON payload.' });
  if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid contact id.' });
  if (error.code === 11000) {
    return res.status(409).json({ errors: { duplicate: 'A contact with this phone or email already exists.' } });
  }
  console.error(error);
  res.status(500).json({ message: 'Something went wrong on the server.' });
});

connectDB().then(async () => {
  await ensureDemoUser();
  app.listen(PORT, () => {
    console.log(`Smart Phonebook API running on ${PORT}`);
  });
});
