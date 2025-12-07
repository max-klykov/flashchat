import { io } from 'socket.io-client';

const URL = import.meta.env.DEV 
  ? 'http://localhost:5000' 
  : 'https://your-backend-url.railway.app'; // Замените на свой URL

export const socket = io(URL, {
  autoConnect: false
});