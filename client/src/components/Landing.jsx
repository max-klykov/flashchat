import { useState } from 'react';
import { socket } from '../socket';

export default function Landing({ onJoin }) {
  const [username, setUsername] = useState('');
  const [chatId, setChatId] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');

  const handleCreateChat = () => {
    if (!username.trim()) {
      setError('Введите имя');
      return;
    }
    
    setIsCreating(true);
    socket.connect();
    
    socket.emit('create_chat', username.trim());
    
    socket.on('chat_created', ({ chatId }) => {
      onJoin(username.trim(), chatId);
    });
    
    socket.on('error', (err) => {
      setError(err.message);
      setIsCreating(false);
    });
  };

  const handleJoinChat = () => {
    if (!username.trim() || !chatId.trim()) {
      setError('Заполните все поля');
      return;
    }
    
    socket.connect();
    onJoin(username.trim(), chatId.trim().toLowerCase());
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
        <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">
          FlashChat
        </h1>
        <p className="text-gray-600 text-center mb-8">
          Анонимный чат на 5 часов
        </p>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Ваше имя
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Как вас зовут?"
              maxLength={20}
            />
          </div>

          <div className="pt-4 border-t">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              ID чата для подключения
            </label>
            <input
              type="text"
              value={chatId}
              onChange={(e) => setChatId(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="cool-frog-123"
            />
            <p className="text-sm text-gray-500 mt-2">
              Оставьте пустым, чтобы создать новый чат
            </p>
          </div>

          <div className="flex flex-col gap-4 pt-4">
            <button
              onClick={handleJoinChat}
              disabled={!username || !chatId}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Присоединиться к чату
            </button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">или</span>
              </div>
            </div>

            <button
              onClick={handleCreateChat}
              disabled={!username || isCreating}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-medium py-3 px-4 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCreating ? (
                <>
                  <span className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></span>
                  Создаём чат...
                </>
              ) : (
                'Создать новый чат'
              )}
            </button>
          </div>
        </div>

        <div className="mt-8 text-sm text-gray-500 space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span>Чат активен 3 часа</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
            <span>Ещё 2 часа в режиме чтения</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-red-500 rounded-full"></div>
            <span>Потом удаляется навсегда</span>
          </div>
        </div>
      </div>
    </div>
  );
}