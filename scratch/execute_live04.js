const { PrismaClient } = require('../backend/node_modules/@prisma/client');
const jwt = require('../backend/node_modules/jsonwebtoken');
const http = require('http');
const dotenv = require('../backend/node_modules/dotenv');

dotenv.config({ path: './backend/.env' });

const prisma = new PrismaClient();

async function run() {
  try {
    console.log('=== STEP 1: PRECONDITIONS CHECK ===');
    
    // 1. Check latest inbound message and 24-hour window
    const latestInbound = await prisma.whatsAppMessage.findFirst({
      where: { leadPhone: '918217286727', sender: 'LEAD' },
      orderBy: { timestamp: 'desc' }
    });

    if (!latestInbound) {
      throw new Error('No inbound message found from test contact 918217286727');
    }

    const inboundTime = new Date(latestInbound.timestamp).getTime();
    const now = Date.now();
    const windowExpiry = inboundTime + 24 * 60 * 60 * 1000;
    const isWindowActive = now < windowExpiry;

    console.log('Latest inbound message ID:', latestInbound.id);
    console.log('Latest inbound text:', latestInbound.messageText);
    console.log('Latest inbound timestamp:', latestInbound.timestamp.toISOString());
    console.log('Current server time:', new Date(now).toISOString());
    console.log('24h Window expiry:', new Date(windowExpiry).toISOString());
    console.log('24h Customer Service Window Active:', isWindowActive);

    if (!isWindowActive) {
      throw new Error('24-hour customer service window has expired! Cannot send freeform message.');
    }

    // 2. Check Opt-Out State
    const optOut = await prisma.whatsAppOptOut.findFirst({
      where: { phoneNumber: { contains: '8217286727' } }
    });
    console.log('Opt-out record for 918217286727:', optOut ? 'OPTED OUT' : 'NOT OPTED OUT (ACTIVE)');
    if (optOut) {
      throw new Error('Contact 918217286727 is opted out! Cannot send message.');
    }

    // 3. Check Lead and Branch
    const lead = await prisma.lead.findFirst({
      where: { OR: [{ mobile: { contains: '8217286727' } }, { whatsapp: { contains: '8217286727' } }] },
      include: { branch: true }
    });
    console.log('Lead details:', {
      leadNumber: lead?.leadNumber,
      name: `${lead?.firstName} ${lead?.lastName || ''}`,
      mobile: lead?.mobile,
      branchId: lead?.branchId
    });

    // 4. Pre-send total count
    const preCount = await prisma.whatsAppMessage.count();
    const preLeadCount = await prisma.whatsAppMessage.count({ where: { leadPhone: '918217286727' } });
    console.log(`Pre-send message counts: Total=${preCount}, Contact=${preLeadCount}`);

    // 5. Auth Token for Prem
    const user = await prisma.user.findFirst({
      where: { email: 'prem@gmail.com' },
      include: { permissionTemplate: true }
    });
    if (!user) throw new Error('Prem user not found');

    const payload = {
      sub: user.id,
      email: user.email,
      organizationId: user.organizationId,
      branchId: user.branchId,
      permissions: user.permissionTemplate?.permissions || ['whatsapp.send_message', 'whatsapp.view', 'whatsapp.view_conversations'],
      designation: user.designation,
      isSuperAdmin: false
    };
    const token = jwt.sign(payload, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' });

    console.log('\n=== STEP 2: DISPATCH FREEFORM OUTBOUND MESSAGE ===');
    const sendPayload = JSON.stringify({
      to: '918217286727',
      text: 'Hello Venkat! This is a freeform WhatsApp message from V-TECH CRM. We are testing the customer service messaging window. Thank you!',
      senderName: 'Prem (Branch Admin)'
    });

    const sendOptions = {
      hostname: '127.0.0.1',
      port: 3001,
      path: `/api/v1/whatsapp/send?branchId=${user.branchId}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Content-Length': Buffer.byteLength(sendPayload)
      }
    };

    const sendRes = await new Promise((resolve, reject) => {
      const req = http.request(sendOptions, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
      });
      req.on('error', reject);
      req.write(sendPayload);
      req.end();
    });

    console.log('HTTP Status:', sendRes.statusCode);
    console.log('Response Body:', sendRes.body);

    let parsedBody;
    try {
      parsedBody = JSON.parse(sendRes.body);
    } catch (e) {
      throw new Error(`Failed to parse send response: ${sendRes.body}`);
    }

    if (sendRes.statusCode !== 200 || !parsedBody.success) {
      throw new Error(`Meta send failed: ${sendRes.body}`);
    }

    const wamid = parsedBody.messageId || parsedBody.data?.messages?.[0]?.id;
    console.log('Returned Meta WAMID:', wamid);

    console.log('\n=== STEP 3: POST-SEND DATABASE PERSISTENCE ===');
    const postCount = await prisma.whatsAppMessage.count();
    const postLeadCount = await prisma.whatsAppMessage.count({ where: { leadPhone: '918217286727' } });
    console.log(`Post-send message counts: Total=${postCount} (Delta: +${postCount - preCount}), Contact=${postLeadCount} (Delta: +${postLeadCount - preLeadCount})`);

    const persisted = await prisma.whatsAppMessage.findFirst({
      where: { messageId: wamid }
    });
    console.log('Persisted record:', JSON.stringify(persisted, null, 2));

  } catch (err) {
    console.error('Execution Error:', err);
  } finally {
    await prisma.$disconnect();
  }
}

run();

