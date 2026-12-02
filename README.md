# blog-server

Backend for the Blog API project from The Odin Project

Self note:

1. In prisma.js, replace 'const { PrismaClient } = require("@prisma/client");' with 'const { PrismaClient } = require("../generated/prisma");', or else you'll get error.
2. Don't forget to export router 'module.exports = router;' in routes/index.js
