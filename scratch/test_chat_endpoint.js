const { PrismaClient } = require('../backend/node_modules/@prisma/client');
const jwt = require('../backend/node_modules/jsonwebtoken');
const http = require('http');
const dotenv = require('../backend/node_modules/dotenv');
const fs = require('fs');

dotenv.config({ path: './backend/.env' });

const prisma = new PrismaClient();

async function run() {
  try {
    const user = await prisma.user.findFirst({
      where: { email: 'prem@gmail.com' },
      include: { permissionTemplate: true }
    });

    if (!user) {
      console.log('Prem user not found');
      return;
    }

    const payload = {
      sub: user.id,
      email: user.email,
      organizationId: user.organizationId,
      branchId: user.branchId,
      permissions: user.permissionTemplate?.permissions || ['whatsapp.view_conversation_history', 'whatsapp.view_conversations', 'whatsapp.view', 'whatsapp.send_message'],
      designation: user.designation,
      isSuperAdmin: false
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' });

    const options = {
      hostname: '127.0.0.1',
      port: 3001,
      path: '/api/v1/whatsapp/chats/918217286727',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        console.log('HTTP Status:', res.statusCode);
        try {
          const body = JSON.parse(data);
          const msgs = body.messages || body;
          console.log('Total messages returned:', msgs.length);
          msgs.slice(-5).forEach(m => {
            console.log({
              id: m.id,
              sender: m.sender,
              senderName: m.senderName,
              status: m.status,
              text: m.text ? (m.text.length > 50 ? m.text.substring(0, 50) + '...' : m.text) : m.messageText,
              timestamp: m.timestamp
            });
          });
        } catch (e) {
          console.log('Response body:', data);
        }
      });
    });

    req.on('error', (e) => console.error('Req error:', e));
    req.end();

  } catch (err) {
    console.error('Error:', err);
  } finally {
    await prisma.$disconnect();
  }
}

run();
