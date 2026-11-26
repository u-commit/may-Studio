import * as service from '../../src/apis/customerService';
import { SESSION_KEY } from '../../src/contexts/authContext';
import { customerContract } from './profileContract';
customerContract(service, async () => {
  const account = await service.login({ identifier: process.env.CONTRACT_LOGIN || 'demo@shop.vn', password: process.env.CONTRACT_PASSWORD || 'Demo1234' });
  localStorage.setItem(SESSION_KEY, JSON.stringify({ token: account.accessToken, user: account.customer }));
});
