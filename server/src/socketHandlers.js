import redisClient from './utils/redis.js';
import { generateChatId } from './utils/chatId.js';

// Время жизни чата в секундах
const ACTIVE_DURATION = 3 * 60 * 60; // 3 часа
const ARCHIVE_DURATION = 2 * 60 * 60; // 2 часа
const TOTAL_TTL = ACTIVE_DURATION + ARCHIVE_DURATION; // 5 часов

export default function setupSocket(io) {
  io.on('connection', (socket) => {
    console.log('🔌 New connection:', socket.id);

    // Создание нового чата
    socket.on('create_chat', async (username) => {
      const chatId = generateChatId();
      
      // Создаем структуру чата в Redis
      await redisClient.hSet(`chat:${chatId}`, {
        id: chatId,
        createdAt: new Date().toISOString(),
        status: 'active',
        creator: username
      });
      
      // Устанавливаем TTL для всего чата
      await redisClient.expire(`chat:${chatId}`, TOTAL_TTL);
      
      // Отправляем ID клиенту
      socket.emit('chat_created', { chatId });
      console.log(`✨ Chat created: ${chatId} by ${username}`);
    });

    // Присоединение к чату
    socket.on('join_chat', async ({ chatId, username }) => {
      try {
        // Проверяем существование чата
        const chatExists = await redisClient.exists(`chat:${chatId}`);
        if (!chatExists) {
          socket.emit('error', { message: 'Чат не найден' });
          return;
        }

        // Проверяем статус чата
        const chatStatus = await redisClient.hGet(`chat:${chatId}`, 'status');
        if (chatStatus !== 'active') {
          socket.emit('error', { message: 'Чат закрыт для новых участников' });
          return;
        }

        // Присоединяем socket к комнате
        socket.join(chatId);
        socket.chatId = chatId;
        socket.username = username;

        // Добавляем пользователя в список участников
        await redisClient.sAdd(`chat:${chatId}:participants`, socket.id);
        await redisClient.hSet(`user:${socket.id}`, {
          username,
          chatId,
          joinedAt: new Date().toISOString()
        });

        // Отправляем системное сообщение
        const systemMessage = {
          id: Date.now(),
          type: 'system',
          content: `${username} присоединился к чату`,
          timestamp: new Date().toISOString()
        };

        // Сохраняем сообщение
        await redisClient.rPush(`chat:${chatId}:messages`, JSON.stringify(systemMessage));
        
        // Рассылаем всем в комнате
        io.to(chatId).emit('user_joined', {
          username,
          participants: await getParticipants(chatId)
        });
        
        io.to(chatId).emit('new_message', systemMessage);

        // Отправляем историю сообщений новому пользователю
        const messages = await redisClient.lRange(`chat:${chatId}:messages`, 0, -1);
        const parsedMessages = messages.map(msg => JSON.parse(msg));
        socket.emit('chat_history', parsedMessages);

        console.log(`👤 ${username} joined ${chatId}`);

      } catch (error) {
        console.error('Join error:', error);
        socket.emit('error', { message: 'Ошибка подключения' });
      }
    });

    // Отправка сообщения
    socket.on('send_message', async (content) => {
      if (!socket.chatId || !socket.username) return;

      const message = {
        id: Date.now(),
        type: 'user',
        username: socket.username,
        content,
        timestamp: new Date().toISOString()
      };

      try {
        // Сохраняем в Redis
        await redisClient.rPush(`chat:${socket.chatId}:messages`, JSON.stringify(message));
        
        // Рассылаем всем в комнате
        io.to(socket.chatId).emit('new_message', message);
      } catch (error) {
        console.error('Message send error:', error);
      }
    });

    // Отключение пользователя
    socket.on('disconnect', async () => {
      if (socket.chatId && socket.username) {
        // Удаляем из участников
        await redisClient.sRem(`chat:${socket.chatId}:participants`, socket.id);
        await redisClient.del(`user:${socket.id}`);

        // Отправляем уведомление, если в чате еще есть участники
        const participants = await getParticipants(socket.chatId);
        if (participants.length > 0) {
          const systemMessage = {
            id: Date.now(),
            type: 'system',
            content: `${socket.username} покинул чат`,
            timestamp: new Date().toISOString()
          };
          
          await redisClient.rPush(`chat:${socket.chatId}:messages`, JSON.stringify(systemMessage));
          io.to(socket.chatId).emit('user_left', {
            username: socket.username,
            participants
          });
          io.to(socket.chatId).emit('new_message', systemMessage);
        }
        
        console.log(`👋 ${socket.username} disconnected from ${socket.chatId}`);
      }
    });
  });
}

async function getParticipants(chatId) {
  const participantIds = await redisClient.sMembers(`chat:${chatId}:participants`);
  const participants = [];
  
  for (const pid of participantIds) {
    const userData = await redisClient.hGetAll(`user:${pid}`);
    if (userData.username) {
      participants.push(userData.username);
    }
  }
  
  return participants;
}