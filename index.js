const express = require('express');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const app = express();
const port = 3001;

app.use(bodyParser.json());

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Secret key for JWT (for demo purposes only)
const SECRET_KEY = 'mysecretkey';

// In-memory database (array for simplicity)
let books = [
  { id: 1, title: '1984', author: 'George Orwell' },
  { id: 2, title: 'The Great Gatsby', author: 'F. Scott Fitzgerald' },
  { id: 3, title: 'The Old Man and the Sea', author: 'Ernest Hemingway' },
];

// Swagger setup
const swaggerOptions = {
  definition: {
    openapi: '3.1.0',
    info: {
      title: 'Books API',
      version: '1.0.0',
      description: 'A simple CRUD API with authentication for teaching API test automation',
    },
    servers: [{ url: `http://localhost:${port}` }],
  },
  apis: ['./index.js'], // points to this file for annotations
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customCss: `
      .query-operation {
        border: 1px solid #49cc90;
        border-radius: 4px;
        margin: 20px 20px 0;
        padding: 16px;
      }
      .query-operation h3 {
        margin: 0 0 8px;
      }
      .query-operation code {
        background: #49cc90;
        color: #fff;
        padding: 4px 8px;
        border-radius: 3px;
      }
    `,
    customJsStr: `
      (function addQueryOperation() {
        var container = document.querySelector('.swagger-ui');
        if (!container) {
          setTimeout(addQueryOperation, 100);
          return;
        }
        if (document.querySelector('.query-operation')) return;

        var operation = document.createElement('section');
        operation.className = 'query-operation';
        operation.innerHTML =
          '<h3><code>QUERY</code> /books</h3>' +
          '<p>Query books by title or author. Send filters in the JSON request body.</p>' +
          '<pre>QUERY /books\\nContent-Type: application/json\\n\\n{"author":"orwell"}</pre>';
        container.appendChild(operation);
      })();
    `,
  })
);

// Health check endpoint
/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check
 *     description: Returns the health status of the API
 *     responses:
 *       200:
 *         description: API is up and running
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 */
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// AUTH endpoint: login to get token
/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login to get JWT token email admin@admin.com password learnwithrv
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Token generated
 *       401:
 *         description: Invalid credentials
 */
app.post('/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (email === 'admin@admin.com' && password === 'learnwithrv') {
    const token = jwt.sign({ email }, SECRET_KEY, { expiresIn: '1h' });
    return res.json({ token });
  }
  res.status(401).json({ message: 'Invalid credentials' });
});

// Middleware to authenticate token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ message: 'Token required' });

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) return res.status(403).json({ message: 'Invalid token' });
    req.user = user;
    next();
  });
}

// CREATE a new book
/**
 * @swagger
 * /books:
 *   post:
 *     summary: Create a new book
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               author:
 *                 type: string
 *     responses:
 *       201:
 *         description: Book created
 */
app.post('/books', (req, res) => {
  const { title, author } = req.body;
  if (!title || !author) {
    return res.status(400).json({ message: 'Title and author are required.' });
  }
  const newBook = { id: books.length + 1, title, author };
  books.push(newBook);
  res.status(201).json(newBook);
});

// READ all books (public)
/**
 * @swagger
 * /books:
 *   get:
 *     summary: Get all books (public)
 *     responses:
 *       200:
 *         description: List of books
 */
app.get('/books', (req, res) => {
  res.json(books);
});

// QUERY books using filters supplied in the request body
/**
 * @swagger
 * /books:
 *   query:
 *     summary: Query books by title or author
 *     description: HTTP QUERY is safe and idempotent; filters are sent in the JSON request body.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 example: 1984
 *               author:
 *                 type: string
 *                 example: George Orwell
 *     responses:
 *       200:
 *         description: Matching books
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: integer
 *                   title:
 *                     type: string
 *                   author:
 *                     type: string
 *       400:
 *         description: Invalid or missing filter
 */
app.query('/books', (req, res) => {
  const { title, author } = req.body || {};

  if (typeof title !== 'string' && typeof author !== 'string') {
    return res.status(400).json({ message: 'Provide a title or author filter.' });
  }

  const titleFilter = typeof title === 'string' ? title.toLowerCase() : null;
  const authorFilter = typeof author === 'string' ? author.toLowerCase() : null;
  const matches = books.filter((book) => {
    const matchesTitle = titleFilter === null || book.title.toLowerCase().includes(titleFilter);
    const matchesAuthor = authorFilter === null || book.author.toLowerCase().includes(authorFilter);
    return matchesTitle && matchesAuthor;
  });

  res.json(matches);
});

// READ all books (random-failure - 25% chance of 500 error)
/**
 * @swagger
 * /books/random-failure:
 *   get:
 *     summary: Get all books (with random 500 error ~25% of the time)
 *     responses:
 *       200:
 *         description: List of books
 *       500:
 *         description: Internal server error (random, occurs ~25% of the time)
 */
app.get('/books/random-failure', (req, res) => {
  const randomChance = Math.random();
  if (randomChance < 0.25) {
    return res.status(500).json({ message: 'Internal server error' });
  }
  res.json(books);
});

// READ all books (private, requires token)
/**
 * @swagger
 * /private/books:
 *   get:
 *     summary: Get all books (private, requires Bearer token)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of books
 *       401:
 *         description: Unauthorized
 */
app.get('/private/books', authenticateToken, (req, res) => {
  res.json(books);
});

// READ a single book by ID
/**
 * @swagger
 * /books/{id}:
 *   get:
 *     summary: Get a book by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: A single book
 *       404:
 *         description: Book not found
 */
app.get('/books/:id', (req, res) => {
  const book = books.find((b) => b.id === parseInt(req.params.id));
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  res.json(book);
});

// UPDATE a book by ID
/**
 * @swagger
 * /books/{id}:
 *   put:
 *     summary: Update a book by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               author:
 *                 type: string
 *     responses:
 *       200:
 *         description: Book updated
 *       404:
 *         description: Book not found
 */
app.put('/books/:id', (req, res) => {
  const book = books.find((b) => b.id === parseInt(req.params.id));
  if (!book) return res.status(404).json({ message: 'Book not found.' });

  const { title, author } = req.body;
  if (title) book.title = title;
  if (author) book.author = author;

  res.json(book);
});

// DELETE a book by ID
/**
 * @swagger
 * /books/{id}:
 *   delete:
 *     summary: Delete a book by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Book deleted
 *       404:
 *         description: Book not found
 */
app.delete('/books/:id', (req, res) => {
  const bookIndex = books.findIndex((b) => b.id === parseInt(req.params.id));
  if (bookIndex === -1) return res.status(404).json({ message: 'Book not found.' });

  const deletedBook = books.splice(bookIndex, 1);
  res.json(deletedBook[0]);
});

// Security scheme for Swagger
swaggerOptions.definition.components = {
  securitySchemes: {
    bearerAuth: {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
    },
  },
};

// Start server
app.listen(port, () => {
  console.log(`Books API running at http://localhost:${port}`);
  console.log(`Swagger docs available at http://localhost:${port}/api-docs`);
});
