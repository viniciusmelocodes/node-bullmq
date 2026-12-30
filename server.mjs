import express from 'express';
import { Queue, Worker } from 'bullmq';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';

const connection = { host: '127.0.0.1', port: 6390 };
const emails = new Queue('emails', { connection });

new Worker('emails', async (job) => {
  await job.updateProgress(50);
  await new Promise((r) => setTimeout(r, 3000));
  if (job.data.falhar) throw new Error('Falha simulada');
  return { enviado: job.data.para };
}, { connection });

const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/admin/filas');
createBullBoard({ queues: [new BullMQAdapter(emails)], serverAdapter });

const app = express();
app.use('/admin/filas', serverAdapter.getRouter());

app.get('/enviar', async (req, res) => {
  const job = await emails.add('boas-vindas', {
    para: 'teste@exemplo.com',
    falhar: req.query.falhar === '1',
  });
  res.json({ jobId: job.id });
});

// Só em localhost: o painel não tem autenticação
app.listen(3000, '127.0.0.1', () =>
  console.log('Painel: http://localhost:3000/admin/filas'));
