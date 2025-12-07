import { useState, useEffect, useRef } from 'react';
import { socket } from '../socket';
import Message from './Message';
import { differenceInSeconds, format } from 'date-fns';
import { ru } from 'date-fns/locale';

export default function ChatRoom({ username, chatId, onLeave }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [participants, setParticipants] = useState([]);
  const [timeLeft, setTimeLeft] = useState('03:00:00');
  const [chatCreatedAt, setChatCreatedAt] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Присоединяемся к чату
    socket.emit('join_chat', { chatId, username });

    // Слушаем историю
    socket.on('chat_history', (history) => {
      setMessages(history);
      scrollToBottom();
    });

    // Слушаем новые сообщения
    socket.on('new_message', (message) => {
      setMessages(prev => [...prev, message]);
      scrollToBottom();
      
      // Браузерные уведомления
      if (message.type !== 'system' && document.hidden) {
        if (Notification.permission === 'granted') {
          new Notification(`Новое сообщение от ${message.username}`, {
            body: message.content.length > 50 
              ? message.content.substring(0, 50) + '...' 
              : message.content,
            icon: '/favicon.ico'
          });
        }
      }
    });

    // Обновляем список участников
    socket.on('user_joined', ({ participants }) => {
      setParticipants(participants);
    });

    socket.on('user_left', ({ participants }) => {
      setParticipants(participants);
    });

    // Запрашиваем разрешение на уведомления
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    return () => {
      socket.off('chat_history');
      socket.off('new_message');
      socket.off('user_joined');
      socket.off('user_left');
    };
  }, [chatId, username]);

  // Таймер жизни чата
  useEffect(() => {
    const timer = setInterval(() => {
      if (chatCreatedAt) {
        const secondsPassed = differenceInSeconds(new Date(), new Date(chatCreatedAt));
        const totalSeconds = 5 * 60 * 60; // 5 часов
        const secondsLeft = Math.max(0, totalSeconds - secondsPassed);
        
        const hours = Math.floor(secondsLeft / 3600);
        const minutes = Math.floor((secondsLeft % 3600) / 60);
        const seconds = secondsLeft % 60;
        
        setTimeLeft(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
        
        // Меняем цвет при приближении к концу
        if (secondsLeft < 60 * 60) { // Меньше 1 часа
          document.getElementById('timer').classList.add('text-red-600');
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [chatCreatedAt]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    socket.emit('send_message', newMessage.trim());
    setNewMessage('');
  };

  const handleCopyChatId = () => {
    navigator.clipboard.writeText(chatId);
    alert('ID чата скопирован! Отправьте друзьям.');
  };

  const handleLeave = () => {
    socket.disconnect();
    onLeave();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-white">
      {/* Шапка */}
      <header className="bg-gray-800 border-b border-gray-700 p-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-xl font-bold">{chatId}</h1>
            <p className="text-gray-400 text-sm">Привет, {username}!</p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="text-sm text-gray-400">Чат закроется через</div>
              <div id="timer" className="text-xl font-mono font-bold">
                {timeLeft}
              </div>
            </div>
            
            <button
              onClick={handleCopyChatId}
              className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-sm font-medium"
            >
              📋 Копировать ID
            </button>
            
            <button
              onClick={handleLeave}
              className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg text-sm font-medium"
            >
              Выйти
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto flex h-[calc(100vh-140px)]">
        {/* Основной чат */}
        <div className="flex-1 flex flex-col p-4">
          {/* Сообщения */}
          <div className="flex-1 overflow-y-auto mb-4 p-4 bg-gray-800 rounded-xl">
            {messages.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                Начните общение! Отправьте первое сообщение.
              </div>
            ) : (
              <div className="space-y-2">
                {messages.map((msg) => (
                  <Message key={msg.id} message={msg} />
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Форма отправки */}
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Напишите сообщение..."
              className="flex-1 px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              maxLength={500}
            />
            <button
              type="submit"
              className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 px-6 py-3 rounded-lg font-medium"
            >
              Отправить
            </button>
          </form>
        </div>

        {/* Список участников */}
        <div className="w-64 hidden md:block p-4 border-l border-gray-700">
          <h2 className="font-bold text-lg mb-4">Участники ({participants.length})</h2>
          <div className="space-y-2">
            {participants.map((participant, index) => (
              <div key={index} className="flex items-center gap-3 p-2 rounded-lg bg-gray-800">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="font-medium">{participant}</span>
                {participant === username && (
                  <span className="text-xs text-gray-400 ml-auto">(Вы)</span>
                )}
              </div>
            ))}
          </div>
          
          <div className="mt-8 text-sm text-gray-400">
            <p className="mb-2">💡 Подсказки:</p>
            <ul className="space-y-1">
              <li>• ID чата скопирован в буфер</li>
              <li>• Отправьте его друзьям</li>
              <li>• Сообщения удалятся через 5 часов</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}